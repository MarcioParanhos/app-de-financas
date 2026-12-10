import crypto from "crypto";
import { prisma } from "./prisma";

// Integração com o app de mercado (Lista de Compras).
// O código colado pelo usuário fica criptografado no banco
// (AES-256-GCM, chave derivada da SESSION_SECRET) — nunca em texto claro.

const MARKET_URL = (process.env.LISTA_COMPRAS_URL || "https://lista-de-compras-nextjs.vercel.app").replace(/\/$/, "");

function key() {
  return crypto.createHash("sha256").update(process.env.SESSION_SECRET || "dev-secret-troque-em-producao").digest();
}
export function encryptToken(token: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), enc].map(b => b.toString("base64url")).join(".");
}
export function decryptToken(stored: string): string | null {
  try {
    const [iv, tag, enc] = stored.split(".").map(s => Buffer.from(s, "base64url"));
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
  } catch { return null; }
}

export type MarketTotal = { listName: string; itemCount: number; totalCents: number };

export async function fetchMarketTotal(token: string): Promise<MarketTotal> {
  let res: Response;
  try {
    res = await fetch(`${MARKET_URL}/api/integration/total`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    throw new Error("Não consegui falar com o app de mercado. Tente de novo.");
  }
  if (res.status === 401) throw new Error("Código inválido ou revogado. Gere um código novo no app de mercado.");
  if (!res.ok) throw new Error("O app de mercado não respondeu. Tente de novo.");
  const j = await res.json().catch(() => null);
  if (!j || typeof j.totalCents !== "number") throw new Error("Resposta inesperada do app de mercado.");
  return { listName: String(j.listName || "Mercado"), itemCount: Number(j.itemCount) || 0, totalCents: j.totalCents };
}

/** Mês atual no fuso de São Paulo, no formato AAAA-MM usado no app. */
export function currentMonthKey() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const y = parts.find(p => p.type === "year")?.value;
  const m = parts.find(p => p.type === "month")?.value;
  return `${y}-${m}`;
}

/**
 * Sincroniza: cria ou atualiza UM gasto variável "Mercado" do mês atual,
 * marcado com source="lista-compras". Nunca duplica e nunca toca em
 * gastos manuais. Total zerado remove o lançamento sincronizado do mês.
 */
export async function syncMarket(userId: string) {
  const integration = await prisma.marketIntegration.findUnique({ where: { userId } });
  if (!integration) throw new Error("Mercado não conectado");
  const token = decryptToken(integration.tokenEncrypted);
  if (!token) throw new Error("Código guardado não pôde ser lido. Conecte de novo.");
  const { listName, totalCents } = await fetchMarketTotal(token);
  const amount = Math.round(totalCents) / 100;
  const month = currentMonthKey();
  if (amount > 0) {
    await prisma.expense.upsert({
      where: { userId_source_month: { userId, source: "lista-compras", month } },
      create: { userId, name: "Mercado", amount, category: "Mercado", kind: "variable", month, source: "lista-compras" },
      update: { amount, name: "Mercado", category: "Mercado", kind: "variable", active: true },
    });
  } else {
    await prisma.expense.deleteMany({ where: { userId, source: "lista-compras", month } });
  }
  const updated = await prisma.marketIntegration.update({
    where: { userId },
    data: { listName, lastTotal: amount, lastSyncedAt: new Date() },
  });
  return updated;
}
