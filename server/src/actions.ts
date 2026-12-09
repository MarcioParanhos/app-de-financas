// Actions for App de Finanças.
//
// Auth: a single app password (salted SHA-256) gates everything. A
// successful login issues a random session token the client keeps and
// sends with every data action; requireSession() validates it.
//
// Money is always integer cents. Months are 'YYYY-MM' strings. Fixed
// expenses recur monthly; variable expenses belong to one month. Paid
// state is stored per month (bills.paid, expense_payments rows) so each
// month has its own checklist.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const monthRe = /^\d{4}-(0[1-9]|1[0-2])$/;
const monthField = z
  .string()
  .regex(monthRe, "Mês inválido")
  .describe("Month as YYYY-MM");
const tokenField = z.string().min(10).max(200);
const centsField = z.number().int().min(0).max(999_999_999);
const dayField = z.number().int().min(1).max(31);

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

async function requireSession(ctx: Ctx, token: string): Promise<void> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select({ token: schema.sessions.token })
    .from(schema.sessions)
    .where(eq(schema.sessions.token, token))
    .limit(1);
  if (!rows[0]) {
    throw new Error("Sessão expirada. Entre novamente.");
  }
}

const okResponse = z.object({ ok: z.literal(true) });
type Ok = z.infer<typeof okResponse>;

/** Whole months from month a to month b ('YYYY-MM'); negative when b < a. */
function monthDiff(a: string, b: string): number {
  const [ay = 1970, am = 1] = a.split("-").map(Number);
  const [by = 1970, bm = 1] = b.split("-").map(Number);
  return (by - ay) * 12 + (bm - am);
}

/**
 * Cents of parcel `index` (0-based) of an installment purchase: the total
 * is split evenly and the remainder cents go to the first parcels.
 */
function parcelCents(totalCents: number, count: number, index: number): number {
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return base + (index < remainder ? 1 : 0);
}

/** Parcel cents falling in `month` for one installment, or null when the purchase is not active that month. */
function parcelForMonth(
  inst: { totalCents: number; count: number; startMonth: string },
  month: string,
): { index: number; cents: number } | null {
  const index = monthDiff(inst.startMonth, month);
  if (index < 0 || index >= inst.count) return null;
  return { index, cents: parcelCents(inst.totalCents, inst.count, index) };
}

const billShape = z.object({
  id: z.number(),
  amountCents: z.number(),
  paid: z.boolean(),
});
const cardShape = z.object({
  id: z.number(),
  name: z.string(),
  bank: z.string(),
  color: z.string(),
  limitCents: z.number().nullable(),
  dueDay: z.number(),
  closingDay: z.number().nullable(),
  installmentCents: z.number(),
  bill: billShape.nullable(),
});
const installmentShape = z.object({
  id: z.number(),
  cardId: z.number(),
  name: z.string(),
  totalCents: z.number(),
  count: z.number(),
  startMonth: z.string(),
  parcelCents: z.number().nullable(),
  parcelIndex: z.number().nullable(),
});
const goalShape = z.object({
  id: z.number(),
  name: z.string(),
  targetCents: z.number(),
  savedCents: z.number(),
  deadlineMonth: z.string().nullable(),
});
const investmentShape = z.object({
  id: z.number(),
  name: z.string(),
  bank: z.string(),
  balanceCents: z.number(),
  monthlyCents: z.number().nullable(),
  startMonth: z.string().nullable(),
  aporteCents: z.number().nullable(),
  contributed: z.boolean(),
});
const incomeShape = z.object({
  id: z.number(),
  label: z.string(),
  amountCents: z.number(),
  kind: z.enum(["salario", "extra"]),
  day: z.number().nullable(),
  active: z.boolean(),
});
const expenseShape = z.object({
  id: z.number(),
  name: z.string(),
  amountCents: z.number(),
  category: z.string(),
  dueDay: z.number().nullable(),
  paid: z.boolean(),
});

export const Actions = {
  authStatus: defineAction({
    description: "Reports whether an app password has been created yet.",
    request: z.object({}),
    response: z.object({ hasPassword: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select({ id: schema.auth.id })
        .from(schema.auth)
        .limit(1);
      return { hasPassword: rows.length > 0 };
    },
  }),

  setupPassword: defineAction({
    description: "Creates the app password on first use and logs in.",
    request: z.object({
      password: z.string().min(4, "A senha precisa de ao menos 4 caracteres").max(100),
    }),
    response: z.object({ token: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select({ id: schema.auth.id })
        .from(schema.auth)
        .limit(1);
      if (existing.length > 0) {
        throw new Error("A senha já foi criada. Faça login.");
      }
      const salt = randomHex(16);
      const passwordHash = await hashPassword(args.password, salt);
      await db.insert(schema.auth).values({ id: 1, passwordHash, salt });
      const token = randomHex(32);
      await db.insert(schema.sessions).values({ token });
      return { token };
    },
  }),

  login: defineAction({
    description: "Checks the app password and returns a session token.",
    request: z.object({ password: z.string().min(1).max(100) }),
    response: z.object({ token: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.auth).limit(1);
      const row = rows[0];
      if (!row) {
        throw new Error("Nenhuma senha criada ainda.");
      }
      const candidate = await hashPassword(args.password, row.salt);
      if (candidate !== row.passwordHash) {
        throw new Error("Senha incorreta. Tente de novo.");
      }
      const token = randomHex(32);
      await db.insert(schema.sessions).values({ token });
      return { token };
    },
  }),

  logout: defineAction({
    description: "Ends the current session.",
    request: z.object({ token: tokenField }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.sessions)
        .where(eq(schema.sessions.token, args.token));
      return { ok: true };
    },
  }),

  changePassword: defineAction({
    description: "Changes the app password after confirming the current one.",
    request: z.object({
      token: tokenField,
      currentPassword: z.string().min(1).max(100),
      newPassword: z
        .string()
        .min(4, "A senha precisa de ao menos 4 caracteres")
        .max(100),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.auth).limit(1);
      const row = rows[0];
      if (!row) throw new Error("Nenhuma senha criada ainda.");
      const candidate = await hashPassword(args.currentPassword, row.salt);
      if (candidate !== row.passwordHash) {
        throw new Error("Senha atual incorreta.");
      }
      const salt = randomHex(16);
      const passwordHash = await hashPassword(args.newPassword, salt);
      await db
        .update(schema.auth)
        .set({ passwordHash, salt })
        .where(eq(schema.auth.id, row.id));
      return { ok: true };
    },
  }),

  getMonth: defineAction({
    description:
      "Returns everything for one month: incomes, cards with that month's bill, and fixed/variable expenses with their paid state.",
    request: z.object({ token: tokenField, month: monthField }),
    response: z.object({
      month: z.string(),
      incomes: z.array(incomeShape),
      cards: z.array(cardShape),
      installments: z.array(installmentShape),
      goals: z.array(goalShape),
      investments: z.array(investmentShape),
      fixedExpenses: z.array(expenseShape),
      variableExpenses: z.array(expenseShape),
    }),
    async handler(ctx, args) {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const month = args.month;

      const incomeRows = await db
        .select()
        .from(schema.incomes)
        .orderBy(desc(schema.incomes.kind), asc(schema.incomes.id));

      const cardRows = await db
        .select()
        .from(schema.cards)
        .orderBy(asc(schema.cards.id));
      const billRows = await db
        .select()
        .from(schema.bills)
        .where(eq(schema.bills.month, month));
      const billByCard = new Map(billRows.map((b) => [b.cardId, b]));

      const installmentRows = await db
        .select()
        .from(schema.installments)
        .orderBy(asc(schema.installments.startMonth), asc(schema.installments.id));
      const installmentCentsByCard = new Map<number, number>();
      for (const inst of installmentRows) {
        const parcel = parcelForMonth(inst, month);
        if (parcel) {
          installmentCentsByCard.set(
            inst.cardId,
            (installmentCentsByCard.get(inst.cardId) ?? 0) + parcel.cents,
          );
        }
      }

      const goalRows = await db
        .select()
        .from(schema.goals)
        .orderBy(asc(schema.goals.id));

      const investmentRows = await db
        .select()
        .from(schema.investments)
        .orderBy(asc(schema.investments.id));
      const investmentIds = investmentRows.map((i) => i.id);
      const contributionRows =
        investmentIds.length > 0
          ? await db
              .select()
              .from(schema.investmentContributions)
              .where(eq(schema.investmentContributions.month, month))
          : [];
      const contributedByInvestment = new Map(
        contributionRows
          .filter((p) => investmentIds.includes(p.investmentId))
          .map((p) => [p.investmentId, p.contributed === 1]),
      );

      const fixedRows = await db
        .select()
        .from(schema.expenses)
        .where(eq(schema.expenses.kind, "fixo"))
        .orderBy(asc(schema.expenses.dueDay), asc(schema.expenses.id));
      const variableRows = await db
        .select()
        .from(schema.expenses)
        .where(
          and(
            eq(schema.expenses.kind, "variavel"),
            eq(schema.expenses.month, month),
          ),
        )
        .orderBy(asc(schema.expenses.id));

      const expenseIds = [...fixedRows, ...variableRows].map((e) => e.id);
      const paymentRows =
        expenseIds.length > 0
          ? await db
              .select()
              .from(schema.expensePayments)
              .where(eq(schema.expensePayments.month, month))
          : [];
      const paidByExpense = new Map(
        paymentRows
          .filter((p) => expenseIds.includes(p.expenseId))
          .map((p) => [p.expenseId, p.paid === 1]),
      );

      const toExpense = (e: typeof schema.expenses.$inferSelect) => ({
        id: e.id,
        name: e.name,
        amountCents: e.amountCents,
        category: e.category,
        dueDay: e.dueDay,
        paid: paidByExpense.get(e.id) ?? false,
      });

      return {
        month,
        incomes: incomeRows.map((i) => ({
          id: i.id,
          label: i.label,
          amountCents: i.amountCents,
          kind: i.kind,
          day: i.day,
          active: i.active === 1,
        })),
        cards: cardRows.map((c) => {
          const bill = billByCard.get(c.id);
          const instCents = installmentCentsByCard.get(c.id) ?? 0;
          return {
            id: c.id,
            name: c.name,
            bank: c.bank,
            color: c.color,
            limitCents: c.limitCents,
            dueDay: c.dueDay,
            closingDay: c.closingDay,
            installmentCents: instCents,
            bill: bill
              ? {
                  id: bill.id,
                  amountCents: bill.amountCents + instCents,
                  paid: bill.paid === 1,
                }
              : instCents > 0
                ? { id: 0, amountCents: instCents, paid: false }
                : null,
          };
        }),
        installments: installmentRows.map((inst) => {
          const parcel = parcelForMonth(inst, month);
          return {
            id: inst.id,
            cardId: inst.cardId,
            name: inst.name,
            totalCents: inst.totalCents,
            count: inst.count,
            startMonth: inst.startMonth,
            parcelCents: parcel ? parcel.cents : null,
            parcelIndex: parcel ? parcel.index + 1 : null,
          };
        }),
        goals: goalRows.map((g) => ({
          id: g.id,
          name: g.name,
          targetCents: g.targetCents,
          savedCents: g.savedCents,
          deadlineMonth: g.deadlineMonth,
        })),
        investments: investmentRows.map((inv) => {
          const active =
            inv.monthlyCents != null &&
            (inv.startMonth == null || monthDiff(inv.startMonth, month) >= 0);
          return {
            id: inv.id,
            name: inv.name,
            bank: inv.bank,
            balanceCents: inv.balanceCents,
            monthlyCents: inv.monthlyCents,
            startMonth: inv.startMonth,
            aporteCents: active ? inv.monthlyCents : null,
            contributed: contributedByInvestment.get(inv.id) ?? false,
          };
        }),
        fixedExpenses: fixedRows.map(toExpense),
        variableExpenses: variableRows.map(toExpense),
      };
    },
  }),

  addIncome: defineAction({
    description: "Adds a salary or extra-income entry.",
    request: z.object({
      token: tokenField,
      label: z.string().trim().min(1, "Dê um nome à receita").max(60),
      amountCents: centsField,
      kind: z.enum(["salario", "extra"]),
      day: dayField.nullable().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.incomes)
        .values({
          label: args.label,
          amountCents: args.amountCents,
          kind: args.kind,
          day: args.day ?? null,
        })
        .returning({ id: schema.incomes.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar a receita.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateIncome: defineAction({
    description: "Edits an income entry (name, amount, kind, day, active).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      label: z.string().trim().min(1).max(60),
      amountCents: centsField,
      kind: z.enum(["salario", "extra"]),
      day: dayField.nullable().optional(),
      active: z.boolean(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.incomes)
        .set({
          label: args.label,
          amountCents: args.amountCents,
          kind: args.kind,
          day: args.day ?? null,
          active: args.active ? 1 : 0,
        })
        .where(eq(schema.incomes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteIncome: defineAction({
    description: "Deletes an income entry.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.incomes).where(eq(schema.incomes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addCard: defineAction({
    description: "Adds a credit card (bank, name, color, limit, due day).",
    request: z.object({
      token: tokenField,
      name: z.string().trim().min(1, "Dê um nome ao cartão").max(40),
      bank: z.string().trim().min(1, "Informe o banco").max(40),
      color: z.string().min(1).max(20),
      limitCents: centsField.nullable().optional(),
      dueDay: dayField,
      closingDay: dayField.nullable().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.cards)
        .values({
          name: args.name,
          bank: args.bank,
          color: args.color,
          limitCents: args.limitCents ?? null,
          dueDay: args.dueDay,
          closingDay: args.closingDay ?? null,
        })
        .returning({ id: schema.cards.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar o cartão.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateCard: defineAction({
    description: "Edits a credit card.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(40),
      bank: z.string().trim().min(1).max(40),
      color: z.string().min(1).max(20),
      limitCents: centsField.nullable().optional(),
      dueDay: dayField,
      closingDay: dayField.nullable().optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.cards)
        .set({
          name: args.name,
          bank: args.bank,
          color: args.color,
          limitCents: args.limitCents ?? null,
          dueDay: args.dueDay,
          closingDay: args.closingDay ?? null,
        })
        .where(eq(schema.cards.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteCard: defineAction({
    description: "Deletes a credit card and all its bills.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.installments)
        .where(eq(schema.installments.cardId, args.id));
      await db.delete(schema.bills).where(eq(schema.bills.cardId, args.id));
      await db.delete(schema.cards).where(eq(schema.cards.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setBillAmount: defineAction({
    description:
      "Sets (or updates) the bill amount for a card in a month, keeping its paid state.",
    request: z.object({
      token: tokenField,
      cardId: z.number().int().positive(),
      month: monthField,
      amountCents: centsField,
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.bills)
        .where(
          and(
            eq(schema.bills.cardId, args.cardId),
            eq(schema.bills.month, args.month),
          ),
        )
        .limit(1);
      const row = existing[0];
      if (row) {
        await db
          .update(schema.bills)
          .set({ amountCents: args.amountCents })
          .where(eq(schema.bills.id, row.id));
      } else {
        await db.insert(schema.bills).values({
          cardId: args.cardId,
          month: args.month,
          amountCents: args.amountCents,
        });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setBillPaid: defineAction({
    description: "Marks a card's bill for a month as paid or pending.",
    request: z.object({
      token: tokenField,
      cardId: z.number().int().positive(),
      month: monthField,
      paid: z.boolean(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.bills)
        .where(
          and(
            eq(schema.bills.cardId, args.cardId),
            eq(schema.bills.month, args.month),
          ),
        )
        .limit(1);
      const row = existing[0];
      if (!row) {
        // A bill made only of installments has no manual row yet; create a
        // zero-amount one just to hold the paid state.
        await db.insert(schema.bills).values({
          cardId: args.cardId,
          month: args.month,
          amountCents: 0,
          paid: args.paid ? 1 : 0,
          paidAt: args.paid ? new Date() : null,
        });
        ctx.invalidateQueries();
        return { ok: true };
      }
      await db
        .update(schema.bills)
        .set({
          paid: args.paid ? 1 : 0,
          paidAt: args.paid ? new Date() : null,
        })
        .where(eq(schema.bills.id, row.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addExpense: defineAction({
    description:
      "Adds a fixed expense (recurs monthly) or a variable expense (belongs to the given month).",
    request: z.object({
      token: tokenField,
      name: z.string().trim().min(1, "Dê um nome ao gasto").max(60),
      amountCents: centsField,
      kind: z.enum(["fixo", "variavel"]),
      category: z.string().trim().min(1).max(30),
      dueDay: dayField.nullable().optional(),
      month: monthField.nullable().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireSession(ctx, args.token);
      if (args.kind === "variavel" && !args.month) {
        throw new Error("Gasto variável precisa de um mês.");
      }
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.expenses)
        .values({
          name: args.name,
          amountCents: args.amountCents,
          kind: args.kind,
          category: args.category,
          dueDay: args.dueDay ?? null,
          month: args.kind === "variavel" ? (args.month ?? null) : null,
        })
        .returning({ id: schema.expenses.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar o gasto.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateExpense: defineAction({
    description: "Edits an expense (name, amount, category, due day).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(60),
      amountCents: centsField,
      category: z.string().trim().min(1).max(30),
      dueDay: dayField.nullable().optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.expenses)
        .set({
          name: args.name,
          amountCents: args.amountCents,
          category: args.category,
          dueDay: args.dueDay ?? null,
        })
        .where(eq(schema.expenses.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteExpense: defineAction({
    description: "Deletes an expense and its payment marks.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.expensePayments)
        .where(eq(schema.expensePayments.expenseId, args.id));
      await db.delete(schema.expenses).where(eq(schema.expenses.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setExpensePaid: defineAction({
    description: "Marks an expense as paid or pending for a given month.",
    request: z.object({
      token: tokenField,
      expenseId: z.number().int().positive(),
      month: monthField,
      paid: z.boolean(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.expensePayments)
        .where(
          and(
            eq(schema.expensePayments.expenseId, args.expenseId),
            eq(schema.expensePayments.month, args.month),
          ),
        )
        .limit(1);
      const row = existing[0];
      if (row) {
        await db
          .update(schema.expensePayments)
          .set({
            paid: args.paid ? 1 : 0,
            paidAt: args.paid ? new Date() : null,
          })
          .where(eq(schema.expensePayments.id, row.id));
      } else {
        await db.insert(schema.expensePayments).values({
          expenseId: args.expenseId,
          month: args.month,
          paid: args.paid ? 1 : 0,
          paidAt: args.paid ? new Date() : null,
        });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addInstallment: defineAction({
    description:
      "Adds an installment purchase on a card; its parcels are added automatically to that card's bills from the start month on.",
    request: z.object({
      token: tokenField,
      cardId: z.number().int().positive(),
      name: z.string().trim().min(1, "Dê um nome à compra parcelada").max(60),
      totalCents: centsField,
      count: z.number().int().min(2).max(60),
      startMonth: monthField,
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.installments)
        .values({
          cardId: args.cardId,
          name: args.name,
          totalCents: args.totalCents,
          count: args.count,
          startMonth: args.startMonth,
        })
        .returning({ id: schema.installments.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar o parcelamento.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateInstallment: defineAction({
    description: "Edits an installment purchase (card, name, total, count, start month).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      cardId: z.number().int().positive(),
      name: z.string().trim().min(1).max(60),
      totalCents: centsField,
      count: z.number().int().min(2).max(60),
      startMonth: monthField,
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.installments)
        .set({
          cardId: args.cardId,
          name: args.name,
          totalCents: args.totalCents,
          count: args.count,
          startMonth: args.startMonth,
        })
        .where(eq(schema.installments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteInstallment: defineAction({
    description: "Deletes an installment purchase; its parcels stop being added to bills.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.installments)
        .where(eq(schema.installments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addGoal: defineAction({
    description: "Creates a savings goal with a target amount and an optional deadline month.",
    request: z.object({
      token: tokenField,
      name: z.string().trim().min(1, "Dê um nome à meta").max(60),
      targetCents: centsField,
      deadlineMonth: monthField.nullable().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.goals)
        .values({
          name: args.name,
          targetCents: args.targetCents,
          deadlineMonth: args.deadlineMonth ?? null,
        })
        .returning({ id: schema.goals.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar a meta.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateGoal: defineAction({
    description: "Edits a savings goal (name, target, deadline month).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(60),
      targetCents: centsField,
      deadlineMonth: monthField.nullable().optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.goals)
        .set({
          name: args.name,
          targetCents: args.targetCents,
          deadlineMonth: args.deadlineMonth ?? null,
        })
        .where(eq(schema.goals.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteGoal: defineAction({
    description: "Deletes a savings goal.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.goals).where(eq(schema.goals.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adjustGoalSaved: defineAction({
    description:
      "Adds to or removes from the amount saved toward a goal (positive delta saves, negative withdraws; the saved amount never goes below zero).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      deltaCents: z.number().int().min(-999_999_999).max(999_999_999),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.goals)
        .where(eq(schema.goals.id, args.id))
        .limit(1);
      const goal = rows[0];
      if (!goal) throw new Error("Meta não encontrada.");
      const saved = Math.max(0, goal.savedCents + args.deltaCents);
      await db
        .update(schema.goals)
        .set({ savedCents: saved })
        .where(eq(schema.goals.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addInvestment: defineAction({
    description:
      "Adds an investment (caixinha, cofrinho, Tesouro…) with its current balance and an optional monthly contribution (aporte) starting in a given month.",
    request: z.object({
      token: tokenField,
      name: z.string().trim().min(1, "Dê um nome ao investimento").max(60),
      bank: z.string().trim().min(1, "Informe o banco ou corretora").max(40),
      balanceCents: centsField,
      monthlyCents: centsField.nullable().optional(),
      startMonth: monthField.nullable().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const monthly = args.monthlyCents ?? null;
      const result = await db
        .insert(schema.investments)
        .values({
          name: args.name,
          bank: args.bank,
          balanceCents: args.balanceCents,
          monthlyCents: monthly,
          startMonth: monthly != null ? (args.startMonth ?? null) : null,
        })
        .returning({ id: schema.investments.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar o investimento.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateInvestment: defineAction({
    description: "Edits an investment (name, bank, balance, monthly contribution, start month).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(60),
      bank: z.string().trim().min(1).max(40),
      balanceCents: centsField,
      monthlyCents: centsField.nullable().optional(),
      startMonth: monthField.nullable().optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const monthly = args.monthlyCents ?? null;
      await db
        .update(schema.investments)
        .set({
          name: args.name,
          bank: args.bank,
          balanceCents: args.balanceCents,
          monthlyCents: monthly,
          startMonth: monthly != null ? (args.startMonth ?? null) : null,
        })
        .where(eq(schema.investments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteInvestment: defineAction({
    description: "Deletes an investment and its monthly contribution marks.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.investmentContributions)
        .where(eq(schema.investmentContributions.investmentId, args.id));
      await db
        .delete(schema.investments)
        .where(eq(schema.investments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adjustInvestmentBalance: defineAction({
    description:
      "Adds to or removes from an investment's balance (positive delta is a deposit/aporte, negative is a withdrawal/resgate; the balance never goes below zero).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      deltaCents: z.number().int().min(-999_999_999).max(999_999_999),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.investments)
        .where(eq(schema.investments.id, args.id))
        .limit(1);
      const inv = rows[0];
      if (!inv) throw new Error("Investimento não encontrado.");
      const balance = Math.max(0, inv.balanceCents + args.deltaCents);
      await db
        .update(schema.investments)
        .set({ balanceCents: balance })
        .where(eq(schema.investments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setInvestmentContributed: defineAction({
    description:
      "Marks whether the monthly contribution (aporte) of an investment was made in a given month.",
    request: z.object({
      token: tokenField,
      investmentId: z.number().int().positive(),
      month: monthField,
      contributed: z.boolean(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<Ok> {
      await requireSession(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.investmentContributions)
        .where(
          and(
            eq(schema.investmentContributions.investmentId, args.investmentId),
            eq(schema.investmentContributions.month, args.month),
          ),
        )
        .limit(1);
      const row = existing[0];
      if (row) {
        await db
          .update(schema.investmentContributions)
          .set({
            contributed: args.contributed ? 1 : 0,
            contributedAt: args.contributed ? new Date() : null,
          })
          .where(eq(schema.investmentContributions.id, row.id));
      } else {
        await db.insert(schema.investmentContributions).values({
          investmentId: args.investmentId,
          month: args.month,
          contributed: args.contributed ? 1 : 0,
          contributedAt: args.contributed ? new Date() : null,
        });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
