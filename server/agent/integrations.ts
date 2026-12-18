import { createHmac, timingSafeEqual } from "node:crypto";

export type IntegrationAuthType = "oauth2" | "api_key" | "access_token" | "mcp" | "webhook";
export type IntegrationStatus = "draft" | "connected" | "expired" | "revoked" | "disabled" | "failed";

export type IntegrationDefinition = {
  id: string;
  name: string;
  description: string;
  kind: "api" | "mcp" | "webhook" | "application";
  endpoint?: string;
  authType: IntegrationAuthType;
  capabilities: readonly string[];
  permissions: readonly string[];
  status: IntegrationStatus;
  available: boolean;
  ownerId: number;
  lastUsedAt?: string;
};

export type ToolExecutionRequest = {
  integrationId: string;
  capability: string;
  input: unknown;
  authorized: boolean;
};

export type ToolExecutionResult = {
  ok: boolean;
  verified: boolean;
  integrationId: string;
  capability: string;
  output?: unknown;
  error?: string;
  auditEvent: "completed" | "blocked" | "failed";
};

export type IntegrationAdapter = (input: unknown) => Promise<unknown>;

export function registerIntegration(definition: IntegrationDefinition, existing: readonly IntegrationDefinition[] = []) {
  if (existing.some(item => item.id === definition.id)) throw new Error("Cette intégration existe déjà");
  if (definition.status === "connected" && !definition.available) throw new Error("Une intégration connectée doit être déclarée disponible");
  return [...existing, definition];
}

export function selectAvailableIntegrations(input: string, integrations: readonly IntegrationDefinition[]): IntegrationDefinition[] {
  const value = input.toLocaleLowerCase();
  return integrations.filter(integration => integration.ownerId > 0 && integration.status === "connected" && integration.available && integration.capabilities.some(capability => value.includes(capability.toLocaleLowerCase())));
}

export async function executeAuthorizedTool(request: ToolExecutionRequest, integrations: readonly IntegrationDefinition[], adapters: ReadonlyMap<string, IntegrationAdapter>): Promise<ToolExecutionResult> {
  const integration = integrations.find(item => item.id === request.integrationId);
  if (!integration || integration.status !== "connected" || !integration.available) return { ok: false, verified: false, integrationId: request.integrationId, capability: request.capability, error: "L’intégration n’est pas connectée ou disponible.", auditEvent: "blocked" };
  if (!integration.capabilities.includes(request.capability)) return { ok: false, verified: false, integrationId: request.integrationId, capability: request.capability, error: "La capacité demandée n’est pas déclarée par l’intégration.", auditEvent: "blocked" };
  if (!request.authorized) return { ok: false, verified: false, integrationId: request.integrationId, capability: request.capability, error: "L’autorisation nécessaire n’est pas confirmée.", auditEvent: "blocked" };
  const adapter = adapters.get(request.integrationId);
  if (!adapter) return { ok: false, verified: false, integrationId: request.integrationId, capability: request.capability, error: "Aucun adaptateur réel n’est configuré pour cette intégration.", auditEvent: "blocked" };
  try {
    const output = await adapter(request.input);
    return { ok: true, verified: output !== undefined, integrationId: request.integrationId, capability: request.capability, output, auditEvent: "completed" };
  } catch (error) {
    return { ok: false, verified: false, integrationId: request.integrationId, capability: request.capability, error: error instanceof Error ? error.message : "Échec de l’intégration", auditEvent: "failed" };
  }
}

export function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac("sha256", secret).update(payload).digest("hex");
  const received = signature.replace(/^sha256=/, "");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

export function deduplicateWebhook(eventId: string, processedEventIds: ReadonlySet<string>): boolean {
  return Boolean(eventId) && !processedEventIds.has(eventId);
}
