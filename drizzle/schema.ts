import { boolean, int, index, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const projects = mysqlTable("projects", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  name: varchar("name", { length: 180 }).notNull(),
  clientLabel: varchar("clientLabel", { length: 180 }),
  context: text("context"),
  continuationNote: text("continuationNote"),
  status: mysqlEnum("status", ["active", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  ownerStatusIdx: index("projects_owner_status_idx").on(table.ownerId, table.status),
}));

export const conversations = mysqlTable("conversations", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  projectId: varchar("projectId", { length: 32 }).references(() => projects.id),
  title: varchar("title", { length: 180 }).notNull(),
  mode: mysqlEnum("mode", ["socratic", "clarifier", "challenger", "counterexample"]).default("socratic").notNull(),
  status: mysqlEnum("status", ["active", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastMessageAt: timestamp("lastMessageAt").defaultNow().notNull(),
}, table => ({
  ownerStatusIdx: index("conversations_owner_status_idx").on(table.ownerId, table.status),
  ownerProjectIdx: index("conversations_owner_project_idx").on(table.ownerId, table.projectId, table.lastMessageAt),
}));

export const messages = mysqlTable("messages", {
  id: varchar("id", { length: 32 }).primaryKey(),
  conversationId: varchar("conversationId", { length: 32 }).notNull().references(() => conversations.id),
  ownerId: int("ownerId").notNull().references(() => users.id),
  role: mysqlEnum("role", ["system", "user", "assistant"]).notNull(),
  content: text("content").notNull(),
  mode: varchar("mode", { length: 32 }),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  conversationCreatedIdx: index("messages_conversation_created_idx").on(table.conversationId, table.createdAt),
  ownerIdx: index("messages_owner_idx").on(table.ownerId),
}));

export const memories = mysqlTable("memories", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  projectId: varchar("projectId", { length: 32 }).references(() => projects.id),
  kind: mysqlEnum("kind", ["fact", "preference", "decision", "context"]).default("fact").notNull(),
  content: text("content").notNull(),
  sourceConversationId: varchar("sourceConversationId", { length: 32 }),
  importance: int("importance").default(3).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  ownerKindIdx: index("memories_owner_kind_idx").on(table.ownerId, table.kind),
  ownerProjectIdx: index("memories_owner_project_idx").on(table.ownerId, table.projectId, table.importance),
}));

export const missions = mysqlTable("missions", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  projectId: varchar("projectId", { length: 32 }).references(() => projects.id),
  conversationId: varchar("conversationId", { length: 32 }),
  title: varchar("title", { length: 180 }).notNull(),
  objective: text("objective").notNull(),
  status: mysqlEnum("status", ["received", "analyzing", "planning", "waiting_validation", "executing", "verifying", "completed", "failed"]).default("received").notNull(),
  plan: text("plan"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  ownerStatusIdx: index("missions_owner_status_idx").on(table.ownerId, table.status),
  ownerProjectIdx: index("missions_owner_project_idx").on(table.ownerId, table.projectId, table.updatedAt),
}));

export const webhookIntegrations = mysqlTable("webhook_integrations", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("owner_id").notNull().references(() => users.id),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  endpointCiphertext: text("endpoint_ciphertext").notNull(),
  bearerTokenCiphertext: text("bearer_token_ciphertext"),
  authMode: mysqlEnum("auth_mode", ["none", "bearer", "api_key"]).default("none").notNull(),
  authHeaderName: varchar("auth_header_name", { length: 64 }),
  enabled: boolean("enabled").default(true).notNull(),
  approvalRequired: boolean("approval_required").default(true).notNull(),
  lastTestAt: timestamp("last_test_at"),
  lastTestHttpStatus: int("last_test_http_status"),
  lastTestErrorCode: varchar("last_test_error_code", { length: 64 }),
  lastTestDurationMs: int("last_test_duration_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, table => ({
  ownerCreatedIdx: index("webhook_integrations_owner_created_idx").on(table.ownerId, table.createdAt),
}));

export const webhookRuns = mysqlTable("webhook_runs", {
  id: varchar("id", { length: 32 }).primaryKey(),
  integrationId: varchar("integration_id", { length: 32 }).notNull().references(() => webhookIntegrations.id, { onDelete: "cascade" }),
  ownerId: int("owner_id").notNull().references(() => users.id),
  outcome: mysqlEnum("outcome", ["success", "failure"]).notNull(),
  httpStatus: int("http_status"),
  errorCode: varchar("error_code", { length: 64 }),
  durationMs: int("duration_ms").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, table => ({
  integrationCreatedIdx: index("webhook_runs_integration_created_idx").on(table.integrationId, table.createdAt),
  ownerCreatedIdx: index("webhook_runs_owner_created_idx").on(table.ownerId, table.createdAt),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Memory = typeof memories.$inferSelect;
export type Mission = typeof missions.$inferSelect;
export type WebhookIntegration = typeof webhookIntegrations.$inferSelect;
export type WebhookRun = typeof webhookRuns.$inferSelect;
