// Teste do cálculo do "Posso comprar isso?" com dados sintéticos.
// Rode com: node --experimental-strip-types scripts/test-purchase-simulator.mjs
import assert from "node:assert/strict";
import { simulatePurchase, findWaitSuggestion } from "../src/lib/purchase-simulator.ts";

const base = {
  incomes: [{ amount: 4500, recurring: true, active: true }],
  expenses: [
    { amount: 1800, kind: "fixed", active: true },
    { amount: 700, kind: "variable", month: "2027-01", active: true },
  ],
  cards: [
    {
      id: "c1",
      name: "Ourocard Fácil",
      bills: [{ month: "2027-01", amount: 400 }],
      installments: [
        // TV: R$ 210 por mês, última parcela em março de 2027.
        { name: "TV", total: 2100, count: 10, startMonth: "2026-06" },
      ],
    },
  ],
  investments: [{ monthlyAmount: 200, startMonth: "2026-01", active: true }],
};

// Sobra base de janeiro: 4500 - 1800 - 700 - (400 + 210) - 200 = 1190.
// Fevereiro em diante, variáveis pela média (700) e avulso estimado (400).

// 1. Cabe folgado: R$ 1.800 em 10x = R$ 180 por mês.
let r = simulatePurchase(base, { startMonth: "2027-01", value: 1800, count: 10, delayMonths: 0 });
assert.equal(r.parcelValue, 180);
assert.equal(r.verdict, "good");
assert.equal(r.months.length, 10);
assert.equal(r.months[0].base, 1190);
assert.equal(r.months[0].leftover, 1010);

// 2. Aperta num mês: parcela grande com a TV ainda ativa.
r = simulatePurchase(base, { startMonth: "2027-01", value: 10800, count: 10, delayMonths: 0 });
assert.equal(r.verdict, "tight");
assert.equal(r.tightest.month, "2027-01");
assert.equal(r.tightest.leftover, 110);

// 3. Não cabe: parcela maior que a sobra.
r = simulatePurchase(base, { startMonth: "2027-01", value: 20000, count: 10, delayMonths: 0 });
assert.equal(r.verdict, "bad");
assert.ok(r.tightest.leftover < 0);

// 4. Esperar a TV terminar libera R$ 210 a partir de abril.
const wait = findWaitSuggestion(base, "2027-01");
assert.equal(wait.freeMonth, "2027-04");
assert.equal(wait.delayMonths, 3);
assert.equal(wait.freedAmount, 210);
assert.equal(wait.installmentName, "TV");
const now = simulatePurchase(base, { startMonth: "2027-01", value: 10800, count: 10, delayMonths: 0 });
const later = simulatePurchase(base, { startMonth: "2027-01", value: 10800, count: 10, delayMonths: 3 });
assert.ok(later.tightest.leftover > now.tightest.leftover);
assert.equal(later.months[0].parcel, 0);
assert.equal(later.months[3].parcel, 1080);

// 5. À vista: uma parcela só, horizonte mínimo de 6 meses.
r = simulatePurchase(base, { startMonth: "2027-01", value: 900, count: 1, delayMonths: 0 });
assert.equal(r.parcelValue, 900);
assert.equal(r.months.length, 6);
assert.equal(r.months[0].leftover, 290);
assert.equal(r.months[1].parcel, 0);

// 6. Fatura manual: parte fora das parcelas mais a parcela do mês, sem dupla contagem.
const manualBill = {
  ...base,
  cards: [
    {
      id: "c1",
      name: "Ourocard Fácil",
      bills: [{ month: "2027-01", amount: 632.37 }],
      installments: [{ name: "TV", total: 2100, count: 10, startMonth: "2026-06" }],
    },
  ],
};
r = simulatePurchase(manualBill, { startMonth: "2027-01", value: 100, count: 1, delayMonths: 0 });
// 4500 - 1800 - 700 - (632,37 + 210) - 200 = 957,63.
assert.equal(r.months[0].base, 957.63);

// 7. Sem receita cadastrada: usa quanto sobra hoje, informado.
const noIncome = { ...base, incomes: [] };
r = simulatePurchase(noIncome, { startMonth: "2027-01", value: 1800, count: 10, delayMonths: 0, manualLeftover: 500 });
assert.equal(r.hasRecurringIncome, false);
assert.equal(r.usedManualLeftover, true);
assert.equal(r.months[0].base, 500);
assert.equal(r.months[0].leftover, 320);
// Em abril a TV termina e a sobra manual ganha os R$ 210 liberados.
assert.equal(r.months[3].base, 710);

console.log("test-purchase-simulator: ok");
