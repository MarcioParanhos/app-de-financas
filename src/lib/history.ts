// Histórico de gastos sem inventar passado.
//
// Conta criada hoje não mostra meses anteriores ao cadastro como se
// já gastasse. Conta fixa nova guarda o mês em que nasceu no campo
// month e só entra daí em diante. Conta fixa antiga, sem month,
// continua entrando em todos os meses do histórico da conta, para
// não quebrar o histórico legítimo de quem já usa há meses.
// Lançamento com mês próprio, como variável, fatura e parcelamento,
// pode estender o começo para antes da criação da conta quando a
// pessoa cadastrou algo de um mês passado de propósito.

export type HistoryExpense = {
  amount: number;
  kind: string;
  month?: string | null;
  active: boolean;
};
export type HistoryCard = {
  bills: { month: string; amount: number }[];
  installments: { total: number; count: number; startMonth: string }[];
};
export type HistoryData = { expenses: HistoryExpense[]; cards: HistoryCard[] };
export type HistoryRow = { month: string; out: number };

export const addMonthsKey = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const isMonth = (m: unknown): m is string => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m ?? ""));

// Primeiro mês que o histórico pode mostrar: o mês de criação da
// conta, ou um mês anterior se houver lançamento datado nele.
export function historyStartMonth(data: HistoryData, accountStartMonth?: string | null): string | null {
  const dated: string[] = [];
  for (const e of data.expenses) {
    if (e.active && e.kind === "variable" && isMonth(e.month)) dated.push(e.month);
  }
  for (const c of data.cards) {
    for (const b of c.bills) if (isMonth(b.month)) dated.push(b.month);
    for (const p of c.installments) if (isMonth(p.startMonth)) dated.push(p.startMonth);
  }
  const account = isMonth(accountStartMonth) ? accountStartMonth : null;
  if (!dated.length) return account;
  const earliestDated = dated.sort()[0];
  if (!account) return earliestDated;
  return earliestDated < account ? earliestDated : account;
}

export function historyOutAt(data: HistoryData, month: string): number {
  const expenses = data.expenses
    .filter(e => e.active && (e.kind === "variable"
      ? e.month === month
      : !isMonth(e.month) || month >= e.month))
    .reduce((sum, e) => sum + e.amount, 0);
  const cards = data.cards.reduce((sum, c) => {
    const bill = c.bills.find(b => b.month === month);
    const parcels = c.installments.reduce((acc, p) => {
      const start = p.startMonth;
      if (!isMonth(start)) return acc;
      const [sy, sm] = start.split("-").map(Number);
      const [y, mo] = month.split("-").map(Number);
      const idx = (y - sy) * 12 + (mo - sm);
      return idx >= 0 && idx < p.count ? acc + p.total / p.count : acc;
    }, 0);
    return sum + (bill?.amount || 0) + parcels;
  }, 0);
  return expenses + cards;
}

// Últimos 6 meses até o mês aberto, cortando o que é anterior ao
// começo real da conta. Conta nova mostra só o mês atual.
export function historyRows(data: HistoryData, month: string, accountStartMonth?: string | null): HistoryRow[] {
  const start = historyStartMonth(data, accountStartMonth);
  return Array.from({ length: 6 }, (_, i) => addMonthsKey(month, i - 5))
    .filter(m => !start || m >= start)
    .map(m => ({ month: m, out: historyOutAt(data, m) }));
}

// Comparação só com mês anterior real dentro do histórico.
export function historyDiff(rows: HistoryRow[]): number | null {
  if (rows.length < 2) return null;
  const current = rows[rows.length - 1];
  const previous = rows[rows.length - 2];
  if (!previous || previous.out <= 0) return null;
  return Math.round(((current.out - previous.out) / previous.out) * 100);
}
