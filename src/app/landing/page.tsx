import type { Metadata } from "next";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconBellRinging,
  IconBuildingBank,
  IconChartBar,
  IconCheck,
  IconCreditCard,
  IconDeviceMobile,
  IconFileTypePdf,
  IconListCheck,
  IconLock,
  IconReceipt,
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
      <defs>
        <linearGradient id="myfinzy-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7a1a" />
          <stop offset="1" stopColor="#e85d04" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#myfinzy-logo)" />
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
function Phone({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <figure className="mx-auto w-full max-w-[290px]">
      <div className="rounded-[2.2rem] border border-black/60 bg-[#101215] p-2.5 shadow-2xl shadow-black/30">
        <div className="overflow-hidden rounded-[1.8rem] bg-[#101215] text-[#f4f1ea]">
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
      <figcaption className="mt-3 text-center text-sm font-semibold" style={{ color: "var(--text)" }}>
        {title}
      </figcaption>
    </figure>
  );
}

function BalanceScreen() {
  return (
    <>
      <div className="rounded-3xl bg-[#1a1d22] p-4">
        <p className="text-[11px] text-[#9aa0ab]">Sobra prevista no mês</p>
        <p className="font-display text-[26px] font-extrabold leading-tight">R$ 1.350,00</p>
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
          <div key={name} className="flex items-center justify-between border-t border-[#2e323b] py-2 first:border-t-0">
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
            <p className="truncate text-[13px] font-semibold">{name}</p>
            <p className="truncate text-[10px] text-[#9aa0ab]">{detail}</p>
          </div>
          <p className="font-display text-[12px] font-bold">{value}</p>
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
        <div className="mt-3 flex gap-2 text-[10px] font-semibold">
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
          <div key={name} className="flex items-center justify-between border-t border-[#2e323b] py-2 first:border-t-0">
            <div>
              <p className="text-[12px] font-semibold">{name}</p>
              <p className="text-[10px] text-[#9aa0ab]">{detail}</p>
            </div>
            <p className="font-display text-[12px] font-bold">{value}</p>
          </div>
        ))}
        <p className="mt-1 text-[10px] leading-relaxed text-[#9aa0ab]">
          Cada parcela entra sozinha na fatura do mês certo.
        </p>
      </div>
    </>
  );
}

const FEATURES = [
  {
    icon: IconChartBar,
    title: "Balanço do mês",
    text: "Quanto entra, quanto sai e quanto você guarda, em caixinhas simples de entender. Sem planilha e sem conta de cabeça.",
  },
  {
    icon: IconListCheck,
    title: "Contas fixas e variáveis",
    text: "Aluguel, energia, internet, mercado… Marque como paga com um toque e veja o que ainda falta no mês.",
  },
  {
    icon: IconCreditCard,
    title: "Cartões e parcelamentos",
    text: "Informe a fatura de cada cartão e registre compras parceladas: cada parcela cai na fatura do mês certo, automaticamente.",
  },
  {
    icon: IconBellRinging,
    title: "Alertas de vencimento",
    text: "O MyFinzy avisa o que está atrasado, vence hoje ou nos próximos dias, para você não pagar juros por esquecimento.",
  },
  {
    icon: IconTarget,
    title: "Metas de economia",
    text: "Defina um objetivo e um prazo e acompanhe quanto falta e quanto guardar por mês para chegar lá.",
  },
  {
    icon: IconTrendingUp,
    title: "Investimentos",
    text: "Caixinha, cofrinho ou onde você guarda seu dinheiro: registre o saldo e o aporte do mês, já descontado da sobra.",
  },
  {
    icon: IconFileTypePdf,
    title: "PDF completo do mês",
    text: "Baixe um relatório detalhado e colorido com receitas, contas, cartões, metas e investimentos do mês.",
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
    icon: IconReceipt,
    title: "Direto ao ponto",
    text: "Nada de telas complicadas: abra, veja a sobra do mês e o que vence em seguida. Em segundos você sabe onde está.",
  },
];

export default function LandingPage() {
  return (
    <main style={{ background: "var(--bg)", color: "var(--text)" }}>
      {/* Topo */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5">
          <Logo size={38} />
          <span className="font-display text-xl font-extrabold">MyFinzy</span>
        </div>
        <a
          href={APP_URL}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold text-white shadow-sm"
          style={{ background: "var(--accent)" }}
        >
          Abrir o app <IconArrowRight size={16} />
        </a>
      </header>

      {/* Hero */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-2 md:pt-12">
        <div>
          <p
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold"
            style={{ background: "var(--teal-soft)", color: "var(--teal)" }}
          >
            <IconDeviceMobile size={14} /> Direto no seu celular, sem instalar de loja
          </p>
          <h1 className="font-display mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl">
            Saiba quanto sobra no seu mês, <span style={{ color: "var(--accent)" }}>sem complicação</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed" style={{ color: "var(--dim)" }}>
            O MyFinzy junta suas contas, cartões, metas e investimentos num só lugar e mostra, de forma
            simples, quanto entra, quanto sai e quanto você guarda a cada mês.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href={APP_URL}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-display text-base font-bold text-white shadow-md"
              style={{ background: "var(--accent)" }}
            >
              Começar agora <IconArrowRight size={18} />
            </a>
            <a
              href="#funcionalidades"
              className="inline-flex items-center gap-2 rounded-full border px-6 py-3.5 font-display text-base font-bold"
              style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }}
            >
              Ver como funciona
            </a>
          </div>
          <ul className="mt-7 space-y-2 text-sm" style={{ color: "var(--dim)" }}>
            {[
              "Crie sua conta com e-mail e senha em menos de um minuto",
              "Suas finanças ficam só na sua conta, ninguém mais vê",
              "Funciona no celular e no computador, pelo navegador",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <IconCheck size={17} className="mt-0.5 shrink-0" style={{ color: "var(--teal)" }} />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <Phone title="Balanço do mês">
          <BalanceScreen />
        </Phone>
      </section>

      {/* Telas do sistema */}
      <section className="py-16" style={{ background: "var(--surface)" }}>
        <div className="mx-auto w-full max-w-6xl px-5">
          <h2 className="font-display text-center text-3xl font-extrabold">Veja o MyFinzy por dentro</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center" style={{ color: "var(--dim)" }}>
            Telas pensadas para o celular: valores grandes, nada quebrado, nada escondido em menu complicado.
          </p>
          <div className="mt-12 grid gap-12 md:grid-cols-3 md:gap-6">
            <Phone title="Balanço">
              <BalanceScreen />
            </Phone>
            <Phone title="Contas do mês">
              <BillsScreen />
            </Phone>
            <Phone title="Cartões">
              <CardsScreen />
            </Phone>
          </div>
          <p className="mt-10 text-center text-xs" style={{ color: "var(--dim)" }}>
            Telas ilustrativas, com valores de exemplo.
          </p>
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="funcionalidades" className="mx-auto w-full max-w-6xl px-5 py-16">
        <h2 className="font-display text-center text-3xl font-extrabold">Tudo que ele faz por você</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center" style={{ color: "var(--dim)" }}>
          Do salário à fatura do cartão, do cofrinho à meta da viagem: o mês inteiro organizado num app só.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-3xl border p-6"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <span
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Icon size={22} />
              </span>
              <h3 className="font-display mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
                {text}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Diferenciais */}
      <section className="py-16" style={{ background: "#101215", color: "#f4f1ea" }}>
        <div className="mx-auto w-full max-w-6xl px-5">
          <h2 className="font-display text-center text-3xl font-extrabold">
            Por que o MyFinzy é diferente
          </h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {DIFFERENTIALS.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-3xl bg-[#1a1d22] p-6">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0c2b28] text-[#2dd4bf]">
                  <Icon size={22} />
                </span>
                <h3 className="font-display mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9aa0ab]">{text}</p>
              </article>
            ))}
          </div>
          <div className="mx-auto mt-12 grid max-w-4xl gap-6 text-center sm:grid-cols-3">
            {[
              ["1", "Crie sua conta", "E-mail e senha, sem burocracia."],
              ["2", "Informe seu mês", "Receitas, contas e cartões que você já conhece."],
              ["3", "Acompanhe a sobra", "Veja o balanço e os vencimentos num relance."],
            ].map(([step, title, text]) => (
              <div key={step}>
                <span
                  className="font-display inline-flex h-10 w-10 items-center justify-center rounded-full text-base font-extrabold text-white"
                  style={{ background: "var(--accent)" }}
                >
                  {step}
                </span>
                <h3 className="font-display mt-3 font-bold">{title}</h3>
                <p className="mt-1 text-sm text-[#9aa0ab]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chamada final */}
      <section className="mx-auto w-full max-w-6xl px-5 py-16 text-center">
        <Logo size={56} />
        <h2 className="font-display mx-auto mt-5 max-w-2xl text-3xl font-extrabold leading-tight">
          Comece hoje a enxergar para onde seu dinheiro vai
        </h2>
        <p className="mx-auto mt-3 max-w-xl" style={{ color: "var(--dim)" }}>
          Abra o MyFinzy, cadastre suas contas e cartões e veja a sobra do seu mês em minutos.
        </p>
        <a
          href={APP_URL}
          className="mt-7 inline-flex items-center gap-2 rounded-full px-7 py-4 font-display text-base font-bold text-white shadow-md"
          style={{ background: "var(--accent)" }}
        >
          <IconBuildingBank size={19} /> Abrir o MyFinzy
        </a>
        <p className="mt-4 text-sm" style={{ color: "var(--dim)" }}>
          app.myfinzy.com.br
        </p>
      </section>

      <footer
        className="border-t px-5 py-8 text-center"
        style={{ borderColor: "var(--border)", color: "var(--dim)" }}
      >
        <div className="flex items-center justify-center gap-2">
          <Logo size={24} />
          <span className="font-display font-bold" style={{ color: "var(--text)" }}>
            MyFinzy
          </span>
        </div>
        <p className="mt-3 text-xs">Developer by Marcio Paranhos</p>
      </footer>
    </main>
  );
}
