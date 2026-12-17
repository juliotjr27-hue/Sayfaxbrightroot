import { describe, expect, it, vi } from "vitest";

const { invokeLLMMock } = vi.hoisted(() => ({ invokeLLMMock: vi.fn() }));
vi.mock("../_core/llm", () => ({ invokeLLM: invokeLLMMock }));

import { AGENT_MODES, ECART_GOVERNANCE, runAgent } from "./core";

describe("ADN L’ÉCART governance", () => {
  it("contains the non-invention and evidence rules", () => {
    expect(ECART_GOVERNANCE).toContain("Ne fabrique jamais une information absente");
    expect(ECART_GOVERNANCE).toContain("Distingue explicitement les faits");
    expect(ECART_GOVERNANCE).toContain("contre-exemples");
  });

  it("exposes only the four approved first interaction modes", () => {
    expect(AGENT_MODES).toEqual(["socratic", "clarifier", "challenger", "counterexample"]);
  });

  it("passes only explicitly supplied memories and project-scoped retrieved records", async () => {
    invokeLLMMock.mockResolvedValueOnce({ model: "test-model", choices: [{ message: { content: "Réponse de test" } }] });
    const result = await runAgent({
      mode: "socratic",
      memories: [{ kind: "decision", content: "Le budget du projet Alpha est validé", importance: 5 }],
      project: { name: "Alpha", clientLabel: "Client A", context: "Contrat version 2", continuationNote: "Reprendre à la validation du calendrier" },
      relatedMessages: [{ title: "Réunion Alpha", role: "user", content: "Le rendez-vous est le 12 juin" }],
      messages: [],
    }, "Quelle est la prochaine étape ?");

    expect(result.content).toBe("Réponse de test");
    const llmMessages = invokeLLMMock.mock.calls[0][0].messages as Array<{ role: string; content: string }>;
    const persistentContext = llmMessages.filter(message => message.role === "system").map(message => message.content).join("\n");
    expect(persistentContext).toContain("Le budget du projet Alpha est validé");
    expect(persistentContext).toContain("Client A");
    expect(persistentContext).toContain("Reprendre à la validation du calendrier");
    expect(persistentContext).toContain("Le rendez-vous est le 12 juin");
    expect(persistentContext).toContain("n’affirme jamais te souvenir");
  });
});
