import { z } from "zod";
import { nanoid } from "nanoid";
import { and, desc, eq } from "drizzle-orm";
import { conversations, memories, messages, missions } from "../drizzle/schema";
import { getDb, getConversation, listConversations, listMemories, listMessages, listMissions, getPricingRules, savePricingRules, listMarketResearch, saveMarketResearch, saveQuote, listQuotes, saveQuoteEvent } from "./db";
import { runAgent } from "./agent/core";
import { DEFAULT_PRICING_RULES, normalizeCurrencyCode, prepareQuote, type MarketReference, type PricingRules, type QuoteRequest } from "./agent/pricing";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { localAdminLogin, localAuthConfigured, setupLocalAdmin } from "./_core/localAuth";

const conversationInput = z.object({ conversationId: z.string().min(1).optional(), content: z.string().trim().min(1).max(12000) });
const currencyCodeInput = z.string().trim().length(3).transform(value => value.toUpperCase()).refine(value => normalizeCurrencyCode(value) !== undefined, { message: "Code de devise ISO 4217 inconnu." });
function requireDb(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "La base de données n’est pas disponible" });
  return db;
}
function ensureOwner(actualOwnerId: number, requestedOwnerId: number) {
  if (actualOwnerId !== requestedOwnerId) throw new TRPCError({ code: "FORBIDDEN", message: "Ressource privée" });
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    localConfigured: publicProcedure.query(() => localAuthConfigured()),
    setupLocal: publicProcedure.input(z.object({ username: z.string().trim().min(1).max(120), password: z.string().min(12).max(256), confirmPassword: z.string().min(1).max(256), setupToken: z.string().min(1).max(256) })).mutation(async ({ input }) => {
      if (input.password !== input.confirmPassword) throw new TRPCError({ code: "BAD_REQUEST", message: "Les deux mots de passe ne correspondent pas." });
      const result = await setupLocalAdmin(input.username, input.password, input.setupToken);
      if (!result.created) {
        if (result.reason === "weak_password") throw new TRPCError({ code: "BAD_REQUEST", message: "Le mot de passe doit contenir au moins 12 caractères." });
        if (result.reason === "setup_token_invalid") throw new TRPCError({ code: "UNAUTHORIZED", message: "Jeton de première installation invalide." });
        if (result.reason === "already_configured" || result.reason === "setup_in_progress") throw new TRPCError({ code: "CONFLICT", message: result.reason === "setup_in_progress" ? "Une première installation est déjà en cours. Réessaie dans un instant." : "Le compte administrateur est déjà initialisé." });
        const message = result.reason === "setup_token_not_configured"
          ? "La première installation n’est pas activée sur ce serveur."
          : result.reason === "setup_token_consumed"
            ? "Le jeton de première installation a déjà été utilisé."
            : "La configuration admin est partielle ; une correction serveur est nécessaire.";
        throw new TRPCError({ code: "PRECONDITION_FAILED", message });
      }
      return { success: true as const };
    }),
    localLogin: publicProcedure.input(z.object({ username: z.string().trim().min(1).max(120), password: z.string().min(1).max(256) })).mutation(async ({ ctx, input }) => {
      try {
        const result = await localAdminLogin(ctx.req, ctx.res, input.username, input.password);
        if (!result.ok) throw new TRPCError({ code: "UNAUTHORIZED", message: result.reason === "locked" ? "Trop de tentatives. Réessaie plus tard." : "Identifiant ou mot de passe incorrect." });
        return { success: true as const, user: result.user };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "L’authentification admin locale n’est pas configurée sur ce serveur." });
      }
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  agent: router({
    status: adminProcedure.query(({ ctx }) => ({
      status: "ready" as const,
      identity: ctx.user.name || ctx.user.email || "Administrateur",
      governance: "Méthode de travail active" as const,
      capabilities: ["reasoning", "memory", "missions"] as const,
    })),
    conversations: adminProcedure.query(({ ctx }) => listConversations(ctx.user.id)),
    conversation: adminProcedure.input(z.object({ id: z.string().min(1) })).query(async ({ ctx, input }) => {
      const conversation = await getConversation(ctx.user.id, input.id);
      if (!conversation) throw new TRPCError({ code: "NOT_FOUND", message: "Conversation introuvable" });
      const messagesList = await listMessages(ctx.user.id, input.id);
      return { conversation, messages: messagesList };
    }),
    createConversation: adminProcedure.input(z.object({ title: z.string().trim().min(1).max(180).default("Nouvelle mission") })).mutation(async ({ ctx, input }) => {
      const db = requireDb(await getDb());
      const id = nanoid(16);
      const now = new Date();
      await db.insert(conversations).values({ id, ownerId: ctx.user.id, title: input.title, mode: "socratic", createdAt: now, updatedAt: now, lastMessageAt: now });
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
        await db.insert(conversations).values({ id, ownerId: ctx.user.id, title, mode: "socratic", createdAt: now, updatedAt: now, lastMessageAt: now });
        conversation = (await getConversation(ctx.user.id, id))!;
      }
      ensureOwner(conversation.ownerId, ctx.user.id);
      const previous = await listMessages(ctx.user.id, conversation.id);
      const userMessageId = nanoid(16);
      await db.insert(messages).values({ id: userMessageId, conversationId: conversation.id, ownerId: ctx.user.id, role: "user", content: input.content, createdAt: now });
      try {
        const memoriesList = await listMemories(ctx.user.id);
        const result = await runAgent({
          memories: memoriesList.slice(0, 20).map(memory => ({ kind: memory.kind, content: memory.content, importance: memory.importance })),
          messages: previous.slice(-16).map(message => ({ role: message.role === "assistant" ? "assistant" : "user", content: message.content })),
        }, input.content);
        const assistantMessageId = nanoid(16);
        await db.insert(messages).values({ id: assistantMessageId, conversationId: conversation.id, ownerId: ctx.user.id, role: "assistant", content: result.content, metadata: JSON.stringify({ model: result.model }), createdAt: new Date() });
        await db.update(conversations).set({ updatedAt: new Date(), lastMessageAt: new Date() }).where(eq(conversations.id, conversation.id));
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
    pricingRules: adminProcedure.query(async ({ ctx }) => {
      const saved = await getPricingRules(ctx.user.id);
      if (!saved) return DEFAULT_PRICING_RULES;
      return {
        currency: saved.currency,
        minimumPrice: saved.minimumPriceCents / 100,
        minimumMarginRate: saved.minimumMarginBasisPoints / 10000,
        maximumDiscountRate: saved.maximumDiscountBasisPoints / 10000,
        launchDiscountRate: saved.launchDiscountBasisPoints / 10000,
        strategy: saved.strategy as PricingRules["strategy"],
        defaultValidityDays: saved.validityDays,
        defaultRevisionCount: saved.revisionCount,
      } satisfies PricingRules;
    }),
    savePricingRules: adminProcedure.input(z.object({ currency: currencyCodeInput, minimumPrice: z.number().nonnegative(), minimumMarginRate: z.number().min(0).max(1), maximumDiscountRate: z.number().min(0).max(1), launchDiscountRate: z.number().min(0).max(1), strategy: z.enum(["launch_competitive", "standard", "value_based"]), defaultValidityDays: z.number().int().min(1).max(365), defaultRevisionCount: z.number().int().min(0).max(20) })).mutation(async ({ ctx, input }) => {
      await savePricingRules({ id: `rules-${ctx.user.id}`, ownerId: ctx.user.id, currency: input.currency, minimumPriceCents: Math.round(input.minimumPrice * 100), minimumMarginBasisPoints: Math.round(input.minimumMarginRate * 10000), maximumDiscountBasisPoints: Math.round(input.maximumDiscountRate * 10000), launchDiscountBasisPoints: Math.round(input.launchDiscountRate * 10000), strategy: input.strategy, validityDays: input.defaultValidityDays, revisionCount: input.defaultRevisionCount });
      return { success: true } as const;
    }),
    marketResearch: adminProcedure.input(z.object({ service: z.string().trim().min(1).max(180).optional() })).query(({ ctx, input }) => listMarketResearch(ctx.user.id, input.service)),
    addMarketResearch: adminProcedure.input(z.object({ service: z.string().trim().min(1).max(180), sourceId: z.string().trim().min(1).max(180), provider: z.string().trim().min(1).max(180), referenceUrl: z.string().url().optional(), price: z.number().nonnegative(), currency: currencyCodeInput, reliability: z.enum(["unverified", "partially_verified", "verified"]), comparable: z.boolean(), capturedAt: z.coerce.date(), notes: z.string().max(2000).optional() })).mutation(async ({ ctx, input }) => {
      await saveMarketResearch({ id: nanoid(16), ownerId: ctx.user.id, service: input.service, sourceId: input.sourceId, provider: input.provider, referenceUrl: input.referenceUrl, priceCents: Math.round(input.price * 100), currency: input.currency, reliability: input.reliability, comparable: input.comparable ? 1 : 0, capturedAt: input.capturedAt, notes: input.notes });
      return { success: true } as const;
    }),
    quotes: adminProcedure.query(({ ctx }) => listQuotes(ctx.user.id)),
    createQuote: adminProcedure.input(z.object({ clientName: z.string().max(180).optional(), clientContact: z.string().max(320).optional(), description: z.string().trim().min(1).max(8000), tasks: z.array(z.string().trim().min(1)).min(1).max(50), deliverables: z.array(z.string().trim().min(1)).min(1).max(50), estimatedHours: z.number().positive().optional(), deadline: z.string().max(120).optional(), paymentTerms: z.string().max(500).optional(), revisions: z.number().int().min(0).max(20).optional(), costs: z.array(z.object({ label: z.string().min(1).max(180), amount: z.number().nonnegative(), currency: currencyCodeInput, source: z.enum(["internal", "external", "human", "tool", "risk"]) })).min(1), marketReferences: z.array(z.object({ sourceId: z.string().min(1), provider: z.string().min(1), service: z.string().min(1), price: z.number().nonnegative(), currency: currencyCodeInput, capturedAt: z.string(), url: z.string().url().optional(), reliability: z.enum(["unverified", "partially_verified", "verified"]), comparable: z.boolean(), notes: z.string().optional() })).max(50), requiredInformationComplete: z.boolean(), riskLevel: z.enum(["low", "medium", "high"]), autonomyAuthorized: z.boolean(), conversationId: z.string().optional(), missionId: z.string().optional() })).mutation(async ({ ctx, input }) => {
      const savedRules = await getPricingRules(ctx.user.id);
      const rules: PricingRules = savedRules ? { currency: savedRules.currency, minimumPrice: savedRules.minimumPriceCents / 100, minimumMarginRate: savedRules.minimumMarginBasisPoints / 10000, maximumDiscountRate: savedRules.maximumDiscountBasisPoints / 10000, launchDiscountRate: savedRules.launchDiscountBasisPoints / 10000, strategy: savedRules.strategy as PricingRules["strategy"], defaultValidityDays: savedRules.validityDays, defaultRevisionCount: savedRules.revisionCount } : DEFAULT_PRICING_RULES;
      const request: QuoteRequest = input;
      const quote = prepareQuote(request, rules);
      const id = nanoid(16);
      await saveQuote({ id, ownerId: ctx.user.id, missionId: input.missionId, conversationId: input.conversationId, quoteNumber: quote.quoteNumber, clientName: quote.clientName, clientContact: quote.clientContact, status: quote.status, currency: quote.currency, totalCents: Math.round(quote.total * 100), payload: JSON.stringify(quote) });
      await saveQuoteEvent({ id: nanoid(16), quoteId: id, ownerId: ctx.user.id, eventType: "created", payload: JSON.stringify({ status: quote.status, total: quote.total, blockingReasons: quote.blockingReasons }) });
      return { id, quote, transmission: { allowed: false, reason: "Aucun canal client connecté n’est configuré dans cette étape." } };
    }),
  }),
});
export type AppRouter = typeof appRouter;
