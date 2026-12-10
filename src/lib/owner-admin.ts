import { createHash, timingSafeEqual } from "crypto";

// Conta proprietária do MyFinzy, reconhecida apenas pelo hash SHA-256
// do e-mail normalizado (trim + minúsculas). O e-mail em texto puro
// não fica no código/repositório.
const OWNER_ADMIN_EMAIL_SHA256 =
  "c2104bef4712325b23fb9e6592f9831026f4c25046ce9c744f9341e46d5ec1db";

export function isOwnerAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const digest = createHash("sha256").update(normalized).digest();
  const expected = Buffer.from(OWNER_ADMIN_EMAIL_SHA256, "hex");
  return digest.length === expected.length && timingSafeEqual(digest, expected);
}
