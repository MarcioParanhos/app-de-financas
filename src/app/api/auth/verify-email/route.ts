import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId, setSession } from "@/lib/auth";
import { hashVerifyToken } from "@/lib/email-verification";
import {
  checkLimit,
  clientIp,
  hitLimit,
  rateLimitHeaders,
  rateLimitMessage,
} from "@/lib/rate-limit";

const INVALID = {
  error: "Link inválido ou expirado. Peça um novo link de confirmação no app.",
};

// Confirma o e-mail a partir do link enviado. Token de uso único,
// válido por 24 horas, só o hash guardado no banco.
//  - purpose "signup": marca o e-mail da conta nova como confirmado.
//  - purpose "change": o endereço novo só vira o e-mail da conta
//    agora, com sessões de outros aparelhos revogadas. Quem está
//    logado nesta conta recebe cookie novo e continua dentro.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "").slice(0, 512);
  if (!token) return NextResponse.json(INVALID, { status: 400 });

  const limitKey = `verify-email:${clientIp(req)}`;
  const retryAfter = checkLimit(limitKey, 10);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: rateLimitMessage(retryAfter) },
      { status: 429, headers: rateLimitHeaders(retryAfter) },
    );
  }

  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashVerifyToken(token) },
    include: { user: { select: { id: true, email: true, pendingEmail: true } } },
  });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    hitLimit(limitKey, 15 * 60 * 1000);
    return NextResponse.json(INVALID, { status: 400 });
  }

  const user = record.user;
  const now = new Date();

  if (record.purpose === "change") {
    // O pedido precisa continuar pendente e para o mesmo endereço.
    if (!user.pendingEmail || user.pendingEmail !== record.email) {
      hitLimit(limitKey, 15 * 60 * 1000);
      return NextResponse.json(INVALID, { status: 400 });
    }
    const taken = await prisma.user.findUnique({
      where: { email: record.email },
      select: { id: true },
    });
    if (taken && taken.id !== user.id) {
      return NextResponse.json(
        { error: "Já existe conta com esse e-mail. A troca foi cancelada." },
        { status: 409 },
      );
    }
    // Quem está logado precisa ser lido antes: a troca sobe a
    // versão da sessão e o cookie antigo deixa de conferir.
    const sessionUserId = await currentUserId().catch(() => null);
    try {
      const [updated] = await prisma.$transaction([
        prisma.user.update({
          where: { id: user.id },
          data: {
            email: record.email,
            pendingEmail: null,
            emailVerifiedAt: now,
            sessionVersion: { increment: 1 },
          },
          select: { email: true, sessionVersion: true },
        }),
        prisma.emailVerificationToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: now },
        }),
      ]);
      // Logado nesta conta: cookie novo na versão atual, sem sair.
      if (sessionUserId === user.id) {
        setSession(user.id, updated.sessionVersion);
      }
      return NextResponse.json({
        ok: true,
        purpose: "change",
        email: updated.email,
        message: "Novo e-mail confirmado. Ele já vale para entrar na conta.",
      });
    } catch {
      // Corrida com outro cadastro usando o mesmo e-mail (unique).
      return NextResponse.json(
        { error: "Já existe conta com esse e-mail. A troca foi cancelada." },
        { status: 409 },
      );
    }
  }

  // Cadastro: o link confirma o e-mail atual da conta.
  if (user.email !== record.email) {
    hitLimit(limitKey, 15 * 60 * 1000);
    return NextResponse.json(INVALID, { status: 400 });
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: now },
    }),
    prisma.emailVerificationToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: now },
    }),
  ]);
  return NextResponse.json({
    ok: true,
    purpose: "signup",
    email: user.email,
    message: "E-mail confirmado. Sua conta está completa.",
  });
}
