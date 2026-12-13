import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import { encryptToken, fetchMarketTotal, syncMarket } from "@/lib/market";
import { errorResponse } from "@/lib/errors";
import { planOf, requirePremium } from "@/lib/plan-server";

export const dynamic = "force-dynamic";

// A integração é opcional: `dismissed` = a pessoa tocou em
// "Não tenho interesse" e o card some de vez para aquela conta
// (reativável nas Configurações). Sem conexão, "Mercado" é lançado
// manualmente como qualquer gasto variável.
// Mercado conectado é recurso Premium. Se o Premium acabar com a
// conexão ativa, nada é apagado: a sincronização só pausa (paused),
// o último total continua visível e o lançamento manual segue normal.
const view = (i: any, dismissed = false, premium = false) => i
  ? { connected: true, dismissed: false, premium, paused: !premium, listName: i.listName, lastTotal: i.lastTotal, lastSyncedAt: i.lastSyncedAt }
  : { connected: false, dismissed, premium, paused: false, listName: "", lastTotal: null, lastSyncedAt: null };

async function status(userId: string) {
  const [integration, user, plan] = await Promise.all([
    prisma.marketIntegration.findUnique({ where: { userId } }),
    prisma.user.findUnique({ where: { id: userId }, select: { marketCardDismissed: true } }),
    planOf(userId),
  ]);
  return view(integration, !!user?.marketCardDismissed, plan.premium);
}

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  return NextResponse.json(await status(userId));
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { action, token } = await req.json().catch(() => ({}));
  try {
    if (action === "connect") {
      await requirePremium(userId, "market");
      const code = String(token ?? "").trim().slice(0, 512);
      if (!code) return NextResponse.json({ error: "Cole o código gerado no app de mercado." }, { status: 400 });
      // Valida o código antes de guardar qualquer coisa.
      const { listName } = await fetchMarketTotal(code);
      await prisma.marketIntegration.upsert({
        where: { userId },
        create: { userId, tokenEncrypted: encryptToken(code), listName },
        update: { tokenEncrypted: encryptToken(code), listName },
      });
      await prisma.user.update({ where: { id: userId }, data: { marketCardDismissed: false } });
      return NextResponse.json(view(await syncMarket(userId), false, true));
    }
    if (action === "sync") {
      await requirePremium(userId, "market");
      return NextResponse.json(view(await syncMarket(userId), false, true));
    }
    if (action === "dismiss" || action === "undismiss") {
      // Só esconde/mostra o convite; não conecta nem desconecta nada.
      await prisma.user.update({ where: { id: userId }, data: { marketCardDismissed: action === "dismiss" } });
      return NextResponse.json(await status(userId));
    }
    if (action === "disconnect") {
      // Desconecta, mas mantém o lançamento já sincronizado no mês.
      await prisma.marketIntegration.deleteMany({ where: { userId } });
      return NextResponse.json(await status(userId));
    }
    return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
  } catch (e: any) {
    return errorResponse(e, "Erro na integração. Tente de novo.");
  }
}
