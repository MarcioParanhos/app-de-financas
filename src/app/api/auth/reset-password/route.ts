import crypto from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const INVALID = { error: "Link inválido ou expirado. Peça um novo em \u201cEsqueci minha senha\u201d." };

// Define a nova senha a partir do link enviado por e-mail. O token é de uso
// único e expira em 45 minutos; no banco guardamos só o hash dele.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "");
  const newPassword = String(body.newPassword || "");
  if (newPassword.length < 6) {
    return NextResponse.json({ error: "A nova senha precisa de pelo menos 6 caracteres." }, { status: 400 });
  }
  if (!token) return NextResponse.json(INVALID, { status: 400 });

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return NextResponse.json(INVALID, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    // Consome este token e invalida qualquer outro link pendente da conta.
    prisma.passwordResetToken.updateMany({
      where: { userId: record.userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
