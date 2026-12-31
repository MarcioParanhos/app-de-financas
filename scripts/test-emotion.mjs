// Teste dos gastos por emoção: valores fechados, leitura de padrão,
// estado aprendendo, cobertura de não marcados e parcelada marcada.
// Rodar: node --experimental-strip-types scripts/test-emotion.mjs
import assert from "node:assert/strict";
import { EMOTIONS, computeEmotionPatterns, parseEmotion } from "../src/lib/emotion.ts";
import { fmtMoney, setDiscreetHidden } from "../src/lib/discreet.ts";

// Valores fechados: os cinco do pedido, nada além.
assert.deepEqual(
  EMOTIONS.map((e) => e.key),
  ["necessidade", "impulso", "ansioso", "recompensa", "planejada"]
);
assert.deepEqual(parseEmotion("impulso"), { value: "impulso", invalid: false });
assert.deepEqual(parseEmotion(null), { value: null, invalid: false });
assert.deepEqual(parseEmotion(""), { value: null, invalid: false });
assert.deepEqual(parseEmotion(undefined), { value: null, invalid: false });
// Fora da lista é inválido: é isso que o servidor recusa.
for (const bad of ["triste", "IMPULSO", "impulso ", 42, {}, ["impulso"], "necessidade,impulso"]) {
  assert.equal(parseEmotion(bad).invalid, true, `valor fora da lista recusado: ${JSON.stringify(bad)}`);
}

const variable = (amount, emotion, category = "Outros", month = "2026-12") => ({
  amount, emotion, category, month, kind: "variable", active: true,
});

// Mês rico: 8 marcados somando 1.000, impulso 320 (32%), quase tudo
// em Lazer, mais 250 sem marcação e uma fixa que não entra.
const rich = {
  expenses: [
    variable(200, "impulso", "Lazer"),
    variable(120, "impulso", "Lazer"),
    variable(80, "ansioso", "Lazer"),
    variable(300, "necessidade", "Mercado"),
    variable(200, "planejada", "Educação"),
    variable(60, "recompensa", "Lazer"),
    variable(25, "necessidade", "Transporte"),
    variable(15, "planejada", "Assinaturas"),
    variable(250, null, "Mercado"),
    { amount: 1500, emotion: null, category: "Contas da casa", month: null, kind: "fixed", active: true },
    // Mês anterior com leitura própria: impulso e ansiedade em 20%.
    variable(100, "impulso", "Lazer", "2026-11"),
    variable(100, "ansioso", "Lazer", "2026-11"),
    variable(400, "necessidade", "Mercado", "2026-11"),
    variable(300, "planejada", "Educação", "2026-11"),
    variable(100, "recompensa", "Lazer", "2026-11"),
  ],
  cards: [
    { installments: [
      { total: 1800, emotion: "impulso" },
      { total: 1200, emotion: "planejada" },
      { total: 900, emotion: null },
    ] },
  ],
};
let p = computeEmotionPatterns(rich, "2026-12", fmtMoney);
console.log("rico:", p.headline);
assert.equal(p.learning, false);
assert.equal(p.current.markedCount, 8);
assert.equal(p.current.markedAmount, 1000);
assert.equal(p.current.unmarkedAmount, 250);
assert.equal(p.current.coverage, 80, "cobertura é o marcado sobre o variável todo");
assert.equal(p.current.slices.find((s) => s.key === "impulso").share, 32);
assert.equal(p.current.attentionShare, 40);
assert.equal(p.current.calmShare, 54);
assert.equal(p.current.impulseTopCategory.name, "Lazer");
assert.equal(p.current.impulseTopCategory.shareOfImpulse, 100);
assert.ok(p.headline.includes("32%") && p.headline.includes("impulso") && p.headline.includes("lazer"));
assert.ok(p.comparison, "comparação com mês anterior que também tem leitura");
assert.equal(p.comparison.attentionShareDiff, 20);
assert.equal(p.comparison.attentionShare, 40);
assert.equal(p.comparison.previousAttentionShare, 20);
assert.equal(p.recent.length, 6, "histórico leve traz as marcações recentes");
assert.ok(p.recent.every((r) => r.month <= "2026-12" && r.emotion), "histórico só com marcados até o mês");
assert.ok(p.evolution.length >= 2, "evolução com os meses marcados");
assert.equal(p.installments.markedCount, 2);
assert.equal(p.installments.markedTotal, 3000);
assert.equal(p.installments.attentionShare, 60);

// Poucas marcações: aprendendo, sem leitura de padrão inventada.
p = computeEmotionPatterns(
  { expenses: [variable(90, "impulso", "Lazer"), variable(40, "necessidade", "Mercado"), variable(300, null)], cards: [] },
  "2026-12",
  fmtMoney
);
console.log("aprendendo:", p.headline);
assert.equal(p.learning, true);
assert.equal(p.missingToLearn, 3);
assert.equal(p.comparison, null);
assert.ok(!p.headline.includes("%"), "sem percentual de padrão com pouca marcação");

// Nenhuma marcação: convite claro, cobertura zerada, sem padrão.
p = computeEmotionPatterns({ expenses: [variable(300, null), variable(120, null)], cards: [] }, "2026-12", fmtMoney);
console.log("vazio:", p.headline);
assert.equal(p.current.markedCount, 0);
assert.equal(p.current.coverage, 0);
assert.equal(p.installments, null);

// Mês anterior sem leitura própria não gera comparação.
p = computeEmotionPatterns(
  {
    expenses: [
      variable(100, "impulso"), variable(100, "impulso"), variable(100, "necessidade"),
      variable(100, "planejada"), variable(100, "recompensa"),
      variable(500, "impulso", "Lazer", "2026-11"),
    ],
    cards: [],
  },
  "2026-12",
  fmtMoney
);
assert.equal(p.comparison, null, "uma marcação no mês anterior não vira tendência");

// Modo discreto: valores mascarados na leitura, percentual visível.
setDiscreetHidden(true);
p = computeEmotionPatterns(rich, "2026-12", fmtMoney);
const texts = [p.headline, p.attentionReading, p.calmReading, p.installments.reading].join(" ");
assert.ok(!/R\$\s?\d/.test(texts), "nenhum valor vaza na leitura com modo discreto");
assert.ok(texts.includes("32%"), "percentual continua visível");
setDiscreetHidden(false);

console.log("gastos por emoção: todos os cenários passaram");
