import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

const num = (v: any) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const int = (v: any, d = 1) => { const n = parseInt(String(v), 10); return Number.isFinite(n) ? n : d; };
const str = (v: any) => String(v ?? "").trim();
const day = (v: any, d = 10) => Math.min(31, Math.max(1, int(v, d)));
const color = (v: any) => (/^#[0-9a-f]{6}$/i.test(str(v)) ? str(v) : "#0f766e");
const cardData = (data: any) => ({
  name: str(data.name) || "Cartão",
  bank: str(data.bank),
  color: color(data.color),
  limit: data.limit ? Math.max(0, num(data.limit)) : null,
  dueDay: day(data.dueDay),
  closingDay: data.closingDay ? day(data.closingDay) : null,
});

async function ownCard(userId: string, cardId: string) {
  const c = await prisma.card.findFirst({ where: { id: cardId, userId } });
  if (!c) throw new Error("Cartão não encontrado");
  return c;
}

export async function POST(req: Request) {
  const userId = currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { type, data = {} } = await req.json().catch(() => ({}));
  try {
    switch (type) {
      case "income":
        await prisma.income.create({ data: { userId, name: str(data.name) || "Receita", amount: num(data.amount), day: int(data.day), recurring: data.recurring !== false, month: data.recurring === false ? str(data.month) : null } });
        break;
      case "card":
        await prisma.card.create({ data: { userId, ...cardData(data) } });
        break;
      case "updateCard": {
        // Só edita cartão do próprio usuário; faturas e parcelamentos ficam intactos.
        const card = await ownCard(userId, str(data.id));
        await prisma.card.update({ where: { id: card.id }, data: cardData(data) });
        break;
      }
      case "bill": {
        await ownCard(userId, str(data.cardId));
        await prisma.bill.upsert({ where: { cardId_month: { cardId: str(data.cardId), month: str(data.month) } }, create: { cardId: str(data.cardId), month: str(data.month), amount: num(data.amount) }, update: { amount: num(data.amount) } });
        break;
      }
      case "installment":
        await ownCard(userId, str(data.cardId));
        await prisma.installment.create({ data: { cardId: str(data.cardId), name: str(data.name) || "Parcelamento", total: num(data.total), count: Math.max(1, int(data.count)), startMonth: str(data.startMonth) } });
        break;
      case "expense":
        await prisma.expense.create({ data: { userId, name: str(data.name) || "Gasto", amount: num(data.amount), category: str(data.category) || "Outros", kind: data.kind === "variable" ? "variable" : "fixed", month: data.kind === "variable" ? str(data.month) : null, dueDay: data.dueDay ? int(data.dueDay) : null } });
        break;
      case "goal":
        await prisma.goal.create({ data: { userId, name: str(data.name) || "Meta", target: num(data.target), saved: num(data.saved), deadlineMonth: str(data.deadlineMonth) || null } });
        break;
      case "investment":
        await prisma.investment.create({ data: { userId, name: str(data.name) || "Investimento", bank: str(data.bank), balance: num(data.balance), monthlyAmount: num(data.monthlyAmount), startMonth: str(data.startMonth) } });
        break;
      case "updateIncome": {
        const inc = await prisma.income.findFirst({ where: { id: str(data.id), userId } });
        if (!inc) throw new Error("Receita não encontrada");
        const recurring = data.recurring !== false;
        await prisma.income.update({ where: { id: inc.id }, data: { name: str(data.name) || "Receita", amount: num(data.amount), day: int(data.day), recurring, month: recurring ? null : (str(data.month) || inc.month) } });
        break;
      }
      case "updateExpense": {
        const exp = await prisma.expense.findFirst({ where: { id: str(data.id), userId } });
        if (!exp) throw new Error("Gasto não encontrado");
        if (exp.source) throw new Error("Esse gasto vem do app de mercado e é atualizado sozinho.");
        const kind = data.kind === "variable" ? "variable" : "fixed";
        // Não toca em ExpensePayment: o estado pago de cada mês é preservado.
        await prisma.expense.update({ where: { id: exp.id }, data: { name: str(data.name) || "Gasto", amount: num(data.amount), category: str(data.category) || "Outros", kind, month: kind === "variable" ? (str(data.month) || exp.month) : null, dueDay: data.dueDay ? int(data.dueDay) : null } });
        break;
      }
      case "toggleBillPaid": {
        await ownCard(userId, str(data.cardId));
        const existing = await prisma.bill.findUnique({ where: { cardId_month: { cardId: str(data.cardId), month: str(data.month) } } });
        await prisma.bill.upsert({ where: { cardId_month: { cardId: str(data.cardId), month: str(data.month) } }, create: { cardId: str(data.cardId), month: str(data.month), amount: 0, paid: true }, update: { paid: !existing?.paid } });
        break;
      }
      case "toggleExpensePaid": {
        const exp = await prisma.expense.findFirst({ where: { id: str(data.expenseId), userId } });
        if (!exp) throw new Error("Gasto não encontrado");
        const existing = await prisma.expensePayment.findUnique({ where: { expenseId_month: { expenseId: exp.id, month: str(data.month) } } });
        await prisma.expensePayment.upsert({ where: { expenseId_month: { expenseId: exp.id, month: str(data.month) } }, create: { expenseId: exp.id, month: str(data.month), paid: true }, update: { paid: !existing?.paid } });
        break;
      }
      case "toggleContribution": {
        const inv = await prisma.investment.findFirst({ where: { id: str(data.investmentId), userId } });
        if (!inv) throw new Error("Investimento não encontrado");
        const existing = await prisma.investmentContribution.findUnique({ where: { investmentId_month: { investmentId: inv.id, month: str(data.month) } } });
        const done = !existing?.done;
        await prisma.$transaction([
          prisma.investmentContribution.upsert({ where: { investmentId_month: { investmentId: inv.id, month: str(data.month) } }, create: { investmentId: inv.id, month: str(data.month), amount: inv.monthlyAmount, done: true }, update: { done } }),
          prisma.investment.update({ where: { id: inv.id }, data: { balance: inv.balance + (done ? inv.monthlyAmount : -inv.monthlyAmount) } }),
        ]);
        break;
      }
      case "adjustGoal": {
        const goal = await prisma.goal.findFirst({ where: { id: str(data.id), userId } });
        if (!goal) throw new Error("Meta não encontrada");
        await prisma.goal.update({ where: { id: goal.id }, data: { saved: Math.max(0, goal.saved + num(data.delta)) } });
        break;
      }
      case "adjustInvestment": {
        const inv = await prisma.investment.findFirst({ where: { id: str(data.id), userId } });
        if (!inv) throw new Error("Investimento não encontrado");
        await prisma.investment.update({ where: { id: inv.id }, data: { balance: Math.max(0, inv.balance + num(data.delta)) } });
        break;
      }
      default:
        return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Erro" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const userId = currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { type, id } = await req.json().catch(() => ({}));
  const where = { id: str(id), userId };
  try {
    if (type === "income") await prisma.income.deleteMany({ where });
    else if (type === "card") await prisma.card.deleteMany({ where });
    else if (type === "expense") await prisma.expense.deleteMany({ where: { ...where, source: null } });
    else if (type === "goal") await prisma.goal.deleteMany({ where });
    else if (type === "investment") await prisma.investment.deleteMany({ where });
    else if (type === "installment") {
      const inst = await prisma.installment.findFirst({ where: { id: str(id), card: { userId } } });
      if (inst) await prisma.installment.delete({ where: { id: inst.id } });
    } else return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Erro" }, { status: 400 });
  }
}
