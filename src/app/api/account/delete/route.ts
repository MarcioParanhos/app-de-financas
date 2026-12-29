import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { clearSession, currentUserId } from "@/lib/auth";
import {
  checkLimit,
  hitLimit,
  rateLimitHeaders,
  rateLimitMessage,
} from "@/lib/rate-limit";
import { billingConfigured, cancelAsaasSubscription } from "@/lib/asaas";

// Excluir minha conta (LGPD, art. 18): irreversível. Exige a senha
// atual e a confirmação digitada "EXCLUIR".
//
// Espaços compartilhados (decisão documentada na Política):
// - Espaço próprio com outros participantes: a administração passa
//   para o participante mais antigo (o grupo não perde o planejamento).
// - Espaço próprio só meu: é excluído junto com a conta.
// - Espaço dos outros: saio dele; meus aportes/pagamentos registrados
//   nele são removidos e tarefas minhas ficam sem responsável.
// O restante (perfil, receitas, despesas, cartões, metas,
// investimentos, integração, tokens) apaga em cascata com o usuário.
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sessão expirada. Entre de novo." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword || "");
  const confirmation = String(body.confirmation || "").trim().toUpperCase();
  if (confirmation !== "EXCLUIR") {
    return NextResponse.json({ error: "Digite EXCLUIR para confirmar a exclusão da conta." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "Conta não encontrada." }, { status: 404 });
  // Limite de tentativas erradas da senha na exclusão da conta.
  const passwordKey = `delete-account:${userId}`;
  const retryAfter = checkLimit(passwordKey, 5);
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

  // Assinatura paga ativa precisa ser cancelada no Asaas antes de
  // excluir a conta, para a cobrança não continuar sem conta. Se o
  // cancelamento falhar, a exclusão para e a pessoa tenta de novo.
  if (
    user.asaasSubscriptionId &&
    user.asaasSubscriptionStatus !== "CANCELLED" &&
    billingConfigured()
  ) {
    try {
      await cancelAsaasSubscription(user.asaasSubscriptionId);
    } catch {
      return NextResponse.json(
        { error: "Não consegui cancelar sua assinatura Premium agora. Tente de novo em alguns minutos." },
        { status: 502 }
      );
    }
  }

  await prisma.$transaction(async (tx: any) => {
    const owned = await tx.sharedSpace.findMany({
      where: { ownerId: userId },
      include: { members: { orderBy: { joinedAt: "asc" } } },
    });
    for (const space of owned) {
      const successor = space.members.find((m: any) => m.userId !== userId);
      if (successor) {
        await tx.sharedSpace.update({ where: { id: space.id }, data: { ownerId: successor.userId } });
      } else {
        await tx.sharedSpace.delete({ where: { id: space.id } });
      }
    }
    await tx.user.delete({ where: { id: userId } });
  });

  clearSession();
  return NextResponse.json({ ok: true });
}
