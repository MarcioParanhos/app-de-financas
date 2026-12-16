import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const [incomes, cards, expenses, goals, investments] = await Promise.all([
    prisma.income.findMany({ where: { userId }, orderBy: { day: "asc" } }),
    prisma.card.findMany({ where: { userId }, include: { bills: true, installments: true }, orderBy: { dueDay: "asc" } }),
    prisma.expense.findMany({ where: { userId }, include: { payments: true, additions: { orderBy: { createdAt: "desc" }, take: 10 }, _count: { select: { additions: true } } }, orderBy: { dueDay: "asc" } }),
    prisma.goal.findMany({ where: { userId } }),
    prisma.investment.findMany({ where: { userId }, include: { contributions: true } }),
  ]);
  return NextResponse.json({ incomes, cards, expenses, goals, investments });
}
