import { z } from "zod";
import { nanoid } from "nanoid";
import { and, desc, eq } from "drizzle-orm";
import { conversations, memories, messages, missions } from "../drizzle/schema";
import { getDb, getConversation, listConversations, listMemories, listMessages, listMissions, upsertUser } from "./db";
import { runAgent, AGENT_MODES, type AgentMode } from "./agent/core";
import { getSessionCookieOptions } from "./_core/cookies";
import { createAdminSession, createCsrfToken, CUSTOM_AUTH_COOKIE_NAME, CUSTOM_CSRF_COOKIE_NAME, CUSTOM_SESSION_TTL_MS, LOCAL_ADMIN_OPEN_ID, verifyAdminCredentials } from "./_core/customAuth";
import { ENV } from "./_core/env";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { integrationsRouter } from "./integrations";
import { TRPCError } from "@trpc/server";

const modeSchema = z.enum(AGENT_MODES);
const conversationInput = z.object({ conversationId: z.string().min(1).optional(), mode: modeSchema.default("socratic"), content: z.string().trim().min(1).max(12000) });
function requireDb(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "La base de données n’est pas disponible" });
  return db;
}
function ensureOwner(actualOwnerId: number, requestedOwnerId: number) {
  if (actualOwnerId !== requestedOwnerId) throw new TRPCError({ code: "FORBIDDEN", message: "Ressource privée" });
}

export const appRouter = router({
  system: systemRouter,
  integrations: integrationsRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user ? ({ id: ctx.user.id, name: ctx.user.name, email: ctx.user.email, role: ctx.user.role }) : null),
    login: publicProcedure.input(z.object({ username: z.string().trim().min(1).max(128), password: z.string().min(1).max(1024) })).mutation(async ({ ctx, input }) => {
      const attemptKey = ctx.req.ip || ctx.req.socket?.remoteAddress || "unknown";
      if (!await verifyAdminCredentials(input.username, input.password, attemptKey)) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Nom d’utilisateur ou mot de passe incorrect." });
      }
      const username = ENV.adminUsername.trim();
      await upsertUser({ openId: LOCAL_ADMIN_OPEN_ID, name: username, email: null, loginMethod: "local", teamRole: null, role: "admin", lastSignedIn: new Date() });
      const token = await createAdminSession(username);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(CUSTOM_AUTH_COOKIE_NAME, token, { ...cookieOptions, maxAge: CUSTOM_SESSION_TTL_MS });
      ctx.res.cookie(CUSTOM_CSRF_COOKIE_NAME, createCsrfToken(), { ...cookieOptions, httpOnly: false, maxAge: CUSTOM_SESSION_TTL_MS });
      return { success: true } as const;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(CUSTOM_AUTH_COOKIE_NAME, cookieOptions);
      ctx.res.clearCookie(CUSTOM_CSRF_COOKIE_NAME, { ...cookieOptions, httpOnly: false });
      return { success: true } as const;
    }),
  }),
  agent: router({
    status: adminProcedure.query(({ ctx }) => ({
      status: "ready" as const,
      identity: ctx.user.name || ctx.user.email || "Administrateur",
      governance: "ADN L’ÉCART actif" as const,
      capabilities: ["reasoning", "memory", "missions"] as const,
    })),
    conversations: adminProcedure.query(({ ctx }) => listConversations(ctx.user.id)),
    conversation: adminProcedure.input(z.object({ id: z.string().min(1) })).query(async ({ ctx, input }) => {
      const conversation = await getConversation(ctx.user.id, input.id);
      if (!conversation) throw new TRPCError({ code: "NOT_FOUND", message: "Conversation introuvable" });
      const messagesList = await listMessages(ctx.user.id, input.id);
      return { conversation, messages: messagesList };
    }),
    createConversation: adminProcedure.input(z.object({ title: z.string().trim().min(1).max(180).default("Nouvelle mission"), mode: modeSchema.default("socratic") })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const id = nanoid(16);
      const now = new Date();
      await db.insert(conversations).values({ id, ownerId: ctx.user.id, title: input.title, mode: input.mode, createdAt: now, updatedAt: now, lastMessageAt: now });
      return (await getConversation(ctx.user.id, id))!;
    }),
    archiveConversation: adminProcedure.input(z.object({ id: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const conversation = await getConversation(ctx.user.id, input.id);
      if (!conversation) throw new TRPCError({ code: "NOT_FOUND", message: "Conversation introuvable" });
      await db.update(conversations).set({ status: "archived" }).where(and(eq(conversations.id, input.id), eq(conversations.ownerId, ctx.user.id)));
      return { success: true } as const;
    }),
    send: adminProcedure.input(conversationInput).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      let conversation = input.conversationId ? await getConversation(ctx.user.id, input.conversationId) : undefined;
      if (input.conversationId && !conversation) throw new TRPCError({ code: "NOT_FOUND", message: "Conversation introuvable" });
      const now = new Date();
      if (!conversation) {
        const id = nanoid(16);
        const title = input.content.slice(0, 80);
        await db.insert(conversations).values({ id, ownerId: ctx.user.id, title, mode: input.mode, createdAt: now, updatedAt: now, lastMessageAt: now });
        conversation = (await getConversation(ctx.user.id, id))!;
      }
      ensureOwner(conversation.ownerId, ctx.user.id);
      const previous = await listMessages(ctx.user.id, conversation.id);
      const userMessageId = nanoid(16);
      await db.insert(messages).values({ id: userMessageId, conversationId: conversation.id, ownerId: ctx.user.id, role: "user", content: input.content, mode: input.mode, createdAt: now });
      try {
        const memoriesList = await listMemories(ctx.user.id);
        const result = await runAgent({
          mode: input.mode as AgentMode,
          memories: memoriesList.slice(0, 20).map(memory => ({ kind: memory.kind, content: memory.content, importance: memory.importance })),
          messages: previous.slice(-16).map(message => ({ role: message.role === "assistant" ? "assistant" : "user", content: message.content })),
        }, input.content);
        const assistantMessageId = nanoid(16);
        await db.insert(messages).values({ id: assistantMessageId, conversationId: conversation.id, ownerId: ctx.user.id, role: "assistant", content: result.content, mode: input.mode, metadata: JSON.stringify({ model: result.model }), createdAt: new Date() });
        await db.update(conversations).set({ mode: input.mode, updatedAt: new Date(), lastMessageAt: new Date() }).where(eq(conversations.id, conversation.id));
        return { conversationId: conversation.id, content: result.content, model: result.model };
      } catch (error) {
        console.error("[Agent] LLM execution failed", error instanceof Error ? error.message : "unknown");
        throw new TRPCError({ code: "BAD_GATEWAY", message: "L’appel réel au modèle IA a échoué. Aucune réponse fictive n’a été produite." });
      }
    }),
    memories: adminProcedure.query(({ ctx }) => listMemories(ctx.user.id)),
    saveMemory: adminProcedure.input(z.object({ kind: z.enum(["fact", "preference", "decision", "context"]), content: z.string().trim().min(1).max(4000), importance: z.number().int().min(1).max(5).default(3), sourceConversationId: z.string().optional() })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const id = nanoid(16);
      await db.insert(memories).values({ id, ownerId: ctx.user.id, kind: input.kind, content: input.content, importance: input.importance, sourceConversationId: input.sourceConversationId });
      return { id };
    }),
    missions: adminProcedure.query(({ ctx }) => listMissions(ctx.user.id)),
    createMission: adminProcedure.input(z.object({ title: z.string().trim().min(1).max(180), objective: z.string().trim().min(1).max(8000), conversationId: z.string().optional() })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const id = nanoid(16);
      await db.insert(missions).values({ id, ownerId: ctx.user.id, conversationId: input.conversationId, title: input.title, objective: input.objective, status: "received" });
      return { id };
    }),
  }),
});
export type AppRouter = typeof appRouter;
