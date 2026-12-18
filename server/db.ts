import { and, desc, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { InsertUser, users, conversations, messages, memories, missions, pricingRules, marketResearch, quotes, quoteEvents } from "../drizzle/schema";
import { ENV } from './_core/env';

const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);
function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}
function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}
function createDb(uri: string) {
  const pool = mysql.createPool({ uri, connectionLimit: 10, maxIdle: 5, idleTimeout: IDLE_TIMEOUT_MS });
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try { return await run(...args); }
      catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }
  return drizzle(pool);
}
let _db: ReturnType<typeof createDb> | null = null;
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try { _db = createDb(process.env.DATABASE_URL); }
    catch (error) { console.warn("[Database] Failed to connect:", error); _db = null; }
  }
  return _db;
}
function isDuplicateEntryError(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (candidate.code === "ER_DUP_ENTRY" || candidate.errno === 1062) return true;
    current = candidate.cause;
  }
  return false;
}
function safeDbErrorCode(error: unknown): string {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (typeof candidate.code === "string" && /^[A-Z0-9_]{1,40}$/.test(candidate.code)) return candidate.code;
    if (typeof candidate.errno === "number" && Number.isInteger(candidate.errno)) return `ERRNO_${candidate.errno}`;
    current = candidate.cause;
  }
  return "UNKNOWN";
}
function buildUserWrite(user: InsertUser): { values: InsertUser; updateSet: Record<string, unknown> } {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod", "teamRole"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) { const value = user[field] ?? null; values[field] = value; updateSet[field] = value; }
  }
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  return { values, updateSet };
}
export async function upsertUser(user: InsertUser): Promise<void> {
  const { values, updateSet } = buildUserWrite(user);
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  try { await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet }); }
  catch (error) { console.error(`[Database] Failed to upsert user (${safeDbErrorCode(error)})`); throw error; }
}
export async function createUserIfAbsent(user: InsertUser): Promise<{ inserted: boolean }> {
  const { values } = buildUserWrite(user);
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  try { await db.insert(users).values(values); return { inserted: true }; }
  catch (error) {
    if (isDuplicateEntryError(error)) return { inserted: false };
    console.error(`[Database] Failed to create user (${safeDbErrorCode(error)})`);
    throw error;
  }
}
export async function getUserByOpenId(openId: string) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}
export async function updateUserTeamRole(openId: string, expectedRole: string | null, teamRole: string | null, lastSignedIn: Date) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const result = await db.update(users).set({ teamRole, lastSignedIn }).where(and(eq(users.openId, openId), expectedRole === null ? isNull(users.teamRole) : eq(users.teamRole, expectedRole)));
  const header = Array.isArray(result) ? result[0] : result;
  return { updated: Number((header as { affectedRows?: unknown }).affectedRows ?? 0) === 1 };
}

export async function listConversations(ownerId: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(conversations).where(eq(conversations.ownerId, ownerId)).orderBy(desc(conversations.lastMessageAt));
}
export async function getConversation(ownerId: number, id: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const result = await db.select().from(conversations).where(and(eq(conversations.ownerId, ownerId), eq(conversations.id, id))).limit(1);
  return result[0];
}
export async function listMessages(ownerId: number, conversationId: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(messages).where(and(eq(messages.ownerId, ownerId), eq(messages.conversationId, conversationId))).orderBy(messages.createdAt);
}
export async function listMemories(ownerId: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(memories).where(eq(memories.ownerId, ownerId)).orderBy(desc(memories.importance), desc(memories.updatedAt));
}
export async function listMissions(ownerId: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(missions).where(eq(missions.ownerId, ownerId)).orderBy(desc(missions.updatedAt));
}

export async function getPricingRules(ownerId: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return (await db.select().from(pricingRules).where(eq(pricingRules.ownerId, ownerId)).limit(1))[0];
}

export async function savePricingRules(values: typeof pricingRules.$inferInsert) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  await db.insert(pricingRules).values(values).onDuplicateKeyUpdate({ set: { ...values, updatedAt: new Date() } });
}

export async function listMarketResearch(ownerId: number, service?: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(marketResearch).where(service ? and(eq(marketResearch.ownerId, ownerId), eq(marketResearch.service, service)) : eq(marketResearch.ownerId, ownerId)).orderBy(desc(marketResearch.capturedAt));
}

export async function saveMarketResearch(values: typeof marketResearch.$inferInsert) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  await db.insert(marketResearch).values(values);
}

export async function saveQuote(values: typeof quotes.$inferInsert) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  await db.insert(quotes).values(values);
}

export async function listQuotes(ownerId: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(quotes).where(eq(quotes.ownerId, ownerId)).orderBy(desc(quotes.updatedAt));
}

export async function saveQuoteEvent(values: typeof quoteEvents.$inferInsert) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  await db.insert(quoteEvents).values(values);
}
