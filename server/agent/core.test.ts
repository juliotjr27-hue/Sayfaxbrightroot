import { describe, expect, it } from "vitest";
import { ECART_GOVERNANCE, ECART_OFFICIAL_TOOLS } from "./core";
import { buildEcartCollaborationPlan, ECART_SPECIALIZED_MODULES, renderEcartModuleGuidance, selectEcartModules } from "./modules";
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
});
