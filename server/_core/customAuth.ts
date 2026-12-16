import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Request } from "express";
import { parse as parseCookieHeader } from "cookie";
import { jwtVerify, SignJWT } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";

export const CUSTOM_AUTH_COOKIE_NAME = "ailecart_admin_session";
export const CUSTOM_CSRF_COOKIE_NAME = "ailecart_csrf";
export const LOCAL_ADMIN_OPEN_ID = "ailecart-local-admin";
export const CUSTOM_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGINS = 5;
const loginAttempts = new Map<string, { failures: number; windowStartedAt: number; lockedUntil: number }>();

let cachedPasswordForSession: string | undefined;
let cachedSessionSigningKey: Promise<Buffer> | undefined;
let cachedPasswordForLogin: string | undefined;
let cachedExpectedPasswordHash: Promise<Buffer> | undefined;

function scryptKey(value: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(value, salt, 32, (error, derivedKey) => error ? reject(error) : resolve(derivedKey as Buffer));
  });
}

function safeTextEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function credentialSalt(): string {
  return `ai-lecart-admin:${ENV.appId || "project"}:v1`;
}

function normalizedUsername(value: string): string {
  return value.trim().toLocaleLowerCase("en-US");
}

function bucketFor(key: string) {
  const now = Date.now();
  if (loginAttempts.size > 1000) {
    for (const [entryKey, entry] of loginAttempts) {
      if (entry.lockedUntil <= now && now - entry.windowStartedAt > LOGIN_WINDOW_MS) loginAttempts.delete(entryKey);
    }
  }
  const bucket = loginAttempts.get(key);
  if (!bucket || now - bucket.windowStartedAt >= LOGIN_WINDOW_MS) {
    const fresh = { failures: 0, windowStartedAt: now, lockedUntil: 0 };
    loginAttempts.set(key, fresh);
    return fresh;
  }
  return bucket;
}

export async function verifyAdminCredentials(username: string, password: string, attemptKey: string): Promise<boolean> {
  const key = attemptKey || "unknown";
  const bucket = bucketFor(key);
  const now = Date.now();
  if (bucket.lockedUntil > now) return false;

  const configuredUsername = ENV.adminUsername.trim();
  const configuredPassword = ENV.adminPassword;
  let valid = false;
  if (configuredUsername && configuredPassword.length >= 12 && password.length <= 1024) {
    if (cachedPasswordForLogin !== configuredPassword) {
      cachedPasswordForLogin = configuredPassword;
      cachedExpectedPasswordHash = scryptKey(configuredPassword, `${credentialSalt()}:login`);
    }
    const [candidate, expected] = await Promise.all([
      scryptKey(password, `${credentialSalt()}:login`),
      cachedExpectedPasswordHash!,
    ]);
    const usernameMatches = safeTextEqual(normalizedUsername(username), normalizedUsername(configuredUsername));
    valid = usernameMatches && timingSafeEqual(candidate, expected);
  }
  if (valid) {
    loginAttempts.delete(key);
    return true;
  }

  bucket.failures += 1;
  if (bucket.failures >= MAX_FAILED_LOGINS) bucket.lockedUntil = now + LOGIN_LOCK_MS;
  loginAttempts.set(key, bucket);
  return false;
}

async function getSessionSigningKey(): Promise<Uint8Array> {
  const password = ENV.adminPassword;
  if (!password || password.length < 12 || !ENV.appId) throw new Error("Local admin auth is not configured");
  if (cachedPasswordForSession !== password) {
    cachedPasswordForSession = password;
    cachedSessionSigningKey = scryptKey(password, `${credentialSalt()}:session`);
  }
  return cachedSessionSigningKey!;
}

export function createCsrfToken(): string {
  return randomBytes(32).toString("base64url");
}

export function requestHasCustomSession(req: Pick<Request, "headers">): boolean {
  return Boolean(parseCookieHeader(req.headers.cookie ?? "")[CUSTOM_AUTH_COOKIE_NAME]);
}

export function requestHasValidCsrf(req: Pick<Request, "headers">): boolean {
  const cookies = parseCookieHeader(req.headers.cookie ?? "");
  const cookieToken = cookies[CUSTOM_CSRF_COOKIE_NAME];
  const headerValue = req.headers["x-ailecart-csrf"];
  const headerToken = typeof headerValue === "string" ? headerValue : "";
  return Boolean(cookieToken && headerToken && safeTextEqual(cookieToken, headerToken));
}

export async function createAdminSession(username: string): Promise<string> {
  return new SignJWT({ name: username })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer("ai-lecart-local-auth")
    .setAudience(ENV.appId)
    .setSubject(LOCAL_ADMIN_OPEN_ID)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(await getSessionSigningKey());
}

export async function authenticateAdminRequest(req: Request): Promise<User | null> {
  const raw = parseCookieHeader(req.headers.cookie ?? "")[CUSTOM_AUTH_COOKIE_NAME];
  if (!raw) return null;
  try {
    const { payload } = await jwtVerify(raw, await getSessionSigningKey(), {
      algorithms: ["HS256"],
      issuer: "ai-lecart-local-auth",
      audience: ENV.appId,
    });
    if (payload.sub !== LOCAL_ADMIN_OPEN_ID || typeof payload.name !== "string") return null;
    const user = await db.getUserByOpenId(LOCAL_ADMIN_OPEN_ID);
    return user?.role === "admin" ? user : null;
  } catch {
    return null;
  }
}
