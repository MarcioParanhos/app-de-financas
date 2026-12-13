import { prisma } from "./prisma";
import { premiumRequired } from "./errors";
import { FREE_LIMITS, isPremium, type PremiumFeature } from "./plan";

// Trava de plano no servidor. A tela esconde ou convida, mas quem
// decide é aqui: nenhuma rota Premium aceita escrita de quem está no
// Free, mesmo chamando a API direto.
//
// O que a trava nunca faz: apagar ou esconder dado já cadastrado.
// Leitura continua liberada para todo mundo, e excluir o próprio
// dado também. O que para no Free é criar além do limite, mexer nos
// investimentos e sincronizar o mercado automaticamente.

export async function planOf(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, premiumUntil: true },
  });
  return { premium: isPremium(user), user };
}

export async function requirePremium(userId: string, feature: PremiumFeature) {
  const { premium } = await planOf(userId);
  if (!premium) throw premiumRequired(feature);
  return premium;
}

// Meta nova: Free tem 1. Quem já tem mais (Premium que acabou)
// continua vendo e usando as que existem, só não cria outra.
export async function requireGoalSlot(userId: string) {
  const { premium } = await planOf(userId);
  if (premium) return;
  const count = await prisma.goal.count({ where: { userId } });
  if (count >= FREE_LIMITS.goals) throw premiumRequired("goals");
}

// Espaço novo: o limite é de espaços CRIADOS pela pessoa. Entrar num
// espaço por convite nunca passa por aqui e é sempre grátis.
export async function requireOwnedSpaceSlot(userId: string) {
  const { premium } = await planOf(userId);
  if (premium) return;
  const count = await prisma.sharedSpace.count({ where: { ownerId: userId } });
  if (count >= FREE_LIMITS.ownedSpaces) throw premiumRequired("spaces");
}
