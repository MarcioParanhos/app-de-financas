// Gastos por emoção: marcação opcional de como a compra aconteceu,
// para a pessoa enxergar padrões entre emoção e consumo com o tempo.
//
// Regras que não mudam:
// - Só cinco valores fechados, sem texto livre sobre emoção. O
//   servidor repete a conferência e recusa qualquer outro valor.
// - Marcar é opcional. Salvar sem marcar continua normal e gasto
//   sem marcação nunca é tratado como erro nem como impulso.
// - A marcação não entra na nota da Saúde financeira. Se punisse,
//   a pessoa pararia de marcar com sinceridade e o padrão sumiria.
// - A leitura é descritiva, nunca diagnóstico. Ela fala do que foi
//   marcado, sem afirmar causa, sem prometer economia e sem bronca.
// - Percentual é sempre sobre o valor marcado. O que ficou sem
//   marcação aparece na cobertura, para o buraco não ficar escondido.
// - Com menos de cinco gastos marcados no mês, não há leitura de
//   padrão: a tela diz que ainda está aprendendo e quantos faltam.
// - A marcação fica só na conta da pessoa. Não vai para Espaços,
//   não é compartilhada e não é usada em anúncio.

export const EMOTIONS = [
  { key: "necessidade", label: "Necessidade", phrase: "Comprei por necessidade" },
  { key: "impulso", label: "Impulso", phrase: "Comprei por impulso" },
  { key: "ansioso", label: "Ansioso", phrase: "Estava ansioso" },
  { key: "recompensa", label: "Recompensa", phrase: "Queria me recompensar" },
  { key: "planejada", label: "Planejada", phrase: "Foi uma compra planejada" },
] as const;

export type EmotionKey = (typeof EMOTIONS)[number]["key"];

export const EMOTION_KEYS: string[] = EMOTIONS.map((e) => e.key);

export function isEmotionKey(v: unknown): v is EmotionKey {
  return typeof v === "string" && EMOTION_KEYS.includes(v);
}

// Leitura do servidor e da tela: vazio, null e undefined significam
// sem marcação. Qualquer outro valor fora da lista é inválido.
export function parseEmotion(v: unknown): { value: EmotionKey | null; invalid: boolean } {
  if (v === null || v === undefined || v === "") return { value: null, invalid: false };
  if (isEmotionKey(v)) return { value: v, invalid: false };
  return { value: null, invalid: true };
}

export const emotionLabel = (key: unknown): string =>
  EMOTIONS.find((e) => e.key === key)?.label ?? "";

// Mínimo de gastos marcados no mês para a primeira leitura de padrão.
export const EMOTION_MIN_MARKED = 5;

type Any = any;

const isMonthKey = (m: unknown): m is string => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m ?? ""));
const addMonthsKey = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const monthName = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "long" });
};
const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

export type EmotionSlice = {
  key: EmotionKey;
  label: string;
  amount: number;
  count: number;
  share: number; // percentual do valor marcado, 0 a 100
};

export type EmotionMonth = {
  month: string;
  markedCount: number;
  markedAmount: number;
  unmarkedCount: number;
  unmarkedAmount: number;
  variableAmount: number;
  coverage: number; // percentual do valor variável que foi marcado
  slices: EmotionSlice[];
  attentionAmount: number; // impulso + ansioso
  attentionShare: number;
  calmAmount: number; // necessidade + planejada
  calmShare: number;
  impulseTopCategory: { name: string; amount: number; shareOfImpulse: number } | null;
};

function summarizeMonth(expenses: Any[], month: string): EmotionMonth {
  const variables = (expenses || []).filter(
    (e) => e && e.active !== false && e.kind === "variable" && e.month === month
  );
  const marked = variables.filter((e) => isEmotionKey(e.emotion));
  const unmarked = variables.filter((e) => !isEmotionKey(e.emotion));
  const sum = (rows: Any[]) => rows.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const markedAmount = sum(marked);
  const unmarkedAmount = sum(unmarked);
  const slices = EMOTIONS.map(({ key, label }) => {
    const rows = marked.filter((e) => e.emotion === key);
    const amount = sum(rows);
    return { key, label, amount, count: rows.length, share: pct(amount, markedAmount) };
  });
  const byKey = (key: EmotionKey) => slices.find((s) => s.key === key)?.amount ?? 0;
  const attentionAmount = byKey("impulso") + byKey("ansioso");
  const calmAmount = byKey("necessidade") + byKey("planejada");

  const impulseByCategory = new Map<string, number>();
  for (const e of marked.filter((x) => x.emotion === "impulso")) {
    const category = String(e.category || "Outros");
    impulseByCategory.set(category, (impulseByCategory.get(category) || 0) + (Number(e.amount) || 0));
  }
  const top = [...impulseByCategory.entries()].sort((a, b) => b[1] - a[1])[0];
  const impulseAmount = byKey("impulso");

  return {
    month,
    markedCount: marked.length,
    markedAmount,
    unmarkedCount: unmarked.length,
    unmarkedAmount,
    variableAmount: markedAmount + unmarkedAmount,
    coverage: pct(markedAmount, markedAmount + unmarkedAmount),
    slices,
    attentionAmount,
    attentionShare: pct(attentionAmount, markedAmount),
    calmAmount,
    calmShare: pct(calmAmount, markedAmount),
    impulseTopCategory: top
      ? { name: top[0], amount: top[1], shareOfImpulse: pct(top[1], impulseAmount) }
      : null,
  };
}

export type EmotionPatterns = {
  month: string;
  current: EmotionMonth;
  learning: boolean; // menos de cinco marcados: ainda sem leitura de padrão
  missingToLearn: number;
  headline: string;
  attentionReading: string;
  calmReading: string;
  comparison: {
    previousMonth: string;
    attentionShare: number;
    previousAttentionShare: number;
    attentionShareDiff: number; // pontos percentuais, mês atual menos anterior
    reading: string;
  } | null;
  // Marcações recentes para o histórico leve da tela: variáveis
  // marcadas até o mês selecionado, mais recentes primeiro. O
  // lançamento não guarda dia, então a referência é o mês.
  recent: { name: string; category: string; month: string; amount: number; emotion: EmotionKey }[];
  evolution: { month: string; label: string; markedCount: number; attentionShare: number; calmShare: number }[];
  installments: {
    markedCount: number;
    markedTotal: number;
    attentionTotal: number;
    attentionShare: number;
    reading: string;
  } | null;
};

// fmt entra de fora para o modo discreto mascarar os valores da
// leitura do mesmo jeito que mascara o resto da tela. Percentuais
// continuam visíveis, como no restante do app.
export function computeEmotionPatterns(
  data: Any,
  month: string,
  fmt: (v: number) => string = (v) => `R$ ${v.toFixed(2)}`
): EmotionPatterns {
  const expenses: Any[] = data?.expenses || [];
  const current = summarizeMonth(expenses, month);
  const learning = current.markedCount < EMOTION_MIN_MARKED;
  const missingToLearn = Math.max(0, EMOTION_MIN_MARKED - current.markedCount);

  const impulse = current.slices.find((s) => s.key === "impulso");
  const planned = current.slices.find((s) => s.key === "planejada");
  const necessity = current.slices.find((s) => s.key === "necessidade");

  let headline: string;
  if (current.markedCount === 0) {
    headline =
      "Nenhum gasto marcado neste mês ainda. Ao lançar um gasto variável, toque em como a compra aconteceu e o padrão começa a aparecer aqui.";
  } else if (learning) {
    headline = `Ainda aprendendo o seu padrão: ${current.markedCount} ${current.markedCount === 1 ? "gasto marcado" : "gastos marcados"} neste mês. Faltam ${missingToLearn} para a primeira leitura.`;
  } else if (impulse && impulse.share >= 20) {
    const where =
      current.impulseTopCategory && current.impulseTopCategory.shareOfImpulse >= 50
        ? `, quase tudo em ${current.impulseTopCategory.name.toLowerCase()}`
        : current.impulseTopCategory
          ? `, mais em ${current.impulseTopCategory.name.toLowerCase()}`
          : "";
    headline = `Neste mês, ${impulse.share}% dos seus gastos variáveis marcados foram por impulso${where}.`;
  } else if (current.calmShare >= 60) {
    headline = `Neste mês, ${current.calmShare}% do que você marcou foi necessidade ou compra planejada. Um mês bem pensado no que está marcado.`;
  } else if (current.attentionShare >= 35) {
    headline = `Neste mês, ${current.attentionShare}% do que você marcou foi impulso ou ansiedade. Vale olhar esses gastos com calma, sem pressa de julgar.`;
  } else {
    headline = `Neste mês, o que você marcou ficou dividido: ${current.calmShare}% em necessidade e planejada, ${current.attentionShare}% em impulso e ansiedade.`;
  }

  const attentionReading = learning
    ? "Impulso e ansiedade juntos aparecem aqui quando houver marcações suficientes."
    : current.attentionAmount > 0
      ? `Impulso e ansiedade somam ${fmt(current.attentionAmount)}, ${current.attentionShare}% do valor marcado. Não é bronca: é o pedaço que costuma responder a um respiro antes de passar o cartão.`
      : "Nenhum gasto marcado como impulso ou ansiedade neste mês.";

  const calmReading = learning
    ? "Necessidade e compra planejada aparecem aqui quando houver marcações suficientes."
    : current.calmAmount > 0
      ? `Necessidade e planejada somam ${fmt(current.calmAmount)}, ${current.calmShare}% do valor marcado${planned && necessity ? `, com ${planned.share}% planejado e ${necessity.share}% de necessidade` : ""}.`
      : "Nenhum gasto marcado como necessidade ou planejada neste mês.";

  // Comparação só com mês anterior que também tenha leitura própria:
  // cinco ou mais marcados lá e aqui. Sem isso, nada de inventar
  // subida ou queda em cima de uma ou duas marcações.
  let comparison: EmotionPatterns["comparison"] = null;
  if (!learning && isMonthKey(month)) {
    const previousMonth = addMonthsKey(month, -1);
    const previous = summarizeMonth(expenses, previousMonth);
    if (previous.markedCount >= EMOTION_MIN_MARKED) {
      const diff = current.attentionShare - previous.attentionShare;
      const reading =
        diff === 0
          ? `Impulso e ansiedade ficaram nos mesmos ${current.attentionShare}% do marcado em ${monthName(previousMonth)}.`
          : diff > 0
            ? `Impulso e ansiedade subiram de ${previous.attentionShare}% em ${monthName(previousMonth)} para ${current.attentionShare}% neste mês, sempre sobre o valor marcado.`
            : `Impulso e ansiedade caíram de ${previous.attentionShare}% em ${monthName(previousMonth)} para ${current.attentionShare}% neste mês, sempre sobre o valor marcado.`;
      comparison = { previousMonth, attentionShare: current.attentionShare, previousAttentionShare: previous.attentionShare, attentionShareDiff: diff, reading };
    }
  }

  // Evolução dos últimos seis meses, só meses com marcação. Mês sem
  // nenhuma marcação não vira zero inventado no gráfico.
  const evolution: EmotionPatterns["evolution"] = [];
  if (isMonthKey(month)) {
    for (let i = 5; i >= 0; i--) {
      const m = addMonthsKey(month, -i);
      const summary = summarizeMonth(expenses, m);
      if (summary.markedCount > 0) {
        evolution.push({
          month: m,
          label: monthName(m).slice(0, 3),
          markedCount: summary.markedCount,
          attentionShare: summary.attentionShare,
          calmShare: summary.calmShare,
        });
      }
    }
  }

  // Compras parceladas marcadas ficam fora da distribuição dos
  // variáveis para não contar a mesma compra de novo a cada parcela.
  // Aqui entra o valor total comprometido, com leitura própria.
  const markedInstallments: Any[] = [];
  for (const card of data?.cards || []) {
    for (const p of card.installments || []) {
      if (isEmotionKey(p.emotion)) markedInstallments.push(p);
    }
  }
  let installments: EmotionPatterns["installments"] = null;
  if (markedInstallments.length > 0) {
    const markedTotal = markedInstallments.reduce((s, p) => s + (Number(p.total) || 0), 0);
    const attentionTotal = markedInstallments
      .filter((p) => p.emotion === "impulso" || p.emotion === "ansioso")
      .reduce((s, p) => s + (Number(p.total) || 0), 0);
    const attentionShare = pct(attentionTotal, markedTotal);
    installments = {
      markedCount: markedInstallments.length,
      markedTotal,
      attentionTotal,
      attentionShare,
      reading:
        attentionTotal > 0
          ? `${markedInstallments.length} ${markedInstallments.length === 1 ? "compra parcelada marcada" : "compras parceladas marcadas"}, somando ${fmt(markedTotal)}. Desse total, ${attentionShare}% foi marcado como impulso ou ansiedade.`
          : `${markedInstallments.length} ${markedInstallments.length === 1 ? "compra parcelada marcada" : "compras parceladas marcadas"}, somando ${fmt(markedTotal)}, nenhuma como impulso ou ansiedade.`,
    };
  }

  const recent = expenses
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => e && e.active !== false && e.kind === "variable" && isEmotionKey(e.emotion) && isMonthKey(e.month) && e.month <= month)
    .sort((a, b) => (a.e.month === b.e.month ? b.i - a.i : a.e.month < b.e.month ? 1 : -1))
    .slice(0, 6)
    .map(({ e }) => ({
      name: String(e.name || "Gasto variável"),
      category: String(e.category || "Outros"),
      month: e.month as string,
      amount: Number(e.amount) || 0,
      emotion: e.emotion as EmotionKey,
    }));

  return {
    month,
    current,
    recent,
    learning,
    missingToLearn,
    headline,
    attentionReading,
    calmReading,
    comparison,
    evolution,
    installments,
  };
}
