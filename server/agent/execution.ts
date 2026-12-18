export type EcartExecutionMode = "ecart_only" | "ecart_with_external_tools" | "ecart_with_tools_and_human" | "limitation";
export type EcartTaskKind = "internal" | "external_tool" | "human";
export type EcartTaskStatus = "pending" | "in_progress" | "waiting" | "completed" | "blocked";

export type EcartExecutionTask = {
  id: string;
  description: string;
  kind: EcartTaskKind;
  status: EcartTaskStatus;
  requiresAuthorization: boolean;
  verified: boolean;
  dependencies: string[];
  qualityCriteria: string[];
};

export type EcartExecutionPlan = {
  mode: EcartExecutionMode;
  reason: string;
  tasks: EcartExecutionTask[];
  humanInterventionRequired: boolean;
  authorizationRequired: boolean;
  verificationRequired: boolean;
};

export type EcartHumanBrief = {
  mission: string;
  profile: string;
  tasks: string[];
  instructions: string[];
  resources: string[];
  deadline?: string;
  qualityCriteria: string[];
  checksBeforeApproval: string[];
};

const normalized = (input: string) => input.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function buildExecutionPlan(input: string): EcartExecutionPlan {
  const value = normalized(input);
  const needsHuman = /(humain|equipe|équipe|specialiste|spécialiste|professionnel|sur site|presentiel|présentiel|montage professionnel|production audiovisuelle)/i.test(value);
  const needsExternalTool = /(api|crm|webhook|automatisation|automatiser|connecter|plateforme|recherche|prospect|fichier|site web|application|donnees|données|dashboard|publication)/i.test(value);
  const sensitive = /(payer|paiement|depense|dépense|acheter|abonnement|contrat|engagement financier|supprimer|effacer|envoyer officiellement)/i.test(value);

  const tasks: EcartExecutionTask[] = [
    {
      id: "understand",
      description: "Comprendre la demande et définir le résultat attendu.",
      kind: "internal",
      status: "pending",
      requiresAuthorization: false,
      verified: false,
      dependencies: [],
      qualityCriteria: ["Le résultat attendu est explicite."],
    },
  ];

  if (needsExternalTool) tasks.push({
    id: "external-tool",
    description: "Identifier et utiliser uniquement un outil externe réellement connecté et autorisé.",
    kind: "external_tool",
    status: "waiting",
    requiresAuthorization: sensitive,
    verified: false,
    dependencies: ["understand"],
    qualityCriteria: ["La connexion, l’autorisation et le résultat sont vérifiés."],
  });

  if (needsHuman) tasks.push({
    id: "human-intervention",
    description: "Préparer ou coordonner une intervention humaine lorsque la présence ou l’expertise pratique est indispensable.",
    kind: "human",
    status: "waiting",
    requiresAuthorization: true,
    verified: false,
    dependencies: ["understand"],
    qualityCriteria: ["Le mandat, l’avancement et le résultat sont confirmés par une source réelle."],
  });

  const mode: EcartExecutionMode = needsHuman && needsExternalTool
    ? "ecart_with_tools_and_human"
    : needsHuman
      ? "ecart_with_tools_and_human"
      : needsExternalTool
        ? "ecart_with_external_tools"
        : "ecart_only";

  return {
    mode,
    reason: mode === "ecart_only"
      ? "La demande peut d’abord être traitée par analyse, raisonnement, rédaction ou préparation interne."
      : needsHuman
        ? "La demande contient une étape qui nécessite une présence, une compétence pratique ou une coordination humaine ; elle ne doit pas être prétendue exécutée sans confirmation."
        : "La demande semble nécessiter un outil externe, mais sa connexion et son autorisation doivent être vérifiées avant toute exécution.",
    tasks,
    humanInterventionRequired: needsHuman,
    authorizationRequired: sensitive || needsHuman,
    verificationRequired: true,
  };
}

export function buildHumanBrief(input: string, plan: EcartExecutionPlan): EcartHumanBrief | null {
  if (!plan.humanInterventionRequired) return null;
  return {
    mission: input,
    profile: "Compétence pratique ou expertise humaine adaptée à la mission ; le profil exact reste à confirmer.",
    tasks: plan.tasks.filter(task => task.kind === "human").map(task => task.description),
    instructions: ["Ne pas dépasser le périmètre autorisé.", "Signaler les difficultés, retards et informations manquantes."],
    resources: ["Contexte validé par L’ÉCART", "Ressources nécessaires à confirmer avant démarrage"],
    qualityCriteria: ["Résultat conforme à la demande", "Éléments vérifiables transmis", "Limites et écarts documentés"],
    checksBeforeApproval: ["Intervenant identifié", "Autorisation confirmée", "Résultat vérifié avant livraison"],
  };
}

export function renderExecutionGuidance(plan: EcartExecutionPlan): string {
  return `ARCHITECTURE D’EXÉCUTION — mode proposé: ${plan.mode}.\nRaison: ${plan.reason}\nTâches: ${plan.tasks.map(task => `${task.id}=${task.kind}/${task.status}; vérifiée=${task.verified}; autorisation=${task.requiresAuthorization}`).join(" | ")}\nRègles: L’ÉCART décompose, organise, suit, vérifie et coordonne. Ne déclare aucune tâche terminée sans preuve. Ne prétends pas avoir utilisé un outil, contacté un humain ou livré un résultat sans confirmation réelle. Les dépenses, engagements et actions sensibles nécessitent une autorisation appropriée.\nCommunication client: réponse courte et naturelle, dans la langue et le niveau de formalité du client. Comprends aussi les messages abrégés, les fautes légères, les mots manquants et les mélanges de langues sans humilier ni corriger automatiquement la personne.`;
}
