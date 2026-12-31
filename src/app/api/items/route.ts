import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import { errorResponse, userError } from "@/lib/errors";
import { requireGoalSlot, requirePremium } from "@/lib/plan-server";
import { parseMoneyInput } from "@/lib/money-input";
import { parseEmotion } from "@/lib/emotion";

// Limites básicos de entrada (segurança/higiene, sem mudar o uso
// normal): textos com tamanho máximo, valores dentro de uma faixa
// sã e mês no formato AAAA-MM que a interface sempre envia.
const MAX_AMOUNT = 999_999_999;
const num = (v: any) => { const n = parseMoneyInput(v); return n === null ? 0 : Math.min(MAX_AMOUNT, Math.max(-MAX_AMOUNT, n)); };
const money = (v: any) => Math.max(0, num(v));
// Valor obrigatório inválido ou zerado volta como erro explicado,
// nunca vira lançamento de R$ 0,00 em silêncio.
const requiredMoney = (v: any, message: string) => {
  const n = parseMoneyInput(v);
  if (n === null || n <= 0) throw userError(message);
  return Math.min(MAX_AMOUNT, n);
};
const int = (v: any, d = 1) => { const n = parseInt(String(v), 10); return Number.isFinite(n) ? n : d; };
const str = (v: any, max = 120) => String(v ?? "").trim().slice(0, max);
const day = (v: any, d = 10) => Math.min(31, Math.max(1, int(v, d)));
const month = (v: any) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(str(v, 7)) ? str(v, 7) : "");
const color = (v: any) => (/^#[0-9a-f]{6}$/i.test(str(v)) ? str(v) : "#0f766e");
const cardData = (data: any) => ({
  name: str(data.name) || "Cartão",
  bank: str(data.bank, 60),
  color: color(data.color),
  limit: data.limit ? money(data.limit) : null,
  dueDay: day(data.dueDay),
  closingDay: data.closingDay ? day(data.closingDay) : null,
});

// Marcação de como a compra aconteceu: só os cinco valores fechados
// de src/lib/emotion.ts. Vazio é sem marcação, qualquer outra coisa
// volta como erro explicado e nada é gravado.
const emotion = (v: any) => {
  const parsed = parseEmotion(v);
  if (parsed.invalid) throw userError("Escolha como foi essa compra: necessidade, impulso, ansioso, recompensa ou planejada. Ou deixe sem marcar.");
  return parsed.value;
};

async function ownCard(userId: string, cardId: string) {
  const c = await prisma.card.findFirst({ where: { id: cardId, userId } });
  if (!c) throw userError("Cartão não encontrado");
  return c;
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { type, data = {} } = await req.json().catch(() => ({}));
  try {
    switch (type) {
      case "income":
        await prisma.income.create({ data: { userId, name: str(data.name) || "Receita", amount: requiredMoney(data.amount, "Informe o valor da receita maior que zero. Exemplo: 1.500,00."), day: day(data.day, 1), recurring: data.recurring !== false, month: data.recurring === false ? (month(data.month) || null) : null } });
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
        // Valor da fatura fora dos parcelamentos cadastrados.
        await prisma.$transaction(async (tx: any) => {
          const bill = await tx.bill.upsert({ where: { cardId_month: { cardId: str(data.cardId), month: month(data.month) } }, create: { cardId: str(data.cardId), month: month(data.month), amount: money(data.amount) }, update: { amount: money(data.amount) } });
        });
        break;
      }
      case "installment":
        await ownCard(userId, str(data.cardId));
        await prisma.installment.create({ data: { cardId: str(data.cardId), name: str(data.name) || "Parcelamento", total: requiredMoney(data.total, "Informe o valor total maior que zero. Exemplo: 1.500,00."), count: Math.min(360, Math.max(1, int(data.count))), startMonth: month(data.startMonth), emotion: emotion(data.emotion) } });
        break;
      case "expense": {
        // Conta fixa guarda o mês em que nasceu no campo month: o
        // histórico só conta ela daí em diante, sem inventar passado.
        // Se a pessoa confirmou que já pagou neste mês, nasce paga.
        const kind = data.kind === "variable" ? "variable" : "fixed";
        // Gasto variável novo exige o mês escolhido na tela, que
        // nasce no mês que a pessoa está vendo. Sem mês válido,
        // recusa em vez de cair no mês atual ou ficar invisível.
        if (kind === "variable" && !month(data.month)) throw userError("Informe o mês do gasto.");
        const startMonth = month(data.month) || null;
        // Marcação de emoção só no gasto variável: conta fixa é
        // obrigação que se repete, não decisão de compra do mês.
        const markedEmotion = emotion(data.emotion);
        const created = await prisma.expense.create({ data: { userId, name: str(data.name) || "Gasto", amount: requiredMoney(data.amount, "Informe o valor maior que zero. Exemplo: 1.500,00."), category: str(data.category, 60) || "Outros", kind, month: startMonth, dueDay: data.dueDay ? day(data.dueDay) : null, emotion: kind === "variable" ? markedEmotion : null } });
        if (kind === "fixed" && data.paidThisMonth === true && startMonth) {
          await prisma.expensePayment.create({ data: { expenseId: created.id, month: startMonth, paid: true } });
        }
        break;
      }
      case "goal":
        // Free: 1 meta. Premium: ilimitadas. As que já existem
        // continuam visíveis e editáveis em qualquer plano.
        await requireGoalSlot(userId);
        await prisma.goal.create({ data: { userId, name: str(data.name) || "Meta", target: requiredMoney(data.target, "Informe o valor alvo maior que zero. Exemplo: 1.500,00."), saved: money(data.saved), deadlineMonth: month(data.deadlineMonth) || null } });
        break;
      case "investment":
        await requirePremium(userId, "investments");
        await prisma.investment.create({ data: { userId, name: str(data.name) || "Investimento", bank: str(data.bank, 60), balance: money(data.balance), monthlyAmount: money(data.monthlyAmount), startMonth: month(data.startMonth) } });
        break;
      case "updateIncome": {
        const inc = await prisma.income.findFirst({ where: { id: str(data.id), userId } });
        if (!inc) throw userError("Receita não encontrada");
        const recurring = data.recurring !== false;
        await prisma.income.update({ where: { id: inc.id }, data: { name: str(data.name) || "Receita", amount: requiredMoney(data.amount, "Informe o valor da receita maior que zero. Exemplo: 1.500,00."), day: day(data.day, 1), recurring, month: recurring ? null : (month(data.month) || inc.month) } });
        break;
      }
      case "updateExpense": {
        const exp = await prisma.expense.findFirst({ where: { id: str(data.id), userId } });
        if (!exp) throw userError("Gasto não encontrado");
        if (exp.source) throw userError("Esse gasto vem do app de mercado e é atualizado sozinho.");
        const kind = data.kind === "variable" ? "variable" : "fixed";
        // Não toca em ExpensePayment: o estado pago de cada mês é preservado.
        // Virar conta fixa limpa a marcação junto: ela só existe no
        // gasto variável. Remover a marcação na edição grava null.
        const markedEmotion = emotion(data.emotion);
        await prisma.expense.update({ where: { id: exp.id }, data: { name: str(data.name) || "Gasto", amount: requiredMoney(data.amount, "Informe o valor maior que zero. Exemplo: 1.500,00."), category: str(data.category, 60) || "Outros", kind, month: kind === "variable" ? (month(data.month) || exp.month) : (exp.month || month(data.month) || null), dueDay: data.dueDay ? day(data.dueDay) : null, emotion: kind === "variable" ? markedEmotion : null } });
        break;
      }
      case "addToExpense": {
        // Adicionar valor a um gasto variável que já existe, por
        // exemplo combustível abastecido várias vezes no mês. A soma
        // é incremento atômico no banco, sem duplicar lançamento e
        // sem tocar em categoria, mês ou estado de pago. Cada soma
        // fica registrada para conferir depois no modal.
        const raw = parseMoneyInput(data.delta) ?? NaN;
        const delta = Math.round(raw * 100) / 100;
        if (!Number.isFinite(raw) || delta <= 0) throw userError("Informe um valor maior que zero para adicionar.");
        if (delta > MAX_AMOUNT) throw userError("Esse valor é alto demais para adicionar.");
        const exp = await prisma.expense.findFirst({ where: { id: str(data.id), userId } });
        if (!exp) throw userError("Gasto não encontrado");
        if (exp.source) throw userError("Esse gasto vem do app de mercado e é atualizado sozinho.");
        if (exp.kind !== "variable" || !exp.active) throw userError("Só dá para adicionar valor em gasto variável deste mês.");
        if (exp.amount + delta > MAX_AMOUNT) throw userError("Esse valor é alto demais para adicionar.");
        await prisma.$transaction(async (tx: any) => {
          const updated = await tx.expense.updateMany({
            where: { id: exp.id, userId, kind: "variable", source: null, active: true },
            data: { amount: { increment: delta } },
          });
          if (updated.count === 0) throw userError("Gasto não encontrado");
          await tx.expenseAddition.create({ data: { expenseId: exp.id, amount: delta } });
        });
        break;
      }
      case "removeExpenseAddition": {
        // Desfazer uma adição feita por engano: subtrai o valor da
        // adição do total do lançamento e apaga o registro, tudo na
        // mesma transação. Só vale para gasto variável manual do
        // próprio usuário; adição desconhecida ou de outra pessoa
        // recebe o mesmo erro genérico de não encontrada. Se o total
        // tiver sido editado à mão para menos que a adição, o total
        // para em zero, nunca fica negativo.
        await prisma.$transaction(async (tx: any) => {
          const addition = await tx.expenseAddition.findFirst({
            where: { id: str(data.id), expense: { userId, source: null, kind: "variable" } },
            include: { expense: true },
          });
          if (!addition) throw userError("Adição não encontrada");
          const amount = Math.max(0, Math.round((addition.expense.amount - addition.amount) * 100) / 100);
          await tx.expense.update({ where: { id: addition.expenseId }, data: { amount } });
          await tx.expenseAddition.delete({ where: { id: addition.id } });
        });
        break;
      }
      case "toggleBillPaid": {
        await ownCard(userId, str(data.cardId));
        const existing = await prisma.bill.findUnique({ where: { cardId_month: { cardId: str(data.cardId), month: month(data.month) } } });
        await prisma.bill.upsert({ where: { cardId_month: { cardId: str(data.cardId), month: month(data.month) } }, create: { cardId: str(data.cardId), month: month(data.month), amount: 0, paid: true }, update: { paid: !existing?.paid } });
        break;
      }
      case "toggleExpensePaid": {
        const exp = await prisma.expense.findFirst({ where: { id: str(data.expenseId), userId } });
        if (!exp) throw userError("Gasto não encontrado");
        const existing = await prisma.expensePayment.findUnique({ where: { expenseId_month: { expenseId: exp.id, month: month(data.month) } } });
        await prisma.expensePayment.upsert({ where: { expenseId_month: { expenseId: exp.id, month: month(data.month) } }, create: { expenseId: exp.id, month: month(data.month), paid: true }, update: { paid: !existing?.paid } });
        break;
      }
      case "toggleContribution": {
        await requirePremium(userId, "investments");
        const inv = await prisma.investment.findFirst({ where: { id: str(data.investmentId), userId } });
        if (!inv) throw userError("Investimento não encontrado");
        const existing = await prisma.investmentContribution.findUnique({ where: { investmentId_month: { investmentId: inv.id, month: month(data.month) } } });
        const done = !existing?.done;
        await prisma.$transaction([
          prisma.investmentContribution.upsert({ where: { investmentId_month: { investmentId: inv.id, month: month(data.month) } }, create: { investmentId: inv.id, month: month(data.month), amount: inv.monthlyAmount, done: true }, update: { done } }),
          prisma.investment.update({ where: { id: inv.id }, data: { balance: inv.balance + (done ? inv.monthlyAmount : -inv.monthlyAmount) } }),
        ]);
        break;
      }
      case "adjustGoal": {
        if (!parseMoneyInput(data.delta)) throw userError("Informe um valor diferente de zero. Exemplo: 100,00 ou -50,00 para retirar.");
        const goal = await prisma.goal.findFirst({ where: { id: str(data.id), userId } });
        if (!goal) throw userError("Meta não encontrada");
        await prisma.goal.update({ where: { id: goal.id }, data: { saved: Math.max(0, goal.saved + num(data.delta)) } });
        break;
      }
      case "adjustInvestment": {
        await requirePremium(userId, "investments");
        if (!parseMoneyInput(data.delta)) throw userError("Informe um valor diferente de zero. Exemplo: 100,00 ou -50,00 para retirar.");
        const inv = await prisma.investment.findFirst({ where: { id: str(data.id), userId } });
        if (!inv) throw userError("Investimento não encontrado");
        await prisma.investment.update({ where: { id: inv.id }, data: { balance: Math.max(0, inv.balance + num(data.delta)) } });
        break;
      }
      default:
        return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return errorResponse(e);
  }
}

export async function DELETE(req: Request) {
  const userId = await currentUserId();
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
    return errorResponse(e);
  }
}
