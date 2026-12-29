import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import {
  issueEmailVerification,
  lastVerificationSentAt,
  VERIFY_MIN_INTERVAL_MS,
} from "@/lib/email-verification";
import {
  attemptLimit,
  clientIp,
  rateLimitHeaders,
  rateLimitMessage,
} from "@/lib/rate-limit";

// Reenvia o link de confirmação para quem está logado: para o
// endereço novo, se há troca pendente, ou para o e-mail da conta,
// se ele ainda não foi confirmado. Intervalo mínimo de 2 minutos
// entre envios da mesma conta, além do limite por IP.
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Sessão expirada. Entre de novo." }, { status: 401 });
  }
  const retryAfter = attemptLimit(
    `resend-verification:${userId}:${clientIp(req)}`,
    5,
    60 * 60 * 1000,
  );
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: rateLimitMessage(retryAfter) },
      { status: 429, headers: rateLimitHeaders(retryAfter) },
    );
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, emailVerifiedAt: true, pendingEmail: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Conta não encontrada." }, { status: 404 });
  }
  const target = user.pendingEmail
    ? { email: user.pendingEmail, purpose: "change" as const }
    : !user.emailVerifiedAt
      ? { email: user.email, purpose: "signup" as const }
      : null;
  if (!target) {
    return NextResponse.json({ ok: true, alreadyVerified: true, message: "Seu e-mail já está confirmado." });
  }
  const last = await lastVerificationSentAt(userId);
  if (last && Date.now() - last.getTime() < VERIFY_MIN_INTERVAL_MS) {
    return NextResponse.json({
      ok: true,
      sent: false,
      cooldown: true,
      message: "Aguarde 2 minutos entre envios. Confira sua caixa de entrada e o spam; depois toque de novo se não chegar.",
    });
  }
  const sent = await issueEmailVerification(req, userId, target.email, target.purpose);
  return NextResponse.json({
    ok: true,
    sent,
    message: sent
      ? "Link de confirmação enviado. Confira sua caixa de entrada e o spam."
      : "Não foi possível enviar agora. Tente de novo em alguns minutos.",
  });
}
