// Drizzle schema for App de Finanças.
//
// Single-user finance tracker protected by an app password:
// - auth: one row (id = 1) holding the salted password hash.
// - sessions: login tokens issued after a successful password check.
// - incomes: salary and extra income entries (amount in cents).
// - cards: credit cards (BB, Itaú, …) with limit and due/closing days.
// - bills: one credit-card bill (fatura) per card per month ('YYYY-MM'),
//   with its amount and paid flag.
// - expenses: fixed expenses recur every month; variable expenses belong
//   to one month. Paid state per month lives in expense_payments so a
//   fixed expense can be paid in March and pending in April.

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const auth = sqliteTable("auth", {
  id: integer("id").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  salt: text("salt").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sessions = sqliteTable("sessions", {
  token: text("token").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const incomes = sqliteTable("incomes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  label: text("label").notNull(),
  amountCents: integer("amount_cents").notNull(),
  kind: text("kind", { enum: ["salario", "extra"] }).notNull(),
  day: integer("day"),
  active: integer("active").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const cards = sqliteTable("cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  bank: text("bank").notNull(),
  color: text("color").notNull().default("grafite"),
  limitCents: integer("limit_cents"),
  dueDay: integer("due_day").notNull(),
  closingDay: integer("closing_day"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const bills = sqliteTable("bills", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  cardId: integer("card_id")
    .notNull()
    .references(() => cards.id),
  month: text("month").notNull(),
  amountCents: integer("amount_cents").notNull(),
  paid: integer("paid").notNull().default(0),
  paidAt: integer("paid_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const expenses = sqliteTable("expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  amountCents: integer("amount_cents").notNull(),
  kind: text("kind", { enum: ["fixo", "variavel"] }).notNull(),
  category: text("category").notNull().default("Outros"),
  dueDay: integer("due_day"),
  month: text("month"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const installments = sqliteTable("installments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  cardId: integer("card_id")
    .notNull()
    .references(() => cards.id),
  name: text("name").notNull(),
  totalCents: integer("total_cents").notNull(),
  count: integer("count").notNull(),
  startMonth: text("start_month").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const goals = sqliteTable("goals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  targetCents: integer("target_cents").notNull(),
  savedCents: integer("saved_cents").notNull().default(0),
  deadlineMonth: text("deadline_month"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const investments = sqliteTable("investments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  bank: text("bank").notNull(),
  balanceCents: integer("balance_cents").notNull().default(0),
  monthlyCents: integer("monthly_cents"),
  startMonth: text("start_month"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const investmentContributions = sqliteTable("investment_contributions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  investmentId: integer("investment_id")
    .notNull()
    .references(() => investments.id),
  month: text("month").notNull(),
  contributed: integer("contributed").notNull().default(0),
  contributedAt: integer("contributed_at", { mode: "timestamp_ms" }),
});

export const expensePayments = sqliteTable("expense_payments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  expenseId: integer("expense_id")
    .notNull()
    .references(() => expenses.id),
  month: text("month").notNull(),
  paid: integer("paid").notNull().default(0),
  paidAt: integer("paid_at", { mode: "timestamp_ms" }),
});
