import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const auditLog = pgTable("audit_log", {
  id: varchar("id", { length: 255 }).primaryKey().default(sql`gen_random_uuid()`),
  action: varchar("action", { length: 100 }).notNull(), // 'Created', 'Updated', 'Resolved', 'Assigned', 'Acknowledged', etc.
  issueId: varchar("issue_id", { length: 255 }),
  userId: varchar("user_id", { length: 255 }).notNull(),
  note: text("note"),
  metadata: text("metadata"), // JSON string for additional data
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAuditLogSchema = createInsertSchema(auditLog).pick({
  action: true,
  issueId: true,
  userId: true,
  note: true,
  metadata: true,
});

export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLog.$inferSelect;
