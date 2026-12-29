import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { currentUserId, setSession } from "@/lib/auth";
import {
  checkLimit,
  clearLimit,
  hitLimit,
  rateLimitHeaders,
  rateLimitMessage,
} from "@/lib/rate-limit";
import { validateName } from "@/lib/user-name";
import { issueEmailVerification } from "@/lib/email-verification";
import { emailDomainRefusal } from "@/lib/email-domain";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Configurações da conta do usuário logado: nome, e-mail e senha.
// Mudar e-mail/senha exige a senha atual; o nome de exibição, não.
// Só a própria conta (sessão) é alterada.
// Quem esqueceu a senha usa a recuperação por e-mail (forgot-password).
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sessão expirada. Entre de novo." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");
  const currentPassword = String(body.currentPassword || "");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "Conta não encontrada." }, { status: 404 });

  if (action === "changeName") {
    const checked = validateName(body.name);
    if ("error" in checked) return NextResponse.json({ error: checked.error }, { status: 400 });
    const updated = await prisma.user.update({ where: { id: userId }, data: { name: checked.name }, select: { name: true } });
    return NextResponse.json({ ok: true, name: updated.name });
  }

  if (action === "cancelEmailChange") {
    // Desiste da troca pendente: limpa o endereço aguardando e
    // invalida o link já enviado. O e-mail atual não muda.
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { pendingEmail: null } }),
      prisma.emailVerificationToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: new Date() },
      }),
    ]);
    return NextResponse.json({ ok: true, pendingEmail: null });
  }

  // Limite de tentativas erradas da senha atual (troca de e-mail/senha).
  const passwordKey = `settings-password:${userId}`;
  const retryAfter = checkLimit(passwordKey, 8);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: rateLimitMessage(retryAfter) },
      { status: 429, headers: rateLimitHeaders(retryAfter) }
    );
  }
  if (!(await bcrypt.compare(currentPassword.slice(0, 4096), user.passwordHash))) {
    hitLimit(passwordKey, 15 * 60 * 1000);
    return NextResponse.json({ error: "Senha atual incorreta." }, { status: 401 });
  }
  clearLimit(passwordKey);

  if (action === "changeEmail") {
    const email = String(body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
    const domainRefusal = emailDomainRefusal(email, body.domainConfirmed);
    if (domainRefusal) return NextResponse.json(domainRefusal, { status: 400 });
    if (email === user.email) return NextResponse.json({ error: "Esse já é o e-mail da sua conta." }, { status: 400 });
    const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (taken && taken.id !== userId) return NextResponse.json({ error: "Já existe conta com esse e-mail." }, { status: 409 });
    // A troca só vale depois de confirmar o endereço novo pelo
    // link enviado a ele. Até lá, o e-mail atual continua valendo,
    // a sessão não cai e nenhum dado muda.
    await prisma.user.update({ where: { id: userId }, data: { pendingEmail: email } });
    const sent = await issueEmailVerification(req, userId, email, "change").catch(() => false);
    return NextResponse.json({
      ok: true,
      email: user.email,
      pendingEmail: email,
      verificationSent: sent,
      message: sent
        ? "Enviamos um link para o novo e-mail. A troca só vale depois de confirmar por lá."
        : "Pedido registrado, mas o e-mail não saiu agora. Use Reenviar link nas Configurações.",
    });
  }

  if (action === "changePassword") {
    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 8) return NextResponse.json({ error: "A nova senha precisa de pelo menos 8 caracteres." }, { status: 400 });
    if (newPassword.length > 128) return NextResponse.json({ error: "A senha pode ter no máximo 128 caracteres." }, { status: 400 });
    if (newPassword === currentPassword) return NextResponse.json({ error: "A nova senha é igual à atual." }, { status: 400 });
    const updated = await prisma.user.update({
      where: { id: userId },
      // Revoga sessões de outros aparelhos; este aparelho recebe
      // um cookie novo na versão atual e continua logado.
      data: {
        passwordHash: await bcrypt.hash(newPassword, 10),
        sessionVersion: { increment: 1 },
      },
      select: { sessionVersion: true },
    });
    setSession(userId, updated.sessionVersion);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
