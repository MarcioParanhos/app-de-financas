import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE = "financas_session";
function secret() { return process.env.SESSION_SECRET || "dev-secret-troque-em-producao"; }
function sign(v: string) { return crypto.createHmac("sha256", secret()).update(v).digest("base64url"); }

export function setSession(userId: string) {
  const payload = Buffer.from(JSON.stringify({ userId, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 })).toString("base64url");
  cookies().set(COOKIE, `${payload}.${sign(payload)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
}
export function clearSession() { cookies().delete(COOKIE); }
export function currentUserId(): string | null {
  const raw = cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || sign(payload) !== sig) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!data.userId || data.exp < Date.now()) return null;
    return data.userId as string;
  } catch { return null; }
}
