import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/mail";
import { attemptLimit, clientIp } from "@/lib/rate-limit";

const GENERIC = { ok: true, message: "Se esse e-mail tiver conta no MyFinzy, enviamos as instruções para redefinir a senha. Confira sua caixa de entrada (e o spam)." };
const TOKEN_TTL_MS = 45 * 60 * 1000; // 45 minutos
const MIN_INTERVAL_MS = 2 * 60 * 1000; // no máximo 1 pedido a cada 2 min por conta

// "Esqueci minha senha": gera um token forte, guarda só o hash no banco e
// envia o link por e-mail. A resposta é sempre a mesma, exista a conta ou
// não, para não revelar quais e-mails estão cadastrados.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase().slice(0, 254);
  if (!email.includes("@")) return NextResponse.json(GENERIC);
  // Limite de pedidos por IP. A resposta continua a mesma mensagem
  // genérica (não revela nada); só não envia e-mail além do limite.
  if (attemptLimit(`forgot-password:${clientIp(req)}`, 10, 60 * 60 * 1000) > 0) {
    return NextResponse.json(GENERIC);
  }

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true } });
    if (user) {
      const last = await prisma.passwordResetToken.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      const tooSoon = last && Date.now() - last.createdAt.getTime() < MIN_INTERVAL_MS;
      if (!tooSoon) {
        const token = crypto.randomBytes(32).toString("base64url");
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        // Invalida links anteriores ainda não usados: só o mais novo vale.
        await prisma.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        });
        await prisma.passwordResetToken.create({
          data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
        });
        // O link de recuperação sempre aponta para o domínio do aplicativo,
        // nunca para o da landing page (myfinzy.com.br).
        const requestOrigin = new URL(req.url).origin;
        const origin =
          process.env.APP_URL?.replace(/\/$/, "") ||
          (/^https?:\/\/(www\.)?myfinzy\.com\.br$/.test(requestOrigin)
            ? "https://app.myfinzy.com.br"
            : requestOrigin);
        await sendPasswordResetEmail(user.email, `${origin}/?resetToken=${token}`);
      }
    }
  } catch (e) {
    // Nunca vaza detalhe interno nem diferença de comportamento para fora.
    console.error("[forgot-password] erro:", e);
  }
  return NextResponse.json(GENERIC);
}
