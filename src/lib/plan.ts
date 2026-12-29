// Plano do usuário (Free/Premium) e a divisão de funcionalidades.
//
// Esta é a ÚNICA função que decide se alguém é Premium. O pagamento
// (Asaas, próxima etapa) só precisa gravar os campos
// plan/premiumSince/premiumUntil/premiumSource no usuário; o resto do
// app pergunta para isPremium() e não muda nada.
//
// Divisão combinada (a mesma da página de planos):
// Free: Balanço, Receitas, contas fixas e variáveis manuais, cartões,
// faturas e parcelamentos, alertas de vencimento, Onde você mais
// gasta, 1 meta e 1 espaço criado. Entrar num espaço por convite é
// sempre grátis, sem limite.
// Premium: tudo do Free, app de mercado conectado automático, metas
// e espaços ilimitados, investimentos, PDF completo do mês e
// histórico de gastos.
//
// Regra de ouro do bloqueio: dado já cadastrado nunca é apagado nem
// escondido. Se o Premium acabar, tudo continua visível; o que para
// é criar além do limite do Free, mexer nos investimentos e a
// sincronização automática do mercado (o lançamento manual continua).

export type PlanUser = {
  plan?: string | null;
  premiumUntil?: Date | string | null;
  premiumSource?: string | null;
};

// Teste grátis de quem cria a conta: 7 dias de Premium, sem cartão,
// como a página de planos promete. Conta que já existia não ganha
// teste retroativo. Ao vencer, isPremium() volta a ser false e a
// pessoa fica no Free, sem apagar nem esconder nada do que cadastrou.
export const TRIAL_DAYS = 7;

// Preços do Premium, em um lugar só: página de planos, convite no
// app e, na próxima etapa, a cobrança no Asaas leem daqui. O mensal
// é R$ 10,00 porque esse é o valor mínimo aceito pelo Asaas.
export const PREMIUM_PRICE_MONTHLY = 10;
export const PREMIUM_PRICE_YEARLY = 89.9;
export const PREMIUM_PRICE_MONTHLY_LABEL = "R$ 10,00";
export const PREMIUM_PRICE_YEARLY_LABEL = "R$ 89,90";
// Equivalente mensal do anual: 89,90 / 12 = 7,4916..., exibido
// arredondado para R$ 7,49/mês.
export const PREMIUM_PRICE_YEARLY_MONTHLY_LABEL = "R$ 7,49";
// Economia do anual contra 12 meses do mensal:
// 1 - 89,90 / 120 = 25,08%, exibida como 25%.
export const PREMIUM_YEARLY_SAVINGS_PERCENT = Math.round(
  (1 - PREMIUM_PRICE_YEARLY / (PREMIUM_PRICE_MONTHLY * 12)) * 100,
);

export function trialPremiumFields(now = new Date()) {
  return {
    plan: "premium",
    premiumSince: now,
    premiumUntil: new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
    premiumSource: "trial",
  };
}

export function isTrial(user: PlanUser | null | undefined, now = new Date()): boolean {
  return isPremium(user, now) && user?.premiumSource === "trial";
}

export type MarketAccessUser = PlanUser & {
  emailVerifiedAt?: Date | string | null;
};

// Durante o teste grátis, o mercado fica liberado mesmo antes de
// confirmar o e-mail, para a pessoa conhecer o benefício inteiro.
// Fora do teste, Premium pago/manual continua pedindo e-mail
// confirmado; quando o teste vence, a conta volta a Free e o
// mercado fecha como qualquer conta Free.
export function canUseMarket(
  user: MarketAccessUser | null | undefined,
  now = new Date(),
): boolean {
  return isPremium(user, now) && (!!user?.emailVerifiedAt || isTrial(user, now));
}

// O aviso de confirmação só aparece depois que o teste grátis
// acaba. O e-mail continua sendo enviado no cadastro; quem quiser
// confirmar antes usa o link recebido ou as Configurações.
export function shouldShowEmailConfirmation(
  user: (PlanUser & { emailVerified?: boolean; pendingEmail?: string | null }) | null | undefined,
  now = new Date(),
): boolean {
  if (!user || isTrial(user, now)) return false;
  return !user.emailVerified || !!user.pendingEmail;
}

// Dias inteiros que faltam do teste, contando o dia atual: no dia da
// criação faltam 7, no último dia falta 1.
export function trialDaysLeft(user: PlanUser | null | undefined, now = new Date()): number {
  if (!isTrial(user, now) || !user?.premiumUntil) return 0;
  const ms = new Date(user.premiumUntil).getTime() - now.getTime();
  return Math.max(1, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

export function trialDaysLabel(days: number): string {
  return days === 1 ? "falta 1 dia" : `faltam ${days} dias`;
}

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

// Limites do plano Free. Premium é ilimitado nos dois.
export const FREE_LIMITS = {
  goals: 1,
  ownedSpaces: 1,
} as const;

// Recursos que só o Premium libera. A chave viaja na resposta do
// servidor (code "premium_required") para a tela abrir o convite
// certo, em vez de mostrar um erro seco.
export type PremiumFeature =
  | "goals"
  | "spaces"
  | "investments"
  | "market"
  | "pdf"
  | "history";

export const PREMIUM_FEATURE_TEXT: Record<PremiumFeature, { title: string; text: string }> = {
  goals: {
    title: "Metas ilimitadas no Premium",
    text: "No Grátis, 1 meta. No Premium, quantas quiser, sem apagar a atual.",
  },
  spaces: {
    title: "Espaços ilimitados no Premium",
    text: "No Grátis, 1 espaço. No Premium, um para cada plano. Convite é sempre grátis.",
  },
  investments: {
    title: "Investimentos no Premium",
    text: "Caixinha, cofrinho e aportes no Balanço são Premium. O que você cadastrou segue visível.",
  },
  market: {
    title: "Mercado conectado no Premium",
    text: "No Premium, o total da lista entra sozinho nos variáveis. Sem ele, lance manualmente.",
  },
  pdf: {
    title: "PDF completo no Premium",
    text: "O relatório completo e colorido do mês, pronto para baixar, é Premium.",
  },
  history: {
    title: "Histórico de gastos no Premium",
    text: "Veja suas saídas mês a mês e para onde o dinheiro vai.",
  },
};

export function premiumRequiredMessage(feature: PremiumFeature): string {
  return PREMIUM_FEATURE_TEXT[feature].title + ".";
}
