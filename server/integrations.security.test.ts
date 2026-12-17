import { afterEach, describe, expect, it } from "vitest";
import { decryptWebhookValue, encryptWebhookValue } from "./_core/webhookCrypto";
import { integrationsRouter, validateWebhookEndpoint } from "./integrations";

const previousKey = process.env.AILECART_WEBHOOK_ENCRYPTION_KEY;
const previousAppId = process.env.MANUS_PROJECT_ID;

afterEach(() => {
  if (previousKey === undefined) delete process.env.AILECART_WEBHOOK_ENCRYPTION_KEY;
  else process.env.AILECART_WEBHOOK_ENCRYPTION_KEY = previousKey;
  if (previousAppId === undefined) delete process.env.MANUS_PROJECT_ID;
  else process.env.MANUS_PROJECT_ID = previousAppId;
});

describe("webhook encryption vault", () => {
  it("encrypts endpoint secrets and round-trips them without plaintext storage", () => {
    process.env.AILECART_WEBHOOK_ENCRYPTION_KEY = "integration-only-key-with-32-bytes-minimum";
    process.env.MANUS_PROJECT_ID = "isolated-test-project";
    const secret = "https://hooks.example.net/private/endpoint?token=private-token";
    const encrypted = encryptWebhookValue(secret);
    expect(encrypted).not.toContain("hooks.example");
    expect(encrypted).not.toContain("private-token");
    expect(decryptWebhookValue(encrypted)).toBe(secret);
  });

  it("fails closed when the protected master key is missing or too short", () => {
    process.env.AILECART_WEBHOOK_ENCRYPTION_KEY = "short";
    process.env.MANUS_PROJECT_ID = "isolated-test-project";
    expect(() => encryptWebhookValue("secret")).toThrow(/not configured/i);
  });

  it("rejects ciphertext tampering", () => {
    process.env.AILECART_WEBHOOK_ENCRYPTION_KEY = "integration-only-key-with-32-bytes-minimum";
    process.env.MANUS_PROJECT_ID = "isolated-test-project";
    const encrypted = encryptWebhookValue("bearer-token");
    const parts = encrypted.split(".");
    parts[3] = `${parts[3].slice(0, -2)}AA`;
    expect(() => decryptWebhookValue(parts.join("."))).toThrow();
  });
});

describe("webhook endpoint boundary", () => {
  it("accepts an HTTPS hostname but never returns credentials in the input contract", () => {
    const endpoint = validateWebhookEndpoint("https://hooks.example.net/workflows/abc?token=hidden");
    expect(endpoint.protocol).toBe("https:");
    expect(endpoint.hostname).toBe("hooks.example.net");
  });

  it.each([
    "http://hooks.example.net/webhook",
    "https://user:password@hooks.example.net/webhook",
    "https://hooks.example.net/webhook#fragment",
    "https://localhost/webhook",
    "https://service.local/webhook",
    "https://192.168.1.2/webhook",
    "https://127.0.0.1/webhook",
    "https://[::1]/webhook",
  ])("rejects unsafe or unsupported endpoint %s", endpoint => {
    expect(() => validateWebhookEndpoint(endpoint)).toThrow();
  });
});

describe("webhook router authorization", () => {
  const anonymous = integrationsRouter.createCaller({ user: null } as never);
  it("rejects anonymous list, create, update, delete, test and logs calls before database access", async () => {
    await expect(anonymous.list()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonymous.create({ name: "x", endpointUrl: "https://hooks.example.net", bearerToken: "", description: "", enabled: true, approvalRequired: true })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonymous.update({ id: "a".repeat(32), enabled: false })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonymous.remove({ id: "a".repeat(32) })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonymous.test({ id: "a".repeat(32) })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonymous.runs({ id: "a".repeat(32) })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
