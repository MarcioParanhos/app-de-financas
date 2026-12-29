import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { createMarketHandoff } from "@/lib/market-handoff";
import { canUseMarket } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import {
  attemptLimit,
  clientIp,
  rateLimitHeaders,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Botão Abrir mercado: gera a passagem curta de uso único para a
// conta logada e devolve o endereço do mercado já com ela no
// fragmento. Vale para Premium e para Free: quem é Premium entra
// direto, quem é Free cai na tela de benefício Premium do mercado,
// reconhecido como a própria conta, sem digitar senha de novo.
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Entre na sua conta para abrir o mercado." },
      { status: 401 },
    );
  }
  const retryAfter = Math.max(
    attemptLimit(`market-handoff:${userId}`, 20, 15 * 60 * 1000),
    attemptLimit(`market-handoff-ip:${clientIp(req)}`, 60, 15 * 60 * 1000),
  );
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde um pouco e tente de novo." },
      { status: 429, headers: rateLimitHeaders(retryAfter) },
    );
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, premiumUntil: true, premiumSource: true, emailVerifiedAt: true },
  });
  if (!user) {
    return NextResponse.json(
      { error: "Entre na sua conta para abrir o mercado." },
      { status: 401 },
    );
  }
  const url = await createMarketHandoff(userId);
  return NextResponse.json({
    url,
    premium: canUseMarket(user),
  });
}
