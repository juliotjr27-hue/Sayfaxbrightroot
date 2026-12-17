import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { webhookIntegrations, webhookRuns, users } from "../drizzle/schema";
import { getDb } from "./db";
import { integrationsRouter } from "./integrations";

const databaseSuite = process.env.RUN_WEBHOOK_DB_INTEGRATION === "1" ? describe : describe.skip;

databaseSuite("webhook persistence CRUD (isolated database only)", () => {
  const openId = `webhook-test-${randomUUID()}`;
  let ownerId: number;
  let createdId = "";
  let caller: ReturnType<typeof integrationsRouter.createCaller>;

  beforeAll(async () => {
    const db = await getDb();
    if (!db) throw new Error("Isolated test database is unavailable");
    const [inserted] = await db.insert(users).values({ openId, name: "Webhook integration test", role: "admin", loginMethod: "test", lastSignedIn: new Date() });
    ownerId = Number(inserted.insertId);
    caller = integrationsRouter.createCaller({ user: { id: ownerId, role: "admin" } } as never);
  });

  afterAll(async () => {
    const db = await getDb();
    if (!db) return;
    if (createdId) {
      await db.delete(webhookRuns).where(and(eq(webhookRuns.integrationId, createdId), eq(webhookRuns.ownerId, ownerId)));
      await db.delete(webhookIntegrations).where(and(eq(webhookIntegrations.id, createdId), eq(webhookIntegrations.ownerId, ownerId)));
    }
    if (ownerId) await db.delete(users).where(eq(users.id, ownerId));
  });

  it("creates, lists without secrets, updates, and deletes a persisted webhook", async () => {
    const db = await getDb();
    if (!db) throw new Error("Isolated test database is unavailable");
    await expect(caller.create({ name: "unsafe header", endpointUrl: "https://hooks.example.net", authMode: "api_key", authHeaderName: "Host", authSecret: "secret", enabled: true, approvalRequired: true })).rejects.toThrow();
    await expect(caller.create({ name: "missing credential", endpointUrl: "https://hooks.example.net", authMode: "bearer", authSecret: "", enabled: true, approvalRequired: true })).rejects.toThrow();
    const rawUrl = "https://hooks.example.net/workflow/private-path?key=do-not-return";
    const rawToken = "integration-only-api-key-secret";
    const created = await caller.create({ name: "n8n test", description: "isolated", endpointUrl: rawUrl, authMode: "api_key", authHeaderName: "x-api-key", authSecret: rawToken, enabled: true, approvalRequired: true });
    createdId = created.id;

    const [stored] = await db.select().from(webhookIntegrations).where(eq(webhookIntegrations.id, createdId)).limit(1);
    expect(stored).toBeTruthy();
    expect(stored.endpointCiphertext).not.toContain(rawUrl);
    expect(stored.endpointCiphertext).not.toContain("private-path");
    expect(stored.bearerTokenCiphertext).not.toContain(rawToken);

    const listed = await caller.list();
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0]).toMatchObject({ id: createdId, host: "hooks.example.net", tokenConfigured: true, enabled: true, approvalRequired: true, verified: false });
    const publicJson = JSON.stringify(listed);
    expect(publicJson).not.toContain(rawUrl);
    expect(publicJson).not.toContain(rawToken);
    expect(publicJson).not.toContain("private-path");

    await caller.update({ id: createdId, enabled: false, name: "paused" });
    expect((await caller.list()).items[0]).toMatchObject({ name: "paused", enabled: false, verified: false });
    await caller.update({ id: createdId, endpointUrl: "https://new-hooks.example.net/route", authSecret: "rotated-api-key-secret" });
    expect((await caller.list()).items[0]).toMatchObject({ host: "new-hooks.example.net", tokenConfigured: true, authMode: "api_key", authHeaderName: "x-api-key", verified: false, lastTestAt: null });

    await caller.remove({ id: createdId });
    const afterDelete = await db.select().from(webhookIntegrations).where(eq(webhookIntegrations.id, createdId)).limit(1);
    expect(afterDelete).toHaveLength(0);
    createdId = "";
  });
});
