import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmailVerificationEmail } from "@/lib/mail";

// Confirmação de e-mail no mesmo padrão seguro da recuperação de
// senha: token aleatório de 32 bytes, só o hash SHA-256 guardado,
// validade de 24 horas, uso único e links anteriores invalidados
// a cada novo envio. Reenvio com intervalo mínimo por conta.

export const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas
export const VERIFY_MIN_INTERVAL_MS = 2 * 60 * 1000; // 1 envio a cada 2 min

export type VerifyPurpose = "signup" | "change";

// O link sempre aponta para o domínio do aplicativo, nunca para o
// da landing page (myfinzy.com.br), igual ao de recuperação.
export function appOrigin(req: Request): string {
  const requestOrigin = new URL(req.url).origin;
  return (
    process.env.APP_URL?.replace(/\/$/, "") ||
    (/^https?:\/\/(www\.)?myfinzy\.com\.br$/.test(requestOrigin)
      ? "https://app.myfinzy.com.br"
      : requestOrigin)
  );
}

export function hashVerifyToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Cria um token novo para o endereço informado, invalida os
 * anteriores ainda não usados da conta e envia o e-mail.
 * Retorna true se o Resend aceitou o envio.
 */
export async function issueEmailVerification(
  req: Request,
  userId: string,
  email: string,
  purpose: VerifyPurpose,
): Promise<boolean> {
  const token = crypto.randomBytes(32).toString("base64url");
  await prisma.emailVerificationToken.updateMany({
    where: { userId, usedAt: null },
    data: { usedAt: new Date() },
  });
  await prisma.emailVerificationToken.create({
    data: {
      userId,
      tokenHash: hashVerifyToken(token),
      email,
      purpose,
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    },
  });
  return sendEmailVerificationEmail(
    email,
    `${appOrigin(req)}/?verifyToken=${token}`,
    purpose,
  );
}

/** Último envio da conta, para respeitar o intervalo mínimo. */
export async function lastVerificationSentAt(userId: string): Promise<Date | null> {
  const last = await prisma.emailVerificationToken.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return last?.createdAt ?? null;
}
