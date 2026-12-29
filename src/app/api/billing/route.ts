import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, userError } from "@/lib/errors";
import { parseCycle, parseMethod, AsaasError } from "@/lib/asaas";
import {
  cancelSubscription,
  getBillingStatus,
  startSubscription,
} from "@/lib/billing";
import {
  attemptLimit,
  clientIp,
  rateLimitMessage,
  rateLimitHeaders,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Assinatura Premium paga. A chave do Asaas fica só no servidor e a
// pessoa paga na página do Asaas. Aqui só nasce o link dela e o
// cancelamento é pedido.
export async function GET() {
  try {
    const userId = await currentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });
    }
    return NextResponse.json({ billing: await getBillingStatus(userId) });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const userId = await currentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });
    }
    const retryAfter = attemptLimit(
      `billing:${userId}:${clientIp(req)}`,
      10,
      15 * 60 * 1000,
    );
    if (retryAfter > 0) {
      return NextResponse.json(
        { error: rateLimitMessage(retryAfter) },
        { status: 429, headers: rateLimitHeaders(retryAfter) },
      );
    }
    const body = await req.json().catch(() => ({}));
    if (body?.action === "subscribe") {
      // Assinar pede e-mail confirmado: é o endereço que recebe
      // avisos da cobrança e prova que a conta é da pessoa.
      const account = await prisma.user.findUnique({
        where: { id: userId },
        select: { emailVerifiedAt: true },
      });
      if (!account?.emailVerifiedAt) {
        return NextResponse.json(
          { error: "Confirme seu e-mail antes de assinar. O link está na sua caixa de entrada.", code: "email_unverified" },
          { status: 403 },
        );
      }
      const cycle = parseCycle(body.cycle);
      if (!cycle) throw userError("Escolha o plano mensal ou o anual.");
      const method = parseMethod(body.method) || "RECURRENT";
      const { checkoutUrl } = await startSubscription(userId, cycle, method);
      return NextResponse.json({ checkoutUrl });
    }
    if (body?.action === "cancel") {
      await cancelSubscription(userId);
      return NextResponse.json({ ok: true, billing: await getBillingStatus(userId) });
    }
    throw userError("Ação desconhecida.");
  } catch (e) {
    if (e instanceof AsaasError) {
      // Mensagem do Asaas sem detalhe interno. Falha de configuração
      // ou de conta ainda em análise vira aviso calmo na tela.
      const message =
        e.status === 401 || e.status === 403
          ? "O pagamento está em breve. Assim que abrir, você assina por aqui."
          : e.message;
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return errorResponse(e);
  }
}
