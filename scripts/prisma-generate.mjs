// Gera o Prisma Client (postinstall). Se DATABASE_URL_UNPOOLED não existir
// (ex.: .env local antigo), usa a DATABASE_URL para o schema validar.
import { spawnSync } from "node:child_process";

const env = { ...process.env };
if (!env.DATABASE_URL_UNPOOLED && env.DATABASE_URL) {
  env.DATABASE_URL_UNPOOLED = env.DATABASE_URL;
}

const result = spawnSync("prisma generate", {
  shell: true,
  stdio: "inherit",
  env,
});
process.exit(result.status ?? 1);
