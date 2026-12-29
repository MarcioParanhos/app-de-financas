import crypto from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  checkLimit,
  clientIp,
  hitLimit,
  rateLimitHeaders,
  rateLimitMessage,
} from "@/lib/rate-limit";

const INVALID = { error: "Link inválido ou expirado. Peça um novo em \u201cEsqueci minha senha\u201d." };

// Define a nova senha a partir do link enviado por e-mail. O token é de uso
// único e expira em 45 minutos; no banco guardamos só o hash dele.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "").slice(0, 512);
  const newPassword = String(body.newPassword || "");
  if (newPassword.length < 8) {
    return NextResponse.json({ error: "A nova senha precisa de pelo menos 8 caracteres." }, { status: 400 });
  }
  if (newPassword.length > 128) {
    return NextResponse.json({ error: "A senha pode ter no máximo 128 caracteres." }, { status: 400 });
  }
  if (!token) return NextResponse.json(INVALID, { status: 400 });

  // Limite de tentativas com link inválido, por IP.
  const limitKey = `reset-password:${clientIp(req)}`;
  const retryAfter = checkLimit(limitKey, 10);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: rateLimitMessage(retryAfter) },
      { status: 429, headers: rateLimitHeaders(retryAfter) }
    );
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    hitLimit(limitKey, 15 * 60 * 1000);
    return NextResponse.json(INVALID, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.$transaction([
    // Revoga todas as sessões abertas: quem redefiniu entra de novo
    // com a senha nova, e um aparelho roubado/logado perde o acesso.
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    }),
    // Consome este token e invalida qualquer outro link pendente da conta.
    prisma.passwordResetToken.updateMany({
      where: { userId: record.userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
