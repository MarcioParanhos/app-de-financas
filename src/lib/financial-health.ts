// Saúde financeira do MyFinzy: nota de 0 a 100 calculada no aparelho
// a partir dos dados já carregados, sem salvar nada no banco.
//
// A nota usa só o que está cadastrado no MyFinzy. Espaços não entram.
// Dívida aqui é fatura, parcela e conta cadastrada, nunca uma dívida
// que o app não enxerga. Falta de dado não vira nota baixa: sem receita
// ou sem contas cadastradas não há nota, e sem histórico de pagamentos
// a nota sai parcial, com os pesos dos fatores que dá para provar.
//
// Pesos (somam 100):
// - Comprometimento da renda: 30. Contas fixas e faturas do mês sobre
//   a renda. Até 45% nota cheia, 60% vale 75%, 75% vale 45%, 90% vale
//   20% e 105% ou mais zera o fator.
// - Percentual de economia: 25. O que sobra depois de todas as contas,
//   incluindo o aporte planejado, sobre a renda. 20% ou mais nota
//   cheia, 10% vale 70%, 5% vale 45%, 0% vale 15% e sobra negativa
//   zera o fator.
// - Controle de gastos: 20. Gastos variáveis sobre a renda. Até 12%
//   nota cheia, 20% vale 70%, 30% vale 40% e 45% ou mais zera.
// - Dívidas existentes: 15. Parcelas do mês sobre a renda (60% do
//   fator) e saldo de parcelas que ainda faltam sobre a renda (40%).
//   Parcela até 5% da renda é leve, 20% pesa e 35% zera essa parte.
//   Saldo até meia renda é leve, duas rendas pesa e quatro zera.
// - Regularidade financeira: 10. Contas fixas e faturas vencidas e
//   marcadas como pagas, pelo valor, nos últimos três meses que dá
//   para provar. O app não guarda o dia em que a pessoa pagou, então
//   regularidade é "vencida e marcada como paga", não pontualidade
//   fina. Sem vencimento provável no período, o fator fica de fora e
//   a nota sai parcial. Com menos de três meses prováveis, a nota
//   também sai parcial, até o histórico fechar.
// Tetos de leitura: conta vencida não paga limita a nota a 79, para
// nunca aparecer faixa Boa com conta atrasada, e sobra negativa
// limita a 49. Os pontos de cada fator continuam visíveis do mesmo
// jeito, o teto só segura a nota final.

// Mesmo começo de histórico de src/lib/history.ts, repetido aqui em
// versão mínima para o cálculo rodar isolado nos testes: mês de
// criação da conta, ou mês anterior com lançamento datado nele.
const isMonthKey = (m: unknown): m is string => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m ?? ""));
const addMonthsKey = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
function historyStartMonth(data: Any, accountStartMonth?: string | null): string | null {
  const dated: string[] = [];
  for (const e of data.expenses || []) if (e.active && e.kind === "variable" && isMonthKey(e.month)) dated.push(e.month);
  for (const c of data.cards || []) {
    for (const b of c.bills || []) if (isMonthKey(b.month)) dated.push(b.month);
    for (const p of c.installments || []) if (isMonthKey(p.startMonth)) dated.push(p.startMonth);
  }
  const account = isMonthKey(accountStartMonth) ? accountStartMonth : null;
  if (!dated.length) return account;
  const earliest = dated.sort()[0];
  return account && account < earliest ? account : earliest;
}

type Any = any;

export type HealthFactorKey = "comprometimento" | "economia" | "controle" | "dividas" | "regularidade";

export type HealthFactor = {
  key: HealthFactorKey;
  label: string;
  weight: number;
  available: boolean;
  ratio: number; // 0 a 1 dentro do fator
  points: number; // pontos ganhos dentro do peso
  reading: string;
  action: string;
  actionTab: string;
};

export type FinancialHealth = {
  score: number | null;
  partial: boolean;
  completeness: number; // 0 a 100, peso dos fatores calculáveis
  band: string;
  phrase: string;
  factors: HealthFactor[];
  weakest: HealthFactor | null;
  strongest: HealthFactor | null;
  missing: string[];
  previousScore: number | null;
  previousDiff: number | null;
  metrics: {
    income: number;
    fixed: number;
    variable: number;
    bills: number;
    parcelMonthly: number;
    parcelBalance: number;
    investPlanned: number;
    remaining: number;
    overdueAmount: number;
    overdueCount: number;
  };
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// Formatador padrão dos valores nas leituras. A tela passa o
// formatador do modo discreto, que troca o valor pela máscara.
const defaultFmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (v: number) => `${Math.round(v * 100)}%`;

// Curva por pontos: interpola entre as faixas documentadas acima.
function curve(value: number, points: [number, number][]): number {
  if (value <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (value <= x1) {
      const [x0, y0] = points[i - 1];
      return y0 + ((value - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return points[points.length - 1][1];
}

const monthDiff = (a: string, b: string) => {
  const [ay, am] = a.split("-").map(Number);
  const [by, bm] = b.split("-").map(Number);
  return (by - ay) * 12 + (bm - am);
};
const monthKeyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

type Snapshot = FinancialHealth["metrics"] & {
  hasOutflow: boolean;
  dueAmount: number;
  duePaidAmount: number;
  overdueAmount: number;
  overdueCount: number;
};

function snapshot(data: Any, month: string, today: Date): Snapshot {
  const incomes = (data.incomes || []).filter((i: Any) => i.active && (i.recurring || i.month === month));
  const income = incomes.reduce((s: number, i: Any) => s + i.amount, 0);

  const expenses = (data.expenses || []).filter((e: Any) => e.active && (e.kind === "fixed" ? (!e.month || e.month <= month) : e.month === month));
  const fixedRows = expenses.filter((e: Any) => e.kind === "fixed");
  const variableRows = expenses.filter((e: Any) => e.kind === "variable");
  const fixed = fixedRows.reduce((s: number, e: Any) => s + e.amount, 0);
  const variable = variableRows.reduce((s: number, e: Any) => s + e.amount, 0);

  let bills = 0;
  let parcelMonthly = 0;
  let parcelBalance = 0;
  const billRows: { total: number; paid: boolean; dueDay: number; name: string }[] = [];
  for (const c of data.cards || []) {
    const bill = (c.bills || []).find((b: Any) => b.month === month);
    let cardParcel = 0;
    for (const p of c.installments || []) {
      const idx = monthDiff(p.startMonth, month);
      const value = p.total / p.count;
      if (idx >= 0 && idx < p.count) cardParcel += value;
      // Saldo que ainda falta do mês aberto em diante, incluindo a
      // parcela deste mês quando ela ainda não foi paga na fatura.
      const remainingCount = p.count - Math.max(0, idx);
      if (idx < p.count && remainingCount > 0) parcelBalance += value * remainingCount;
    }
    const total = (bill?.amount || 0) + cardParcel;
    bills += total;
    parcelMonthly += cardParcel;
    if (total > 0) billRows.push({ total, paid: !!bill?.paid, dueDay: c.dueDay || 10, name: c.name });
  }

  const investments = (data.investments || []).filter((i: Any) => i.active && monthDiff(i.startMonth, month) >= 0);
  const investPlanned = investments.reduce((s: number, i: Any) => s + i.monthlyAmount, 0);

  const out = fixed + variable + bills;
  const remaining = income - out - investPlanned;

  // Vencidas prováveis: mês passado inteiro, mês atual só até hoje,
  // mês futuro ainda não venceu nada.
  const current = monthKeyOf(today);
  const dueLimit = month < current ? 31 : month === current ? today.getDate() : 0;
  let dueAmount = 0;
  let duePaidAmount = 0;
  let overdueAmount = 0;
  let overdueCount = 0;
  for (const e of fixedRows) {
    if (!e.dueDay || e.dueDay > dueLimit) continue;
    const paid = !!(e.payments || []).find((p: Any) => p.month === month && p.paid);
    dueAmount += e.amount;
    if (paid) duePaidAmount += e.amount;
    else if (month < current || e.dueDay < today.getDate()) { overdueAmount += e.amount; overdueCount += 1; }
  }
  for (const r of billRows) {
    if (r.dueDay > dueLimit) continue;
    dueAmount += r.total;
    if (r.paid) duePaidAmount += r.total;
    else if (month < current || r.dueDay < today.getDate()) { overdueAmount += r.total; overdueCount += 1; }
  }

  return {
    income, fixed, variable, bills, parcelMonthly, parcelBalance, investPlanned, remaining,
    hasOutflow: fixed + variable + bills > 0,
    dueAmount, duePaidAmount, overdueAmount, overdueCount,
  };
}

function regularity(data: Any, month: string, accountStartMonth: string | null | undefined, today: Date): { ratio: number | null; months: number } {
  const start = historyStartMonth(data, accountStartMonth);
  let due = 0;
  let paid = 0;
  let months = 0;
  for (let i = 0; i < 3; i++) {
    const m = addMonthsKey(month, -i);
    if (start && m < start) continue;
    const s = snapshot(data, m, today);
    if (s.dueAmount <= 0) continue;
    due += s.dueAmount;
    paid += s.duePaidAmount;
    months += 1;
  }
  if (due <= 0) return { ratio: null, months: 0 };
  return { ratio: clamp01(paid / due), months };
}

function compute(data: Any, month: string, accountStartMonth: string | null | undefined, today: Date, fmt: (v: number) => string): FinancialHealth {
  const s = snapshot(data, month, today);
  const missing: string[] = [];
  if (s.income <= 0) missing.push("Cadastre quanto você recebe no mês.");
  if (!s.hasOutflow) missing.push("Cadastre suas contas fixas, gastos ou cartões.");

  const reg = regularity(data, month, accountStartMonth, today);
  if (reg.ratio === null && s.income > 0 && s.hasOutflow) {
    missing.push("Marque as contas como pagas para a regularidade entrar na nota.");
  } else if (reg.months < 3 && s.income > 0 && s.hasOutflow) {
    missing.push("A nota fica completa com três meses de contas marcadas como pagas.");
  }

  const committedShare = s.income > 0 ? (s.fixed + s.bills) / s.income : 0;
  const economyShare = s.income > 0 ? (s.investPlanned + s.remaining) / s.income : 0;
  const variableShare = s.income > 0 ? s.variable / s.income : 0;
  const parcelShare = s.income > 0 ? s.parcelMonthly / s.income : 0;
  const balanceShare = s.income > 0 ? s.parcelBalance / s.income : 0;

  const canScore = s.income > 0 && s.hasOutflow;

  const factors: HealthFactor[] = [
    {
      key: "comprometimento",
      label: "Comprometimento da renda",
      weight: 30,
      available: canScore,
      ratio: curve(committedShare, [[0.45, 1], [0.6, 0.75], [0.75, 0.45], [0.9, 0.2], [1.05, 0]]),
      points: 0,
      reading: `Contas fixas e faturas usam ${pct(committedShare)} da renda (${fmt(s.fixed + s.bills)} de ${fmt(s.income)}).`,
      action: committedShare > 0.6
        ? `Baixar fixas e faturas para perto de ${fmt(s.income * 0.6)} libera respiro no mês. Comece pela maior conta fixa ou pela fatura mais pesada.`
        : "Comprometimento sob controle. Manter fixas e faturas nessa faixa protege a sobra.",
      actionTab: "contas",
    },
    {
      key: "economia",
      label: "Percentual de economia",
      weight: 25,
      available: canScore,
      ratio: s.remaining < 0 && economyShare <= 0
        ? 0
        : curve(economyShare, [[0, 0.15], [0.05, 0.45], [0.1, 0.7], [0.2, 1]]),
      points: 0,
      reading: economyShare > 0
        ? `Depois das contas sobram ${pct(economyShare)} da renda, contando o aporte planejado de ${fmt(s.investPlanned)}.`
        : `Neste mês as contas passam da renda em ${fmt(Math.abs(s.investPlanned + s.remaining))}, sem sobra para guardar.`,
      action: economyShare < 0.1
        ? `Guardar ${fmt(Math.max(0, s.income * 0.1 - Math.max(0, s.investPlanned + s.remaining)))} a mais já leva a economia para perto de 10% da renda.`
        : "Economia em boa faixa. O aporte planejado está fazendo o trabalho dele.",
      actionTab: "investir",
    },
    {
      key: "controle",
      label: "Controle de gastos",
      weight: 20,
      available: canScore,
      ratio: curve(variableShare, [[0.12, 1], [0.2, 0.7], [0.3, 0.4], [0.45, 0]]),
      points: 0,
      reading: `Gastos variáveis somam ${fmt(s.variable)}, ${pct(variableShare)} da renda.`,
      action: variableShare > 0.2
        ? `Variáveis perto de ${fmt(s.income * 0.2)} deixam o mês mais leve. Olhe a maior categoria em Onde você mais gasta.`
        : "Variáveis sob controle neste mês.",
      actionTab: "contas",
    },
    {
      key: "dividas",
      label: "Dívidas existentes",
      weight: 15,
      available: canScore,
      ratio: clamp01(
        0.6 * curve(parcelShare, [[0.05, 1], [0.1, 0.75], [0.2, 0.45], [0.35, 0]]) +
        0.4 * curve(balanceShare, [[0.5, 1], [1, 0.75], [2, 0.45], [4, 0]])
      ),
      points: 0,
      reading: s.parcelMonthly > 0
        ? `Parcelas de ${fmt(s.parcelMonthly)} neste mês, ${pct(parcelShare)} da renda, e ${fmt(s.parcelBalance)} ainda faltando pagar.`
        : "Nenhuma parcela cadastrada pesando neste mês.",
      action: parcelShare > 0.1
        ? "Evitar parcela nova até as atuais caírem é o que mais alivia este ponto. Use o Posso comprar isso? antes de parcelar."
        : "Parcelas leves em relação à renda.",
      actionTab: "cartoes",
    },
    {
      key: "regularidade",
      label: "Regularidade financeira",
      weight: 10,
      available: canScore && reg.ratio !== null,
      ratio: reg.ratio ?? 0,
      points: 0,
      reading: reg.ratio !== null
        ? `${pct(reg.ratio)} do valor vencido foi marcado como pago${reg.months > 1 ? ` nos últimos ${reg.months} meses` : " neste mês"}.`
        : "Ainda sem vencimento provável para medir. Marque as contas como pagas e este ponto entra na nota.",
      action: s.overdueCount > 0
        ? `Há ${s.overdueCount} ${s.overdueCount === 1 ? "conta vencida" : "contas vencidas"} somando ${fmt(s.overdueAmount)}. Resolver ou marcar como paga é o passo mais rápido.`
        : "Contas vencidas em dia no que está cadastrado.",
      actionTab: "contas",
    },
  ];

  for (const f of factors) f.points = f.available ? f.weight * f.ratio : 0;
  const availableWeight = factors.filter(f => f.available).reduce((sum, f) => sum + f.weight, 0);
  const completeness = canScore
    ? Math.round(availableWeight - (reg.ratio !== null ? 10 - (10 * reg.months) / 3 : 0))
    : 0;
  let score = canScore && availableWeight > 0
    ? Math.round(Math.max(0, Math.min(100, (factors.reduce((sum, f) => sum + f.points, 0) / availableWeight) * 100)))
    : null;
  if (score !== null && s.overdueCount > 0) score = Math.min(score, 79);
  if (score !== null && s.remaining < 0) score = Math.min(score, 49);

  const available = factors.filter(f => f.available);
  const weakest = available.length ? [...available].sort((a, b) => a.ratio - b.ratio)[0] : null;
  const strongest = available.length ? [...available].sort((a, b) => b.ratio - a.ratio)[0] : null;

  const band = score === null ? "Nota parcial" : score >= 80 ? "Boa" : score >= 65 ? "Estável" : score >= 50 ? "Atenção" : "Apertada";

  const strongPhrase: Record<HealthFactorKey, string> = {
    comprometimento: "contas fixas leves",
    economia: "você guarda bem",
    controle: "gastos do dia a dia sob controle",
    dividas: "suas parcelas estão leves",
    regularidade: "suas contas estão em dia",
  };
  const weakPhrase: Record<HealthFactorKey, string> = {
    comprometimento: "o que pesa: fixas e faturas",
    economia: "o que pesa é a pouca sobra",
    controle: "o que pesa são os variáveis",
    dividas: "o que pesa são as parcelas",
    regularidade: "o que pesa são contas vencidas",
  };

  let phrase: string;
  if (score === null) {
    phrase = s.income <= 0
      ? "Cadastre sua renda para a nota nascer."
      : "Cadastre suas contas para a nota nascer.";
  } else if (weakest && strongest && weakest.key !== strongest.key && weakest.ratio < 0.75 && strongest.ratio >= 0.75) {
    const strong = strongPhrase[strongest.key];
    phrase = `${strong.charAt(0).toUpperCase()}${strong.slice(1)}, ${weakPhrase[weakest.key]}.`;
  } else if (score >= 80) {
    phrase = "Mês equilibrado no cadastrado.";
  } else if (score >= 65) {
    phrase = "Mês estável, dá para respirar melhor.";
  } else if (score >= 50) {
    phrase = "Mês pede atenção, sem bronca.";
  } else {
    phrase = "Mês apertado, um passo de cada vez.";
  }

  return {
    score,
    partial: score === null || completeness < 100 || reg.months < 3,
    completeness,
    band,
    phrase,
    factors,
    weakest,
    strongest,
    missing,
    previousScore: null,
    previousDiff: null,
    metrics: {
      income: s.income, fixed: s.fixed, variable: s.variable, bills: s.bills,
      parcelMonthly: s.parcelMonthly, parcelBalance: s.parcelBalance,
      investPlanned: s.investPlanned, remaining: s.remaining,
      overdueAmount: s.overdueAmount, overdueCount: s.overdueCount,
    },
  };
}

export function computeFinancialHealth(
  data: Any,
  month: string,
  accountStartMonth?: string | null,
  today: Date = new Date(),
  fmt: (v: number) => string = defaultFmt
): FinancialHealth {
  const health = compute(data, month, accountStartMonth, today, fmt);
  // Variação só com mês anterior real: dentro do histórico da conta,
  // com nota calculável e completude parecida dos dois lados.
  const start = historyStartMonth(data, accountStartMonth);
  const previousMonth = addMonthsKey(month, -1);
  if (health.score !== null && (!start || previousMonth >= start)) {
    const previous = compute(data, previousMonth, accountStartMonth, today, fmt);
    if (previous.score !== null && previous.completeness >= 70 && health.completeness >= 70) {
      health.previousScore = previous.score;
      health.previousDiff = health.score - previous.score;
    }
  }
  return health;
}
