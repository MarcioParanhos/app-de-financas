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
    text: "No plano Grátis você tem 1 meta. Com o Premium, crie quantas metas quiser, sem apagar a que já existe.",
  },
  spaces: {
    title: "Espaços ilimitados no Premium",
    text: "No plano Grátis você cria 1 espaço. Com o Premium, um espaço para cada planejamento. Entrar por convite continua grátis sempre.",
  },
  investments: {
    title: "Investimentos no Premium",
    text: "Caixinha, cofrinho e aportes mensais acompanhados no Balanço fazem parte do Premium. O que você já cadastrou continua visível aqui.",
  },
  market: {
    title: "Mercado conectado no Premium",
    text: "Com o Premium, o total da sua lista entra sozinho nos gastos variáveis. Sem ele, é só lançar o mercado manualmente.",
  },
  pdf: {
    title: "PDF completo no Premium",
    text: "O relatório detalhado e colorido do mês, pronto para baixar e guardar, faz parte do Premium.",
  },
  history: {
    title: "Histórico de gastos no Premium",
    text: "Veja a evolução das suas saídas mês a mês e perceba para onde o dinheiro está indo ao longo do tempo.",
  },
};

export function premiumRequiredMessage(feature: PremiumFeature): string {
  return PREMIUM_FEATURE_TEXT[feature].title + ".";
}
