import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const studio = sqliteTable('studio', {
  id: text('id').primaryKey(),
  document: text('document').notNull(),
  revision: integer('revision').notNull().default(1),
});
