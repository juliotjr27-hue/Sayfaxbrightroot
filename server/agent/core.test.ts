import { describe, expect, it } from "vitest";
import { ECART_GOVERNANCE, ECART_OFFICIAL_TOOLS } from "./core";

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
});
