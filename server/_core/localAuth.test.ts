import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import dotenv from "dotenv";
import type { Request, Response } from "express";
import { COOKIE_NAME } from "@shared/const";

const mocks = vi.hoisted(() => ({ user: null as any }));
vi.mock("../db", () => ({
  createUserIfAbsent: async (input: any) => {
    if (!mocks.user) {
      mocks.user = {
        id: 1,
        openId: input.openId,
        name: input.name,
        email: null,
        loginMethod: input.loginMethod,
        role: input.role,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: input.lastSignedIn,
      };
    }
    return { inserted: !mocks.user };
  },
  getUserByOpenId: async () => mocks.user,
}));

import {
  authenticateLocalAdmin,
  localAdminLogin,
  localAuthConfigured,
  hashAdminPassword,
  setupLocalAdmin,
  verifyAdminPassword,
} from "./localAuth";
import { applyLocalEnvFallback, getLocalAuthState } from "./localAuthConfig";

const SETUP_TOKEN = "lot1-test-bootstrap-token-0123456789abcdef";
const ADMIN_PASSWORD = "StrongPassphrase-2026!";
let testDirectory: string;
let envFilePath: string;

beforeEach(async () => {
  testDirectory = await mkdtemp(join(tmpdir(), "ecart-lot1-auth-"));
  envFilePath = join(testDirectory, ".env.local");
  mocks.user = null;
  vi.stubEnv("ECART_ADMIN_USERNAME", "");
  vi.stubEnv("ECART_ADMIN_PASSWORD_HASH", "");
  vi.stubEnv("ECART_SESSION_SECRET", "");
  vi.stubEnv("ECART_ADMIN_SETUP_CONSUMED", "");
  vi.stubEnv("ECART_ADMIN_SETUP_TOKEN", SETUP_TOKEN);
  vi.stubEnv("MANUS_JWT_SECRET", "");
  vi.stubEnv("NODE_ENV", "test");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(testDirectory, { recursive: true, force: true });
});

describe("local admin setup hardening", () => {
  it("does not initialize without a long server-side setup token or with a wrong token", async () => {
    vi.stubEnv("ECART_ADMIN_SETUP_TOKEN", "short");
    const missingToken = await setupLocalAdmin("owner", ADMIN_PASSWORD, "short", envFilePath);
    expect(missingToken).toEqual({ created: false, reason: "setup_token_not_configured" });

    vi.stubEnv("ECART_ADMIN_SETUP_TOKEN", SETUP_TOKEN);
    const invalidToken = await setupLocalAdmin("owner", ADMIN_PASSWORD, "wrong-token", envFilePath);
    expect(invalidToken).toEqual({ created: false, reason: "setup_token_invalid" });
    await expect(readFile(envFilePath, "utf8")).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("refuses to overwrite a partial admin configuration", async () => {
    vi.stubEnv("ECART_ADMIN_USERNAME", "existing-owner");
    expect(localAuthConfigured()).toBe(false);
    const result = await setupLocalAdmin("new-owner", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath);

    expect(result).toEqual({ created: false, reason: "configuration_incomplete" });
    await expect(readFile(envFilePath, "utf8")).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("loads a complete config written by another process instead of reopening setup", async () => {
    const passwordHash = await hashAdminPassword(ADMIN_PASSWORD);
    await writeFile(envFilePath, [
      'ECART_ADMIN_USERNAME="existing-owner"',
      `ECART_ADMIN_PASSWORD_HASH=${JSON.stringify(passwordHash)}`,
      'ECART_SESSION_SECRET="persisted-session-secret-for-test"',
      "",
    ].join("\n"), { mode: 0o600 });

    const result = await setupLocalAdmin("new-owner", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath);
    expect(result).toEqual({ created: false, reason: "already_configured" });
    expect(localAuthConfigured()).toBe(true);
    expect(process.env.ECART_ADMIN_USERNAME).toBe("existing-owner");
  });

  it("persists only a password hash and private session secret, then restores auth from .env.local", async () => {
    const result = await setupLocalAdmin("owner", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath);
    expect(result).toEqual({ created: true });
    expect(localAuthConfigured()).toBe(true);

    const contents = await readFile(envFilePath, "utf8");
    const parsed = dotenv.parse(contents);
    expect(contents).not.toContain(ADMIN_PASSWORD);
    expect(parsed.ECART_ADMIN_USERNAME).toBe("owner");
    expect(parsed.ECART_ADMIN_PASSWORD_HASH).toMatch(/^scrypt\$/);
    expect(await verifyAdminPassword(ADMIN_PASSWORD, parsed.ECART_ADMIN_PASSWORD_HASH)).toBe(true);
    expect(parsed.ECART_SESSION_SECRET).toBeTruthy();
    expect(parsed.ECART_ADMIN_SETUP_CONSUMED).toBe("true");
    expect((await stat(envFilePath)).mode & 0o777).toBe(0o600);

    const restartedEnvironment: Record<string, string | undefined> = {
      ECART_ADMIN_USERNAME: "",
      ECART_ADMIN_PASSWORD_HASH: "",
      ECART_SESSION_SECRET: "",
      ECART_ADMIN_SETUP_CONSUMED: "",
    };
    applyLocalEnvFallback(restartedEnvironment, parsed);
    expect(getLocalAuthState(restartedEnvironment)).toBe("configured");
    expect(restartedEnvironment.ECART_ADMIN_SETUP_CONSUMED).toBe("true");

    const secondSetup = await setupLocalAdmin("another-owner", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath);
    expect(secondSetup).toEqual({ created: false, reason: "already_configured" });

    vi.stubEnv("ECART_ADMIN_USERNAME", "");
    vi.stubEnv("ECART_ADMIN_PASSWORD_HASH", "");
    vi.stubEnv("ECART_SESSION_SECRET", "");
    const reopenedSetup = await setupLocalAdmin("third-owner", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath);
    expect(reopenedSetup).toEqual({ created: false, reason: "setup_token_consumed" });
  });

  it("fills blank .env values from .env.local but preserves non-empty process values", () => {
    const environment: Record<string, string | undefined> = {
      ECART_ADMIN_USERNAME: "",
      KEEP_FROM_ENV: "process-value",
      UNSET_VALUE: undefined,
    };
    applyLocalEnvFallback(environment, {
      ECART_ADMIN_USERNAME: "owner",
      KEEP_FROM_ENV: "local-value",
      UNSET_VALUE: "from-local",
    });

    expect(environment).toEqual({
      ECART_ADMIN_USERNAME: "owner",
      KEEP_FROM_ENV: "process-value",
      UNSET_VALUE: "from-local",
    });
  });

  it("serializes concurrent first setup requests so only one configuration is created", async () => {
    const results = await Promise.all([
      setupLocalAdmin("owner-a", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath),
      setupLocalAdmin("owner-b", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath),
    ]);

    expect(results.filter(result => result.created)).toHaveLength(1);
    expect(results.filter(result => !result.created)).toHaveLength(1);
    const parsed = dotenv.parse(await readFile(envFilePath, "utf8"));
    expect(["owner-a", "owner-b"]).toContain(parsed.ECART_ADMIN_USERNAME);
    expect(await verifyAdminPassword(ADMIN_PASSWORD, parsed.ECART_ADMIN_PASSWORD_HASH)).toBe(true);
  });

  it("keeps the existing local login and admin session behavior after setup", async () => {
    await setupLocalAdmin("owner", ADMIN_PASSWORD, SETUP_TOKEN, envFilePath);
    const response = { cookie: vi.fn() } as unknown as Response;
    const request = { ip: "lot1-login-test", headers: {} } as Request;

    const login = await localAdminLogin(request, response, "owner", ADMIN_PASSWORD);
    expect(login.ok).toBe(true);
    expect(login.ok && login.user.role).toBe("admin");
    expect(response.cookie).toHaveBeenCalledWith(COOKIE_NAME, expect.any(String), expect.objectContaining({ httpOnly: true }));

    const token = (response.cookie as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1] as string;
    const authenticated = await authenticateLocalAdmin({ headers: { cookie: `${COOKIE_NAME}=${token}` } } as Request);
    expect(authenticated?.role).toBe("admin");
  });
});
