// Build de produção (Vercel e local): gera o Prisma Client, aplica as
// migrations e compila o Next.js.
//
// Por que não é só "prisma migrate deploy" no package.json?
// Na Vercel, a DATABASE_URL do Neon é pooled (PgBouncer) e o advisory lock
// do Prisma dá timeout nela (erro P1002). As migrations usam a conexão
// direta (directUrl = DATABASE_URL_UNPOOLED no schema, criada
// automaticamente pela integração Neon/Vercel) e, como reforço, rodam com
// PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK=1. Se DATABASE_URL_UNPOOLED não
// existir (ex.: dev local antigo), cai para a DATABASE_URL.
import { spawnSync } from "node:child_process";

const env = { ...process.env };
if (!env.DATABASE_URL_UNPOOLED && env.DATABASE_URL) {
  env.DATABASE_URL_UNPOOLED = env.DATABASE_URL;
}

function run(command, extraEnv = {}) {
  const result = spawnSync(command, {
    shell: true,
    stdio: "inherit",
    env: { ...env, ...extraEnv },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("prisma generate");
run("prisma migrate deploy", { PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: "1" });
run("node scripts/generate-icons.mjs");
run("node scripts/generate-tabler-desktop-css.mjs");
run("next build");
