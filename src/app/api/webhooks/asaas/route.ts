import { NextResponse } from "next/server";
import { webhookTokenMatches } from "@/lib/asaas";
import { processAsaasWebhook } from "@/lib/billing";

export const dynamic = "force-dynamic";

// Aviso automático do Asaas: pagamento confirmado, atraso,
// cancelamento e estorno. É aqui que o Premium pago é liberado,
// nunca pelo retorno do navegador depois do checkout.
//
// Configure no Asaas um webhook para esta rota, com os eventos de
// cobranças e assinaturas, e o mesmo token de ASAAS_WEBHOOK_TOKEN.
export async function POST(req: Request) {
  if (!webhookTokenMatches(req.headers.get("asaas-access-token"))) {
    return NextResponse.json({ error: "Token inválido." }, { status: 401 });
  }
  const payload = await req.json().catch(() => null);
  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Aviso inválido." }, { status: 400 });
  }
  try {
    const result = await processAsaasWebhook(payload);
    return NextResponse.json({ ok: true, duplicate: result.duplicate });
  } catch (e) {
    // Erro nosso: responde 500 para o Asaas reenviar o aviso. O
    // evento só fica gravado se o processamento inteiro concluir.
    console.error("[asaas] falha ao processar webhook:", e);
    return NextResponse.json({ error: "Falha ao processar." }, { status: 500 });
  }
}
