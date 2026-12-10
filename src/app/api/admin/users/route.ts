import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { isPremium, premiumStatus } from "@/lib/plan";

export const dynamic = "force-dynamic";

// Área de administração: SOMENTE dados de administração (usuários e
// plano). Nenhuma finança de ninguém é lida ou devolvida aqui, e toda
// leitura/ação exige admin, checado no servidor.

const SELECT = {
  id: true, name: true, email: true, createdAt: true, isAdmin: true,
  plan: true, premiumSince: true, premiumUntil: true,
  premiumSource: true, premiumGrantedBy: true, premiumGrantedAt: true,
} as const;

function present(u: any) {
  return { ...u, premium: isPremium(u), status: premiumStatus(u) };
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const users = await prisma.user.findMany({ select: SELECT, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ users: users.map(present) });
}

// Durações oferecidas ao conceder Premium manualmente.
// null = sem vencimento.
const DURATIONS: Record<string, number | null> = {
  "30d": 30,
  "90d": 90,
  "1y": 365,
  lifetime: null,
};

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const { action, userId, duration } = body || {};
  if (!userId || typeof userId !== "string") {
    return NextResponse.json({ error: "Usuário não informado" }, { status: 400 });
  }
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });

  const now = new Date();
  if (action === "grantPremium") {
    if (!(duration in DURATIONS)) {
      return NextResponse.json({ error: "Duração inválida" }, { status: 400 });
    }
    const days = DURATIONS[duration];
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        plan: "premium",
        premiumSince: now,
        premiumUntil: days === null ? null : new Date(now.getTime() + days * 24 * 60 * 60 * 1000),
        premiumSource: "manual",
        premiumGrantedBy: admin.email,
        premiumGrantedAt: now,
      },
      select: SELECT,
    });
    return NextResponse.json({ user: present(user) });
  }
  if (action === "revokePremium") {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        plan: "free",
        premiumSince: null,
        premiumUntil: null,
        premiumSource: null,
        // premiumGrantedBy/At ficam como registro da última concessão.
      },
      select: SELECT,
    });
    return NextResponse.json({ user: present(user) });
  }
  return NextResponse.json({ error: "Ação desconhecida" }, { status: 400 });
}
