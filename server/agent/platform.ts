export type PlatformWorkStatus = "requested" | "prepared" | "executing" | "result_received" | "verified" | "delivered" | "blocked" | "failed";

export type PlatformWorkItem = {
  clientId: string;
  projectId: string;
  taskId: string;
  status: PlatformWorkStatus;
  actionRequested: string;
  result?: string;
  verification?: string;
  idempotencyKey: string;
};

export type PlatformAuditFinding = {
  area: string;
  state: "operational" | "partial" | "absent" | "risk";
  finding: string;
  nextAction: string;
};

export function assertOwnership(item: { ownerId: number }, ownerId: number): void {
  if (item.ownerId !== ownerId) throw new Error("Accès refusé à une ressource privée");
}

export function canAdvanceWorkStatus(current: PlatformWorkStatus, next: PlatformWorkStatus): boolean {
  const transitions: Record<PlatformWorkStatus, PlatformWorkStatus[]> = {
    requested: ["prepared", "blocked"],
    prepared: ["executing", "blocked"],
    executing: ["result_received", "failed", "blocked"],
    result_received: ["verified", "failed"],
    verified: ["delivered", "failed"],
    delivered: [],
    blocked: ["prepared", "failed"],
    failed: ["prepared"],
  };
  return transitions[current].includes(next);
}

export function createIdempotencyKey(ownerId: number, taskId: string, operation: string): string {
  return `${ownerId}:${taskId}:${operation}`;
}

export function shouldRetryOperation(status: PlatformWorkStatus, retryable: boolean, alreadyExecuted: boolean): boolean {
  return status === "failed" && retryable && !alreadyExecuted;
}

export function buildGlobalAuditFindings(): PlatformAuditFinding[] {
  return [
    { area: "ADN et Agent Core", state: "operational", finding: "Gouvernance centrale injectée dans les appels LLM.", nextAction: "Conserver l’ADN comme autorité unique." },
    { area: "Conversations et mémoire", state: "partial", finding: "Conversations et mémoires persistées côté admin ; la segmentation client/projet est en cours de consolidation.", nextAction: "Migrer les données vers les nouvelles entités client/projet avec consentement." },
    { area: "Clients externes", state: "partial", finding: "Le modèle de client externe et d’identité de canal est défini, mais les passerelles Messenger/WhatsApp ne sont pas connectées.", nextAction: "Configurer un canal réel et tester l’identité de bout en bout." },
    { area: "Tâches et opérations", state: "partial", finding: "Le modèle persistant client/projet/tâche/événement est défini ; le worker de reprise et les procédures de suivi doivent encore être branchés.", nextAction: "Ajouter les mutations de tâches et le traitement idempotent persistant." },
    { area: "Intégrations externes", state: "partial", finding: "Les contrats et garde-fous existent, sans fournisseur externe opérationnel.", nextAction: "Ajouter uniquement les connecteurs nécessaires avec secrets sécurisés." },
    { area: "Tarification et devis", state: "operational", finding: "Calcul, règles, références et persistence des devis sont présents.", nextAction: "Configurer les règles BRIGHTROOT et les sources de marché réelles." },
    { area: "Sécurité et sauvegarde", state: "partial", finding: "Isolation serveur et contrôles d’autorisation présents ; sauvegarde/restauration et chiffrement des secrets restent à configurer.", nextAction: "Valider la stratégie de backup et le gestionnaire de secrets en production." },
  ];
}
