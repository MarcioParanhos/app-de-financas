import assert from "node:assert/strict";
import {
  DEVELOPMENT_VERSION,
  UPDATE_CHECK_INTERVAL_MS,
  resolveAppVersion,
  shouldShowUpdate,
} from "../src/lib/app-version.ts";

// Versão do servidor: commit publicado manda, depois o identificador
// da publicação, depois o valor público do build.
assert.equal(
  resolveAppVersion({
    VERCEL_GIT_COMMIT_SHA: "abc123",
    VERCEL_DEPLOYMENT_ID: "dpl_1",
    NEXT_PUBLIC_APP_VERSION: "publica",
  }),
  "abc123",
);
assert.equal(
  resolveAppVersion({ VERCEL_DEPLOYMENT_ID: "dpl_1" }),
  "dpl_1",
);
assert.equal(
  resolveAppVersion({ NEXT_PUBLIC_APP_VERSION: "publica" }),
  "publica",
);
assert.equal(resolveAppVersion({}), DEVELOPMENT_VERSION);

// Já está na versão atual: nenhum aviso.
assert.equal(shouldShowUpdate("abc123", "abc123", null), false);

// Saiu versão nova com o app aberto: aviso aparece.
assert.equal(shouldShowUpdate("abc123", "def456", null), true);

// Deixou essa versão para depois: esconde sem travar. Se sair outra
// versão depois, o aviso volta.
assert.equal(shouldShowUpdate("abc123", "def456", "def456"), false);
assert.equal(shouldShowUpdate("abc123", "ghi789", "def456"), true);

// Sem resposta do servidor ou em desenvolvimento: nenhum aviso.
assert.equal(shouldShowUpdate("abc123", null, null), false);
assert.equal(shouldShowUpdate("abc123", "", null), false);
assert.equal(
  shouldShowUpdate(DEVELOPMENT_VERSION, "def456", null),
  false,
);
assert.equal(
  shouldShowUpdate("abc123", DEVELOPMENT_VERSION, null),
  false,
);

// Checagem espaçada, sem polling agressivo no plano gratuito.
assert.equal(UPDATE_CHECK_INTERVAL_MS, 30 * 60 * 1000);

console.log("update-notice: ok");
