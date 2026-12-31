import type { Metadata } from "next";
import BackToTop from "@/components/BackToTop";
import MobileMenu from "@/components/MobileMenu";
import {
  PREMIUM_PRICE_MONTHLY_LABEL,
  PREMIUM_PRICE_YEARLY_LABEL,
  PREMIUM_PRICE_YEARLY_MONTHLY_LABEL,
  PREMIUM_YEARLY_SAVINGS_PERCENT,
} from "@/lib/plan";
import {
  IconArrowRight,
  IconCheck,
  IconChevronDown,
  IconDeviceLaptop,
  IconDeviceMobile,
  IconFileTypePdf,
  IconListCheck,
  IconLock,
  IconMinus,
  IconShieldCheck,
  IconShoppingCart,
  IconSparkles,
  IconTrendingUp,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Planos do MyFinzy",
  description: `Comece grátis com Balanço, contas, cartões, alertas, Saúde financeira, Posso comprar isso?, gastos por emoção e Modo discreto. No Premium, o app de mercado conectado, metas e espaços ilimitados, investimentos, PDF completo e histórico de gastos por ${PREMIUM_PRICE_MONTHLY_LABEL}/mês ou ${PREMIUM_PRICE_YEARLY_LABEL}/ano.`,
};

const APP_URL = "https://app.myfinzy.com.br";
const MARKET_URL = "https://market.myfinzy.com.br";

function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="shrink-0">
      <rect width="512" height="512" rx="112" fill="#f06414" />
      <path
        d="M110 372V150l92 118 54-70 54 70 92-118v222"
        fill="none"
        stroke="#ffffff"
        strokeWidth="46"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="402" cy="118" r="34" fill="#2dd4bf" />
    </svg>
  );
}

const FREE_FEATURES = [
  "Balanço: entra, sai e você guarda",
  "Receitas do mês",
  "Contas fixas e variáveis manuais",
  "Cartões, faturas e parcelamentos",
  "Alertas de vencimento",
  "Onde você mais gasta",
  "Saúde financeira do mês",
  "Posso comprar isso?",
  "Como você gastou no mês",
  "Modo discreto",
  "1 meta de economia",
  "1 espaço compartilhado",
];

const PREMIUM_FEATURES = [
  "Tudo do plano Grátis",
  "App de mercado conectado",
  "Metas ilimitadas",
  "Espaços ilimitados",
  "Investimentos",
  "PDF completo do mês",
  "Histórico e evolução de gastos",
];

// Comparação linha a linha: true = incluído, false = não incluído,
// texto = limite/condição daquele plano.
const COMPARISON: { feature: string; free: boolean | string; premium: boolean | string }[] = [
  { feature: "Balanço e receitas do mês", free: true, premium: true },
  { feature: "Contas fixas e variáveis manuais", free: true, premium: true },
  { feature: "Cartões, faturas e parcelamentos", free: true, premium: true },
  { feature: "Alertas de vencimento", free: true, premium: true },
  { feature: "Onde você mais gasta", free: true, premium: true },
  { feature: "Saúde financeira do mês, com o porquê da nota", free: true, premium: true },
  { feature: "Posso comprar isso? com seus dados reais", free: true, premium: true },
  { feature: "Como foi a compra, com padrão do mês", free: true, premium: true },
  { feature: "Modo discreto para ocultar valores", free: true, premium: true },
  { feature: "Metas de economia", free: "1 meta", premium: "Ilimitadas" },
  { feature: "Espaços compartilhados", free: "1 espaço", premium: "Ilimitados" },
  { feature: "App de mercado conectado", free: false, premium: true },
  { feature: "Investimentos", free: false, premium: true },
  { feature: "PDF completo do mês", free: false, premium: true },
  { feature: "Histórico e evolução de gastos", free: false, premium: true },
];

const PREMIUM_HIGHLIGHTS = [
  {
    icon: IconShoppingCart,
    title: "Mercado conectado",
    text: "O total da sua lista em market.myfinzy.com.br entra sozinho nos gastos variáveis, sempre atualizado e sem duplicar.",
  },
  {
    icon: IconTrendingUp,
    title: "Investimentos",
    text: "Caixinha, cofrinho e a evolução dos seus gastos mês a mês, para enxergar o progresso de verdade.",
  },
  {
    icon: IconFileTypePdf,
    title: "PDF completo do mês",
    text: "Relatório detalhado e colorido com receitas, contas, cartões, metas e investimentos, pronto para baixar.",
  },
  {
    icon: IconUsers,
    title: "Espaços sem limite",
    text: "Casamento, viagem, reforma e festa: um espaço para cada planejamento do grupo, fora do seu Balanço.",
  },
];

const FAQS = [
  {
    q: "Posso começar sem pagar nada?",
    a: "Pode. O plano Grátis já traz Balanço, receitas, contas fixas e variáveis manuais, cartões, alertas de vencimento, Onde você mais gasta, Saúde financeira do mês com o porquê da nota, Posso comprar isso? com seus dados reais, marcação de como foi a compra com leitura do mês, Modo discreto, 1 meta e 1 espaço compartilhado. Você só assina o Premium se quiser os recursos extras.",
  },
  {
    q: "Como funcionam os 7 dias grátis do Premium?",
    a: `Você testa o Premium inteiro por 7 dias sem informar cartão, incluindo o app de mercado conectado. Se gostar, confirma seu e-mail e escolhe o plano mensal de ${PREMIUM_PRICE_MONTHLY_LABEL} ou o anual de ${PREMIUM_PRICE_YEARLY_LABEL} para continuar.`,
  },
  {
    q: "Como pago o Premium?",
    a: "Do seu jeito: no Pix, pagamento único que libera 30 dias no mensal ou 1 ano no anual, sem débito automático e com aviso para renovar perto do vencimento. Ou no cartão e boleto recorrentes, que renovam sozinhos e você cancela quando quiser. O pagamento acontece na página do Asaas e o MyFinzy não recebe seu CPF nem seu cartão.",
  },
  {
    q: "Quem entra num espaço por convite precisa pagar?",
    a: "Não, nunca. Quem recebe o convite e entra num espaço compartilhado participa de graça, mesmo que o dono do espaço seja Premium. Só paga quem quer os recursos Premium na própria conta.",
  },
  {
    q: "E se o Premium acabar?",
    a: "Nada do que você cadastrou é apagado. Você volta para o plano Grátis e continua usando o MyFinzy normalmente. O acesso ao app de mercado fecha e a sincronização automática pausa, mas sua lista não é apagada: ela volta ao assinar de novo. Enquanto isso, o valor do mercado pode ser lançado manualmente.",
  },
  {
    q: "Preciso conectar minha conta do banco?",
    a: "Não. O MyFinzy nunca pede CPF, RG ou outro documento de identidade, dados bancários, número de cartão, senha do banco ou acesso à sua conta, em nenhum plano. Você só digita os valores que quiser acompanhar.",
  },
];

function PlanFeature({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${
          dark ? "bg-gradient-to-br from-[#2dd4bf] to-[#0d9488]" : "bg-[#0d9488]"
        }`}
      >
        <IconCheck size={12} stroke={3.5} />
      </span>
      <span className={`pl-balance leading-relaxed ${dark ? "text-[#e8e4da]" : ""}`}>{children}</span>
    </li>
  );
}

function ComparisonCell({ value, premium = false }: { value: boolean | string; premium?: boolean }) {
  if (value === true) {
    return (
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-white ${
          premium ? "bg-gradient-to-br from-[#ff7a1a] to-[#e85d04]" : "bg-[#0d9488]"
        }`}
        aria-label="Incluído"
      >
        <IconCheck size={14} stroke={3.5} />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center" style={{ color: "var(--dim)" }} aria-label="Não incluído">
        <IconMinus size={18} />
      </span>
    );
  }
  return (
    <span
      className="font-display whitespace-nowrap text-[13px] font-extrabold sm:text-sm"
      style={{ color: premium ? "var(--accent)" : "var(--text)" }}
    >
      {value}
    </span>
  );
}

export default function PlanosPage() {
  return (
    <main className="pl-page overflow-x-clip" style={{ background: "var(--bg)", color: "var(--text)" }}>
      <style>{`
        .pl-title{letter-spacing:-0.035em;text-wrap:balance}
        .pl-pretty{text-wrap:pretty}
        .pl-balance{text-wrap:balance}
        .pl-eyebrow{display:inline-flex;align-items:center;gap:.5rem;border:1px solid color-mix(in srgb,var(--teal) 35%,transparent);background:color-mix(in srgb,var(--teal) 10%,transparent);border-radius:999px;padding:.45rem 1rem}
        .pl-card{position:relative;box-shadow:0 26px 50px -30px rgba(27,29,33,.55),0 12px 28px -22px rgba(232,93,4,.35);transition:transform .35s cubic-bezier(.22,1,.36,1),box-shadow .35s,border-color .35s}
        .pl-card::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;background:linear-gradient(140deg,rgba(255,122,26,.85),rgba(255,122,26,.12) 38%,rgba(45,212,191,.12) 62%,rgba(45,212,191,.8));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:.55;transition:opacity .35s;pointer-events:none}
        .pl-card:hover{transform:translateY(-6px)}
        .pl-card:hover::before{opacity:1}
        .pl-card-premium::before{opacity:1;padding:2px}
        .pl-icon{background:linear-gradient(140deg,#ff7a1a,#e85d04);color:#fff!important;box-shadow:0 14px 28px -12px rgba(232,93,4,.65)}
        .pl-icon-teal{background:linear-gradient(140deg,#2dd4bf,#0d9488);color:#fff!important;box-shadow:0 14px 28px -12px rgba(13,148,136,.65)}
        .pl-btn{position:relative;overflow:hidden}
        .pl-btn::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.4) 50%,transparent 70%);transform:translateX(-120%);animation:pl-shine 3.6s ease-in-out infinite}
        @keyframes pl-shine{0%,55%{transform:translateX(-120%)}85%,100%{transform:translateX(120%)}}
        .pl-rise{animation:pl-rise .8s cubic-bezier(.22,1,.36,1) both}
        .pl-rise-1{animation-delay:.08s}.pl-rise-2{animation-delay:.16s}.pl-rise-3{animation-delay:.24s}.pl-rise-4{animation-delay:.34s}
        @keyframes pl-rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
        .pl-pulse{animation:pl-pulse 5s ease-in-out infinite}
        @keyframes pl-pulse{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:.95;transform:scale(1.12)}}
        .pl-page [id]{scroll-margin-top:96px}
        .pl-nav{color:#f4f1ea;border:1px solid rgba(255,255,255,.3);background:linear-gradient(145deg,rgba(44,49,59,.95),rgba(18,20,25,.95));backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border-radius:999px;padding:.55rem .55rem .55rem 1rem;box-shadow:0 24px 50px -20px rgba(0,0,0,.9),0 10px 32px -18px rgba(255,122,26,.65),inset 0 1px 0 rgba(255,255,255,.22)}
        @media (max-width:639px){
          .pl-card::before{opacity:.9}
          .pl-card{box-shadow:0 28px 52px -28px rgba(27,29,33,.6),0 14px 32px -20px rgba(232,93,4,.45)}
        }
        @media (prefers-reduced-motion:reduce){.pl-btn::after,.pl-rise,.pl-pulse{animation:none}}
      `}</style>

      {/* Navbar fora da seção do hero, filha direta da página: assim o
          sticky acompanha a rolagem inteira, até o fim. Dentro do hero
          ela parava no fim da primeira seção. A margem negativa puxa o
          hero escuro para trás dela, sem faixa branca no topo. */}
      <div className="sticky top-2.5 z-40 mx-auto -mb-16 w-full max-w-7xl px-5 sm:top-3.5">
        <header className="pl-nav flex items-center justify-between gap-2">
          <a href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5" aria-label="MyFinzy, página inicial">
            <Logo size={40} />
            <span className="font-display whitespace-nowrap text-lg font-extrabold text-[#f4f1ea] max-[379px]:hidden sm:text-xl">MyFinzy</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#c9cdd6] lg:flex">
            <a href="/" className="transition hover:text-white">
              O app
            </a>
            <a href="/planos" aria-current="page" className="text-white">
              Planos
            </a>
            <a href="#comparacao" className="transition hover:text-white">
              Comparação
            </a>
            <a href="#duvidas" className="transition hover:text-white">
              Dúvidas
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={APP_URL}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-3 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(255,122,26,0.75)] transition hover:brightness-110 sm:px-4 sm:text-[13px]"
            >
              Abrir o app
              <IconDeviceMobile size={15} stroke={2.2} className="shrink-0 lg:hidden" aria-hidden="true" />
              <IconDeviceLaptop size={16} stroke={2.2} className="hidden shrink-0 lg:block" aria-hidden="true" />
            </a>
            <MobileMenu
              links={[
                { label: "O app", href: "/" },
                { label: "Planos", href: "/planos", current: true },
                { label: "Comparação", href: "#comparacao" },
                { label: "Dúvidas", href: "#duvidas" },
              ]}
            />
          </div>
        </header>
      </div>

      {/* Topo escuro com a chamada. A navbar fica fora desta seção (acima),
          e a margem negativa dela puxa este fundo escuro para o topo,
          sem faixa branca. */}
      <section
        className="relative text-[#f4f1ea]"
        style={{
          background:
            "radial-gradient(900px 520px at 88% -10%, rgba(255,122,26,0.34), transparent 62%), radial-gradient(760px 520px at -12% 108%, rgba(45,212,191,0.22), transparent 60%), linear-gradient(160deg, #171a20 0%, #101215 58%, #0c0e11 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(244,241,234,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(244,241,234,0.5) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 90% 70% at 50% 0%, black, transparent)",
            WebkitMaskImage: "radial-gradient(ellipse 90% 70% at 50% 0%, black, transparent)",
          }}
        />
        <div aria-hidden="true" className="pl-pulse pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-[#ff7a1a]/35 blur-3xl lg:hidden" />
        <div aria-hidden="true" className="pl-pulse pointer-events-none absolute -left-28 top-[46%] h-72 w-72 rounded-full bg-[#2dd4bf]/25 blur-3xl lg:hidden" style={{ animationDelay: "1.6s" }} />
        <div className="relative mx-auto w-full max-w-7xl px-5">
          <div className="mx-auto max-w-3xl pb-16 pt-[122px] text-center sm:pt-[138px] lg:pb-20">
            <p className="pl-rise inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-full border border-[#2dd4bf]/50 bg-[#0c2b28]/85 px-4 py-2 text-xs font-bold text-[#5eead4] shadow-[0_12px_32px_-14px_rgba(45,212,191,0.8)] sm:text-sm">
              <IconSparkles size={16} /> 7 dias de Premium grátis · sem cartão
            </p>
            <h1 className="pl-rise pl-rise-1 pl-title font-display mt-6 text-[2.35rem] font-extrabold leading-[1.04] drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)] sm:text-6xl sm:leading-[1.0]">
              Comece grátis.{" "}
              <span className="bg-gradient-to-r from-[#ff7a1a] via-[#ffb27a] to-[#2dd4bf] bg-clip-text text-transparent">
                Evolua quando quiser.
              </span>
            </h1>
            <p className="pl-rise pl-rise-2 pl-pretty mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[#c9cdd6]">
              O plano Grátis já organiza o seu mês, com Saúde financeira, Posso comprar isso? e leitura
              de como você gastou. O Premium conecta o app de mercado, libera metas e espaços sem limite
              e mostra a evolução dos seus gastos, por menos do que um lanche no mês.
            </p>
            <ul className="pl-rise pl-rise-3 mt-8 flex flex-col items-center gap-x-7 gap-y-2.5 text-sm font-medium text-[#c9cdd6] sm:flex-row sm:flex-wrap sm:justify-center">
              {["Sem conectar no banco", "Sem CPF nem documentos", "Cancele quando quiser"].map((item) => (
                <li key={item} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0d9488] text-white">
                    <IconCheck size={12} stroke={3.5} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Cartões dos planos */}
      <section className="mx-auto w-full max-w-6xl px-5 pb-24 pt-14 sm:pt-16">
        <div className="grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Grátis */}
          <article
            className="pl-card flex flex-col rounded-[2rem] border p-7 sm:p-9"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          >
            <div className="flex items-center gap-3.5">
              <span className="pl-icon-teal inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
                <IconWallet size={24} />
              </span>
              <div>
                <h2 className="font-display text-2xl font-extrabold leading-tight">Grátis</h2>
                <p className="text-sm" style={{ color: "var(--dim)" }}>
                  Para organizar o seu mês
                </p>
              </div>
            </div>
            <p className="mt-7 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display whitespace-nowrap text-5xl font-extrabold tracking-tight">R$ 0</span>
              <span className="font-semibold" style={{ color: "var(--dim)" }}>
                para sempre
              </span>
            </p>
            <ul className="mt-7 space-y-3.5">
              {FREE_FEATURES.map((feature) => (
                <PlanFeature key={feature}>{feature}</PlanFeature>
              ))}
            </ul>
            <a
              href={APP_URL}
              className="font-display mt-9 inline-flex w-full items-center justify-center gap-2 rounded-full border-2 px-8 py-4 text-base font-extrabold transition hover:-translate-y-0.5"
              style={{ borderColor: "var(--teal)", color: "var(--teal)" }}
            >
              Começar grátis <IconArrowRight size={19} />
            </a>
            <p className="mt-4 text-center text-sm" style={{ color: "var(--dim)" }}>
              Conta em menos de 1 minuto
            </p>
          </article>

          {/* Premium */}
          <article className="pl-card pl-card-premium relative flex flex-col overflow-hidden rounded-[2rem] bg-[#101215] p-7 text-[#f4f1ea] shadow-[0_40px_80px_-35px_rgba(232,93,4,0.65)] sm:p-9">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#ff7a1a]/30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[#2dd4bf]/20 blur-3xl"
            />
            {/* No mobile o selo fica acima do cabeçalho (nunca encosta no
                título); a partir de sm vai para o canto superior direito. */}
            <span className="font-display relative z-10 mb-5 inline-flex self-start whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide text-white shadow-[0_12px_28px_-10px_rgba(255,122,26,0.9)] sm:absolute sm:right-6 sm:top-6 sm:mb-0">
              Recomendado
            </span>
            <div className="relative">
              <div className="flex items-center gap-3.5 sm:pr-36">
                <span className="pl-icon inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
                  <IconSparkles size={24} />
                </span>
                <div>
                  <h2 className="font-display text-2xl font-extrabold leading-tight">Premium</h2>
                  <p className="text-sm text-[#9aa0ab]">O MyFinzy completo</p>
                </div>
              </div>

              {/* Opções de período */}
              <div className="mt-7 grid gap-3.5 sm:grid-cols-2">
                <div className="rounded-3xl border border-white/15 bg-white/5 p-5">
                  <p className="font-display text-sm font-extrabold uppercase tracking-wide text-[#c9cdd6]">Mensal</p>
                  <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                    <span className="font-display whitespace-nowrap text-[2rem] font-extrabold tracking-tight xl:text-4xl">{PREMIUM_PRICE_MONTHLY_LABEL}</span>
                    <span className="font-semibold text-[#9aa0ab]">/mês</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#9aa0ab]">Flexível, mês a mês</p>
                </div>
                <div className="relative rounded-3xl border border-[#2dd4bf]/50 bg-[#0c2b28]/70 p-5 shadow-[0_20px_40px_-24px_rgba(13,148,136,0.9)]">
                  <span className="font-display absolute -top-3 right-4 whitespace-nowrap rounded-full bg-gradient-to-r from-[#2dd4bf] to-[#0d9488] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white">
                    Economize {PREMIUM_YEARLY_SAVINGS_PERCENT}%
                  </span>
                  <p className="font-display text-sm font-extrabold uppercase tracking-wide text-[#5eead4]">Anual</p>
                  <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                    <span className="font-display whitespace-nowrap text-[2rem] font-extrabold tracking-tight xl:text-4xl">{PREMIUM_PRICE_YEARLY_LABEL}</span>
                    <span className="font-semibold text-[#9aa0ab]">/ano</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#c9cdd6]">
                    Equivale a <strong className="whitespace-nowrap text-[#5eead4]">{PREMIUM_PRICE_YEARLY_MONTHLY_LABEL}/mês</strong>
                  </p>
                </div>
              </div>

              <ul className="mt-7 space-y-3.5">
                {PREMIUM_FEATURES.map((feature) => (
                  <PlanFeature key={feature} dark>
                    {feature}
                  </PlanFeature>
                ))}
              </ul>

              <a
                href={APP_URL}
                className="pl-btn font-display mt-9 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-8 py-4 text-base font-extrabold text-white shadow-[0_20px_40px_-14px_rgba(255,122,26,0.85)] transition hover:-translate-y-0.5 hover:shadow-[0_26px_46px_-14px_rgba(255,122,26,0.9)]"
              >
                Testar 7 dias grátis <IconArrowRight size={19} />
              </a>
              <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 text-center text-sm font-semibold text-[#c9cdd6]">
                <span className="whitespace-nowrap">7 dias grátis, sem cartão</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">cancele quando quiser</span>
              </p>
            </div>
          </article>
        </div>

        <p className="pl-balance mx-auto mt-8 flex max-w-3xl items-start justify-center gap-2.5 text-center leading-relaxed" style={{ color: "var(--dim)" }}>
          <IconUsers size={20} className="mt-0.5 shrink-0" style={{ color: "var(--teal)" }} />
          <span>
            <strong style={{ color: "var(--text)" }}>Quem entra num espaço por convite nunca paga.</strong>{" "}
            Participar do planejamento do grupo é grátis para todo mundo.
          </span>
        </p>
      </section>

      {/* Destaques do Premium */}
      <section
        className="relative py-24 sm:py-28"
        style={{
          background:
            "radial-gradient(820px 460px at 92% 0%, rgba(255,122,26,0.16), transparent 60%), radial-gradient(720px 460px at 0% 100%, rgba(45,212,191,0.16), transparent 60%), var(--surface)",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <div className="mx-auto max-w-3xl text-center">
            <p className="pl-eyebrow font-display text-xs font-extrabold uppercase tracking-[0.22em]" style={{ color: "var(--teal)" }}>
              No Premium
            </p>
            <h2 className="pl-title font-display mt-5 text-4xl font-extrabold leading-[1.05] sm:text-5xl">
              O que você ganha a mais
            </h2>
            <p className="pl-pretty mt-4 text-base leading-relaxed sm:text-lg" style={{ color: "var(--dim)" }}>
              Recursos para quem quer o mês no automático e a visão completa do próprio dinheiro.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PREMIUM_HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="pl-card h-full rounded-[1.8rem] border p-7"
                style={{ background: "var(--bg)", borderColor: "var(--border)" }}
              >
                <span className="pl-icon-teal inline-flex h-12 w-12 items-center justify-center rounded-2xl">
                  <Icon size={23} />
                </span>
                <h3 className="font-display mt-4 whitespace-nowrap text-lg font-extrabold leading-snug">{title}</h3>
                <p className="pl-pretty mt-2 text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
                  {text}
                </p>
              </article>
            ))}
          </div>
          <p className="pl-balance mt-10 text-center text-sm" style={{ color: "var(--dim)" }}>
            O app de mercado fica em{" "}
            <a href={MARKET_URL} className="whitespace-nowrap font-bold underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>
              market.myfinzy.com.br
            </a>{" "}
            e usa a mesma conta do MyFinzy.
          </p>
        </div>
      </section>

      {/* Comparação completa */}
      <section id="comparacao" className="mx-auto w-full max-w-4xl px-5 py-24 sm:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="pl-eyebrow font-display text-xs font-extrabold uppercase tracking-[0.22em]" style={{ color: "var(--teal)" }}>
            Comparação
          </p>
          <h2 className="pl-title font-display mt-5 text-4xl font-extrabold leading-[1.05] sm:text-5xl">
            Grátis ou Premium, lado a lado
          </h2>
        </div>

        <div
          className="pl-card mt-12 overflow-hidden rounded-[2rem] border"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <div
            className="grid grid-cols-[1fr_4.5rem_5.5rem] items-center gap-2 border-b px-5 py-5 sm:grid-cols-[1fr_7rem_8rem] sm:px-7"
            style={{ borderColor: "var(--border)" }}
          >
            <span className="font-display text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--dim)" }}>
              Recurso
            </span>
            <span className="font-display text-center text-base font-extrabold sm:text-lg">Grátis</span>
            <span className="font-display flex items-center justify-center gap-1.5 text-center text-base font-extrabold sm:text-lg" style={{ color: "var(--accent)" }}>
              <IconSparkles size={18} className="hidden shrink-0 sm:block" /> Premium
            </span>
          </div>
          {COMPARISON.map(({ feature, free, premium }, i) => (
            <div
              key={feature}
              className="grid grid-cols-[1fr_4.5rem_5.5rem] items-center gap-2 px-5 py-4 sm:grid-cols-[1fr_7rem_8rem] sm:px-7"
              style={{
                background: i % 2 === 1 ? "color-mix(in srgb, var(--bg) 65%, transparent)" : undefined,
              }}
            >
              <span className="pl-balance pr-2 text-[15px] font-medium leading-snug sm:text-base">{feature}</span>
              <span className="flex justify-center">
                <ComparisonCell value={free} />
              </span>
              <span className="flex justify-center">
                <ComparisonCell value={premium} premium />
              </span>
            </div>
          ))}
          <div
            className="grid grid-cols-[1fr_4.5rem_5.5rem] items-center gap-2 border-t px-5 py-5 sm:grid-cols-[1fr_7rem_8rem] sm:px-7"
            style={{ borderColor: "var(--border)" }}
          >
            <span className="pr-2 font-medium leading-snug">Preço</span>
            <span className="font-display whitespace-nowrap text-center text-[13px] font-extrabold sm:text-sm">R$ 0</span>
            <span className="text-center">
              <span className="font-display block whitespace-nowrap text-[13px] font-extrabold sm:text-sm" style={{ color: "var(--accent)" }}>
                {PREMIUM_PRICE_MONTHLY_LABEL}/mês
              </span>
              <span className="block whitespace-nowrap text-xs" style={{ color: "var(--dim)" }}>
                ou {PREMIUM_PRICE_YEARLY_LABEL}/ano
              </span>
            </span>
          </div>
        </div>

        <ul className="mx-auto mt-10 grid max-w-5xl gap-x-8 gap-y-5 sm:grid-cols-3">
          {[
            { icon: IconLock, title: "Sem CPF nem banco", sub: "Nenhum documento ou dado bancário" },
            { icon: IconShieldCheck, title: "Seus dados são seus", sub: "Em qualquer plano, sempre" },
            { icon: IconListCheck, title: "Nada é apagado", sub: "Se o Premium acabar" },
          ].map(({ icon: Icon, title, sub }) => (
            <li key={title} className="flex items-start gap-3">
              <span
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: "color-mix(in srgb, var(--teal) 12%, transparent)", color: "var(--teal)" }}
              >
                <Icon size={20} />
              </span>
              <span className="min-w-0">
                <span className="font-display block whitespace-nowrap text-[15px] font-extrabold leading-snug">
                  {title}
                </span>
                <span className="mt-0.5 block whitespace-nowrap text-[13px] leading-snug" style={{ color: "var(--dim)" }}>
                  {sub}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Dúvidas sobre os planos */}
      <section id="duvidas" className="mx-auto w-full max-w-4xl px-5 pb-24 sm:pb-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="pl-eyebrow font-display text-xs font-extrabold uppercase tracking-[0.22em]" style={{ color: "var(--teal)" }}>
            Dúvidas frequentes
          </p>
          <h2 className="pl-title font-display mt-5 text-4xl font-extrabold leading-[1.05] sm:text-5xl">
            Perguntas sobre os planos
          </h2>
        </div>
        <div className="mt-10 space-y-3.5">
          {FAQS.map(({ q, a }) => (
            <details
              key={q}
              className="pl-card group rounded-3xl border px-6 py-5"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <summary className="font-display pl-balance flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold [&::-webkit-details-marker]:hidden">
                {q}
                <IconChevronDown size={20} className="shrink-0 transition group-open:rotate-180" style={{ color: "var(--accent)" }} />
              </summary>
              <p className="pl-pretty mt-3 leading-relaxed" style={{ color: "var(--dim)" }}>
                {a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Chamada final */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 sm:pb-28">
        <div
          className="relative overflow-hidden rounded-[2.5rem] px-6 py-16 text-center text-white shadow-[0_40px_80px_-35px_rgba(232,93,4,0.75)] sm:px-12"
          style={{
            background:
              "radial-gradient(640px 340px at 88% -20%, rgba(45,212,191,0.45), transparent 60%), linear-gradient(135deg, #ff7a1a 0%, #e85d04 55%, #c24e02 100%)",
          }}
        >
          <div className="relative">
            <div className="flex justify-center">
              <span className="rounded-[1.4rem] bg-white/15 p-2.5 backdrop-blur">
                <Logo size={52} />
              </span>
            </div>
            <h2 className="pl-title font-display mx-auto mt-6 max-w-2xl text-4xl font-extrabold leading-[1.05] sm:text-5xl">
              Comece grátis hoje e teste o Premium por 7 dias
            </h2>
            <p className="pl-pretty mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/90">
              Sem cartão para testar. Depois, <span className="whitespace-nowrap">{PREMIUM_PRICE_MONTHLY_LABEL} por mês</span> ou{" "}
              <span className="whitespace-nowrap">{PREMIUM_PRICE_YEARLY_LABEL} por ano</span>. Você escolhe.
            </p>
            <a
              href={APP_URL}
              className="pl-btn font-display mt-9 inline-flex items-center gap-2 rounded-full bg-white px-9 py-4 text-base font-extrabold text-[#c24e02] shadow-2xl transition hover:-translate-y-0.5"
            >
              Abrir o MyFinzy <IconArrowRight size={19} />
            </a>
            <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2 text-sm font-semibold text-white/85">
              <span className="whitespace-nowrap">Grátis para começar</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">app.myfinzy.com.br</span>
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t px-5 py-10 text-center" style={{ borderColor: "var(--border)", color: "var(--dim)" }}>
        <div className="flex items-center justify-center gap-2">
          <Logo size={26} />
          <span className="font-display text-lg font-extrabold" style={{ color: "var(--text)" }}>
            MyFinzy
          </span>
        </div>
        <p className="pl-balance mx-auto mt-3 max-w-md text-sm leading-relaxed">
          Suas contas, cartões, metas, investimentos e espaços compartilhados num só lugar, sem complicação.
        </p>
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-sm font-semibold">
          <a href="/planos" aria-current="page" className="inline-flex min-h-[40px] items-center whitespace-nowrap underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>Planos</a>
          <a href="/privacidade" className="inline-flex min-h-[40px] items-center whitespace-nowrap underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>Política de Privacidade</a>
          <a href="/termos" className="inline-flex min-h-[40px] items-center whitespace-nowrap underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>Termos de Uso</a>
        </p>
        <p className="mt-3 text-xs">Developer by Marcio Paranhos</p>
      </footer>
      <BackToTop />
    </main>
  );
}
