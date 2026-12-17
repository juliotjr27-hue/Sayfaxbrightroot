import { describe, expect, it } from "vitest";
import { AGENT_MODES, ECART_GOVERNANCE } from "./core";

describe("ADN L’ÉCART governance", () => {
  it("contains the non-invention and evidence rules", () => {
    expect(ECART_GOVERNANCE).toContain("Ne fabrique jamais une information absente");
    expect(ECART_GOVERNANCE).toContain("Distingue explicitement les faits");
    expect(ECART_GOVERNANCE).toContain("contre-exemples");
  });

  it("keeps internal reasoning distinct from natural external communication", () => {
    expect(ECART_GOVERNANCE).toContain("raisonnement interne");
    expect(ECART_GOVERNANCE).toContain("Communique naturellement");
    expect(ECART_GOVERNANCE).toContain("Ne révèle pas systématiquement");
    expect(ECART_GOVERNANCE).toContain("uniquement lorsque cela est réellement pertinent");
    expect(ECART_GOVERNANCE).not.toContain("Structure les réponses utiles avec : Observation");
  });

  it("exposes only the four approved first interaction modes", () => {
    expect(AGENT_MODES).toEqual(["socratic", "clarifier", "challenger", "counterexample"]);
  });
});
