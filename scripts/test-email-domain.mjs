// Teste da trava de domínio de e-mail digitado errado.
// Rodar: node --experimental-strip-types scripts/test-email-domain.mjs
import assert from "node:assert/strict";
import { checkEmailDomain, emailDomainRefusal } from "../src/lib/email-domain.ts";

// Erro óbvio de provedor conhecido: barra e sugere o certo
const blocked = [
  ["antonio@gmail.comn", "antonio@gmail.com"],
  ["maria@gmal.com", "maria@gmail.com"],
  ["maria@gmail.con", "maria@gmail.com"],
  ["maria@hotmial.com", "maria@hotmail.com"],
  ["maria@outlok.com", "maria@outlook.com"],
  ["maria@yaho.com", "maria@yahoo.com"],
  ["maria@icloud.con", "maria@icloud.com"],
  ["maria@gmaill.con", "maria@gmail.com"],
  ["maria@empresa.con", "maria@empresa.com"],
];
for (const [typed, suggested] of blocked) {
  const check = checkEmailDomain(typed);
  assert.equal(check.status, "block", typed);
  assert.equal(check.suggestedEmail, suggested, typed);
  // Servidor recusa mesmo com confirmação forjada
  const refusal = emailDomainRefusal(typed, true);
  assert.equal(refusal.code, "EMAIL_DOMAIN_TYPO", typed);
  assert.equal(refusal.suggestedEmail, suggested, typed);
  assert.match(refusal.error, /Você quis dizer/);
}

// Provedor certo e domínio de empresa passam normalmente
for (const ok of [
  "maria@gmail.com",
  "maria@hotmail.com",
  "maria@outlook.com",
  "maria@yahoo.com.br",
  "maria@icloud.com",
  "maria@minhaempresa.com.br",
  "maria@empresa.com",
  "contato@designetecnologia.com.br",
  "maria@terra.com.br",
  "maria@uol.com.br",
]) {
  assert.equal(checkEmailDomain(ok).status, "ok", ok);
  assert.equal(emailDomainRefusal(ok, false), null, ok);
}

// Parecido que pode ser legítimo: pergunta e só passa confirmado
const confirm = checkEmailDomain("maria@gmail.com.br");
assert.equal(confirm.status, "confirm");
assert.equal(confirm.suggestedEmail, "maria@gmail.com");
assert.notEqual(emailDomainRefusal("maria@gmail.com.br", false), null);
assert.equal(emailDomainRefusal("maria@gmail.com.br", true), null);

console.log("test-email-domain: passou");
