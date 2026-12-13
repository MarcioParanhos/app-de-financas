import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const COOKIE = "financas_session";
const SESSION_MS = 1000 * 60 * 60 * 24 * 30; // 30 dias

/**
 * Segredo que assina a sessão (e do qual deriva a chave da integração
 * com o app de mercado).
 *
 * Em produção ele é OBRIGATÓRIO: sem SESSION_SECRET o app falha
 * fechado em vez de usar um valor padrão conhecido do código-fonte
 * público (com o valor padrão, qualquer pessoa poderia forjar uma
 * sessão). O valor de desenvolvimento só vale fora de produção.
 */
export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.trim()) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET não configurada. Defina a variável de ambiente SESSION_SECRET (um texto longo e aleatório) para o app funcionar em produção."
    );
  }
  return "dev-secret-troque-em-producao";
}

function sign(v: string) {
  return crypto.createHmac("sha256", sessionSecret()).update(v).digest("base64url");
}

function signatureMatches(payload: string, sig: string): boolean {
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  // Comparação em tempo constante (não vaza quantos caracteres bateram).
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

/**
 * Cria a sessão no cookie. O payload leva a versão da sessão do
 * usuário (sessionVersion): ao trocar/redefinir a senha ou trocar o
 * e-mail, a versão sobe no banco e os cookies antigos param de valer
 * (revogação). Quem fez a troca recebe um cookie novo já na versão
 * atual e continua logado no aparelho.
 */
export function setSession(userId: string, sessionVersion = 0) {
  const payload = Buffer.from(
    JSON.stringify({ userId, sv: sessionVersion, exp: Date.now() + SESSION_MS })
  ).toString("base64url");
  cookies().set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export function clearSession() {
  cookies().delete(COOKIE);
}

type SessionData = { userId: string; sessionVersion: number };

function readSession(): SessionData | null {
  const raw = cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || !signatureMatches(payload, sig)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!data.userId || typeof data.userId !== "string") return null;
    if (!data.exp || data.exp < Date.now()) return null;
    // Cookies emitidos antes da revogação não têm "sv": valem como
    // versão 0, que é a versão inicial de todo usuário. Ninguém é
    // deslogado na atualização; a revogação passa a valer a partir da
    // próxima troca de senha/e-mail.
    const sv = data.sv === undefined ? 0 : data.sv;
    if (!Number.isInteger(sv) || sv < 0) return null;
    return { userId: data.userId, sessionVersion: sv };
  } catch {
    return null;
  }
}

/**
 * Usuário logado, conferindo a versão da sessão no banco. Devolve
 * null sem cookie válido, com sessão revogada (senha/e-mail trocados
 * em outro aparelho) ou se a conta não existir mais.
 */
export async function currentUserId(): Promise<string | null> {
  const session = readSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { sessionVersion: true },
  });
  if (!user || user.sessionVersion !== session.sessionVersion) return null;
  return session.userId;
}
