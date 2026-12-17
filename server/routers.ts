import { z } from "zod";
import { nanoid } from "nanoid";
import { and, desc, eq } from "drizzle-orm";
import { conversations, memories, messages, missions, projects } from "../drizzle/schema";
import { getDb, getConversation, getProject, listConversations, listMemories, listMessages, listMissions, listProjects, searchRelatedConversationMessages, upsertUser } from "./db";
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
async function requireOwnedProject(ownerId: number, projectId: string) {
  const project = await getProject(ownerId, projectId);
  if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Projet introuvable" });
  return project;
}

const projectIdSchema = z.string().min(1).max(32).nullable().optional();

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
    createConversation: adminProcedure.input(z.object({ title: z.string().trim().min(1).max(180).default("Nouvelle mission"), mode: modeSchema.default("socratic"), projectId: projectIdSchema })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      if (input.projectId) {
        const project = await requireOwnedProject(ctx.user.id, input.projectId);
        if (project.status !== "active") throw new TRPCError({ code: "BAD_REQUEST", message: "Un projet archivé ne peut pas recevoir de nouvelle conversation." });
      }
      const id = nanoid(16);
      const now = new Date();
      await db.insert(conversations).values({ id, ownerId: ctx.user.id, projectId: input.projectId ?? null, title: input.title, mode: input.mode, createdAt: now, updatedAt: now, lastMessageAt: now });
      return (await getConversation(ctx.user.id, id))!;
    }),
    archiveConversation: adminProcedure.input(z.object({ id: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const conversation = await getConversation(ctx.user.id, input.id);
      if (!conversation) throw new TRPCError({ code: "NOT_FOUND", message: "Conversation introuvable" });
      await db.update(conversations).set({ status: "archived" }).where(and(eq(conversations.id, input.id), eq(conversations.ownerId, ctx.user.id)));
      return { success: true } as const;
    }),
    send: adminProcedure.input(conversationInput.extend({ projectId: projectIdSchema })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      let conversation = input.conversationId ? await getConversation(ctx.user.id, input.conversationId) : undefined;
      if (input.conversationId && !conversation) throw new TRPCError({ code: "NOT_FOUND", message: "Conversation introuvable" });
      const now = new Date();
      if (!conversation) {
        if (input.projectId) {
          const project = await requireOwnedProject(ctx.user.id, input.projectId);
          if (project.status !== "active") throw new TRPCError({ code: "BAD_REQUEST", message: "Un projet archivé ne peut pas recevoir de nouvelle conversation." });
        }
        const id = nanoid(16);
        const title = input.content.slice(0, 80);
        await db.insert(conversations).values({ id, ownerId: ctx.user.id, projectId: input.projectId ?? null, title, mode: input.mode, createdAt: now, updatedAt: now, lastMessageAt: now });
        conversation = (await getConversation(ctx.user.id, id))!;
      }
      ensureOwner(conversation.ownerId, ctx.user.id);
      if (input.projectId !== undefined && input.projectId !== conversation.projectId) throw new TRPCError({ code: "BAD_REQUEST", message: "Le projet d’une conversation existante ne peut pas être changé pendant l’envoi." });
      const previous = await listMessages(ctx.user.id, conversation.id);
      const userMessageId = nanoid(16);
      await db.insert(messages).values({ id: userMessageId, conversationId: conversation.id, ownerId: ctx.user.id, role: "user", content: input.content, mode: input.mode, createdAt: now });
      try {
        const memoriesList = await listMemories(ctx.user.id, conversation.projectId);
        const project = conversation.projectId ? await requireOwnedProject(ctx.user.id, conversation.projectId) : null;
        const terms = [...new Set((input.content.toLocaleLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []))].slice(0, 5);
        const relatedRows = project ? await searchRelatedConversationMessages(ctx.user.id, project.id, terms, 10, conversation.id) : [];
        const relatedMessages = relatedRows.slice(0, 5).map(row => ({ title: row.title, role: row.role, content: row.content.slice(0, 700) }));
        const result = await runAgent({
          mode: input.mode as AgentMode,
          memories: memoriesList.slice(0, 12).map(memory => ({ kind: memory.kind, content: memory.content, importance: memory.importance })),
          project: project ? { name: project.name, clientLabel: project.clientLabel, context: project.context, continuationNote: project.continuationNote } : null,
          relatedMessages,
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
    projects: adminProcedure.query(({ ctx }) => listProjects(ctx.user.id)),
    createProject: adminProcedure.input(z.object({ name: z.string().trim().min(1).max(180), clientLabel: z.string().trim().max(180).nullable().optional(), context: z.string().trim().max(12000).nullable().optional(), continuationNote: z.string().trim().max(8000).nullable().optional() })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb()); const id = nanoid(16);
      await db.insert(projects).values({ id, ownerId: ctx.user.id, name: input.name, clientLabel: input.clientLabel || null, context: input.context || null, continuationNote: input.continuationNote || null });
      return (await getProject(ctx.user.id, id))!;
    }),
    updateProject: adminProcedure.input(z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(180).optional(), clientLabel: z.string().trim().max(180).nullable().optional(), context: z.string().trim().max(12000).nullable().optional(), continuationNote: z.string().trim().max(8000).nullable().optional(), status: z.enum(["active", "archived"]).optional() }).refine(input => Object.keys(input).some(key => key !== "id"), "Au moins un champ doit être modifié")).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb()); await requireOwnedProject(ctx.user.id, input.id);
      const { id, ...changes } = input; await db.update(projects).set(changes).where(and(eq(projects.id, id), eq(projects.ownerId, ctx.user.id)));
      return (await getProject(ctx.user.id, id))!;
    }),
    memories: adminProcedure.input(z.object({ projectId: projectIdSchema }).optional()).query(({ ctx, input }) => listMemories(ctx.user.id, input?.projectId)),
    saveMemory: adminProcedure.input(z.object({ kind: z.enum(["fact", "preference", "decision", "context"]), content: z.string().trim().min(1).max(4000), importance: z.number().int().min(1).max(5).default(3), projectId: projectIdSchema, sourceConversationId: z.string().optional() })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      if (input.projectId) await requireOwnedProject(ctx.user.id, input.projectId);
      if (input.sourceConversationId) {
        const source = await getConversation(ctx.user.id, input.sourceConversationId);
        if (!source || (input.projectId ?? null) !== source.projectId) throw new TRPCError({ code: "BAD_REQUEST", message: "La conversation source doit appartenir au même projet." });
      }
      const id = nanoid(16);
      await db.insert(memories).values({ id, ownerId: ctx.user.id, projectId: input.projectId ?? null, kind: input.kind, content: input.content, importance: input.importance, sourceConversationId: input.sourceConversationId });
      return { id };
    }),
    updateMemory: adminProcedure.input(z.object({ id: z.string().min(1), kind: z.enum(["fact", "preference", "decision", "context"]).optional(), content: z.string().trim().min(1).max(4000).optional(), importance: z.number().int().min(1).max(5).optional(), projectId: projectIdSchema }).refine(input => Object.keys(input).some(key => key !== "id"), "Au moins un champ doit être modifié")).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const [existing] = await db.select().from(memories).where(and(eq(memories.id, input.id), eq(memories.ownerId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Mémoire introuvable" });
      if (input.projectId) await requireOwnedProject(ctx.user.id, input.projectId);
      if (existing.sourceConversationId && input.projectId !== undefined) {
        const source = await getConversation(ctx.user.id, existing.sourceConversationId);
        if (!source || (input.projectId ?? null) !== source.projectId) throw new TRPCError({ code: "BAD_REQUEST", message: "La mémoire doit rester dans le projet de sa conversation source." });
      }
      const { id, ...changes } = input; await db.update(memories).set(changes).where(and(eq(memories.id, id), eq(memories.ownerId, ctx.user.id)));
      return { success: true } as const;
    }),
    deleteMemory: adminProcedure.input(z.object({ id: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb()); const result = await db.delete(memories).where(and(eq(memories.id, input.id), eq(memories.ownerId, ctx.user.id)));
      const header = Array.isArray(result) ? result[0] : result;
      if (!Number((header as { affectedRows?: unknown }).affectedRows ?? 0)) throw new TRPCError({ code: "NOT_FOUND", message: "Mémoire introuvable" });
      return { success: true } as const;
    }),
    searchConversations: adminProcedure.input(z.object({ projectId: z.string().min(1), query: z.string().trim().min(1).max(240) })).query(async ({ ctx, input }) => {
      await requireOwnedProject(ctx.user.id, input.projectId);
      const terms = [...new Set(input.query.toLocaleLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].slice(0, 5);
      if (!terms.length) return [];
      return searchRelatedConversationMessages(ctx.user.id, input.projectId, terms, 20);
    }),
    missions: adminProcedure.input(z.object({ projectId: projectIdSchema }).optional()).query(({ ctx, input }) => listMissions(ctx.user.id, input?.projectId)),
    createMission: adminProcedure.input(z.object({ title: z.string().trim().min(1).max(180), objective: z.string().trim().min(1).max(8000), conversationId: z.string().optional(), projectId: projectIdSchema })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      if (input.projectId) await requireOwnedProject(ctx.user.id, input.projectId);
      if (input.conversationId) {
        const source = await getConversation(ctx.user.id, input.conversationId);
        if (!source || (input.projectId ?? null) !== source.projectId) throw new TRPCError({ code: "BAD_REQUEST", message: "La conversation source doit appartenir au même projet." });
      }
      const id = nanoid(16);
      await db.insert(missions).values({ id, ownerId: ctx.user.id, projectId: input.projectId ?? null, conversationId: input.conversationId, title: input.title, objective: input.objective, status: "received" });
      return { id };
    }),
    updateMission: adminProcedure.input(z.object({ id: z.string().min(1), status: z.enum(["received", "analyzing", "planning", "waiting_validation", "executing", "verifying", "completed", "failed"]), plan: z.string().max(12000).nullable().optional() })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const [existing] = await db.select().from(missions).where(and(eq(missions.id, input.id), eq(missions.ownerId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Mission introuvable" });
      await db.update(missions).set({ status: input.status, ...(input.plan !== undefined ? { plan: input.plan } : {}) }).where(and(eq(missions.id, input.id), eq(missions.ownerId, ctx.user.id)));
      return { success: true } as const;
    }),
  }),
});
export type AppRouter = typeof appRouter;
