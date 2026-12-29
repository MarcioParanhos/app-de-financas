// Cálculo do "Posso comprar isso?".
//
// Projeta quanto sobra em cada um dos próximos meses usando os
// dados já carregados da conta e desconta a parcela simulada nos
// meses em que ela cairia. É uma estimativa para decidir antes de
// parcelar, não uma promessa: compras futuras fora do app, renda
// que muda e gastos novos não entram na conta.
//
// Premissas da projeção:
// - Receitas recorrentes entram todo mês; receita de um mês só
//   entra naquele mês.
// - Contas fixas entram todo mês. Gastos variáveis do mês inicial
//   entram como estão; nos meses seguintes entra a média dos
//   últimos meses com gasto variável, como estimativa do dia a dia.
// - Cartões: parcelamentos cadastrados entram nos meses deles e
//   a fatura informada soma a parte fora das parcelas, sem contar
//   parcela duas vezes. Em mês sem fatura informada, a parte fora das
//   parcelas é estimada pela última fatura conhecida do cartão,
//   para a projeção não fingir que o cartão fica zerado.
// - Aportes mensais de investimentos ativos saem da sobra, igual
//   ao Balanço.
// - Sem receita recorrente cadastrada, a pessoa pode informar
//   quanto sobra por mês hoje; a projeção parte desse valor e
//   ajusta só o efeito dos parcelamentos que terminam ou começam.

export type SimulatorIncome = { amount: number; recurring: boolean; month?: string | null; active: boolean };
export type SimulatorExpense = { amount: number; kind: string; month?: string | null; active: boolean };
export type SimulatorBill = { month: string; amount: number };
export type SimulatorInstallment = { name: string; total: number; count: number; startMonth: string };
export type SimulatorCard = { id: string; name: string; bills: SimulatorBill[]; installments: SimulatorInstallment[] };
export type SimulatorInvestment = { monthlyAmount: number; startMonth: string; active: boolean };
export type SimulatorData = {
  incomes: SimulatorIncome[];
  expenses: SimulatorExpense[];
  cards: SimulatorCard[];
  investments?: SimulatorInvestment[];
};

export type SimulationInput = {
  startMonth: string; // "AAAA-MM" do mês inicial da projeção
  value: number; // valor total da compra
  count: number; // número de parcelas (1 = à vista)
  delayMonths: number; // 0 = agora ou próxima fatura
  manualLeftover?: number | null; // quanto sobra por mês hoje, quando não há receita cadastrada
};

export type SimulationMonth = {
  month: string;
  base: number; // sobra projetada sem a compra
  parcel: number; // parcela simulada neste mês (0 fora do período)
  leftover: number; // sobra com a compra
};

export type WaitSuggestion = {
  delayMonths: number; // esperar quantos meses a partir do mês inicial
  freeMonth: string; // mês em que o dinheiro libera
  freedAmount: number; // quanto libera por mês
  installmentName: string;
};

export type SimulationResult = {
  months: SimulationMonth[];
  parcelValue: number;
  tightest: SimulationMonth;
  verdict: "good" | "tight" | "bad";
  hasRecurringIncome: boolean;
  usedManualLeftover: boolean;
  waitSuggestion: WaitSuggestion | null;
};

const MAX_HORIZON = 24;

export const addMonthsKey = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const monthDiffKey = (a: string, b: string) => {
  const [ay, am] = a.split("-").map(Number);
  const [by, bm] = b.split("-").map(Number);
  return (by - ay) * 12 + (bm - am);
};

const round2 = (v: number) => Math.round(v * 100) / 100;

// Soma das parcelas cadastradas de todos os cartões num mês.
export function installmentsTotalAt(data: SimulatorData, month: string): number {
  let sum = 0;
  for (const card of data.cards) {
    for (const p of card.installments) {
      const idx = monthDiffKey(p.startMonth, month);
      if (idx >= 0 && idx < p.count) sum += p.total / p.count;
    }
  }
  return sum;
}

// total fechado. Sem fatura no mês, estima a parte fora das
// parcelas pela última fatura conhecida até aquele mês.
function cardTotalAt(card: SimulatorCard, month: string): number {
  const parcels = card.installments.reduce((s, p) => {
    const idx = monthDiffKey(p.startMonth, month);
    return idx >= 0 && idx < p.count ? s + p.total / p.count : s;
  }, 0);
  const bill = card.bills.find((b) => b.month === month);
  if (bill) return (bill.amount || 0) + parcels;
  // Última fatura conhecida: a parte fora das parcelas dela vira a
  // estimativa das compras avulsas dos meses seguintes.
  const past = card.bills
    .filter((b) => monthDiffKey(b.month, month) > 0)
    .sort((a, b) => monthDiffKey(b.month, a.month));
  if (!past.length) return parcels;
  const last = past[0];
  const avulso = last.amount || 0;
  return avulso + parcels;
}

// Estimativa de gasto variável para meses futuros: média dos
// últimos até 3 meses com gasto variável, até o mês inicial.
function variableEstimate(data: SimulatorData, startMonth: string): number {
  const byMonth = new Map<string, number>();
  for (const e of data.expenses) {
    if (!e.active || e.kind !== "variable" || !e.month) continue;
    if (monthDiffKey(e.month, startMonth) < 0) continue;
    byMonth.set(e.month, (byMonth.get(e.month) || 0) + e.amount);
  }
  const months = [...byMonth.keys()].sort().slice(-3);
  if (!months.length) return 0;
  return months.reduce((s, m) => s + (byMonth.get(m) || 0), 0) / months.length;
}

// Sobra projetada de um mês sem a compra simulada.
function baseLeftoverAt(data: SimulatorData, startMonth: string, month: string, varEstimate: number): number {
  const income = data.incomes
    .filter((i) => i.active && (i.recurring || i.month === month))
    .reduce((s, i) => s + i.amount, 0);
  const fixed = data.expenses
    .filter((e) => e.active && e.kind === "fixed" && (!e.month || monthDiffKey(e.month, month) >= 0))
    .reduce((s, e) => s + e.amount, 0);
  const variable = month === startMonth
    ? data.expenses.filter((e) => e.active && e.kind === "variable" && e.month === month).reduce((s, e) => s + e.amount, 0)
    : varEstimate;
  const cards = data.cards.reduce((s, c) => s + cardTotalAt(c, month), 0);
  const invest = (data.investments || [])
    .filter((i) => i.active && monthDiffKey(i.startMonth, month) >= 0)
    .reduce((s, i) => s + i.monthlyAmount, 0);
  return income - fixed - variable - cards - invest;
}

// Próximo parcelamento atual que termina e libera dinheiro.
// Escolhe a liberação mais próxima com valor relevante; se houver
// outra bem maior logo depois, prefere a maior.
export function findWaitSuggestion(data: SimulatorData, startMonth: string): WaitSuggestion | null {
  const candidates: WaitSuggestion[] = [];
  for (const card of data.cards) {
    for (const p of card.installments) {
      const lastMonth = addMonthsKey(p.startMonth, p.count - 1);
      const freeMonth = addMonthsKey(lastMonth, 1);
      const delay = monthDiffKey(startMonth, freeMonth);
      const freed = p.total / p.count;
      if (delay > 0 && delay <= 12 && freed >= 30) {
        candidates.push({ delayMonths: delay, freeMonth, freedAmount: round2(freed), installmentName: p.name });
      }
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => a.delayMonths - b.delayMonths || b.freedAmount - a.freedAmount);
  const nearest = candidates[0];
  const biggerSoon = candidates.find((c) => c.delayMonths <= nearest.delayMonths + 2 && c.freedAmount >= nearest.freedAmount * 1.8);
  return biggerSoon || nearest;
}

export function simulatePurchase(data: SimulatorData, input: SimulationInput): SimulationResult {
  const value = Math.max(0, input.value || 0);
  const count = Math.min(60, Math.max(1, Math.round(input.count || 1)));
  const delay = Math.min(12, Math.max(0, Math.round(input.delayMonths || 0)));
  const parcelValue = count > 0 ? value / count : 0;
  const horizon = Math.min(MAX_HORIZON, Math.max(6, delay + count));
  const hasRecurringIncome = data.incomes.some((i) => i.active && i.recurring && i.amount > 0);
  const usedManualLeftover = !hasRecurringIncome && input.manualLeftover != null && Number.isFinite(input.manualLeftover);
  const varEstimate = variableEstimate(data, input.startMonth);
  const startInstallments = installmentsTotalAt(data, input.startMonth);

  const months: SimulationMonth[] = [];
  for (let i = 0; i < horizon; i++) {
    const month = addMonthsKey(input.startMonth, i);
    const base = usedManualLeftover
      ? (input.manualLeftover as number) + (startInstallments - installmentsTotalAt(data, month))
      : baseLeftoverAt(data, input.startMonth, month, varEstimate);
    const parcel = i >= delay && i < delay + count ? parcelValue : 0;
    months.push({ month, base: round2(base), parcel: round2(parcel), leftover: round2(base - parcel) });
  }

  const tightest = months.reduce((min, m) => (m.leftover < min.leftover ? m : min), months[0]);
  // Limiares do veredito: negativo não cabe; folga menor que
  // R$ 150 ou 5% da renda recorrente é aperto, porque qualquer
  // imprevisto pequeno estoura o mês; acima disso, cabe tranquilo.
  const recurringIncome = data.incomes.filter((i) => i.active && i.recurring).reduce((s, i) => s + i.amount, 0);
  const tightThreshold = Math.max(150, recurringIncome * 0.05);
  const verdict: SimulationResult["verdict"] = tightest.leftover < 0 ? "bad" : tightest.leftover < tightThreshold ? "tight" : "good";

  return {
    months,
    parcelValue: round2(parcelValue),
    tightest,
    verdict,
    hasRecurringIncome,
    usedManualLeftover,
    waitSuggestion: findWaitSuggestion(data, input.startMonth),
  };
}
