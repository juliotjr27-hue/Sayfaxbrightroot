import { int, index, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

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

export const conversations = mysqlTable("conversations", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  title: varchar("title", { length: 180 }).notNull(),
  mode: mysqlEnum("mode", ["socratic", "clarifier", "challenger", "counterexample"]).default("socratic").notNull(),
  status: mysqlEnum("status", ["active", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastMessageAt: timestamp("lastMessageAt").defaultNow().notNull(),
}, table => ({
  ownerStatusIdx: index("conversations_owner_status_idx").on(table.ownerId, table.status),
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
  kind: mysqlEnum("kind", ["fact", "preference", "decision", "context"]).default("fact").notNull(),
  content: text("content").notNull(),
  sourceConversationId: varchar("sourceConversationId", { length: 32 }),
  importance: int("importance").default(3).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  ownerKindIdx: index("memories_owner_kind_idx").on(table.ownerId, table.kind),
}));

export const missions = mysqlTable("missions", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  conversationId: varchar("conversationId", { length: 32 }),
  title: varchar("title", { length: 180 }).notNull(),
  objective: text("objective").notNull(),
  status: mysqlEnum("status", ["received", "analyzing", "planning", "waiting_validation", "executing", "verifying", "completed", "failed"]).default("received").notNull(),
  plan: text("plan"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  ownerStatusIdx: index("missions_owner_status_idx").on(table.ownerId, table.status),
}));

export const pricingRules = mysqlTable("pricing_rules", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  currency: varchar("currency", { length: 8 }).notNull(),
  minimumPriceCents: int("minimumPriceCents").notNull(),
  minimumMarginBasisPoints: int("minimumMarginBasisPoints").notNull(),
  maximumDiscountBasisPoints: int("maximumDiscountBasisPoints").notNull(),
  launchDiscountBasisPoints: int("launchDiscountBasisPoints").notNull(),
  strategy: varchar("strategy", { length: 32 }).notNull(),
  validityDays: int("validityDays").notNull(),
  revisionCount: int("revisionCount").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ ownerIdx: index("pricing_rules_owner_idx").on(table.ownerId) }));

export const marketResearch = mysqlTable("market_research", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  service: varchar("service", { length: 180 }).notNull(),
  sourceId: varchar("sourceId", { length: 180 }).notNull(),
  provider: varchar("provider", { length: 180 }).notNull(),
  referenceUrl: text("referenceUrl"),
  priceCents: int("priceCents").notNull(),
  currency: varchar("currency", { length: 8 }).notNull(),
  reliability: varchar("reliability", { length: 32 }).notNull(),
  comparable: int("comparable").notNull(),
  capturedAt: timestamp("capturedAt").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ ownerServiceIdx: index("market_research_owner_service_idx").on(table.ownerId, table.service) }));

export const quotes = mysqlTable("quotes", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  missionId: varchar("missionId", { length: 32 }),
  conversationId: varchar("conversationId", { length: 32 }),
  quoteNumber: varchar("quoteNumber", { length: 64 }).notNull(),
  clientName: varchar("clientName", { length: 180 }),
  clientContact: varchar("clientContact", { length: 320 }),
  status: varchar("status", { length: 32 }).notNull(),
  currency: varchar("currency", { length: 8 }).notNull(),
  totalCents: int("totalCents").notNull(),
  payload: text("payload").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ ownerStatusIdx: index("quotes_owner_status_idx").on(table.ownerId, table.status) }));

export const quoteEvents = mysqlTable("quote_events", {
  id: varchar("id", { length: 32 }).primaryKey(),
  quoteId: varchar("quoteId", { length: 32 }).notNull().references(() => quotes.id),
  ownerId: int("ownerId").notNull().references(() => users.id),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  payload: text("payload").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ quoteCreatedIdx: index("quote_events_quote_created_idx").on(table.quoteId, table.createdAt) }));

export const clients = mysqlTable("clients", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  displayName: varchar("displayName", { length: 180 }).notNull(),
  externalChannel: varchar("externalChannel", { length: 64 }),
  externalIdentity: varchar("externalIdentity", { length: 320 }),
  status: varchar("status", { length: 32 }).default("active").notNull(),
  consentStatus: varchar("consentStatus", { length: 32 }).default("unknown").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ ownerExternalIdx: index("clients_owner_external_idx").on(table.ownerId, table.externalChannel, table.externalIdentity) }));

export const projects = mysqlTable("projects", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  clientId: varchar("clientId", { length: 32 }).notNull().references(() => clients.id),
  name: varchar("name", { length: 180 }).notNull(),
  objective: text("objective").notNull(),
  status: varchar("status", { length: 32 }).default("active").notNull(),
  context: text("context"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ ownerClientIdx: index("projects_owner_client_idx").on(table.ownerId, table.clientId) }));

export const workTasks = mysqlTable("work_tasks", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  clientId: varchar("clientId", { length: 32 }).notNull().references(() => clients.id),
  projectId: varchar("projectId", { length: 32 }).notNull().references(() => projects.id),
  parentTaskId: varchar("parentTaskId", { length: 32 }),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  dependencies: text("dependencies"),
  result: text("result"),
  error: text("error"),
  nextStep: text("nextStep"),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ ownerProjectStatusIdx: index("work_tasks_owner_project_status_idx").on(table.ownerId, table.projectId, table.status) }));

export const operationEvents = mysqlTable("operation_events", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  clientId: varchar("clientId", { length: 32 }),
  projectId: varchar("projectId", { length: 32 }),
  taskId: varchar("taskId", { length: 32 }),
  idempotencyKey: varchar("idempotencyKey", { length: 180 }).notNull(),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  payload: text("payload").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ ownerIdempotencyIdx: index("operation_events_owner_idempotency_idx").on(table.ownerId, table.idempotencyKey) }));

export const notifications = mysqlTable("notifications", {
  id: varchar("id", { length: 32 }).primaryKey(),
  ownerId: int("ownerId").notNull().references(() => users.id),
  clientId: varchar("clientId", { length: 32 }),
  projectId: varchar("projectId", { length: 32 }),
  taskId: varchar("taskId", { length: 32 }),
  kind: varchar("kind", { length: 64 }).notNull(),
  message: text("message").notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ ownerStatusIdx: index("notifications_owner_status_idx").on(table.ownerId, table.status) }));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Memory = typeof memories.$inferSelect;
export type Mission = typeof missions.$inferSelect;
export type PricingRule = typeof pricingRules.$inferSelect;
export type MarketResearch = typeof marketResearch.$inferSelect;
export type Quote = typeof quotes.$inferSelect;
export type QuoteEvent = typeof quoteEvents.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type WorkTask = typeof workTasks.$inferSelect;
export type OperationEvent = typeof operationEvents.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
