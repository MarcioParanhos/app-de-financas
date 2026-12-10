// Gera o PDF detalhado do mês no próprio navegador, a partir dos dados já
// carregados do usuário logado. O jsPDF é importado sob demanda para não
// pesar o carregamento inicial do app.
type Any = any;

const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const monthLabel = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
};
const monthDiff = (a: string, b: string) => {
  const [ay, am] = a.split("-").map(Number);
  const [by, bm] = b.split("-").map(Number);
  return (by - ay) * 12 + (bm - am);
};

const ORANGE: [number, number, number] = [232, 93, 4];
const TEAL: [number, number, number] = [13, 148, 136];
const DARK: [number, number, number] = [27, 29, 33];
const DIM: [number, number, number] = [109, 106, 97];
const LIGHT: [number, number, number] = [247, 245, 240];
const ROW_ALT: [number, number, number] = [243, 240, 233];
const RED: [number, number, number] = [220, 38, 38];

function hexToRgb(hex?: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return ORANGE;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export async function downloadMonthPdf({ user, month, calc, goals }: Any) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const M = 14; // margem
  const CW = W - M * 2;
  let y = 0;

  const setFill = (c: [number, number, number]) => doc.setFillColor(c[0], c[1], c[2]);
  const setText = (c: [number, number, number]) => doc.setTextColor(c[0], c[1], c[2]);

  const footer = () => {
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(DIM);
      doc.text(`MyFinzy · relatório de ${monthLabel(month)}`, M, 290);
      doc.text(`Página ${p} de ${pages}`, W - M, 290, { align: "right" });
    }
  };

  const ensure = (h: number) => {
    if (y + h > 282) {
      doc.addPage();
      y = 16;
    }
  };

  const section = (title: string, color: [number, number, number] = ORANGE) => {
    ensure(16);
    y += 4;
    setFill(color);
    doc.roundedRect(M, y, 3, 7, 1, 1, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    setText(DARK);
    doc.text(title, M + 6, y + 5.5);
    y += 11;
  };

  // Tabela simples: colunas com largura em mm; última coluna alinhada à direita.
  const table = (headers: string[], widths: number[], rows: string[][], aligns: ("left" | "right")[] = []) => {
    const drawHeader = () => {
      setFill(DARK);
      doc.roundedRect(M, y, CW, 8, 1.5, 1.5, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      let x = M;
      headers.forEach((h, i) => {
        const right = aligns[i] === "right" || i === headers.length - 1;
        doc.text(h, right ? x + widths[i] - 2 : x + 2, y + 5.3, { align: right ? "right" : "left" });
        x += widths[i];
      });
      y += 8;
    };
    ensure(16);
    drawHeader();
    if (rows.length === 0) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      setText(DIM);
      doc.text("Nada cadastrado neste mês.", M + 2, y + 6);
      y += 10;
      return;
    }
    rows.forEach((row, ri) => {
      if (y + 7.5 > 282) {
        doc.addPage();
        y = 16;
        drawHeader();
      }
      if (ri % 2 === 1) {
        setFill(ROW_ALT);
        doc.rect(M, y, CW, 7.5, "F");
      }
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      setText(DARK);
      let x = M;
      row.forEach((cell, i) => {
        const right = aligns[i] === "right" || i === row.length - 1;
        const maxW = widths[i] - 4;
        let text = String(cell ?? "");
        while (text.length > 3 && doc.getTextWidth(text) > maxW) text = text.slice(0, -2);
        if (text !== String(cell ?? "")) text = text.slice(0, -1) + "…";
        doc.text(text, right ? x + widths[i] - 2 : x + 2, y + 5.1, { align: right ? "right" : "left" });
        x += widths[i];
      });
      y += 7.5;
    });
    y += 2;
  };

  const totalLine = (label: string, value: string, color: [number, number, number] = DARK) => {
    ensure(9);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    setText(color);
    doc.text(label, M + 2, y + 5);
    doc.text(value, W - M - 2, y + 5, { align: "right" });
    y += 9;
  };

  // ---- Cabeçalho ----
  setFill(ORANGE);
  doc.rect(0, 0, W, 34, "F");
  // Logo igual à do app: quadrado laranja arredondado, "M" branco em forma
  // de gráfico e ponto teal (mesmas proporções do icon.svg, viewBox 512).
  const lx = M, ly = 7, ls = 20, k = ls / 512;
  // gradiente aproximado: faixas verticais de #ff7a1a até #e85d04,
  // recortadas pelo quadrado arredondado
  doc.saveGraphicsState();
  (doc as Any).beginPath?.();
  doc.roundedRect(lx, ly, ls, ls, 112 * k, 112 * k, null);
  (doc as Any).clip?.();
  (doc as Any).discardPath?.();
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    doc.setFillColor(Math.round(255 + (232 - 255) * t), Math.round(122 + (93 - 122) * t), Math.round(26 + (4 - 26) * t));
    doc.rect(lx + (ls * i) / steps, ly, ls / steps + 0.2, ls, "F");
  }
  doc.restoreGraphicsState();
  // contorno branco discreto para destacar do fundo laranja do cabeçalho
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.5);
  doc.roundedRect(lx, ly, ls, ls, 112 * k, 112 * k, "S");
  // "M" branco: M110 372 V150 l92 118 54-70 54 70 92-118 v222, traço 46
  const pts: [number, number][] = [[110, 372], [110, 150], [202, 268], [256, 198], [310, 268], [402, 150], [402, 372]];
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(46 * k);
  doc.setLineCap("round");
  doc.setLineJoin("round");
  for (let i = 0; i < pts.length - 1; i++) {
    doc.line(lx + pts[i][0] * k, ly + pts[i][1] * k, lx + pts[i + 1][0] * k, ly + pts[i + 1][1] * k);
  }
  doc.setFillColor(45, 212, 191); // #2dd4bf
  doc.circle(lx + 402 * k, ly + 118 * k, 34 * k, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text("MyFinzy", M + 25, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Relatório completo · ${monthLabel(month)}`, M + 25, 24.5);
  doc.setFontSize(9);
  doc.text(user?.name || user?.email || "", W - M, 14, { align: "right" });
  doc.text(`Gerado em ${new Date().toLocaleDateString("pt-BR")}`, W - M, 20, { align: "right" });
  y = 40;

  // ---- Resumo ----
  section("Resumo do mês");
  const boxes: [string, number, [number, number, number]][] = [
    ["Entra", calc.incomeTotal, TEAL],
    ["Sai", calc.out, ORANGE],
    ["Você guarda", calc.investPlanned, TEAL],
    ["Sobra prevista", calc.remaining, calc.remaining >= 0 ? TEAL : RED],
  ];
  const bw = (CW - 9) / 4;
  boxes.forEach(([label, v, color], i) => {
    const x = M + i * (bw + 3);
    setFill(LIGHT);
    doc.roundedRect(x, y, bw, 18, 2.5, 2.5, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    setText(DIM);
    doc.text(label, x + bw / 2, y + 6, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    setText(color);
    doc.text(fmt(v), x + bw / 2, y + 13.5, { align: "center" });
  });
  y += 23;
  const pct = calc.incomeTotal ? Math.round(((calc.out + calc.investPlanned) / calc.incomeTotal) * 100) : 0;
  table(
    ["Detalhe", "Valor"],
    [CW - 40, 40],
    [
      ["Faturas de cartão", fmt(calc.billsTotal)],
      ["Contas fixas", fmt(calc.expenses.filter((e: Any) => e.kind === "fixed").reduce((s: number, e: Any) => s + e.amount, 0))],
      ["Contas variáveis", fmt(calc.expenses.filter((e: Any) => e.kind === "variable").reduce((s: number, e: Any) => s + e.amount, 0))],
      ["Já pago", fmt(calc.paid)],
      ["Falta pagar", fmt(Math.max(0, calc.out - calc.paid))],
      ["Investido no mês", `${fmt(calc.investDone)} de ${fmt(calc.investPlanned)}`],
      ["Contas e aportes sobre a renda", `${pct}%`],
    ]
  );

  // ---- Receitas ----
  section("Receitas", TEAL);
  table(
    ["Nome", "Dia", "Tipo", "Valor"],
    [82, 20, 40, 40],
    calc.incomes.map((i: Any) => [i.name, String(i.day ?? "—"), i.recurring ? "Todo mês" : "Só neste mês", fmt(i.amount)])
  );
  totalLine("Total de receitas", fmt(calc.incomeTotal), TEAL);

  // ---- Contas e gastos ----
  section("Contas e gastos");
  table(
    ["Nome", "Categoria", "Tipo", "Vence", "Situação", "Valor"],
    [52, 36, 24, 18, 22, 30],
    calc.expenses.map((e: Any) => [
      e.name,
      e.category || "—",
      e.kind === "fixed" ? "Fixo" : "Variável",
      e.dueDay ? `dia ${e.dueDay}` : "—",
      e.paid ? "Pago" : "Pendente",
      fmt(e.amount),
    ])
  );
  totalLine("Total de contas", fmt(calc.expTotal), ORANGE);

  // ---- Cartões ----
  section("Cartões de crédito");
  if (calc.cardRows.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    setText(DIM);
    doc.text("Nenhum cartão cadastrado.", M + 2, y + 2);
    y += 8;
  }
  for (const r of calc.cardRows) {
    ensure(26);
    const color = hexToRgb(r.card.color);
    setFill(color);
    doc.roundedRect(M, y, CW, 13, 2.5, 2.5, "F");
    const lum = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
    if (lum > 150) setText(DARK);
    else doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`${r.card.name}${r.card.bank ? ` · ${r.card.bank}` : ""}`, M + 4, y + 8.5);
    doc.setFontSize(11);
    doc.text(fmt(r.total), W - M - 4, y + 8.5, { align: "right" });
    y += 16;
    const info = [
      `Fatura de ${monthLabel(month)} · vence dia ${r.card.dueDay}`,
      r.card.closingDay ? `fecha dia ${r.card.closingDay}` : "",
      r.card.limit ? `limite ${fmt(r.card.limit)}` : "",
      r.paid ? "fatura paga" : "fatura pendente",
    ].filter(Boolean).join(" · ");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    setText(DIM);
    doc.text(info, M + 2, y + 2);
    y += 6;
    const rows: string[][] = [];
    if (r.bill?.amount) rows.push(["Fatura informada (fora das parcelas)", "—", fmt(r.bill.amount)]);
    for (const p of r.parcels) {
      rows.push([p.name, `parcela ${p.idx + 1} de ${p.count} · total ${fmt(p.total)}`, fmt(p.value)]);
    }
    if (rows.length === 0) rows.push(["Sem fatura nem parcelas neste mês", "—", fmt(0)]);
    table(["Item", "Detalhe", "Valor"], [82, 60, 40], rows);
  }
  totalLine("Total em faturas", fmt(calc.billsTotal), ORANGE);

  // ---- Metas ----
  section("Metas de economia", TEAL);
  table(
    ["Meta", "Guardado", "Alvo", "Falta", "Progresso"],
    [52, 34, 34, 34, 28],
    (goals || []).map((g: Any) => {
      const pctG = g.target ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
      const monthsLeft = g.deadlineMonth ? Math.max(1, monthDiff(month, g.deadlineMonth) + 1) : null;
      const extra = monthsLeft && g.target > g.saved ? ` · ${fmt((g.target - g.saved) / monthsLeft)}/mês` : "";
      return [g.name, fmt(g.saved), fmt(g.target), fmt(Math.max(0, g.target - g.saved)), `${pctG}%${extra}`];
    })
  );

  // ---- Investimentos ----
  section("Investimentos", TEAL);
  table(
    ["Nome", "Banco", "Aporte/mês", "Aporte do mês", "Saldo"],
    [46, 40, 32, 32, 32],
    calc.investments.map((i: Any) => [
      i.name,
      i.bank || "—",
      fmt(i.monthlyAmount),
      i.done ? "Guardado" : "Pendente",
      fmt(i.balance),
    ])
  );
  totalLine(
    "Saldo total investido",
    fmt(calc.investments.reduce((s: number, i: Any) => s + i.balance, 0)),
    TEAL
  );

  // ---- Próximos vencimentos ----
  section("Vencimentos do mês");
  table(
    ["Conta", "Vence", "Situação", "Valor"],
    [82, 30, 30, 40],
    calc.due.map((d: Any) => [d.name, `dia ${d.day}`, d.status || "pendente", fmt(d.amount)])
  );

  footer();
  doc.save(`myfinzy-${month}.pdf`);
}
