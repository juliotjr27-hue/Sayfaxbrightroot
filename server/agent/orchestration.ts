import type { EcartModuleSelection } from "./modules";

export type EcartModelStrategy = "shared_model" | "specialized_model";

export type EcartModelProfile = {
  provider: string;
  model: string;
  strategy: EcartModelStrategy;
  reason: string;
  maxTokens?: number;
};

export type EcartKnowledgeSource = {
  id: string;
  title: string;
  type: "document" | "book" | "professional_resource" | "technical_documentation" | "study" | "authorized_data" | "external_resource";
  reference: string;
  reliability: "unverified" | "partially_verified" | "verified";
  updatedAt?: string;
};

export type EcartExternalTool = {
  id: string;
  name: string;
  kind: "search" | "marketing" | "data" | "crm" | "automation" | "api" | "professional_app";
  connected: boolean;
  capabilities: readonly string[];
  limitations: readonly string[];
};

export type EcartModuleContext = {
  situation: string;
  identifiedProblem?: string;
  availableInformation: readonly string[];
  verifiedFacts: readonly string[];
  hypotheses: readonly string[];
  objectives: readonly string[];
  questions: readonly string[];
  expectedResult: string;
};

export type EcartModuleRequest = {
  selection: EcartModuleSelection;
  context: EcartModuleContext;
  model: EcartModelProfile;
  knowledge: readonly EcartKnowledgeSource[];
  tools: readonly EcartExternalTool[];
};

export type EcartModuleContribution = {
  moduleId: string;
  analysis: string;
  conclusions: readonly string[];
  recommendations: readonly string[];
  supportingElements: readonly string[];
  uncertainties: readonly string[];
  limits: readonly string[];
  missingInformation: readonly string[];
  verified: boolean;
};

export type EcartValidationResult = {
  accepted: boolean;
  reasons: string[];
  contribution: EcartModuleContribution;
};

export function buildModuleContext(input: string, options: Partial<EcartModuleContext> = {}): EcartModuleContext {
  return {
    situation: options.situation || input,
    identifiedProblem: options.identifiedProblem,
    availableInformation: options.availableInformation || [input],
    verifiedFacts: options.verifiedFacts || [],
    hypotheses: options.hypotheses || [],
    objectives: options.objectives || [],
    questions: options.questions || ["Quelle contribution spécialisée est réellement nécessaire ici ?"],
    expectedResult: options.expectedResult || "Une contribution spécialisée limitée, vérifiable et utile à la synthèse de L’ÉCART.",
  };
}

export function selectModelProfile(): EcartModelProfile {
  return {
    provider: "project-llm-gateway",
    model: "platform-default",
    strategy: "shared_model",
    reason: "Commencer avec un modèle partagé réduit les coûts et permet de valider l’orchestration avant d’ajouter un modèle spécialisé.",
    maxTokens: 1200,
  };
}

export function prepareModuleRequests(
  selections: readonly EcartModuleSelection[],
  context: EcartModuleContext,
  knowledge: readonly EcartKnowledgeSource[] = [],
  tools: readonly EcartExternalTool[] = [],
): EcartModuleRequest[] {
  const model = selectModelProfile();
  return selections.map(selection => ({ selection, context, model, knowledge, tools }));
}

export function renderModuleRequest(request: EcartModuleRequest): string {
  const { module, expectedContribution } = request.selection;
  return `MISSION MODULE — ${module.name}\nDomaine: ${module.domain}\nContribution attendue: ${expectedContribution}\n\nContexte de la demande: ${request.context.situation}\nProblème identifié: ${request.context.identifiedProblem || "À déterminer avec prudence"}\nInformations disponibles: ${request.context.availableInformation.join(" | ")}\nFaits vérifiés: ${request.context.verifiedFacts.join(" | ") || "Aucun fait vérifié transmis"}\nHypothèses: ${request.context.hypotheses.join(" | ") || "Aucune hypothèse transmise"}\nObjectifs: ${request.context.objectives.join(" | ") || "À préciser"}\nQuestions: ${request.context.questions.join(" | ")}\nRésultat attendu: ${request.context.expectedResult}\n\nMéthodes autorisées: ${module.methods.join(", ")}\nConnaissances référencées: ${request.knowledge.map(source => `${source.title} [${source.reliability}]`).join(", ") || "Aucune base spécialisée connectée"}\nOutils externes: ${request.tools.map(tool => `${tool.name} (${tool.connected ? "connecté" : "non connecté"})`).join(", ") || "Aucun outil externe connecté"}\n\nRetour obligatoire: analyse, conclusions, recommandations, éléments de soutien, incertitudes, limites et informations manquantes. N’invente aucune donnée et ne prends pas la décision finale.`;
}

export function validateModuleContribution(contribution: EcartModuleContribution): EcartValidationResult {
  const reasons: string[] = [];
  if (!contribution.analysis.trim()) reasons.push("L’analyse est vide.");
  if (contribution.verified && contribution.supportingElements.length === 0) reasons.push("Une contribution déclarée vérifiée doit fournir des éléments de soutien.");
  if (contribution.uncertainties.length === 0) reasons.push("Les incertitudes doivent être explicites, même lorsqu’elles sont limitées.");
  if (contribution.limits.length === 0) reasons.push("Les limites du module doivent être conservées.");
  return { accepted: reasons.length === 0, reasons, contribution };
}

export function buildSynthesisPrompt(contributions: readonly EcartModuleContribution[]): string {
  return `SYNTHÈSE L’ÉCART — examine les contributions spécialisées ci-dessous. Confronte les contradictions, distingue les éléments soutenus des hypothèses, indique les informations manquantes et conserve la décision finale. N’utilise une contribution que si ses limites et sa cohérence sont acceptables.\n\n${contributions.map(contribution => `Module ${contribution.moduleId}:\nAnalyse: ${contribution.analysis}\nConclusions: ${contribution.conclusions.join(" | ")}\nRecommandations: ${contribution.recommendations.join(" | ")}\nSoutien: ${contribution.supportingElements.join(" | ")}\nIncertitudes: ${contribution.uncertainties.join(" | ")}\nLimites: ${contribution.limits.join(" | ")}\nInformations manquantes: ${contribution.missingInformation.join(" | ")}`).join("\n\n")}`;
}
