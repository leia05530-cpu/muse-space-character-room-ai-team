import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

const ts = (name: string) =>
  integer(name, { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

export const profile = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  nickname: text("nickname").notNull().default(""),
  companionName: text("companion_name").notNull().default(""),
  purpose: text("purpose").notNull().default(""),
});

export const meta = sqliteTable("meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
});

/** 通用模块记录：衣橱、灵感、扭蛋、团队任务、对比、S3 对象共用。 */
export const records = sqliteTable("records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  module: text("module").notNull(),
  title: text("title").notNull().default(""),
  status: text("status").notNull().default(""),
  date: text("date").notNull().default(""),
  amount: real("amount"),
  data: text("data").notNull().default("{}"),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});
