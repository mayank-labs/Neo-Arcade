import { pgTable, text, varchar, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  username: text("username").notNull().unique(),
  avatar: text("avatar"),
  level: integer("level").default(1).notNull(),
  xp: integer("xp").default(0).notNull(),
  rank: text("rank").default("RECRUIT").notNull(),
  badges: text("badges").array(),
  streak: integer("streak").default(0).notNull(),
  wins: integer("wins").default(0).notNull(),
  gamesPlayed: integer("games_played").default(0).notNull(),
  status: text("status").default("online").notNull(),
  lastSeen: timestamp("last_seen").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ 
  id: true,
  level: true,
  xp: true,
  rank: true,
  badges: true,
  streak: true,
  wins: true,
  gamesPlayed: true,
  status: true,
  lastSeen: true
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export interface ChatMessage {
  id: string;
  user: string;
  text: string;
  time: string;
  type: "system" | "user" | "bot";
  channel: string;
}

export interface DirectMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  time: string;
  read: boolean;
}
