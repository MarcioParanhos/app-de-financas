// Plano do usuário (Free/Premium) — base para a monetização futura.
//
// Esta é a ÚNICA função que decide se alguém é Premium. Quando o
// pagamento entrar (gateway/webhook), ele só precisa gravar os campos
// plan/premiumSince/premiumUntil/premiumSource no usuário; o resto do
// app pergunta para isPremium() e não muda nada.

export type PlanUser = {
  plan?: string | null;
  premiumUntil?: Date | string | null;
};

export function isPremium(user: PlanUser | null | undefined, now = new Date()): boolean {
  if (!user || user.plan !== "premium") return false;
  if (!user.premiumUntil) return true; // Premium sem vencimento
  return new Date(user.premiumUntil).getTime() > now.getTime();
}

export type PremiumStatus = "free" | "ativo" | "sem-vencimento" | "vencido";

export function premiumStatus(user: PlanUser | null | undefined, now = new Date()): PremiumStatus {
  if (!user || user.plan !== "premium") return "free";
  if (!user.premiumUntil) return "sem-vencimento";
  return new Date(user.premiumUntil).getTime() > now.getTime() ? "ativo" : "vencido";
}

export const PREMIUM_SOURCE_LABEL: Record<string, string> = {
  manual: "Manual (admin)",
  payment: "Pagamento",
  trial: "Teste grátis",
};
