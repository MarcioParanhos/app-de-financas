import crypto from "crypto";
import { prisma } from "./prisma";
import { sessionSecret } from "./auth";
import { userError } from "./errors";

// Integração com o app de mercado (Lista de Compras).
// O código colado pelo usuário fica criptografado no banco
// (AES-256-GCM) — nunca em texto claro.
//
// A chave da integração é SEPARADA da chave de sessão: se a variável
// MARKET_TOKEN_SECRET estiver definida, ela é a base da chave; senão,
// a chave é derivada da SESSION_SECRET com um rótulo próprio
// ("myfinzy-market-token:"), diferente do uso na sessão. Códigos
// guardados no formato antigo (chave = SHA-256 da SESSION_SECRET, sem
// prefixo) continuam sendo lidos: a descriptografia tenta o formato
// novo ("v2.") e cai para o antigo, então ninguém precisa reconectar.

const MARKET_URL = (process.env.LISTA_COMPRAS_URL || "https://lista-de-compras-nextjs.vercel.app").replace(/\/$/, "");

function derivedKey(base: string) {
  return crypto.createHash("sha256").update(`myfinzy-market-token:${base}`).digest();
}
function currentKey() {
  const own = process.env.MARKET_TOKEN_SECRET;
  if (own && own.trim()) return derivedKey(own);
  return derivedKey(sessionSecret());
}
// Chaves aceitas na leitura, da mais nova para a mais antiga.
function candidateKeys(): Buffer[] {
  const keys = [currentKey()];
  // Formato novo derivado da sessão (caso MARKET_TOKEN_SECRET tenha
  // sido definida depois de códigos já guardados).
  const fromSession = derivedKey(sessionSecret());
  if (!keys[0].equals(fromSession)) keys.push(fromSession);
  // Formato antigo: SHA-256 direto da SESSION_SECRET.
  keys.push(crypto.createHash("sha256").update(sessionSecret()).digest());
  return keys;
}
export function encryptToken(token: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", currentKey(), iv);
  const enc = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return "v2." + [iv, cipher.getAuthTag(), enc].map(b => b.toString("base64url")).join(".");
}
export function decryptToken(stored: string): string | null {
  const parts = stored.split(".");
  const payload = parts[0] === "v2" ? parts.slice(1) : parts;
  if (payload.length !== 3) return null;
  const [iv, tag, enc] = payload.map(s => Buffer.from(s, "base64url"));
  for (const key of candidateKeys()) {
    try {
      const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
    } catch { /* tenta a próxima chave */ }
  }
  return null;
}

export type MarketTotal = { listName: string; itemCount: number; totalCents: number };

export async function fetchMarketTotal(token: string): Promise<MarketTotal> {
  let res: Response;
  try {
    res = await fetch(`${MARKET_URL}/api/integration/total`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw userError("Não consegui falar com o app de mercado. Tente de novo.");
  }
  if (res.status === 401) throw userError("Código inválido ou revogado. Gere um código novo no app de mercado.");
  if (!res.ok) throw userError("O app de mercado não respondeu. Tente de novo.");
  const j = await res.json().catch(() => null);
  if (!j || typeof j.totalCents !== "number") throw userError("Resposta inesperada do app de mercado.");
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
  if (!integration) throw userError("Mercado não conectado");
  const token = decryptToken(integration.tokenEncrypted);
  if (!token) throw userError("Código guardado não pôde ser lido. Conecte de novo.");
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
