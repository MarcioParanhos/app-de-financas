import type { Metadata } from "next";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconBellRinging,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconCreditCard,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconFileTypePdf,
  IconListCheck,
  IconLock,
  IconReceipt,
  IconSparkles,
  IconTarget,
  IconTrendingUp,
  IconUserCheck,
  IconWallet,
} from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "MyFinzy — suas finanças do mês, sem complicação",
  description:
    "Contas, cartões, metas e investimentos num só lugar, direto no celular. Veja quanto entra, quanto sai e quanto você guarda no mês — e baixe o PDF completo quando quiser.",
};

const APP_URL = "https://app.myfinzy.com.br";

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

// Celular desenhado em CSS com uma tela ilustrativa do app.
// Os valores são fictícios, só para mostrar como o MyFinzy funciona.
function Phone({
  title,
  caption,
  className = "",
  children,
}: {
  title: string;
  caption?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <figure className={`w-full max-w-[300px] ${className}`}>
      <div className="rounded-[2.4rem] border border-white/15 bg-[#0b0c0f] p-2.5 shadow-[0_35px_70px_-25px_rgba(0,0,0,0.65)]">
        <div className="overflow-hidden rounded-[2rem] bg-[#101215] text-[#f4f1ea]">
          <div className="flex items-center justify-between px-5 pt-4">
            <div className="flex items-center gap-2">
              <Logo size={22} />
              <span className="font-display text-sm font-bold">MyFinzy</span>
            </div>
            <span className="text-[10px] font-medium text-[#9aa0ab]">{title}</span>
          </div>
          <div className="space-y-3 px-4 pb-5 pt-4">{children}</div>
        </div>
      </div>
      {caption ? (
        <figcaption className="mt-5 text-center">
          <span className="font-display block text-base font-bold" style={{ color: "var(--text)" }}>
            {title}
          </span>
          <span className="mt-1 block text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
            {caption}
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}

function BalanceScreen() {
  return (
    <>
      <div className="rounded-3xl bg-[#1a1d22] p-4">
        <p className="text-[11px] text-[#9aa0ab]">Sobra prevista no mês</p>
        <p className="font-display text-[27px] font-extrabold leading-tight">R$ 1.350,00</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            ["Entra", "R$ 5.200", "#2dd4bf"],
            ["Sai", "R$ 3.850", "#f4f1ea"],
            ["Você guarda", "R$ 1.350", "#ff7a1a"],
          ].map(([label, value, color]) => (
            <div key={label} className="rounded-2xl bg-[#23262d] px-1 py-2">
              <p className="text-[9px] text-[#9aa0ab]">{label}</p>
              <p className="font-display text-[12px] font-bold" style={{ color }}>
                {value}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#3a2413]">
          <div className="h-full w-[74%] rounded-full bg-[#2dd4bf]" />
        </div>
        <p className="mt-2 text-[10px] text-[#9aa0ab]">74% da renda já está comprometida</p>
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-[#3a2413] px-3 py-2.5 text-[11px] font-semibold text-[#ffb27a]">
        <IconAlertTriangle size={15} className="shrink-0" />
        1 conta vencendo em até 3 dias
      </div>
      <div className="rounded-3xl bg-[#1a1d22] p-4">
        <p className="mb-2 text-[12px] font-bold">Próximos vencimentos</p>
        {[
          ["Fatura do cartão", "Vence dia 10", "R$ 750,00"],
          ["Energia", "Vence dia 15", "R$ 180,00"],
        ].map(([name, detail, value]) => (
          <div
            key={name}
            className="flex items-center justify-between gap-2 border-t border-[#2e323b] py-2 first:border-t-0"
          >
            <div>
              <p className="text-[12px] font-semibold">{name}</p>
              <p className="text-[10px] text-[#9aa0ab]">{detail}</p>
            </div>
            <p className="font-display text-[12px] font-bold">{value}</p>
          </div>
        ))}
      </div>
    </>
  );
}

function BillsScreen() {
  const bills: [string, string, string, boolean][] = [
    ["Aluguel", "Contas da casa · dia 5", "R$ 1.200,00", true],
    ["Energia", "Contas da casa · dia 15", "R$ 180,00", true],
    ["Internet", "Contas da casa · dia 10", "R$ 99,90", false],
    ["Mercado", "Mercado · variável", "R$ 640,00", false],
  ];
  return (
    <>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Total", "R$ 2.119,90"],
          ["Pago", "R$ 1.380,00"],
          ["Falta", "R$ 739,90"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-[#1a1d22] px-1 py-2.5">
            <p className="text-[9px] text-[#9aa0ab]">{label}</p>
            <p className="font-display text-[11px] font-bold">{value}</p>
          </div>
        ))}
      </div>
      {bills.map(([name, detail, value, paid]) => (
        <div key={name} className="flex items-center gap-3 rounded-3xl bg-[#1a1d22] p-3.5">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            style={{ background: paid ? "#0d9488" : "#23262d", color: paid ? "#ffffff" : "#9aa0ab" }}
          >
            <IconCheck size={15} stroke={3} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold leading-snug">{name}</p>
            <p className="text-[10px] leading-snug text-[#9aa0ab]">{detail}</p>
          </div>
          <p className="font-display shrink-0 text-[12px] font-bold">{value}</p>
        </div>
      ))}
      <p className="px-1 text-[10px] leading-relaxed text-[#9aa0ab]">
        Toque para marcar como paga. Contas fixas voltam sozinhas no mês seguinte.
      </p>
    </>
  );
}

function CardsScreen() {
  return (
    <>
      <div
        className="rounded-3xl p-4 text-white"
        style={{ background: "linear-gradient(130deg, #7c3aed, #4338ca)" }}
      >
        <div className="flex items-center justify-between">
          <p className="font-display text-[14px] font-bold">Cartão principal</p>
          <IconCreditCard size={18} />
        </div>
        <p className="mt-3 text-[10px] text-white/80">Fatura do mês · vence dia 10</p>
        <p className="font-display text-[24px] font-extrabold leading-tight">R$ 750,00</p>
        <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-semibold">
          <span className="rounded-full bg-black/30 px-2.5 py-1.5">Informar fatura</span>
          <span className="rounded-full bg-black/30 px-2.5 py-1.5">Parcelamento</span>
          <span className="rounded-full bg-white px-2.5 py-1.5 text-[#4338ca]">Marcar paga</span>
        </div>
      </div>
      <div className="rounded-3xl bg-[#1a1d22] p-4">
        <p className="mb-1 text-[12px] font-bold">Parcelamentos em andamento</p>
        {[
          ["Celular", "Parcela 3 de 10", "R$ 150,00/mês"],
          ["Geladeira", "Parcela 7 de 12", "R$ 220,00/mês"],
        ].map(([name, detail, value]) => (
          <div
            key={name}
            className="flex items-center justify-between gap-2 border-t border-[#2e323b] py-2 first:border-t-0"
          >
            <div>
              <p className="text-[12px] font-semibold">{name}</p>
              <p className="text-[10px] text-[#9aa0ab]">{detail}</p>
            </div>
            <p className="font-display shrink-0 text-[12px] font-bold">{value}</p>
          </div>
        ))}
        <p className="mt-1 text-[10px] leading-relaxed text-[#9aa0ab]">
          Cada parcela entra sozinha na fatura do mês certo.
        </p>
      </div>
    </>
  );
}

// Telas reais da versão desktop (conta de teste), em public/landing/.
const DESKTOP_SHOTS = [
  {
    src: "/landing/desktop-contas.svg",
    title: "Contas do mês",
    caption: "Total, pago e falta sempre visíveis, com o progresso de pagamentos.",
    alt: "Tela de Contas do MyFinzy no computador, com total, pago, falta e progresso de pagamentos",
  },
  {
    src: "/landing/desktop-cartoes.svg",
    title: "Cartões",
    caption: "Fatura, vencimento e parcelamentos de cada cartão, sem susto no fim do mês.",
    alt: "Tela de Cartões do MyFinzy no computador, com a fatura do mês em destaque",
  },
  {
    src: "/landing/desktop-investir.svg",
    title: "Investir",
    caption: "Previsto e guardado no mês, com o saldo das suas reservas.",
    alt: "Tela de Investir do MyFinzy no computador, com previsto, guardado e resumo das reservas",
  },
  {
    src: "/landing/desktop-receitas.svg",
    title: "Receitas",
    caption: "Salário e rendas extras que entram no mês, somados num relance.",
    alt: "Tela de Receitas do MyFinzy no computador, com o total do mês",
  },
];

// Print do desktop dentro de uma moldura de janela do navegador.
function DesktopShot({
  src,
  title,
  caption,
  alt,
}: {
  src: string;
  title: string;
  caption: string;
  alt: string;
}) {
  return (
    <figure className="group">
      <div className="overflow-hidden rounded-[1.4rem] border border-white/10 bg-[#171a20] shadow-[0_35px_70px_-30px_rgba(0,0,0,0.75)] transition duration-300 group-hover:-translate-y-1.5">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="mx-auto flex items-center gap-1.5 rounded-full bg-white/5 px-4 py-1 text-xs font-semibold text-[#9aa0ab]">
            <IconLock size={12} /> app.myfinzy.com.br
          </span>
          <span className="w-10" aria-hidden="true" />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" className="block w-full" />
      </div>
      <figcaption className="mt-5 text-center">
        <span className="font-display block text-base font-bold text-[#f4f1ea]">{title}</span>
        <span className="mx-auto mt-1 block max-w-md text-sm leading-relaxed text-[#9aa0ab]">{caption}</span>
      </figcaption>
    </figure>
  );
}

const PAINS = [
  {
    icon: IconReceipt,
    title: "A fatura sempre surpreende?",
    text: "Registre cada cartão e cada parcelamento. Você enxerga a fatura do mês antes de ela vencer, sem susto.",
  },
  {
    icon: IconBellRinging,
    title: "Esquece vencimento e paga juros?",
    text: "O MyFinzy destaca o que está atrasado, vence hoje ou nos próximos dias, direto na tela inicial.",
  },
  {
    icon: IconChartBar,
    title: "Não sabe quanto sobra de verdade?",
    text: "Entra, sai e você guarda, em caixinhas claras. A sobra do mês aparece sem planilha e sem conta de cabeça.",
  },
];

const FEATURES = [
  {
    icon: IconListCheck,
    title: "Contas fixas e variáveis",
    text: "Aluguel, energia, internet, mercado… Marque como paga com um toque e veja o que ainda falta no mês.",
  },
  {
    icon: IconTarget,
    title: "Metas de economia",
    text: "Defina um objetivo e um prazo e acompanhe quanto falta e quanto guardar por mês para chegar lá.",
  },
  {
    icon: IconTrendingUp,
    title: "Investimentos",
    text: "Caixinha, cofrinho ou onde você guarda seu dinheiro: saldo e aporte do mês, já descontados da sobra.",
  },
  {
    icon: IconFileTypePdf,
    title: "PDF completo do mês",
    text: "Baixe um relatório detalhado e colorido com receitas, contas, cartões, metas e investimentos.",
  },
  {
    icon: IconDeviceMobile,
    title: "Instala no celular",
    text: "Adicione à tela inicial e abra como um aplicativo, em tela cheia, sem baixar nada de loja.",
  },
  {
    icon: IconUserCheck,
    title: "Conta só sua",
    text: "Cada pessoa cria a própria conta com e-mail e senha e enxerga apenas as próprias finanças.",
  },
];

const DIFFERENTIALS = [
  {
    icon: IconWallet,
    title: "Feito para a vida real",
    text: "Fatura de cartão, conta fixa, parcelamento, caixinha do banco digital: o MyFinzy fala a língua de quem organiza o dinheiro no Brasil.",
  },
  {
    icon: IconLock,
    title: "Sem conectar no seu banco",
    text: "Você informa os valores que quiser. Nada é puxado da sua conta bancária e seus dados ficam só na sua conta do app.",
  },
  {
    icon: IconSparkles,
    title: "Direto ao ponto",
    text: "Nada de telas complicadas: abra, veja a sobra do mês e o que vence em seguida. Em segundos você sabe onde está.",
  },
];

const FAQS = [
  {
    q: "Preciso conectar minha conta do banco?",
    a: "Não. Você informa os valores que quiser acompanhar — contas, faturas, metas e investimentos. Nada é puxado da sua conta bancária.",
  },
  {
    q: "Funciona no celular?",
    a: "Sim. O MyFinzy abre pelo navegador e pode ser adicionado à tela inicial, funcionando como um aplicativo em tela cheia, sem baixar de loja. Também funciona no computador.",
  },
  {
    q: "Outra pessoa consegue ver minhas finanças?",
    a: "Não. Cada pessoa cria a própria conta com e-mail e senha e enxerga apenas as próprias informações.",
  },
  {
    q: "Como começo?",
    a: "Abra o app, crie sua conta com e-mail e senha e cadastre suas receitas, contas e cartões. Em minutos você já vê a sobra do seu mês.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  text,
  dark = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: string;
  dark?: boolean;
}) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p
        className="font-display text-xs font-extrabold uppercase tracking-[0.22em]"
        style={{ color: dark ? "#2dd4bf" : "var(--teal)" }}
      >
        {eyebrow}
      </p>
      <h2
        className="font-display mt-3 text-3xl font-extrabold leading-tight sm:text-4xl"
        style={dark ? { color: "#f4f1ea" } : undefined}
      >
        {title}
      </h2>
      {text ? (
        <p className="mt-4 text-base leading-relaxed sm:text-lg" style={{ color: dark ? "#9aa0ab" : "var(--dim)" }}>
          {text}
        </p>
      ) : null}
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className="overflow-x-clip" style={{ background: "var(--bg)", color: "var(--text)" }}>
      {/* Hero */}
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
        <div className="relative mx-auto w-full max-w-7xl px-5">
          <header className="flex items-center justify-between py-6">
            <div className="flex items-center gap-2.5">
              <Logo size={40} />
              <span className="font-display text-xl font-extrabold">MyFinzy</span>
            </div>
            <nav className="hidden items-center gap-8 text-sm font-semibold text-[#c9cdd6] md:flex">
              <a href="#telas" className="transition hover:text-white">
                O app
              </a>
              <a href="#desktop" className="transition hover:text-white">
                No computador
              </a>
              <a href="#funcionalidades" className="transition hover:text-white">
                Funcionalidades
              </a>
              <a href="#como-funciona" className="transition hover:text-white">
                Como funciona
              </a>
              <a href="#duvidas" className="transition hover:text-white">
                Dúvidas
              </a>
            </nav>
            <a
              href={APP_URL}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff7a1a] px-4 py-2.5 text-sm font-bold text-white shadow-[0_12px_30px_-10px_rgba(255,122,26,0.8)] transition hover:bg-[#ff8a3d] sm:px-5"
            >
              Abrir o app <IconArrowRight size={16} />
            </a>
          </header>

          <div className="grid items-center gap-14 pb-20 pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-14">
            <div className="text-center lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#2dd4bf]/40 bg-[#0c2b28]/80 px-4 py-2 text-xs font-bold text-[#5eead4] sm:text-sm">
                <IconSparkles size={16} /> Grátis para começar · sem conectar no banco
              </p>
              <h1 className="font-display mx-auto mt-6 max-w-2xl text-[2.6rem] font-extrabold leading-[1.04] sm:text-6xl lg:mx-0 lg:text-[4.2rem]">
                Descubra para onde seu dinheiro vai —{" "}
                <span className="bg-gradient-to-r from-[#ff7a1a] via-[#ffb27a] to-[#2dd4bf] bg-clip-text text-transparent">
                  e quanto sobra.
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-[#c9cdd6] lg:mx-0">
                Contas, cartões, parcelamentos, metas e investimentos num só lugar. O MyFinzy mostra quanto
                entra, quanto sai e quanto você guarda, direto no seu celular.
              </p>
              <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <a
                  href={APP_URL}
                  className="font-display inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-8 py-4 text-base font-extrabold text-white shadow-[0_20px_40px_-14px_rgba(255,122,26,0.85)] transition hover:-translate-y-0.5 hover:shadow-[0_26px_46px_-14px_rgba(255,122,26,0.9)] sm:w-auto"
                >
                  Começar agora <IconArrowRight size={19} />
                </a>
                <a
                  href="#telas"
                  className="font-display inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-4 text-base font-bold text-white backdrop-blur transition hover:bg-white/10 sm:w-auto"
                >
                  Ver o app por dentro
                </a>
              </div>
              <ul className="mt-9 flex flex-col items-center gap-x-7 gap-y-2.5 text-sm font-medium text-[#c9cdd6] sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
                {[
                  "Conta com e-mail e senha em menos de 1 minuto",
                  "Suas finanças só na sua conta",
                  "Celular e computador",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0d9488] text-white">
                      <IconCheck size={12} stroke={3.5} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Composição de celulares */}
            <div className="relative mx-auto w-full max-w-[560px]">
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff7a1a]/25 blur-3xl"
              />
              <div className="relative flex items-end justify-center">
                <Phone
                  title="Contas do mês"
                  className="z-0 -mr-16 hidden w-[240px] shrink-0 -rotate-6 opacity-95 sm:block lg:-mr-20"
                >
                  <BillsScreen />
                </Phone>
                <Phone title="Balanço do mês" className="relative z-10 w-[300px] shrink-0">
                  <BalanceScreen />
                </Phone>
                <Phone
                  title="Cartões"
                  className="z-0 -ml-16 hidden w-[240px] shrink-0 rotate-6 opacity-95 sm:block lg:-ml-20"
                >
                  <CardsScreen />
                </Phone>
              </div>
              <div className="absolute -left-2 top-10 z-20 hidden items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-[#1b1d21] shadow-2xl md:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d7f0ec] text-[#0d9488]">
                  <IconTarget size={19} />
                </span>
                <span>
                  <span className="font-display block text-sm font-extrabold leading-tight">Meta em 68%</span>
                  <span className="block text-xs text-[#6d6a61]">viagem quase lá</span>
                </span>
              </div>
              <div className="absolute -right-2 bottom-16 z-20 hidden items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-[#1b1d21] shadow-2xl md:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fdeadd] text-[#e85d04]">
                  <IconFileTypePdf size={19} />
                </span>
                <span>
                  <span className="font-display block text-sm font-extrabold leading-tight">PDF do mês</span>
                  <span className="block text-xs text-[#6d6a61]">relatório completo</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Faixa de benefícios */}
      <section className="bg-gradient-to-r from-[#e85d04] via-[#ff7a1a] to-[#0d9488] text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-5 py-4 text-center">
          {["Contas do mês", "Cartões e parcelamentos", "Alertas de vencimento", "Metas", "Investimentos", "PDF completo"].map(
            (item) => (
              <span key={item} className="font-display flex items-center gap-2 text-sm font-bold">
                <IconCheck size={16} stroke={3} /> {item}
              </span>
            ),
          )}
        </div>
      </section>

      {/* Dores que ele resolve */}
      <section className="mx-auto w-full max-w-7xl px-5 py-20">
        <SectionHeading
          eyebrow="Você se reconhece?"
          title="Chega de fechar o mês no escuro"
          text="Se o dinheiro some e você não sabe para onde foi, o problema não é você: é falta de uma visão clara do mês."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {PAINS.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-[1.8rem] border p-7 shadow-[0_18px_40px_-28px_rgba(27,29,33,0.45)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_50px_-26px_rgba(27,29,33,0.5)]"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <span
                className="inline-flex h-[52px] w-[52px] items-center justify-center rounded-2xl"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Icon size={26} />
              </span>
              <h3 className="font-display mt-5 text-xl font-extrabold leading-snug">{title}</h3>
              <p className="mt-2.5 leading-relaxed" style={{ color: "var(--dim)" }}>
                {text}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Telas do sistema */}
      <section
        id="telas"
        className="relative py-20"
        style={{
          background:
            "radial-gradient(820px 460px at 92% 0%, rgba(255,122,26,0.16), transparent 60%), radial-gradient(720px 460px at 0% 100%, rgba(45,212,191,0.16), transparent 60%), var(--surface)",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <SectionHeading
            eyebrow="O aplicativo"
            title="Veja o MyFinzy por dentro"
            text="Telas pensadas para o celular: valores grandes, nada quebrado, nada escondido em menu complicado."
          />
          <div className="mt-14 grid justify-items-center gap-14 md:grid-cols-3 md:gap-6">
            <Phone title="Balanço" caption="A sobra do mês e os próximos vencimentos, num relance." className="md:-rotate-2">
              <BalanceScreen />
            </Phone>
            <Phone
              title="Contas do mês"
              caption="Total, pago e falta sempre visíveis. Toque para marcar como paga."
              className="md:-translate-y-4"
            >
              <BillsScreen />
            </Phone>
            <Phone
              title="Cartões"
              caption="Fatura e parcelamentos sob controle, parcela a parcela."
              className="md:rotate-2"
            >
              <CardsScreen />
            </Phone>
          </div>
          <p className="mt-12 text-center text-xs" style={{ color: "var(--dim)" }}>
            Telas ilustrativas, com valores de exemplo.
          </p>
        </div>
      </section>

      {/* Telas desktop */}
      <section
        id="desktop"
        className="relative py-20 text-[#f4f1ea]"
        style={{
          background:
            "radial-gradient(900px 520px at 92% -10%, rgba(255,122,26,0.26), transparent 62%), radial-gradient(760px 520px at -12% 108%, rgba(45,212,191,0.18), transparent 60%), linear-gradient(160deg, #171a20 0%, #101215 58%, #0c0e11 100%)",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <SectionHeading
            dark
            eyebrow="Também no computador"
            title="Versão desktop completa"
            text="No computador, o MyFinzy vira um sistema de verdade: menu lateral, tela cheia e todas as suas finanças distribuídas com espaço de sobra."
          />
          <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm font-semibold text-[#5eead4]">
            <IconDeviceDesktop size={18} /> Mesma conta, mesmos dados — no celular e no computador
          </p>
          <div className="mx-auto mt-12 max-w-5xl">
            <DesktopShot
              src="/landing/desktop-balanco.svg"
              title="Balanço do mês"
              caption="A sobra prevista, quanto entra, quanto sai e quanto você guarda, com os próximos vencimentos logo abaixo."
              alt="Tela de Balanço do MyFinzy no computador, com a sobra prevista do mês e os próximos vencimentos"
            />
          </div>
          <div className="mt-14 grid gap-x-8 gap-y-12 md:grid-cols-2">
            {DESKTOP_SHOTS.map((shot) => (
              <DesktopShot key={shot.src} {...shot} />
            ))}
          </div>
          <p className="mt-12 text-center text-xs text-[#9aa0ab]">
            Telas reais da versão desktop, com dados de uma conta de teste.
          </p>
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="funcionalidades" className="mx-auto w-full max-w-7xl px-5 py-20">
        <SectionHeading
          eyebrow="Funcionalidades"
          title="Tudo que ele faz por você"
          text="Do salário à fatura do cartão, do cofrinho à meta da viagem: o mês inteiro organizado num app só."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <article className="relative overflow-hidden rounded-[1.8rem] bg-[#101215] p-8 text-[#f4f1ea] shadow-[0_28px_55px_-30px_rgba(16,18,21,0.8)] lg:col-span-2">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#ff7a1a]/30 blur-3xl"
            />
            <div className="relative grid items-center gap-8 sm:grid-cols-2">
              <div>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3a2413] text-[#ff7a1a]">
                  <IconChartBar size={24} />
                </span>
                <h3 className="font-display mt-5 text-2xl font-extrabold">Balanço do mês, sem conta de cabeça</h3>
                <p className="mt-3 leading-relaxed text-[#c9cdd6]">
                  Quanto entra, quanto sai e quanto você guarda, em caixinhas simples de entender — com a
                  porcentagem da renda já comprometida e os próximos vencimentos logo abaixo.
                </p>
              </div>
              <div className="rounded-3xl bg-[#1a1d22] p-5">
                <p className="text-xs text-[#9aa0ab]">Sobra prevista no mês</p>
                <p className="font-display mt-1 text-3xl font-extrabold">R$ 1.350,00</p>
                <div className="mt-5 flex h-24 items-end gap-2.5" aria-hidden="true">
                  {[38, 52, 44, 66, 58, 82, 74].map((height, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-lg"
                      style={{
                        height: `${height}%`,
                        background: i === 5 ? "#ff7a1a" : i === 6 ? "#2dd4bf" : "#2e323b",
                      }}
                    />
                  ))}
                </div>
                <p className="mt-3 text-xs text-[#9aa0ab]">Valores de exemplo</p>
              </div>
            </div>
          </article>

          <article
            className="rounded-[1.8rem] p-8 text-white shadow-[0_28px_55px_-30px_rgba(67,56,202,0.8)]"
            style={{ background: "linear-gradient(140deg, #7c3aed, #4338ca)" }}
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <IconCreditCard size={24} />
            </span>
            <h3 className="font-display mt-5 text-2xl font-extrabold">Cartões e parcelamentos</h3>
            <p className="mt-3 leading-relaxed text-white/85">
              Informe a fatura de cada cartão e registre as compras parceladas: cada parcela cai sozinha na
              fatura do mês certo.
            </p>
            <div className="mt-6 space-y-2.5 text-sm font-semibold">
              <p className="flex items-center justify-between rounded-2xl bg-black/25 px-4 py-3">
                Celular <span>parcela 3 de 10</span>
              </p>
              <p className="flex items-center justify-between rounded-2xl bg-black/25 px-4 py-3">
                Geladeira <span>parcela 7 de 12</span>
              </p>
            </div>
          </article>

          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="group rounded-[1.8rem] border p-7 shadow-[0_18px_40px_-30px_rgba(27,29,33,0.45)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_50px_-26px_rgba(27,29,33,0.5)]"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl transition group-hover:scale-110"
                style={{ background: "var(--teal-soft)", color: "var(--teal)" }}
              >
                <Icon size={23} />
              </span>
              <h3 className="font-display mt-4 text-lg font-extrabold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
                {text}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Diferenciais */}
      <section
        className="relative py-20 text-[#f4f1ea]"
        style={{
          background:
            "radial-gradient(820px 460px at 8% -10%, rgba(45,212,191,0.2), transparent 60%), radial-gradient(820px 460px at 96% 110%, rgba(255,122,26,0.24), transparent 60%), #101215",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <SectionHeading
            dark
            eyebrow="Diferenciais"
            title="Por que o MyFinzy é diferente"
            text="Sem conectar no banco, sem telas complicadas e sem planilha abandonada no meio do mês."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {DIFFERENTIALS.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-[1.8rem] border border-white/10 bg-[#1a1d22]/90 p-7 transition duration-300 hover:-translate-y-1.5 hover:border-[#2dd4bf]/40"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0c2b28] text-[#2dd4bf]">
                  <Icon size={23} />
                </span>
                <h3 className="font-display mt-5 text-xl font-extrabold">{title}</h3>
                <p className="mt-2.5 leading-relaxed text-[#9aa0ab]">{text}</p>
              </article>
            ))}
          </div>

          {/* Como funciona */}
          <div id="como-funciona" className="mt-20">
            <SectionHeading dark eyebrow="Como funciona" title="Comece em 3 passos" />
            <div className="relative mx-auto mt-12 grid max-w-5xl gap-10 text-center sm:grid-cols-3 sm:gap-6">
              <div
                aria-hidden="true"
                className="absolute left-[18%] right-[18%] top-7 hidden border-t-2 border-dashed border-white/20 sm:block"
              />
              {[
                ["1", "Crie sua conta", "E-mail e senha, sem burocracia e sem conectar no banco."],
                ["2", "Informe seu mês", "Receitas, contas e cartões que você já conhece."],
                ["3", "Acompanhe a sobra", "Veja o balanço e os vencimentos num relance, todo dia."],
              ].map(([step, title, text]) => (
                <div key={step} className="relative">
                  <span className="font-display inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#e85d04] text-xl font-extrabold text-white shadow-[0_16px_34px_-12px_rgba(255,122,26,0.9)] ring-8 ring-[#101215]">
                    {step}
                  </span>
                  <h3 className="font-display mt-4 text-lg font-extrabold">{title}</h3>
                  <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-[#9aa0ab]">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dúvidas frequentes */}
      <section id="duvidas" className="mx-auto w-full max-w-4xl px-5 py-20">
        <SectionHeading eyebrow="Dúvidas frequentes" title="Perguntas de quem está chegando" />
        <div className="mt-10 space-y-3.5">
          {FAQS.map(({ q, a }) => (
            <details
              key={q}
              className="group rounded-3xl border px-6 py-5 shadow-[0_14px_34px_-28px_rgba(27,29,33,0.5)]"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <summary className="font-display flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold [&::-webkit-details-marker]:hidden">
                {q}
                <IconChevronDown size={20} className="shrink-0 transition group-open:rotate-180" style={{ color: "var(--accent)" }} />
              </summary>
              <p className="mt-3 leading-relaxed" style={{ color: "var(--dim)" }}>
                {a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Chamada final */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-20">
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
            <h2 className="font-display mx-auto mt-6 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
              Comece hoje a enxergar para onde seu dinheiro vai
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/90">
              Crie sua conta, cadastre suas contas e cartões e veja a sobra do seu mês em minutos.
            </p>
            <a
              href={APP_URL}
              className="font-display mt-9 inline-flex items-center gap-2 rounded-full bg-white px-9 py-4 text-base font-extrabold text-[#c24e02] shadow-2xl transition hover:-translate-y-0.5"
            >
              Abrir o MyFinzy <IconArrowRight size={19} />
            </a>
            <p className="mt-5 text-sm font-semibold text-white/85">
              Grátis para começar · app.myfinzy.com.br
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
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed">
          Suas contas, cartões, metas e investimentos num só lugar, sem complicação.
        </p>
        <p className="mt-5 text-xs">Developer by Marcio Paranhos</p>
      </footer>
    </main>
  );
}
