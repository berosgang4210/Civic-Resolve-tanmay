import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, doublePrecision, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const issues = pgTable("issues", {
  id: varchar("id", { length: 255 }).primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 50 }).notNull(), // 'roads', 'sanitation', 'water', 'electricity', 'safety', 'parks', 'signage', 'other'
  status: varchar("status", { length: 50 }).default("submitted").notNull(), // 'submitted', 'acknowledged', 'in-progress', 'resolved', 'rejected'
  priority: varchar("priority", { length: 50 }).default("medium").notNull(), // 'low', 'medium', 'high', 'critical'
  area: varchar("area", { length: 100 }), // 'downtown', 'north', 'south', 'east', 'west', 'central'
  location: jsonb("location").$type<{
    address: string;
    lat: number;
    lng: number;
  }>().notNull(),
  reportedBy: varchar("reported_by", { length: 255 }).notNull(), // user id or email
  reportedDate: timestamp("reported_date").defaultNow().notNull(),
  acknowledgedBy: varchar("acknowledged_by", { length: 255 }),
  acknowledgedDate: timestamp("acknowledged_date"),
  assignedTo: varchar("assigned_to", { length: 255 }),
  assignedDate: timestamp("assigned_date"),
  resolvedDate: timestamp("resolved_date"),
  subscribers: integer("subscribers").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertIssueSchema = createInsertSchema(issues).pick({
  title: true,
  description: true,
  category: true,
  status: true,
  priority: true,
  area: true,
  location: true,
  reportedBy: true,
});

export type InsertIssue = z.infer<typeof insertIssueSchema>;
export type Issue = typeof issues.$inferSelect;
