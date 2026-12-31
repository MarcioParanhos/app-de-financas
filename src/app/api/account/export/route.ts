import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

// Exportar meus dados (LGPD, art. 18): JSON com os dados da conta do
// usuário logado, só os dele. Nunca inclui senha (hash), token da
// integração com o mercado nem e-mails de outros participantes.
// A marcação de como a compra aconteceu (campo emotion do gasto
// variável e do parcelamento) entra na exportação junto do
// lançamento, porque é dado da própria pessoa.
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sessão expirada. Entre de novo." }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      incomes: true,
      cards: { include: { bills: true, installments: true } },
      expenses: { include: { payments: true, additions: { orderBy: { createdAt: "asc" } } } },
      goals: true,
      investments: { include: { contributions: true } },
      marketIntegration: { select: { listName: true, lastTotal: true, lastSyncedAt: true, createdAt: true } },
      spaceMemberships: {
        include: {
          space: {
            include: {
              members: { include: { user: { select: { name: true } } } },
              items: { include: { quotes: true, payments: true } },
              contributions: true,
              tasks: true,
            },
          },
        },
      },
    },
  });
  if (!user) return NextResponse.json({ error: "Conta não encontrada." }, { status: 404 });

  const strip = <T extends Record<string, unknown>>(row: T, keys: string[]) => {
    const out: Record<string, unknown> = { ...row };
    for (const k of keys) delete out[k];
    return out;
  };

  const data = {
    exportadoEm: new Date().toISOString(),
    perfil: {
      nome: user.name,
      email: user.email,
      contaCriadaEm: user.createdAt,
      plano: user.plan,
      premiumDesde: user.premiumSince,
      premiumAte: user.premiumUntil,
      premiumOrigem: user.premiumSource,
      termosAceitosEm: user.termsAcceptedAt,
      termosVersao: user.termsVersion,
    },
    receitas: user.incomes.map((r: any) => strip(r, ["userId"])),
    // Cartões: só o que o usuário cadastrou (nome, banco, limite,
    // vencimento, faturas e parcelamentos). Não há número de cartão.
    cartoes: user.cards.map((c: any) => ({
      ...strip(c, ["userId", "bills", "installments"]),
      faturas: c.bills.map((b: any) => ({
        ...strip(b, ["cardId"]),
      })),
      parcelamentos: c.installments.map((i: any) => strip(i, ["cardId"])),
    })),
    despesas: user.expenses.map((e: any) => ({
      ...strip(e, ["userId", "payments", "additions"]),
      pagamentos: e.payments.map((p: any) => strip(p, ["expenseId"])),
      adicoes: e.additions.map((a: any) => strip(a, ["expenseId"])),
    })),
    metas: user.goals.map((g: any) => strip(g, ["userId"])),
    investimentos: user.investments.map((inv: any) => ({
      ...strip(inv, ["userId", "contributions"]),
      aportes: inv.contributions.map((c: any) => strip(c, ["investmentId"])),
    })),
    integracaoMercado: user.marketIntegration
      ? { conectada: true, ...user.marketIntegration }
      : { conectada: false },
    espacos: user.spaceMemberships.map(({ space, joinedAt }: any) => ({
      nome: space.name,
      dono: space.ownerId === userId,
      entreiEm: joinedAt,
      dataAlvo: space.targetDate,
      criadoEm: space.createdAt,
      // Só nomes dos participantes (sem e-mails de terceiros).
      participantes: space.members.map((m: any) => ({
        nome: m.user.name,
        dono: m.userId === space.ownerId,
        eu: m.userId === userId,
      })),
      itens: space.items.map((item: any) => ({
        ...strip(item, ["spaceId", "quotes", "payments"]),
        orcamentos: item.quotes.map((q: any) => strip(q, ["itemId"])),
        pagamentos: item.payments.map((p: any) => ({ ...strip(p, ["itemId", "userId"]), meu: p.userId === userId })),
      })),
      aportesPoupanca: space.contributions.map((c: any) => ({ ...strip(c, ["spaceId", "userId"]), meu: c.userId === userId })),
      tarefas: space.tasks.map((t: any) => ({ ...strip(t, ["spaceId", "assigneeId"]), responsavelSouEu: t.assigneeId === userId })),
    })),
  };

  const filename = `myfinzy-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
