// Teste do Modo discreto: máscara consistente e volta ao valor real.
// Rodar: node --experimental-strip-types scripts/test-discreet.mjs
import assert from "node:assert/strict";
import { DISCREET_MASK, fmtMoney, isDiscreetHidden, setDiscreetHidden } from "../src/lib/discreet.ts";
import { computeFinancialHealth } from "../src/lib/financial-health.ts";

setDiscreetHidden(false);
assert.equal(isDiscreetHidden(), false);
assert.ok(fmtMoney(1234.56).includes("1.234,56"), "desligado mostra o valor");

setDiscreetHidden(true);
assert.equal(isDiscreetHidden(), true);
for (const v of [0, 10, 1234.56, 999999.99, -500]) {
  assert.equal(fmtMoney(v), DISCREET_MASK, `valor ${v} mascarado`);
  assert.ok(!/\d/.test(fmtMoney(v)), "máscara sem dígito");
}

// Leituras da Saúde financeira mascaradas, nota e percentuais visíveis.
const data = {
  incomes: [{ amount: 5000, recurring: true, active: true }],
  expenses: [
    { amount: 2200, kind: "fixed", month: null, dueDay: 10, active: true, payments: [{ month: "2026-12", paid: true }] },
    { amount: 800, kind: "variable", month: "2026-12", active: true, payments: [] },
  ],
  cards: [{ name: "Cartão", dueDay: 15, bills: [{ month: "2026-12", amount: 300, paid: true }], installments: [] }],
  investments: [{ monthlyAmount: 400, startMonth: "2026-01", active: true, contributions: [{ month: "2026-12", done: true }] }],
  goals: [],
};
const health = computeFinancialHealth(data, "2026-12", "2026-01", new Date(2026, 11, 31), fmtMoney);
const texts = health.factors.map((f) => `${f.reading} ${f.action || ""}`).join(" ");
assert.ok(texts.includes(DISCREET_MASK), "leitura com máscara");
assert.ok(!/R\$\s?\d/.test(texts), "nenhum valor vazando na leitura da saúde");
assert.ok(health.score !== null && health.score >= 0 && health.score <= 100, "nota continua visível");

setDiscreetHidden(false);
assert.ok(fmtMoney(1234.56).includes("1.234,56"), "religar mostra de novo");

console.log("test-discreet: passou");
