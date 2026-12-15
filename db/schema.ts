import {
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const letters = sqliteTable(
  "letters",
  {
    owner: text("owner").notNull(),
    id: text("id").notNull(),
    recipient: text("recipient").notNull(),
    kind: integer("kind").notNull(),
    unlock: text("unlock").notNull(),
    sealed: integer("sealed").notNull(),
    created: integer("created").notNull(),
    modified: integer("modified").notNull(),
    content: text("content").notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.id] })],
);
export const favorites = sqliteTable(
  "favorites",
  {
    owner: text("owner").notNull(),
    poem: integer("poem").notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.poem] })],
);
