export type ContextConfidence = "clear" | "probable" | "ambiguous" | "unknown";

export type ContextCandidate = {
  id: string;
  kind: "client" | "conversation" | "project" | "memory";
  label: string;
  ownerId: number;
  projectId?: string;
  conversationId?: string;
  content?: string;
  confirmed: boolean;
  updatedAt?: string;
};

export type ContextResolution = {
  confidence: ContextConfidence;
  selected?: ContextCandidate;
  candidates: ContextCandidate[];
  reasons: string[];
  clarificationQuestion?: string;
};

export type MemoryRecord = ContextCandidate & {
  kind: "memory";
  memoryType: "permanent" | "project" | "conversation";
  sourceConversationId?: string;
  expiresAt?: string;
};

export function resolveContext(ownerId: number, candidates: readonly ContextCandidate[], requestedProjectId?: string, requestedConversationId?: string): ContextResolution {
  const owned = candidates.filter(candidate => candidate.ownerId === ownerId);
  const scoped = owned.filter(candidate => {
    if (requestedConversationId && candidate.conversationId && candidate.conversationId !== requestedConversationId) return false;
    if (requestedProjectId && candidate.projectId && candidate.projectId !== requestedProjectId) return false;
    return true;
  });
  const confirmed = scoped.filter(candidate => candidate.confirmed);
  if (confirmed.length === 1) return { confidence: "clear", selected: confirmed[0], candidates: confirmed, reasons: ["Une seule information confirmée correspond au propriétaire et au contexte demandé."] };
  if (confirmed.length > 1) return { confidence: "ambiguous", candidates: confirmed, reasons: ["Plusieurs contextes confirmés correspondent à la demande."], clarificationQuestion: "Tu parles de quel projet ou de quelle conversation exactement ?" };
  if (scoped.length === 1) return { confidence: "probable", selected: scoped[0], candidates: scoped, reasons: ["Une seule correspondance existe, mais elle n’est pas confirmée."] };
  if (scoped.length > 1) return { confidence: "ambiguous", candidates: scoped, reasons: ["Plusieurs correspondances non confirmées existent."], clarificationQuestion: "Peux-tu préciser le projet ou la conversation concernée ?" };
  return { confidence: "unknown", candidates: [], reasons: ["Aucune information fiable ne correspond au propriétaire et au contexte."] };
}

export function retrieveRelevantMemory(ownerId: number, memories: readonly MemoryRecord[], projectId?: string, conversationId?: string): MemoryRecord[] {
  return memories.filter(memory => {
    if (memory.ownerId !== ownerId) return false;
    if (memory.memoryType === "conversation") return memory.conversationId === conversationId;
    if (memory.memoryType === "project") return Boolean(projectId && memory.projectId === projectId);
    return true;
  }).filter(memory => memory.confirmed);
}

export function shouldSaveAsLongTermMemory(content: string, explicitRequest: boolean, confirmed: boolean): boolean {
  if (!content.trim() || !confirmed) return false;
  if (explicitRequest) return true;
  return /(mon entreprise|mon activité|je travaille|préférence|toujours|à retenir|pour les prochaines fois)/i.test(content);
}
