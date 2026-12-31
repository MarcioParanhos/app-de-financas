// Teste da Saúde financeira: fórmula, cenários e nota parcial.
// Rodar: node --experimental-strip-types scripts/test-financial-health.mjs
import assert from "node:assert/strict";
import { computeFinancialHealth } from "../src/lib/financial-health.ts";

const today = new Date(2026, 11, 31); // 31/12/2026
const base = (over = {}) => ({
  incomes: [{ amount: 5000, recurring: true, active: true }],
  expenses: [
    { amount: 2200, kind: "fixed", month: null, dueDay: 10, active: true, payments: [{ month: "2026-12", paid: true }, { month: "2026-11", paid: true }, { month: "2026-10", paid: true }] },
    { amount: 800, kind: "variable", month: "2026-12", active: true, payments: [] },
  ],
  cards: [{ name: "Cartão", dueDay: 15, bills: [{ month: "2026-12", amount: 300, paid: true }, { month: "2026-11", amount: 300, paid: true }, { month: "2026-10", amount: 300, paid: true }], installments: [{ total: 7200, count: 12, startMonth: "2026-07" }] }],
  investments: [{ monthlyAmount: 400, startMonth: "2026-01", active: true, contributions: [{ month: "2026-12", done: true }] }],
  goals: [],
  ...over,
});

// Mês saudável perto de 82: guarda, mas fixas e parcelas pesam um pouco.
let h = computeFinancialHealth(base(), "2026-12", "2026-01", today);
console.log("saudável", h.score, h.band, h.phrase);
assert.ok(h.score >= 76 && h.score <= 88, `esperava perto de 82, veio ${h.score}`);
assert.equal(h.partial, false);
assert.ok(h.previousScore !== null, "mês anterior real calculável entra na variação");

// Mês apertado com sobra negativa.
h = computeFinancialHealth(base({
  incomes: [{ amount: 3000, recurring: true, active: true }],
  expenses: [
    { amount: 1800, kind: "fixed", month: null, dueDay: 10, active: true, payments: [{ month: "2026-12", paid: false }] },
    { amount: 700, kind: "variable", month: "2026-12", active: true, payments: [] },
  ],
  cards: [{ name: "Cartão", dueDay: 15, bills: [{ month: "2026-12", amount: 200, paid: false }], installments: [{ total: 8400, count: 12, startMonth: "2026-07" }] }],
  investments: [],
}), "2026-12", "2026-01", today);
console.log("apertado", h.score, h.band, h.phrase, "pesa:", h.weakest.key);
assert.ok(h.score < 50);
assert.ok(h.metrics.remaining < 0);

// Guarda bem, mas muita parcela: frase aponta as parcelas.
h = computeFinancialHealth(base({
  incomes: [{ amount: 6000, recurring: true, active: true }],
  expenses: [
    { amount: 1500, kind: "fixed", month: null, dueDay: 10, active: true, payments: [{ month: "2026-12", paid: true }] },
    { amount: 500, kind: "variable", month: "2026-12", active: true, payments: [] },
  ],
  cards: [{ name: "Cartão", dueDay: 15, bills: [{ month: "2026-12", amount: 300, paid: true }], installments: [{ total: 18000, count: 12, startMonth: "2026-12" }] }],
  investments: [{ monthlyAmount: 900, startMonth: "2026-01", active: true, contributions: [{ month: "2026-12", done: true }] }],
}), "2026-12", "2026-12", today);
console.log("muita parcela", h.score, h.phrase, "pesa:", h.weakest.key);
assert.equal(h.weakest.key, "dividas");
assert.match(h.phrase, /parcelas/);

// Usuário novo sem dados: sem nota, sem punição, dizendo o que falta.
h = computeFinancialHealth({ incomes: [], expenses: [], cards: [], investments: [], goals: [] }, "2026-12", "2026-12", today);
console.log("novo", h.score, h.missing);
assert.equal(h.score, null);
assert.equal(h.partial, true);
assert.ok(h.missing.length >= 2);

// Sem receita cadastrada: sem nota.
h = computeFinancialHealth(base({ incomes: [] }), "2026-12", "2026-01", today);
assert.equal(h.score, null);
assert.match(h.phrase, /recebe/);

// Só receita, sem contas: não nasce 100, espera cadastro.
h = computeFinancialHealth(base({ expenses: [], cards: [], investments: [] }), "2026-12", "2026-12", today);
assert.equal(h.score, null);

// Conta vencida não paga derruba regularidade e vira próxima ação.
h = computeFinancialHealth(base({
  expenses: [
    { amount: 2200, kind: "fixed", month: null, dueDay: 10, active: true, payments: [] },
    { amount: 800, kind: "variable", month: "2026-12", active: true, payments: [] },
  ],
}), "2026-12", "2026-12", today);
console.log("vencida", h.score, h.metrics.overdueCount, h.metrics.overdueAmount);
assert.equal(h.metrics.overdueCount, 1);
const reg = h.factors.find(f => f.key === "regularidade");
assert.ok(reg.ratio < 0.5);
assert.ok(h.score <= 79, "conta vencida limita a nota a 79");

// Nota parcial sem histórico de pagamentos: mês futuro, nada venceu ainda
// e conta criada neste mês, sem meses anteriores prováveis.
h = computeFinancialHealth(base({
  expenses: [
    { amount: 2200, kind: "fixed", month: "2027-01", dueDay: 10, active: true, payments: [] },
    { amount: 800, kind: "variable", month: "2027-01", active: true, payments: [] },
  ],
  cards: [{ name: "Cartão", dueDay: 15, bills: [{ month: "2027-01", amount: 300, paid: false }], installments: [{ total: 7200, count: 12, startMonth: "2027-01" }] }],
}), "2027-01", "2027-01", today);
console.log("parcial", h.score, h.completeness, h.missing);
assert.ok(h.score !== null);
assert.equal(h.partial, true);
assert.equal(h.completeness, 90);
assert.equal(h.previousScore, null);

// Pesos somam 100 e nota sempre entre 0 e 100.
assert.equal(h.factors.reduce((s, f) => s + f.weight, 0), 100);
for (const score of [computeFinancialHealth(base(), "2026-12", "2026-01", today).score]) {
  assert.ok(score >= 0 && score <= 100);
}

console.log("test-financial-health: passou");
