export type PricingStrategy = "launch_competitive" | "standard" | "value_based";
export type QuoteStatus = "provisional" | "final" | "blocked" | "prepared" | "sent";

export type PricingRules = {
  currency: string;
  minimumPrice: number;
  minimumMarginRate: number;
  maximumDiscountRate: number;
  launchDiscountRate: number;
  strategy: PricingStrategy;
  defaultValidityDays: number;
  defaultRevisionCount: number;
};

export type MarketReference = {
  sourceId: string;
  provider: string;
  service: string;
  price: number;
  currency: string;
  capturedAt: string;
  url?: string;
  reliability: "unverified" | "partially_verified" | "verified";
  comparable: boolean;
  notes?: string;
};

export type ServiceCost = {
  label: string;
  amount: number;
  source: "internal" | "external" | "human" | "tool" | "risk";
};

export type QuoteRequest = {
  clientName?: string;
  clientContact?: string;
  description: string;
  tasks: string[];
  deliverables: string[];
  estimatedHours?: number;
  deadline?: string;
  paymentTerms?: string;
  revisions?: number;
  costs: ServiceCost[];
  marketReferences: MarketReference[];
  requiredInformationComplete: boolean;
  riskLevel: "low" | "medium" | "high";
  autonomyAuthorized: boolean;
};

export type QuoteCalculation = {
  status: QuoteStatus;
  currency: string;
  subtotalCost: number;
  marketLow?: number;
  marketHigh?: number;
  marketMedian?: number;
  launchAdjustment: number;
  marginAmount: number;
  marginRate: number;
  discountAmount: number;
  total: number;
  reasons: string[];
  blockingReasons: string[];
};

export type QuoteDocument = QuoteCalculation & {
  quoteNumber: string;
  clientName?: string;
  clientContact?: string;
  description: string;
  tasks: string[];
  deliverables: string[];
  deadline?: string;
  paymentTerms: string;
  revisions: number;
  validityDays: number;
  marketReferences: MarketReference[];
};

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const DEFAULT_PRICING_RULES: PricingRules = {
  currency: "EUR",
  minimumPrice: 50,
  minimumMarginRate: 0.2,
  maximumDiscountRate: 0.15,
  launchDiscountRate: 0.1,
  strategy: "launch_competitive",
  defaultValidityDays: 15,
  defaultRevisionCount: 1,
};

function comparableReferences(request: QuoteRequest) {
  return request.marketReferences.filter(reference => reference.comparable && reference.price >= 0);
}

export function calculateQuote(request: QuoteRequest, rules: PricingRules = DEFAULT_PRICING_RULES): QuoteCalculation {
  const reasons: string[] = [];
  const blockingReasons: string[] = [];
  const references = comparableReferences(request);
  const costs = request.costs.filter(cost => Number.isFinite(cost.amount) && cost.amount >= 0);
  const subtotalCost = round(costs.reduce((total, cost) => total + cost.amount, 0));
  const verifiedReferences = references.filter(reference => reference.reliability === "verified");
  const prices = references.map(reference => reference.price).sort((a, b) => a - b);
  const marketLow = prices.length ? round(prices[0]) : undefined;
  const marketHigh = prices.length ? round(prices[prices.length - 1]) : undefined;
  const marketMedian = prices.length ? round(prices[Math.floor(prices.length / 2)]) : undefined;

  if (!request.description.trim() || request.tasks.length === 0 || request.deliverables.length === 0) blockingReasons.push("Le périmètre, les tâches et les livrables doivent être définis.");
  if (!request.requiredInformationComplete) blockingReasons.push("Des informations importantes manquent pour établir un devis définitif.");
  if (request.marketReferences.length === 0) blockingReasons.push("Aucune référence de marché réelle et comparable n’a été fournie.");
  if (references.length === 0) blockingReasons.push("Les références disponibles ne sont pas suffisamment comparables.");
  if (request.riskLevel === "high") blockingReasons.push("Le niveau de risque nécessite une intervention de l’administrateur.");
  if (!Number.isFinite(subtotalCost) || subtotalCost <= 0) blockingReasons.push("Les coûts réels doivent être renseignés avant le calcul.");
  if (request.marketReferences.some(reference => !reference.sourceId || !reference.provider || !reference.capturedAt)) blockingReasons.push("Chaque référence de marché doit être traçable.");
  if (verifiedReferences.length === 0) reasons.push("Les références de marché ne sont pas encore vérifiées par une source fiable.");

  const targetMargin = round(subtotalCost * Math.max(0, rules.minimumMarginRate));
  const costFloor = round(subtotalCost + targetMargin);
  let basePrice = marketMedian ?? costFloor;
  if (rules.strategy === "value_based" && request.estimatedHours && request.estimatedHours > 0) basePrice = Math.max(basePrice, round(request.estimatedHours * 50));
  const launchAdjustment = rules.strategy === "launch_competitive" ? Math.min(Math.max(0, rules.launchDiscountRate), rules.maximumDiscountRate) : 0;
  const discountAmount = round(basePrice * launchAdjustment);
  const total = round(Math.max(rules.minimumPrice, costFloor, basePrice - discountAmount));
  const marginAmount = round(total - subtotalCost);
  const marginRate = subtotalCost > 0 ? round(marginAmount / subtotalCost) : 0;

  if (marginRate < rules.minimumMarginRate) blockingReasons.push("Le prix calculé ne respecte pas la marge minimale.");
  if (total < rules.minimumPrice) blockingReasons.push("Le prix calculé est inférieur au prix minimum.");
  if (launchAdjustment > rules.maximumDiscountRate) blockingReasons.push("La réduction de lancement dépasse la limite autorisée.");
  if (request.riskLevel !== "low" && !request.autonomyAuthorized) blockingReasons.push("L’autonomie n’est pas autorisée pour ce niveau de risque.");

  const status: QuoteStatus = blockingReasons.length > 0
    ? "blocked"
    : request.requiredInformationComplete && verifiedReferences.length > 0 && request.autonomyAuthorized
      ? "final"
      : "provisional";

  if (status === "provisional") reasons.push("Le montant est indicatif et devra être confirmé lorsque les informations et références seront suffisantes.");
  return { status, currency: rules.currency, subtotalCost, marketLow, marketHigh, marketMedian, launchAdjustment, marginAmount, marginRate, discountAmount, total, reasons, blockingReasons };
}

export function prepareQuote(request: QuoteRequest, rules: PricingRules = DEFAULT_PRICING_RULES, quoteNumber = `BR-${new Date().getFullYear()}-${Date.now()}`): QuoteDocument {
  const calculation = calculateQuote(request, rules);
  return {
    ...calculation,
    quoteNumber,
    clientName: request.clientName,
    clientContact: request.clientContact,
    description: request.description,
    tasks: request.tasks,
    deliverables: request.deliverables,
    deadline: request.deadline,
    paymentTerms: request.paymentTerms || "À définir avant acceptation du devis.",
    revisions: request.revisions ?? rules.defaultRevisionCount,
    validityDays: rules.defaultValidityDays,
    marketReferences: request.marketReferences,
  };
}

export function canTransmitQuote(quote: QuoteDocument, channelConnected: boolean): { allowed: boolean; reason?: string } {
  if (quote.status !== "final") return { allowed: false, reason: "Le devis n’est pas définitif et vérifié." };
  if (!channelConnected) return { allowed: false, reason: "Aucun canal de transmission client connecté n’a été vérifié." };
  return { allowed: true };
}
