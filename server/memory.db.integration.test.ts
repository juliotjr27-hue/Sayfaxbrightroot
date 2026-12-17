import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { conversations, memories, messages, missions, projects, users } from "../drizzle/schema";
import { appRouter } from "./routers";
import { getDb } from "./db";

const databaseSuite = process.env.RUN_MEMORY_DB_INTEGRATION === "1" ? describe : describe.skip;

databaseSuite("persistent memory and project isolation (isolated database only)", () => {
  const openId = `memory-test-${randomUUID()}`;
  let ownerId = 0;
  let caller: ReturnType<typeof appRouter.createCaller>;
  const projectIds: string[] = [];
  const memoryIds: string[] = [];
  const conversationIds: string[] = [];
  const missionIds: string[] = [];

  beforeAll(async () => {
    const db = await getDb();
    if (!db) throw new Error("Isolated test database is unavailable");
    const [inserted] = await db.insert(users).values({ openId, name: "Memory integration test", role: "admin", loginMethod: "test", lastSignedIn: new Date() });
    ownerId = Number(inserted.insertId);
    caller = appRouter.createCaller({ user: { id: ownerId, name: "test", role: "admin" } } as never);
  });

  afterAll(async () => {
    const db = await getDb();
    if (!db || !ownerId) return;
    for (const id of conversationIds) await db.delete(messages).where(and(eq(messages.conversationId, id), eq(messages.ownerId, ownerId)));
    for (const id of memoryIds) await db.delete(memories).where(and(eq(memories.id, id), eq(memories.ownerId, ownerId)));
    for (const id of missionIds) await db.delete(missions).where(and(eq(missions.id, id), eq(missions.ownerId, ownerId)));
    for (const id of conversationIds) await db.delete(conversations).where(and(eq(conversations.id, id), eq(conversations.ownerId, ownerId)));
    for (const id of projectIds) await db.delete(projects).where(and(eq(projects.id, id), eq(projects.ownerId, ownerId)));
    await db.delete(users).where(eq(users.id, ownerId));
  });

  it("persists resumable project context and isolates memories and conversation retrieval", async () => {
    const projectA = await caller.agent.createProject({ name: "Client Alpha", clientLabel: "Alpha", context: "Contrat validé v1", continuationNote: "Reste à vérifier le calendrier" });
    const projectB = await caller.agent.createProject({ name: "Client Beta", clientLabel: "Beta" });
    projectIds.push(projectA.id, projectB.id);
    expect(await caller.agent.updateProject({ id: projectA.id, continuationNote: "Étape suivante: confirmer les dates" })).toBeTruthy();

    const general = await caller.agent.saveMemory({ kind: "preference", content: "Réponses en français", importance: 4, projectId: null });
    const memoryA = await caller.agent.saveMemory({ kind: "decision", content: "Alpha: budget validé 5000", importance: 5, projectId: projectA.id });
    const memoryB = await caller.agent.saveMemory({ kind: "fact", content: "Beta: échéance 2027", importance: 3, projectId: projectB.id });
    memoryIds.push(general.id, memoryA.id, memoryB.id);

    const scopedA = await caller.agent.memories({ projectId: projectA.id });
    expect(scopedA.map(item => item.id)).toEqual(expect.arrayContaining([general.id, memoryA.id]));
    expect(scopedA.map(item => item.id)).not.toContain(memoryB.id);
    await caller.agent.updateMemory({ id: memoryA.id, content: "Alpha: budget confirmé 5000", importance: 5 });
    expect((await caller.agent.memories({ projectId: projectA.id })).find(item => item.id === memoryA.id)?.content).toContain("confirmé");

    const conversationA = await caller.agent.createConversation({ title: "Alpha planning", mode: "socratic", projectId: projectA.id });
    const conversationB = await caller.agent.createConversation({ title: "Beta planning", mode: "socratic", projectId: projectB.id });
    conversationIds.push(conversationA.id, conversationB.id);
    const db = await getDb();
    if (!db) throw new Error("Isolated test database is unavailable");
    await db.insert(messages).values([
      { id: randomUUID().replaceAll("-", "").slice(0, 16), conversationId: conversationA.id, ownerId, role: "user", content: "Alpha planning: calendrier et échéance du contrat", createdAt: new Date() },
      { id: randomUUID().replaceAll("-", "").slice(0, 16), conversationId: conversationB.id, ownerId, role: "user", content: "Beta planning: calendrier du contrat", createdAt: new Date() },
    ]);
    const recalled = await caller.agent.searchConversations({ projectId: projectA.id, query: "calendrier contrat" });
    expect(recalled.some(item => item.conversationId === conversationA.id)).toBe(true);
    expect(recalled.some(item => item.conversationId === conversationB.id)).toBe(false);
    expect(await caller.agent.searchConversations({ projectId: projectB.id, query: "calendrier contrat" })).toEqual(expect.arrayContaining([expect.objectContaining({ conversationId: conversationB.id })]));

    const mission = await caller.agent.createMission({ title: "Confirmer calendrier", objective: "Obtenir les dates du projet Alpha", projectId: projectA.id });
    missionIds.push(mission.id);
    await caller.agent.updateMission({ id: mission.id, status: "completed", plan: "Dates confirmées dans le compte rendu" });
    expect((await caller.agent.missions({ projectId: projectA.id })).find(item => item.id === mission.id)).toMatchObject({ status: "completed", plan: "Dates confirmées dans le compte rendu" });

    await caller.agent.deleteMemory({ id: memoryA.id });
    memoryIds.splice(memoryIds.indexOf(memoryA.id), 1);
    expect((await caller.agent.memories({ projectId: projectA.id })).some(item => item.id === memoryA.id)).toBe(false);
  });
});
