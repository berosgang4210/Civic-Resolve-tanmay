import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const timeline = pgTable("timeline", {
  id: varchar("id", { length: 255 }).primaryKey().default(sql`gen_random_uuid()`),
  issueId: varchar("issue_id", { length: 255 }).notNull(), // Foreign key to issues.id
  status: varchar("status", { length: 50 }).notNull(),
  note: text("note"),
  createdBy: varchar("created_by", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTimelineSchema = createInsertSchema(timeline).pick({
  issueId: true,
  status: true,
  note: true,
  createdBy: true,
});

export type InsertTimeline = z.infer<typeof insertTimelineSchema>;
export type Timeline = typeof timeline.$inferSelect;
