// Teste do campo de dinheiro e do erro na janelinha.
// Rodar: node --experimental-strip-types scripts/test-money-input.mjs
import assert from "node:assert/strict";
import { checkMoneyInput, formatMoneyInput, parseMoneyInput } from "../src/lib/money-input.ts";

// Jeito brasileiro de digitar
assert.equal(parseMoneyInput("1.500,00"), 1500);
assert.equal(parseMoneyInput("1500,50"), 1500.5);
assert.equal(parseMoneyInput("1.500"), 1500);
assert.equal(parseMoneyInput("1500.50"), 1500.5);
assert.equal(parseMoneyInput("1500"), 1500);
assert.equal(parseMoneyInput("R$ 2.345,67"), 2345.67);
assert.equal(parseMoneyInput("50,00"), 50);
assert.equal(parseMoneyInput("-50,00"), -50);
assert.equal(parseMoneyInput(1500.5), 1500.5);
assert.equal(parseMoneyInput("0,00"), 0);

// Inválido não vira zero em silêncio
assert.equal(parseMoneyInput(""), null);
assert.equal(parseMoneyInput("abc"), null);
assert.equal(parseMoneyInput("1.50,0,0"), null);
assert.equal(parseMoneyInput("12,345"), null);
assert.equal(parseMoneyInput(null), null);

// Editar mostra formatado
assert.equal(formatMoneyInput(1500.5), "1.500,50");

// Explicações dentro da janelinha
assert.match(checkMoneyInput("", { label: "o valor da receita", required: true }).error, /Informe o valor da receita/);
assert.match(checkMoneyInput("0,00", { label: "o valor da receita", required: true }).error, /maior que zero/);
assert.match(checkMoneyInput("abc", { label: "o valor da receita", required: true }).error, /Não entendi o valor da receita/);
assert.equal(checkMoneyInput("1.500,00", { label: "o valor da receita", required: true }).value, 1500);
assert.equal(checkMoneyInput("", { label: "o limite" }).error, "");
assert.equal(checkMoneyInput("0,00", { label: "o valor da fatura", required: true, allowZero: true }).value, 0);
assert.equal(checkMoneyInput("-50,00", { label: "o valor", required: true, allowNegative: true }).value, -50);
assert.match(checkMoneyInput("-50,00", { label: "o valor", required: true }).error, /negativo/);

console.log("test-money-input: passou");
