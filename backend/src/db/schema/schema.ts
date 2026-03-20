import { pgTable, text, uuid, timestamp, date } from 'drizzle-orm/pg-core';
import { user } from './auth-schema.js';

export const journal_entries = pgTable('journal_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  photo_url: text('photo_url'),
  entry_date: date('entry_date').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
