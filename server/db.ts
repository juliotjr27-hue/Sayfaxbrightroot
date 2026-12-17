import { and, desc, eq, isNull, like, ne, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { InsertUser, users, conversations, messages, memories, missions, projects } from "../drizzle/schema";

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
export async function listProjects(ownerId: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(projects).where(eq(projects.ownerId, ownerId)).orderBy(desc(projects.updatedAt));
}
export async function getProject(ownerId: number, id: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const result = await db.select().from(projects).where(and(eq(projects.ownerId, ownerId), eq(projects.id, id))).limit(1);
  return result[0];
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
export async function listMemories(ownerId: number, projectId?: string | null) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const scope = projectId === undefined ? eq(memories.ownerId, ownerId)
    : projectId === null ? and(eq(memories.ownerId, ownerId), isNull(memories.projectId))
      : and(eq(memories.ownerId, ownerId), or(isNull(memories.projectId), eq(memories.projectId, projectId))!);
  return db.select().from(memories).where(scope).orderBy(desc(memories.importance), desc(memories.updatedAt));
}
export async function searchRelatedConversationMessages(ownerId: number, projectId: string, terms: string[], limit = 12, excludeConversationId?: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  if (terms.length === 0) return [];
  const termFilters = terms.slice(0, 5).map(term => like(messages.content, `%${term.replace(/[\\%_]/g, "\\$&")}%`));
  return db.select({ conversationId: conversations.id, title: conversations.title, role: messages.role, content: messages.content, createdAt: messages.createdAt })
    .from(messages)
    .innerJoin(conversations, and(eq(messages.conversationId, conversations.id), eq(messages.ownerId, conversations.ownerId)))
    .where(and(eq(conversations.ownerId, ownerId), eq(conversations.projectId, projectId), excludeConversationId ? ne(conversations.id, excludeConversationId) : undefined, or(...termFilters)!))
    .orderBy(desc(messages.createdAt)).limit(Math.min(Math.max(limit, 1), 20));
}
export async function listMissions(ownerId: number, projectId?: string | null) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const scope = projectId === undefined ? eq(missions.ownerId, ownerId)
    : projectId === null ? and(eq(missions.ownerId, ownerId), isNull(missions.projectId))
      : and(eq(missions.ownerId, ownerId), eq(missions.projectId, projectId));
  return db.select().from(missions).where(scope).orderBy(desc(missions.updatedAt));
}
