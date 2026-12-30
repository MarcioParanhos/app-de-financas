import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Lê a função do código real e executa a mesma lógica em JS puro.
const source = readFileSync(new URL("../src/lib/analytics-path.ts", import.meta.url), "utf8");
const js = source
  .replace(/: string/g, "")
  .replace(/: boolean/g, "")
  .replace(/let url: URL;/g, "let url;")
  .replace(/export function/g, "function");
const { analyticsPath, analyticsUrl } = new Function(`${js}; return { analyticsPath, analyticsUrl };`)();

assert.equal(analyticsPath("https://myfinzy.com.br/", false), "/site");
assert.equal(analyticsPath("https://www.myfinzy.com.br/planos", false), "/site/planos");
assert.equal(analyticsPath("https://myfinzy.com.br/privacidade", true), "/site/privacidade");
assert.equal(analyticsPath("https://app.myfinzy.com.br/", true), "/app/instalado");
assert.equal(analyticsPath("https://app.myfinzy.com.br/", false), "/app/navegador");
assert.equal(analyticsPath("https://app.myfinzy.com.br/?criar-conta=1", false), "/app/navegador");
assert.equal(analyticsPath("http://localhost:3000/landing", false), "/site");
assert.equal(analyticsPath("http://localhost:3000/", true), "/app/instalado");

// Nenhum parâmetro de link entra na medição.
assert.equal(
  analyticsUrl("https://app.myfinzy.com.br/?resetToken=segredo#topo", true),
  "https://app.myfinzy.com.br/app/instalado"
);
assert.equal(
  analyticsUrl("https://myfinzy.com.br/?utm_source=instagram", false),
  "https://myfinzy.com.br/site"
);

console.log("analytics-path: ok");
