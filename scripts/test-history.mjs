// Teste do histórico sem inventar passado e da mensagem de limite.
// Rodar: node --experimental-strip-types scripts/test-history.mjs
import assert from "node:assert/strict";
import { historyRows, historyDiff } from "../src/lib/history.ts";
import { rateLimitMessage } from "../src/lib/rate-limit.ts";

// Conta nova hoje, primeira conta fixa de 800: só o mês atual,
// sem julho a novembro inventados e sem comparação.
const nova = {
  expenses: [{ amount: 800, kind: "fixed", month: "2026-12", active: true }, { amount: 45.5, kind: "variable", month: "2026-12", active: true }],
  cards: [{ bills: [{ month: "2026-12", amount: 120 }], installments: [] }],
};
let rows = historyRows(nova, "2026-12", "2026-12");
assert.equal(rows.length, 1);
assert.equal(rows[0].month, "2026-12");
assert.equal(rows[0].out, 965.5);
assert.equal(historyDiff(rows), null);

// Conta antiga com conta fixa antiga sem month: histórico cheio,
// comparação com o mês anterior real.
const antiga = {
  expenses: [{ amount: 800, kind: "fixed", month: null, active: true }],
  cards: [{ bills: [{ month: "2026-11", amount: 100 }, { month: "2026-12", amount: 166 }], installments: [] }],
};
rows = historyRows(antiga, "2026-12", "2026-06");
assert.equal(rows.length, 6);
assert.equal(rows[0].out, 800);
assert.equal(rows[5].out, 966);
assert.equal(historyDiff(rows), 7);

// Conta fixa nova numa conta antiga só entra do mês em que nasceu.
const fixaNova = {
  expenses: [
    { amount: 800, kind: "fixed", month: null, active: true },
    { amount: 200, kind: "fixed", month: "2026-12", active: true },
  ],
  cards: [],
};
rows = historyRows(fixaNova, "2026-12", "2026-06");
assert.equal(rows[4].out, 800);
assert.equal(rows[5].out, 1000);

// Lançamento datado antes da criação estende o começo.
const retroativo = {
  expenses: [{ amount: 50, kind: "variable", month: "2026-10", active: true }],
  cards: [],
};
rows = historyRows(retroativo, "2026-12", "2026-12");
assert.deepEqual(rows.map(r => r.month), ["2026-10", "2026-11", "2026-12"]);

// Mensagem de limite fala o tempo real
assert.match(rateLimitMessage(3600), /cerca de 1 hora/);
assert.match(rateLimitMessage(1800), /cerca de 30 minutos/);
assert.match(rateLimitMessage(90), /cerca de 2 minutos/);
assert.match(rateLimitMessage(30), /menos de 1 minuto/);

console.log("test-history: passou");
