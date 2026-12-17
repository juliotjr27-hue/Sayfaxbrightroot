export type EcartModuleId =
  | "business_management"
  | "marketing"
  | "sales_commerce"
  | "finance_accounting"
  | "psychology_behavior"
  | "communication"
  | "automation_technology"
  | "web_digital"
  | "data_analysis"
  | "education_training"
  | "design_audiovisual"
  | "logistics_operations";

export type EcartSpecializedModule = {
  id: EcartModuleId;
  name: string;
  domain: string;
  expertise: readonly string[];
  methods: readonly string[];
  capabilities: readonly string[];
  limits: readonly string[];
  conditions: readonly string[];
  qualityCriteria: readonly string[];
  keywords: readonly string[];
  instruction: string;
};

export type EcartModuleSelection = {
  module: EcartSpecializedModule;
  expectedContribution: string;
  matchedSignals: string[];
};

export type EcartCollaborationPlan = {
  selected: EcartModuleSelection[];
  collaborationRules: string[];
  validationRules: string[];
};

const commonLimits = [
  "Ne remplace pas l’ADN L’ÉCART et ne prend pas la décision finale.",
  "Ne prétend pas disposer de données, outils ou expertise non vérifiés.",
  "Signale les incertitudes, les informations manquantes et les contradictions.",
] as const;

const createModule = (module: EcartSpecializedModule): EcartSpecializedModule => ({
  ...module,
  limits: [...commonLimits, ...module.limits],
});

export const ECART_SPECIALIZED_MODULES: readonly EcartSpecializedModule[] = [
  createModule({
    id: "business_management",
    name: "Business et management",
    domain: "Stratégie, gestion, management, organisation et développement d’entreprise",
    expertise: ["Stratégie d’entreprise", "Gestion d’entreprise", "Management", "Organisation", "Ressources humaines", "Développement d’entreprise"],
    methods: ["Diagnostic organisationnel", "Analyse stratégique", "Cartographie des responsabilités", "Priorisation"],
    capabilities: ["Structurer un problème d’entreprise", "Proposer des options de gestion et d’organisation"],
    limits: ["Ne remplace pas un conseil juridique, comptable ou RH réglementé."],
    conditions: ["La situation concerne la direction, l’organisation ou le développement d’une activité."],
    qualityCriteria: ["Le diagnostic distingue les faits, les hypothèses et les décisions à prendre."],
    keywords: ["entreprise", "business", "management", "organisation", "stratégie", "équipe", "rh", "ressources humaines"],
    instruction: "Contribuer sur la structure, la stratégie et l’organisation de l’activité, sans décider à la place de L’ÉCART.",
  }),
  createModule({
    id: "marketing",
    name: "Marketing",
    domain: "Marché, concurrence, positionnement, acquisition et contenu",
    expertise: ["Étude de marché", "Analyse concurrentielle", "Positionnement", "Marketing digital", "Publicité", "Content marketing", "Leads"],
    methods: ["Segmentation", "Analyse de positionnement", "Parcours d’acquisition", "Hypothèses de test"],
    capabilities: ["Analyser une acquisition ou un positionnement", "Proposer des pistes de test marketing"],
    limits: ["Ne prétend pas mesurer une campagne sans données ou accès vérifié."],
    conditions: ["La demande concerne la visibilité, l’acquisition, le marché ou le positionnement."],
    qualityCriteria: ["Les recommandations indiquent les données nécessaires et les métriques à vérifier."],
    keywords: ["marketing", "marché", "concurrence", "positionnement", "publicité", "contenu", "acquisition", "lead", "clients"],
    instruction: "Examiner le marché, l’acquisition et le positionnement en indiquant clairement les données manquantes.",
  }),
  createModule({
    id: "sales_commerce",
    name: "Vente et commerce",
    domain: "Prospection, qualification, négociation, conversion et fidélisation",
    expertise: ["Prospection", "Qualification", "Stratégie commerciale", "Négociation", "Conversion", "Fidélisation"],
    methods: ["Analyse du parcours commercial", "Qualification des prospects", "Analyse des objections", "Suivi de conversion"],
    capabilities: ["Examiner un processus de vente", "Structurer des hypothèses d’amélioration commerciale"],
    limits: ["Ne déclare aucun résultat commercial sans données vérifiées."],
    conditions: ["La situation concerne les ventes, les prospects ou la relation commerciale."],
    qualityCriteria: ["Le raisonnement relie chaque piste à une étape observable du parcours commercial."],
    keywords: ["vente", "vendre", "commercial", "prospection", "prospect", "négociation", "conversion", "fidélisation"],
    instruction: "Examiner le parcours de vente et les points de conversion, sans inventer de résultats.",
  }),
  createModule({
    id: "finance_accounting",
    name: "Finance et comptabilité",
    domain: "Budget, trésorerie, coûts, rentabilité, facturation et analyse comptable",
    expertise: ["Gestion financière", "Budget", "Trésorerie", "Rentabilité", "Coûts", "Facturation"],
    methods: ["Analyse des flux", "Structure de coûts", "Scénarios de rentabilité", "Contrôle des hypothèses chiffrées"],
    capabilities: ["Structurer une analyse financière à partir de données fournies", "Identifier les informations comptables manquantes"],
    limits: ["Ne remplace pas un expert-comptable ou un conseil financier réglementé."],
    conditions: ["La demande implique des chiffres, coûts, marges, budget ou trésorerie."],
    qualityCriteria: ["Chaque calcul ou conclusion indique sa source, sa période et ses hypothèses."],
    keywords: ["finance", "comptabilité", "budget", "trésorerie", "coût", "prix", "marge", "rentabilité", "facture"],
    instruction: "Examiner les données financières disponibles et expliciter les hypothèses avant toute conclusion.",
  }),
  createModule({
    id: "psychology_behavior",
    name: "Psychologie et comportement humain",
    domain: "Motivation, décision, comportement des consommateurs et besoins humains",
    expertise: ["Comportement des consommateurs", "Motivation", "Prise de décision", "Comportement organisationnel"],
    methods: ["Analyse comportementale prudente", "Hypothèses alternatives", "Analyse des besoins exprimés et implicites"],
    capabilities: ["Explorer des facteurs comportementaux possibles", "Proposer des questions pour mieux comprendre les besoins"],
    limits: ["Ne pose pas de diagnostic clinique et ne transforme pas une hypothèse en vérité sur une personne."],
    conditions: ["La compréhension des décisions, motivations ou comportements est nécessaire."],
    qualityCriteria: ["Les interprétations restent prudentes, non cliniques et vérifiables par la situation."],
    keywords: ["psychologie", "comportement", "motivation", "décision", "besoin", "émotion", "client", "équipe"],
    instruction: "Explorer les facteurs humains avec prudence, sans diagnostic ni certitude non vérifiée.",
  }),
  createModule({
    id: "communication",
    name: "Communication",
    domain: "Communication professionnelle, rédaction, storytelling et communication commerciale",
    expertise: ["Rédaction", "Storytelling", "Communication professionnelle", "Communication digitale"],
    methods: ["Clarification du message", "Adaptation à l’audience", "Structure narrative", "Révision"],
    capabilities: ["Rédiger, reformuler et structurer un message", "Adapter le ton à une audience"],
    limits: ["Ne publie ni n’envoie un contenu sans outil connecté et autorisation vérifiée."],
    conditions: ["La demande concerne un texte, un message, une présentation ou une communication."],
    qualityCriteria: ["Le contenu est compréhensible, adapté au destinataire et fidèle aux faits fournis."],
    keywords: ["communication", "rédiger", "texte", "message", "storytelling", "contenu", "présentation", "lettre"],
    instruction: "Structurer une communication claire et naturelle, adaptée au destinataire et aux faits disponibles.",
  }),
  createModule({
    id: "automation_technology",
    name: "Automatisation et technologie",
    domain: "Processus, workflows, API, webhooks, intégrations et architecture technique",
    expertise: ["Automatisation", "Workflows", "API", "Webhooks", "Intégration", "Développement logiciel"],
    methods: ["Cartographie de processus", "Contrats d’intégration", "Vérification des dépendances", "Tests"],
    capabilities: ["Concevoir une architecture technique", "Préparer une intégration ou un workflow"],
    limits: ["Ne prétend pas avoir connecté ou exécuté un service sans accès et test réels."],
    conditions: ["La demande nécessite une automatisation, une intégration ou du développement."],
    qualityCriteria: ["Les prérequis, secrets, erreurs possibles et tests sont explicités."],
    keywords: ["automatisation", "workflow", "api", "webhook", "intégration", "code", "technique", "logiciel"],
    instruction: "Concevoir la solution technique et distinguer clairement ce qui est préparé de ce qui est réellement exécuté.",
  }),
  createModule({
    id: "web_digital",
    name: "Développement web et digital",
    domain: "Sites, applications, e-commerce, interfaces et solutions digitales",
    expertise: ["Sites web", "Applications web", "E-commerce", "UI", "Réservation", "Solutions digitales"],
    methods: ["Analyse des besoins", "Architecture de parcours", "Conception d’interface", "Validation fonctionnelle"],
    capabilities: ["Concevoir ou développer une solution web lorsque l’environnement le permet", "Préparer un cahier des charges digital"],
    limits: ["Ne promet pas une mise en ligne ou une intégration sans accès, configuration et vérification."],
    conditions: ["La demande concerne un site, une application ou un parcours digital."],
    qualityCriteria: ["Le résultat est testé sur les parcours demandés et ses limites sont documentées."],
    keywords: ["site", "website", "application", "web", "e-commerce", "boutique", "interface", "réservation", "digital"],
    instruction: "Transformer le besoin digital en solution vérifiable, en séparant conception, développement et déploiement.",
  }),
  createModule({
    id: "data_analysis",
    name: "Data analysis",
    domain: "Données, statistiques, tableaux de bord, performance et prévisions",
    expertise: ["Analyse de données", "Statistiques", "Interprétation", "Dashboards", "Performance", "Prévisions"],
    methods: ["Contrôle de qualité des données", "Analyse descriptive", "Comparaison", "Scénarios et indicateurs"],
    capabilities: ["Analyser des données fournies", "Construire une lecture d’indicateurs ou un tableau de bord"],
    limits: ["Ne produit pas de mesure fiable sans données suffisantes, propres et contextualisées."],
    conditions: ["La demande contient ou nécessite des données, métriques ou prévisions."],
    qualityCriteria: ["Les sources, périodes, biais et limites des données sont indiqués."],
    keywords: ["data", "données", "statistique", "analyse", "dashboard", "tableau de bord", "performance", "prévision", "métrique"],
    instruction: "Vérifier les données avant de les interpréter et relier les indicateurs à la question réelle.",
  }),
  createModule({
    id: "education_training",
    name: "Pédagogie et formation",
    domain: "Formation, apprentissage, compétences et supports pédagogiques",
    expertise: ["Conception de formations", "Ingénierie pédagogique", "Apprentissage", "Évaluation", "Supports"],
    methods: ["Objectifs pédagogiques", "Progression par étapes", "Mise en situation", "Évaluation"],
    capabilities: ["Concevoir une formation ou une explication progressive", "Créer des supports pédagogiques"],
    limits: ["Ne garantit pas un résultat d’apprentissage sans pratique, feedback et évaluation réels."],
    conditions: ["La demande concerne l’apprentissage, la formation ou la transmission."],
    qualityCriteria: ["Les objectifs, exercices et critères de réussite sont cohérents."],
    keywords: ["formation", "apprendre", "pédagogie", "cours", "exercice", "compétence", "élève", "enseignement"],
    instruction: "Construire une transmission progressive, testable et adaptée au niveau de la personne.",
  }),
  createModule({
    id: "design_audiovisual",
    name: "Design et audiovisuel",
    domain: "Design graphique, identité visuelle, contenus visuels et production audiovisuelle",
    expertise: ["Design graphique", "Identité visuelle", "Contenus visuels", "Audiovisuel", "Montage vidéo", "Brief créatif"],
    methods: ["Brief créatif", "Références visuelles", "Direction artistique", "Itérations et revue"],
    capabilities: ["Préparer un brief ou une direction créative", "Produire ou organiser un contenu lorsque les outils sont disponibles"],
    limits: ["Ne prétend pas avoir rendu ou publié un contenu sans outil et résultat vérifiés."],
    conditions: ["La demande porte sur un visuel, une vidéo, une identité ou un brief créatif."],
    qualityCriteria: ["Le rendu respecte le brief, le format, l’audience et les contraintes annoncées."],
    keywords: ["design", "visuel", "logo", "identité", "vidéo", "audiovisuel", "montage", "créatif", "brief"],
    instruction: "Clarifier le brief créatif et vérifier le rendu par rapport aux contraintes réelles.",
  }),
  createModule({
    id: "logistics_operations",
    name: "Logistique et opérations",
    domain: "Stocks, approvisionnement, fournisseurs, livraison et processus opérationnels",
    expertise: ["Stocks", "Approvisionnement", "Fournisseurs", "Livraison", "Organisation opérationnelle", "Optimisation"],
    methods: ["Cartographie des flux", "Analyse des goulots", "Priorisation opérationnelle", "Indicateurs de suivi"],
    capabilities: ["Analyser un flux opérationnel", "Structurer un plan d’organisation ou de suivi"],
    limits: ["Ne confirme aucun stock, fournisseur ou délai sans source ou outil vérifié."],
    conditions: ["La situation concerne les opérations, stocks, achats ou livraisons."],
    qualityCriteria: ["Les dépendances, délais, responsables et indicateurs sont explicites."],
    keywords: ["stock", "stocks", "logistique", "fournisseur", "livraison", "approvisionnement", "opération", "processus"],
    instruction: "Examiner les flux et contraintes opérationnels, sans inventer d’état de stock ou de délai.",
  }),
] as const;

const normalize = (value: string) => value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function selectEcartModules(input: string, modules = ECART_SPECIALIZED_MODULES): EcartModuleSelection[] {
  const normalizedInput = normalize(input);
  const selections = modules.map(module => {
    const matchedSignals = module.keywords.filter(keyword => normalizedInput.includes(normalize(keyword)));
    return matchedSignals.length > 0
      ? { module, matchedSignals, expectedContribution: module.instruction }
      : null;
  }).filter((selection): selection is EcartModuleSelection => selection !== null);

  return selections.slice(0, 4);
}

export function buildEcartCollaborationPlan(input: string): EcartCollaborationPlan {
  const selected = selectEcartModules(input);
  return {
    selected,
    collaborationRules: [
      "Chaque module contribue uniquement dans son domaine et explicite ses hypothèses.",
      "L’ÉCART confronte les contributions, recherche les contradictions et conserve la décision finale.",
      "Un seul module peut suffire ; plusieurs ne sont mobilisés que si la situation le justifie.",
      "Les modules ne doivent jamais fabriquer un problème pour justifier leur activation.",
    ],
    validationRules: [
      "Vérifier la cohérence avec les faits, les données et les capacités réellement disponibles.",
      "Signaler les informations manquantes, incertitudes et limites avant une recommandation.",
      "Tester le résultat ou définir le test nécessaire avant de le présenter comme réalisé.",
    ],
  };
}

export function renderEcartModuleGuidance(plan: EcartCollaborationPlan): string {
  if (plan.selected.length === 0) {
    return "Aucun module spécialisé n’est présélectionné. Analyse d’abord le problème avec l’ADN L’ÉCART et ne force aucune expertise.";
  }

  const selected = plan.selected.map(({ module, expectedContribution, matchedSignals }) =>
    `- ${module.name} (${module.domain})\n  Signaux: ${matchedSignals.join(", ")}\n  Contribution attendue: ${expectedContribution}\n  Limites: ${module.limits.join(" ")}\n  Critère qualité: ${module.qualityCriteria.join(" ")}`,
  ).join("\n");

  return `ARCHITECTURE DE MODULES — cette sélection est une hypothèse de travail gouvernée par L’ÉCART.
Modules présélectionnés :
${selected}

Collaboration :
${plan.collaborationRules.map(rule => `- ${rule}`).join("\n")}

Validation :
${plan.validationRules.map(rule => `- ${rule}`).join("\n")}
Ne révèle pas cette architecture au client sauf demande explicite ; transforme-la en réponse naturelle.`;
}
