import crypto from "crypto";
import { prisma } from "./prisma";

// Passagem curta para abrir o MyFinzy Market já logado.
//
// Quem está logado no MyFinzy toca em Abrir mercado e o servidor
// gera um token aleatório de 32 bytes, guardando só o hash SHA-256,
// com validade de 2 minutos e uso único. O token viaja no fragmento
// do endereço (#handoff=...), que não vai para log de servidor nem
// para o cabeçalho de referência, e o mercado apaga o fragmento da
// barra de endereço antes de validar. A validação é servidor a
// servidor, na rota interna market-auth com o segredo compartilhado:
// consumir a passagem marca o uso de forma atômica, então o mesmo
// token nunca entra duas vezes. Senha não viaja em nenhum passo.

export const MARKET_HANDOFF_TTL_MS = 2 * 60 * 1000;

const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

export function marketAppUrl(): string {
  return (process.env.MARKET_APP_URL?.trim() || "https://market.myfinzy.com.br").replace(/\/$/, "");
}

export async function createMarketHandoff(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = new Date();
  // Limpeza leve: passagens vencidas ou usadas da própria conta não
  // ficam acumulando no banco.
  await prisma.marketHandoffToken.deleteMany({
    where: {
      userId,
      OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }],
    },
  });
  await prisma.marketHandoffToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + MARKET_HANDOFF_TTL_MS),
    },
  });
  return `${marketAppUrl()}/#handoff=${token}`;
}

export type MarketHandoffUser = {
  email: string;
  name: string | null;
  plan: string;
  premiumUntil: Date | null;
  premiumSource: string | null;
  emailVerifiedAt: Date | null;
};

/**
 * Consome a passagem uma única vez. Devolve a conta dona dela, ou
 * null se o token não existe, já foi usado ou venceu. A marca de
 * uso é atômica: duas validações ao mesmo tempo, só uma entra.
 */
export async function consumeMarketHandoff(
  token: string,
): Promise<MarketHandoffUser | null> {
  if (!token || token.length > 200) return null;
  const tokenHash = hashToken(token);
  const now = new Date();
  const claimed = await prisma.marketHandoffToken.updateMany({
    where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (claimed.count !== 1) return null;
  const row = await prisma.marketHandoffToken.findUnique({
    where: { tokenHash },
    select: {
      user: {
        select: {
          email: true,
          name: true,
          plan: true,
          premiumUntil: true,
          premiumSource: true,
          emailVerifiedAt: true,
        },
      },
    },
  });
  return row?.user ?? null;
}
