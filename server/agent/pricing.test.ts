import { describe, expect, it } from "vitest";
import {
  calculateQuote,
  DEFAULT_PRICING_RULES,
  normalizeCurrencyCode,
  prepareQuote,
  type QuoteRequest,
} from "./pricing";

function requestWith(overrides: Partial<QuoteRequest> = {}): QuoteRequest {
  return {
    description: "Créer une page de présentation",
    tasks: ["Conception", "Développement"],
    deliverables: ["Page livrée"],
    costs: [{ label: "Travail", amount: 100, currency: "EUR", source: "internal" }],
    marketReferences: [{
      sourceId: "market-eur",
      provider: "Source vérifiée",
      service: "Page de présentation",
      price: 200,
      currency: "EUR",
      capturedAt: "2026-12-30",
      reliability: "verified",
      comparable: true,
    }],
    requiredInformationComplete: true,
    riskLevel: "low",
    autonomyAuthorized: true,
    ...overrides,
  };
}

describe("quote currency consistency", () => {
  it("keeps existing calculations when costs, references and rules use EUR", () => {
    const quote = prepareQuote(requestWith(), DEFAULT_PRICING_RULES, "BR-EUR-1");

    expect(quote.status).toBe("final");
    expect(quote.currency).toBe("EUR");
    expect(quote.subtotalCost).toBe(100);
    expect(quote.marketMedian).toBe(200);
    expect(quote.total).toBe(180);
  });

  it("calculates MGA quotes when every amount is explicitly MGA", () => {
    const quote = prepareQuote(requestWith({
      costs: [{ label: "Travail", amount: 500, currency: "MGA", source: "internal" }],
      marketReferences: [{
        sourceId: "market-mga",
        provider: "Source vérifiée",
        service: "Page de présentation",
        price: 1000,
        currency: "MGA",
        capturedAt: "2026-12-30",
        reliability: "verified",
        comparable: true,
      }],
    }), { ...DEFAULT_PRICING_RULES, currency: "MGA" }, "BR-MGA-1");

    expect(quote.status).toBe("final");
    expect(quote.currency).toBe("MGA");
    expect(quote.subtotalCost).toBe(500);
    expect(quote.marketMedian).toBe(1000);
    expect(quote.total).toBe(900);
  });

  it("excludes a different valid currency from market statistics without converting it", () => {
    const quote = calculateQuote(requestWith({
      marketReferences: [
        ...requestWith().marketReferences,
        { ...requestWith().marketReferences[0], sourceId: "market-mga", price: 999999, currency: "MGA" },
      ],
    }));

    expect(quote.status).toBe("final");
    expect(quote.marketMedian).toBe(200);
    expect(quote.marketHigh).toBe(200);
    expect(quote.reasons.join(" ")).toContain("ont été exclues");
    expect(quote.reasons.join(" ")).toContain("aucune conversion");
  });

  it("blocks a quote when all comparable references use another currency", () => {
    const quote = calculateQuote(requestWith({
      marketReferences: [{
        ...requestWith().marketReferences[0],
        sourceId: "market-mga-only",
        price: 999999,
        currency: "MGA",
      }],
    }));

    expect(quote.status).toBe("blocked");
    expect(quote.marketMedian).toBeUndefined();
    expect(quote.blockingReasons.join(" ")).toContain("n’utilisent pas la devise du devis");
  });

  it("blocks mixed-currency costs and does not add the incompatible amount", () => {
    const quote = calculateQuote(requestWith({
      costs: [
        { label: "Travail EUR", amount: 100, currency: "EUR", source: "internal" },
        { label: "Outil MGA", amount: 50000, currency: "MGA", source: "tool" },
      ],
    }));

    expect(quote.status).toBe("blocked");
    expect(quote.subtotalCost).toBe(100);
    expect(quote.blockingReasons.join(" ")).toContain("Les coûts doivent utiliser la même devise");
  });

  it("blocks unknown currencies on rules, costs and market references", () => {
    const invalidRule = calculateQuote(requestWith(), { ...DEFAULT_PRICING_RULES, currency: "ZZZ" });
    const invalidCost = calculateQuote(requestWith({
      costs: [{ label: "Travail", amount: 100, currency: "ZZZ", source: "internal" }],
    }));
    const invalidReference = calculateQuote(requestWith({
      marketReferences: [{ ...requestWith().marketReferences[0], currency: "ZZZ" }],
    }));

    expect(invalidRule.status).toBe("blocked");
    expect(invalidRule.blockingReasons.join(" ")).toContain("devise des règles tarifaires est inconnue");
    expect(invalidCost.status).toBe("blocked");
    expect(invalidCost.blockingReasons.join(" ")).toContain("code devise ISO 4217 reconnu");
    expect(invalidReference.status).toBe("blocked");
    expect(invalidReference.blockingReasons.join(" ")).toContain("code devise ISO 4217 reconnu");
  });

  it("normalizes case and whitespace but rejects unrecognized currency codes", () => {
    expect(normalizeCurrencyCode(" eur ")).toBe("EUR");
    expect(normalizeCurrencyCode("mga")).toBe("MGA");
    expect(normalizeCurrencyCode("ZZZ")).toBeUndefined();
  });
});
