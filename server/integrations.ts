import { randomUUID } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpsRequest, type RequestOptions } from "node:https";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { webhookIntegrations, webhookRuns } from "../drizzle/schema";
import { getDb } from "./db";
import { decryptWebhookValue, encryptWebhookValue, webhookHostLabel } from "./_core/webhookCrypto";
import { TRPCError } from "@trpc/server";
import { adminProcedure, router } from "./_core/trpc";

const endpointSchema = z.string().trim().min(1).max(2048).url().refine(value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.hash && Boolean(url.hostname);
  } catch { return false; }
}, "L’URL doit être HTTPS, sans identifiants intégrés ni fragment.");
const baseCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().default(""),
  endpointUrl: endpointSchema,
  authMode: z.enum(["none", "bearer", "api_key"]).default("none"),
  authHeaderName: z.string().trim().max(64).optional(),
  authSecret: z.string().max(8192).optional().default(""),
  enabled: z.boolean().default(true),
  approvalRequired: z.boolean().default(true),
}).superRefine((value, ctx) => {
  if (value.authMode === "bearer" && !value.authSecret) ctx.addIssue({ code: "custom", path: ["authSecret"], message: "Le jeton Bearer est requis." });
  if (value.authMode === "none" && value.authSecret) ctx.addIssue({ code: "custom", path: ["authSecret"], message: "Une valeur secrète ne peut pas être enregistrée sans mode d’authentification." });
  if (value.authMode === "api_key") {
    if (!value.authSecret) ctx.addIssue({ code: "custom", path: ["authSecret"], message: "La clé API est requise." });
    if (!value.authHeaderName || !/^[!#$%&'*+.^_`|~0-9A-Za-z-]{1,64}$/.test(value.authHeaderName)) ctx.addIssue({ code: "custom", path: ["authHeaderName"], message: "Nom d’en-tête API invalide." });
    if (value.authHeaderName && /^(host|cookie|set-cookie|content-length|content-type|content-encoding|accept|user-agent|origin|referer|transfer-encoding|connection|proxy-authorization|authorization)$/i.test(value.authHeaderName)) ctx.addIssue({ code: "custom", path: ["authHeaderName"], message: "Cet en-tête n’est pas autorisé pour une clé API." });
  }
});

function requireDb(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "La base de données n’est pas disponible." });
  return db;
}

export function validateWebhookEndpoint(raw: string): URL {
  const parsed = endpointSchema.safeParse(raw);
  if (!parsed.success) throw new Error("URL_INVALID");
  const url = new URL(parsed.data);
  if (isIP(url.hostname.replace(/^\[|\]$/g, ""))) throw new Error("IP_LITERAL_BLOCKED");
  const hostname = url.hostname.toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal") || hostname.endsWith(".test")) {
    throw new Error("PRIVATE_HOST_BLOCKED");
  }
  return url;
}

function isPublicAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    const octets = address.split(".").map(Number);
    const [a, b, c] = octets;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2))) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (version === 6) {
    const ip = address.toLowerCase();
    if (ip.startsWith("::ffff:")) return false;
    // Permit only global unicast 2000::/3; exclude documentation and benchmarking ranges.
    if (!/^2[0-9a-f]{0,3}:/.test(ip)) return false;
    if (ip.startsWith("2001:db8:") || ip.startsWith("2001:10:") || ip.startsWith("2001:20:")) return false;
    return true;
  }
  return false;
}

async function sendTestPost(endpoint: URL, authMode: "none" | "bearer" | "api_key", authHeaderName: string | null, authSecret: string) {
  let addresses: Awaited<ReturnType<typeof lookup>>[];
  try {
    addresses = await lookup(endpoint.hostname, { all: true, verbatim: true });
  } catch {
    throw new Error("DNS_FAILED");
  }
  if (!addresses.length || addresses.some(address => !isPublicAddress(address.address))) throw new Error("PRIVATE_ADDRESS_BLOCKED");
  const payload = JSON.stringify({ source: "ai-lecart", event: "webhook.connection_test", test: true, timestamp: new Date().toISOString() });
  const lookupPinned = ((hostname: string, options: { all?: boolean }, callback: (...args: unknown[]) => void) => {
    if (hostname.toLowerCase() !== endpoint.hostname.toLowerCase()) {
      callback(Object.assign(new Error("lookup mismatch"), { code: "ENOTFOUND" }));
      return;
    }
    if (options?.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  }) as unknown as NonNullable<RequestOptions["lookup"]>;

  return new Promise<{ status: number }>((resolve, reject) => {
    let receivedBytes = 0;
    const request = httpsRequest(endpoint, {
      method: "POST",
      timeout: 8000,
      maxHeaderSize: 8192,
      lookup: lookupPinned,
      headers: {
        "content-type": "application/json",
        "accept": "application/json, text/plain, */*",
        "content-length": Buffer.byteLength(payload),
        "user-agent": "AI-LECART-Webhook-Test/1.0",
        ...(authMode === "bearer" && authSecret ? { authorization: `Bearer ${authSecret}` } : {}),
        ...(authMode === "api_key" && authHeaderName && authSecret ? { [authHeaderName]: authSecret } : {}),
      },
    }, response => {
      response.on("data", (chunk: Buffer | string) => {
        receivedBytes += Buffer.byteLength(chunk);
        if (receivedBytes > 4096) request.destroy(new Error("RESPONSE_TOO_LARGE"));
      });
      response.on("end", () => {
        if (response.statusCode && response.statusCode >= 200 && response.statusCode < 300) resolve({ status: response.statusCode });
        else reject(new Error(`HTTP_${response.statusCode ?? 0}`));
      });
    });
    request.on("timeout", () => request.destroy(new Error("TIMEOUT")));
    request.on("error", error => {
      const code = (error as NodeJS.ErrnoException).code;
      if (error.message === "RESPONSE_TOO_LARGE") reject(new Error("RESPONSE_TOO_LARGE"));
      else if (error.message === "TIMEOUT" || code === "ETIMEDOUT") reject(new Error("TIMEOUT"));
      else reject(new Error("REQUEST_FAILED"));
    });
    request.end(payload);
  });
}

function safeErrorCode(error: unknown): string {
  if (error instanceof Error && /^[A-Z0-9_]{1,64}$/.test(error.message)) return error.message;
  return "REQUEST_FAILED";
}

export const integrationsRouter = router({
  list: adminProcedure.query(async ({ ctx }) => {
    const db = requireDb(await getDb());
    const rows = await db.select().from(webhookIntegrations).where(eq(webhookIntegrations.ownerId, ctx.user.id)).orderBy(desc(webhookIntegrations.createdAt));
    return {
      items: rows.map(row => {
        const status = row.lastTestHttpStatus;
        const errorCode = row.lastTestErrorCode;
        return {
          id: row.id,
          name: row.name,
          description: row.description ?? "",
          host: webhookHostLabel(row.endpointCiphertext),
          enabled: row.enabled,
          approvalRequired: row.approvalRequired,
          tokenConfigured: Boolean(row.bearerTokenCiphertext),
          authMode: row.authMode,
          authHeaderName: row.authHeaderName,
          lastTestAt: row.lastTestAt,
          lastTestHttpStatus: status,
          lastTestErrorCode: errorCode,
          lastTestDurationMs: row.lastTestDurationMs,
          verified: status !== null && status !== undefined && status >= 200 && status < 300 && !errorCode,
        };
      }),
    };
  }),
  create: adminProcedure.input(baseCreateSchema).mutation(async ({ ctx, input }) => {
    const db = requireDb(await getDb());
    let endpoint: URL;
    try { endpoint = validateWebhookEndpoint(input.endpointUrl); }
    catch { throw new TRPCError({ code: "BAD_REQUEST", message: "Endpoint invalide : HTTPS public uniquement, sans IP littérale ni hôte local." }); }
    let endpointCiphertext: string;
    let bearerTokenCiphertext: string | null;
    try {
      endpointCiphertext = encryptWebhookValue(endpoint.toString());
      bearerTokenCiphertext = input.authSecret ? encryptWebhookValue(input.authSecret) : null;
    } catch {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Le coffre d’intégrations n’est pas configuré. Ajoutez la clé de chiffrement serveur dans les secrets du projet." });
    }
    const id = randomUUID().replaceAll("-", "");
    await db.insert(webhookIntegrations).values({ id, ownerId: ctx.user.id, name: input.name, description: input.description, endpointCiphertext, bearerTokenCiphertext, authMode: input.authMode, authHeaderName: input.authMode === "api_key" ? input.authHeaderName ?? null : null, enabled: input.enabled, approvalRequired: input.approvalRequired });
    return { id };
  }),
  update: adminProcedure.input(z.object({
    id: z.string().length(32),
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    endpointUrl: endpointSchema.optional(),
    authMode: z.enum(["none", "bearer", "api_key"]).optional(),
    authHeaderName: z.string().trim().max(64).optional(),
    authSecret: z.string().max(8192).optional(),
    clearCredential: z.boolean().optional(),
    enabled: z.boolean().optional(),
    approvalRequired: z.boolean().optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = requireDb(await getDb());
    const [row] = await db.select().from(webhookIntegrations).where(and(eq(webhookIntegrations.id, input.id), eq(webhookIntegrations.ownerId, ctx.user.id))).limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Intégration introuvable." });
    const resultingAuthMode = input.authMode ?? row.authMode;
    const resultingHasSecret = !input.clearCredential && resultingAuthMode !== "none" && Boolean(input.authSecret || row.bearerTokenCiphertext);
    if (resultingAuthMode !== "none" && !resultingHasSecret) throw new TRPCError({ code: "BAD_REQUEST", message: "Un secret est requis pour le mode d’authentification choisi." });
    const patch: Partial<typeof webhookIntegrations.$inferInsert> = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.enabled !== undefined) patch.enabled = input.enabled;
    if (input.approvalRequired !== undefined) patch.approvalRequired = input.approvalRequired;
    if (input.endpointUrl !== undefined) {
      try { validateWebhookEndpoint(input.endpointUrl); patch.endpointCiphertext = encryptWebhookValue(new URL(input.endpointUrl).toString()); }
      catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "BAD_REQUEST", message: "Endpoint invalide ou coffre de chiffrement non configuré." });
      }
      patch.lastTestAt = null;
      patch.lastTestHttpStatus = null;
      patch.lastTestErrorCode = null;
      patch.lastTestDurationMs = null;
    }
    if (input.clearCredential || input.authMode === "none") patch.bearerTokenCiphertext = null;
    else if (input.authSecret) {
      try { patch.bearerTokenCiphertext = encryptWebhookValue(input.authSecret); }
      catch { throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Le coffre de chiffrement n’est pas configuré." }); }
    }
    if (input.authMode !== undefined) patch.authMode = input.authMode;
    if (input.authMode === "api_key" || input.authHeaderName !== undefined) {
      const headerName = input.authHeaderName ?? row.authHeaderName ?? "";
      if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]{1,64}$/.test(headerName) || /^(host|cookie|set-cookie|content-length|content-type|content-encoding|accept|user-agent|origin|referer|transfer-encoding|connection|proxy-authorization|authorization)$/i.test(headerName)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Nom d’en-tête API invalide ou non autorisé." });
      }
      patch.authHeaderName = headerName;
    }
    if (input.authMode === "bearer" || input.authMode === "none") patch.authHeaderName = null;
    if (input.authMode !== undefined || input.authHeaderName !== undefined || input.authSecret !== undefined || input.clearCredential) {
      patch.lastTestAt = null;
      patch.lastTestHttpStatus = null;
      patch.lastTestErrorCode = null;
      patch.lastTestDurationMs = null;
    }
    if (Object.keys(patch).length) await db.update(webhookIntegrations).set(patch).where(and(eq(webhookIntegrations.id, input.id), eq(webhookIntegrations.ownerId, ctx.user.id)));
    return { success: true } as const;
  }),
  remove: adminProcedure.input(z.object({ id: z.string().length(32) })).mutation(async ({ ctx, input }) => {
    const db = requireDb(await getDb());
    const [row] = await db.select({ id: webhookIntegrations.id }).from(webhookIntegrations).where(and(eq(webhookIntegrations.id, input.id), eq(webhookIntegrations.ownerId, ctx.user.id))).limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Intégration introuvable." });
    await db.delete(webhookRuns).where(and(eq(webhookRuns.integrationId, input.id), eq(webhookRuns.ownerId, ctx.user.id)));
    await db.delete(webhookIntegrations).where(and(eq(webhookIntegrations.id, input.id), eq(webhookIntegrations.ownerId, ctx.user.id)));
    return { success: true } as const;
  }),
  test: adminProcedure.input(z.object({ id: z.string().length(32) })).mutation(async ({ ctx, input }) => {
    const db = requireDb(await getDb());
    const [row] = await db.select().from(webhookIntegrations).where(and(eq(webhookIntegrations.id, input.id), eq(webhookIntegrations.ownerId, ctx.user.id))).limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Intégration introuvable." });
    if (!row.enabled) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Activez l’intégration avant de lancer le test." });
    const started = Date.now();
    let status: number | null = null;
    let errorCode: string | null = null;
    try {
      const endpoint = validateWebhookEndpoint(decryptWebhookValue(row.endpointCiphertext));
      const token = row.bearerTokenCiphertext ? decryptWebhookValue(row.bearerTokenCiphertext) : "";
      ({ status } = await sendTestPost(endpoint, row.authMode, row.authHeaderName, token));
    } catch (error) {
      errorCode = safeErrorCode(error);
    }
    const durationMs = Math.max(0, Math.min(2_147_483_647, Date.now() - started));
    const outcome = status !== null && status >= 200 && status < 300 ? "success" : "failure";
    const now = new Date();
    const id = randomUUID().replaceAll("-", "");
    await db.update(webhookIntegrations).set({ lastTestAt: now, lastTestHttpStatus: status, lastTestErrorCode: errorCode, lastTestDurationMs: durationMs }).where(and(eq(webhookIntegrations.id, row.id), eq(webhookIntegrations.ownerId, ctx.user.id)));
    await db.insert(webhookRuns).values({ id, integrationId: row.id, ownerId: ctx.user.id, outcome, httpStatus: status, errorCode, durationMs, createdAt: now });
    // Intentionally log only opaque IDs and outcome metadata; never log endpoint, token, headers, or response body.
    console.info("[Integrations] webhook test", JSON.stringify({ runId: id, integrationId: row.id, outcome, httpStatus: status, errorCode, durationMs }));
    return { success: outcome === "success", httpStatus: status, errorCode, durationMs };
  }),
  runs: adminProcedure.input(z.object({ id: z.string().length(32) })).query(async ({ ctx, input }) => {
    const db = requireDb(await getDb());
    const [owned] = await db.select({ id: webhookIntegrations.id }).from(webhookIntegrations).where(and(eq(webhookIntegrations.id, input.id), eq(webhookIntegrations.ownerId, ctx.user.id))).limit(1);
    if (!owned) throw new TRPCError({ code: "NOT_FOUND", message: "Intégration introuvable." });
    return db.select({ id: webhookRuns.id, outcome: webhookRuns.outcome, httpStatus: webhookRuns.httpStatus, errorCode: webhookRuns.errorCode, durationMs: webhookRuns.durationMs, createdAt: webhookRuns.createdAt }).from(webhookRuns).where(and(eq(webhookRuns.integrationId, input.id), eq(webhookRuns.ownerId, ctx.user.id))).orderBy(desc(webhookRuns.createdAt)).limit(50);
  }),
});
