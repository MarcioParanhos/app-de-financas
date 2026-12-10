import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import { validateName } from "@/lib/user-name";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Configurações da conta do usuário logado: nome, e-mail e senha.
// Mudar e-mail/senha exige a senha atual; o nome de exibição, não.
// Só a própria conta (sessão) é alterada.
// Quem esqueceu a senha usa a recuperação por e-mail (forgot-password).
export async function POST(req: Request) {
  const userId = currentUserId();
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

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "Senha atual incorreta." }, { status: 401 });
  }

  if (action === "changeEmail") {
    const email = String(body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
    if (email === user.email) return NextResponse.json({ error: "Esse já é o e-mail da sua conta." }, { status: 400 });
    const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (taken && taken.id !== userId) return NextResponse.json({ error: "Já existe conta com esse e-mail." }, { status: 409 });
    try {
      const updated = await prisma.user.update({ where: { id: userId }, data: { email }, select: { email: true } });
      return NextResponse.json({ ok: true, email: updated.email });
    } catch {
      // Corrida com outro cadastro usando o mesmo e-mail (unique no banco).
      return NextResponse.json({ error: "Já existe conta com esse e-mail." }, { status: 409 });
    }
  }

  if (action === "changePassword") {
    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 8) return NextResponse.json({ error: "A nova senha precisa de pelo menos 8 caracteres." }, { status: 400 });
    if (newPassword === currentPassword) return NextResponse.json({ error: "A nova senha é igual à atual." }, { status: 400 });
    await prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(newPassword, 10) } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
