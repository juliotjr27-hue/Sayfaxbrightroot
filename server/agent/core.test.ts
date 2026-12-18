import { describe, expect, it } from "vitest";
import { ECART_GOVERNANCE, ECART_OFFICIAL_TOOLS } from "./core";
import { buildEcartCollaborationPlan, ECART_SPECIALIZED_MODULES, renderEcartModuleGuidance, selectEcartModules } from "./modules";
import { buildModuleContext, buildSynthesisPrompt, prepareModuleRequests, renderModuleRequest, selectModelProfile, validateModuleContribution } from "./orchestration";
import { buildExecutionPlan, buildHumanBrief, renderExecutionGuidance } from "./execution";
import { calculateQuote, canTransmitQuote, DEFAULT_PRICING_RULES, prepareQuote } from "./pricing";
import { ECART_BUSINESS_DOMAINS, ECART_INTERVENTION_MODES, ECART_OPEN_DOMAINS, ECART_SCOPE_GUIDANCE } from "./scope";

describe("ADN L’ÉCART governance", () => {
  it("contains the identity, foundations and central logic", () => {
    expect(ECART_GOVERNANCE).toContain("système de raisonnement, de compréhension, d’investigation, de décision et d’action");
    expect(ECART_GOVERNANCE).toContain("Construire le regard-pensée");
    expect(ECART_GOVERNANCE).toContain("Comprendre les systèmes");
    expect(ECART_GOVERNANCE).toContain("Transmettre");
    expect(ECART_GOVERNANCE).toContain("la réalité détermine le problème");
    expect(ECART_GOVERNANCE).toContain("le besoin détermine les outils L’ÉCART");
  });

  it("contains the full official tool set without forcing all tools", () => {
    expect(ECART_OFFICIAL_TOOLS).toContain("Observation");
    expect(ECART_OFFICIAL_TOOLS).toContain("Causal Reasoning");
    expect(ECART_OFFICIAL_TOOLS).toContain("Construction de méthode pédagogique");
    expect(ECART_GOVERNANCE).toContain("Ne force jamais tous les outils");
    expect(ECART_GOVERNANCE).toContain("n’invente pas de nouveaux noms");
  });

  it("contains the complete operating process and intervention domains", () => {
    expect(ECART_GOVERNANCE).toContain("Comprendre la situation");
    expect(ECART_GOVERNANCE).toContain("Tester et vérifier");
    expect(ECART_GOVERNANCE).toContain("Suivre et réviser");
    expect(ECART_GOVERNANCE).toContain("RÉSOUDRE, DÉCIDER et CONSTRUIRE");
  });

  it("protects truthfulness and adapts to the user language", () => {
    expect(ECART_GOVERNANCE).toContain("ne fabrique ni information ni résultat");
    expect(ECART_GOVERNANCE).toContain("réponds dans la langue principale utilisée par la personne");
    expect(ECART_GOVERNANCE).toContain("Ne force ni le français ni le malgache");
  });

  it("keeps internal reasoning invisible in client-facing conversation", () => {
    expect(ECART_GOVERNANCE).toContain("COMMUNICATION CLIENT");
    expect(ECART_GOVERNANCE).toContain("Ne réponds pas avec des rubriques mécaniques");
    expect(ECART_GOVERNANCE).toContain("Ne révèle pas les outils internes");
    expect(ECART_GOVERNANCE).toContain("Ne dis jamais qu’une demande a été envoyée");
  });

  it("keeps the intervention scope open and capability claims verifiable", () => {
    expect(ECART_BUSINESS_DOMAINS).toContain("Marketing & Acquisition Clients");
    expect(ECART_BUSINESS_DOMAINS).toContain("Création de Sites Web & Solutions Digitales");
    expect(ECART_OPEN_DOMAINS).toContain("Pédagogie");
    expect(ECART_INTERVENTION_MODES).toEqual(["direct_execution", "external_tools", "human_coordination", "limitation"]);
    expect(ECART_SCOPE_GUIDANCE).toContain("Ne refuse pas automatiquement une demande");
    expect(ECART_SCOPE_GUIDANCE).toContain("Aucune capacité ne doit être déclarée disponible sans vérification");
  });

  it("provides an extensible specialized module registry with explicit boundaries", () => {
    expect(ECART_SPECIALIZED_MODULES.length).toBe(12);
    for (const module of ECART_SPECIALIZED_MODULES) {
      expect(module.domain).toBeTruthy();
      expect(module.expertise.length).toBeGreaterThan(0);
      expect(module.methods.length).toBeGreaterThan(0);
      expect(module.capabilities.length).toBeGreaterThan(0);
      expect(module.limits.join(" ")).toContain("ne prend pas la décision finale");
      expect(module.qualityCriteria.length).toBeGreaterThan(0);
    }
  });

  it("selects only modules signaled by the real request", () => {
    const selected = selectEcartModules("Mes ventes baissent et je veux analyser les données marketing et la marge");
    const ids = selected.map(selection => selection.module.id);
    expect(ids).toContain("sales_commerce");
    expect(ids).toContain("marketing");
    expect(ids).toContain("finance_accounting");
    expect(ids).toContain("data_analysis");
    expect(ids.length).toBeLessThanOrEqual(4);
  });

  it("keeps the collaboration governed by L’ÉCART and invisible by default", () => {
    const plan = buildEcartCollaborationPlan("Créer une automatisation API pour mon site");
    expect(plan.selected.map(selection => selection.module.id)).toContain("automation_technology");
    expect(plan.collaborationRules.join(" ")).toContain("conserve la décision finale");
    expect(renderEcartModuleGuidance(plan)).toContain("Ne révèle pas cette architecture au client");
  });

  it("does not force a module when the request has no specialized signal", () => {
    const plan = buildEcartCollaborationPlan("Aide-moi à comprendre ce qui se passe dans ma situation");
    expect(plan.selected).toHaveLength(0);
    expect(renderEcartModuleGuidance(plan)).toContain("ne force aucune expertise");
  });

  it("transmits the complete situation context to selected modules", () => {
    const plan = buildEcartCollaborationPlan("Mes ventes baissent et je veux analyser les données");
    const context = buildModuleContext("Mes ventes baissent", {
      identifiedProblem: "Baisse des ventes à comprendre",
      verifiedFacts: ["Les ventes ont baissé sur la période observée"],
      hypotheses: ["Le parcours de conversion comporte un frein"],
      objectives: ["Identifier les causes vérifiables"],
      questions: ["Où la conversion diminue-t-elle ?"],
      expectedResult: "Une contribution exploitable par la synthèse",
    });
    const requests = prepareModuleRequests(plan.selected, context, [{
      id: "source-1",
      title: "Rapport interne",
      type: "document",
      reference: "internal://report-1",
      reliability: "verified",
    }], [{
      id: "tool-1",
      name: "CRM",
      kind: "crm",
      connected: false,
      capabilities: ["lecture des données commerciales"],
      limitations: ["aucune connexion active"],
    }]);

    expect(requests.length).toBeGreaterThan(0);
    expect(requests[0].context.verifiedFacts).toContain("Les ventes ont baissé sur la période observée");
    expect(renderModuleRequest(requests[0])).toContain("CRM (non connecté)");
    expect(requests[0].model.strategy).toBe("shared_model");
  });

  it("starts economically with one shared model and allows future specialization", () => {
    const profile = selectModelProfile();
    expect(profile.strategy).toBe("shared_model");
    expect(profile.provider).toBe("project-llm-gateway");
    expect(profile.reason).toContain("coûts");
  });

  it("rejects unsupported module contributions and prepares a governed synthesis", () => {
    const invalid = validateModuleContribution({
      moduleId: "marketing",
      analysis: "",
      conclusions: [],
      recommendations: [],
      supportingElements: [],
      uncertainties: [],
      limits: [],
      missingInformation: [],
      verified: true,
    });
    expect(invalid.accepted).toBe(false);
    expect(invalid.reasons.length).toBeGreaterThanOrEqual(3);

    const valid = validateModuleContribution({
      moduleId: "marketing",
      analysis: "Le signal doit être vérifié avec les données de campagne.",
      conclusions: ["Une hypothèse d’acquisition mérite un test."],
      recommendations: ["Comparer les canaux sur la même période."],
      supportingElements: ["Données de campagne fournies par le client"],
      uncertainties: ["La période de comparaison n’est pas encore confirmée."],
      limits: ["Pas d’accès direct à la plateforme publicitaire."],
      missingInformation: ["Budget et conversions par canal"],
      verified: true,
    });
    expect(valid.accepted).toBe(true);
    expect(buildSynthesisPrompt([valid.contribution])).toContain("conserve la décision finale");
  });

  it("chooses direct execution for work that needs no external capability", () => {
    const plan = buildExecutionPlan("Aide-moi à rédiger une proposition commerciale claire");
    expect(plan.mode).toBe("ecart_only");
    expect(plan.humanInterventionRequired).toBe(false);
    expect(plan.verificationRequired).toBe(true);
  });

  it("requires a verified external tool instead of pretending an integration exists", () => {
    const plan = buildExecutionPlan("Connecte mon CRM à une API et automatise les données");
    expect(plan.mode).toBe("ecart_with_external_tools");
    expect(plan.tasks.some(task => task.kind === "external_tool" && task.status === "waiting")).toBe(true);
    expect(renderExecutionGuidance(plan)).toContain("Ne prétends pas avoir utilisé un outil");
  });

  it("prepares human coordination and authorization for sensitive or practical work", () => {
    const plan = buildExecutionPlan("Il faut un professionnel sur site pour installer et acheter le matériel");
    expect(plan.mode).toBe("ecart_with_tools_and_human");
    expect(plan.humanInterventionRequired).toBe(true);
    expect(plan.authorizationRequired).toBe(true);
    const brief = buildHumanBrief("Installer le matériel sur site", plan);
    expect(brief?.checksBeforeApproval.join(" ")).toContain("Autorisation confirmée");
  });

  it("keeps client communication short, natural and tolerant of abbreviated or imperfect writing", () => {
    expect(ECART_GOVERNANCE).toContain("courte et proportionnée à la demande");
    expect(ECART_GOVERNANCE).toContain("abréviations");
    expect(ECART_GOVERNANCE).toContain("fautes légères");
    expect(ECART_GOVERNANCE).toContain("plusieurs langues mélangées");
    expect(renderExecutionGuidance(buildExecutionPlan("aide moi vite stp"))).toContain("Comprends aussi les messages abrégés");
  });

  it("calculates a competitive launch quote without selling below cost and margin", () => {
    const quote = prepareQuote({
      description: "Créer une landing page",
      tasks: ["Conception", "Développement"],
      deliverables: ["Landing page publiée"],
      costs: [{ label: "Temps de travail", amount: 300, source: "internal" }],
      marketReferences: [{ sourceId: "market-1", provider: "Reference fiable", service: "Landing page", price: 600, currency: "EUR", capturedAt: "2026-12-18", reliability: "verified", comparable: true }],
      requiredInformationComplete: true,
      riskLevel: "low",
      autonomyAuthorized: true,
    });
    expect(quote.status).toBe("final");
    expect(quote.total).toBeGreaterThanOrEqual(360);
    expect(quote.marketMedian).toBe(600);
  });

  it("keeps incomplete or weakly sourced requests provisional or blocked", () => {
    const calculation = calculateQuote({
      description: "Mission à préciser",
      tasks: ["Analyse"],
      deliverables: ["Rapport"],
      costs: [{ label: "Coût", amount: 100, source: "internal" }],
      marketReferences: [],
      requiredInformationComplete: false,
      riskLevel: "medium",
      autonomyAuthorized: false,
    });
    expect(calculation.status).toBe("blocked");
    expect(calculation.blockingReasons.join(" ")).toContain("référence de marché");
  });

  it("never allows transmission without a verified channel", () => {
    const quote = prepareQuote({
      description: "Audit simple",
      tasks: ["Audit"],
      deliverables: ["Recommandations"],
      costs: [{ label: "Travail", amount: 100, source: "internal" }],
      marketReferences: [{ sourceId: "market-2", provider: "Source", service: "Audit", price: 200, currency: "EUR", capturedAt: "2026-12-18", reliability: "verified", comparable: true }],
      requiredInformationComplete: true,
      riskLevel: "low",
      autonomyAuthorized: true,
    }, DEFAULT_PRICING_RULES, "BR-TEST-1");
    expect(canTransmitQuote(quote, false)).toEqual({ allowed: false, reason: "Aucun canal de transmission client connecté n’a été vérifié." });
  });
});
