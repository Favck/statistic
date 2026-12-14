import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core';
export const hits=sqliteTable('hits',{day:text().notNull(),code:text().notNull(),n:integer().notNull()},t=>[primaryKey({columns:[t.day,t.code]})]);
export const labels=sqliteTable('labels',{
  code:text().primaryKey(),name:text().notNull(),note:text().notNull()
});
