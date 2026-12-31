"use client";

import { useState } from "react";
import { IconCrown, IconMoon, IconSun } from "@tabler/icons-react";

// Mostra do aplicativo com prints reais pareados nos modos normal e
// noturno. A pessoa escolhe a tela e o modo; a troca não recarrega a
// página e a moldura tem tamanho fixo, então o layout não pula.
const SCREENS = [
  {
    id: "balanco",
    label: "Balanço",
    title: "Balanço do mês",
    caption:
      "A sobra prevista em destaque, com quanto entra, quanto sai e quanto você guarda, além de faturas, fixos e variáveis num relance.",
    alt: "Tela de Balanço do MyFinzy, com resumo do mês e sobra prevista",
  },
  {
    id: "balanco-rolado",
    label: "Mais do Balanço",
    title: "Saúde, mercado e onde você mais gasta",
    caption:
      "Rolando o Balanço: a nota da saúde financeira, o atalho do mercado e o ranking de onde seu dinheiro mais sai.",
    alt: "Balanço do MyFinzy rolado, com saúde financeira, MyFinzy Market e onde você mais gasta",
  },
  {
    id: "saude",
    label: "Saúde",
    title: "Saúde financeira",
    caption:
      "Uma nota de 0 a 100 para o mês, com o porquê de cada ponto e o que mais pesa hoje. Sem punir quem ainda está começando.",
    alt: "Tela de Saúde financeira do MyFinzy, com nota 79 de 100 e a composição da nota",
  },
  {
    id: "como-voce-gastou",
    label: "Emoção",
    title: "Como você gastou",
    caption:
      "Marque se a compra foi necessidade, impulso, ansiedade, recompensa ou planejada. No começo o padrão ainda está nascendo, como neste print, e a leitura aparece com o tempo.",
    alt: "Tela Como você gastou do MyFinzy no começo do padrão, com 0 de 5 gastos marcados",
  },
  {
    id: "contas",
    label: "Contas",
    title: "Contas e Posso comprar isso?",
    caption:
      "Fixas e variáveis em abas, com o simulador logo ali: antes de parcelar, veja se cabe e qual mês aperta.",
    alt: "Tela de Contas do MyFinzy nas variáveis, com o acesso ao Posso comprar isso?",
  },
  {
    id: "cartoes",
    label: "Cartões",
    title: "Cartões",
    caption:
      "Cartão com cara de cartão de verdade, fatura do mês em destaque e parcelamentos caindo no mês certo.",
    alt: "Tela de Cartões do MyFinzy, com um Ourocard e a fatura do mês",
  },
  {
    id: "metas",
    label: "Metas",
    title: "Metas",
    caption: "Um objetivo, quanto já guardou e quanto falta, com progresso fácil de acompanhar.",
    alt: "Tela de Metas do MyFinzy, com o progresso de uma meta de viagem",
  },
  {
    id: "receitas",
    label: "Receitas",
    title: "Receitas",
    caption: "Salário e rendas que entram no mês, somados num relance.",
    alt: "Tela de Receitas do MyFinzy, com o total do mês",
  },
  {
    id: "investimentos",
    label: "Investir",
    title: "Investimentos",
    caption: "Caixinha e cofrinho com aporte do mês já descontado da sobra.",
    alt: "Tela de Investimentos do MyFinzy, com previsto, guardado e saldo da reserva",
    premium: "Premium",
  },
  {
    id: "espacos",
    label: "Espaços",
    title: "Espaços compartilhados",
    caption:
      "Planejamento em grupo, separado das suas finanças pessoais. No Grátis, 1 espaço criado e convite sempre grátis.",
    alt: "Tela Meus espaços do MyFinzy, com espaços de planejamento em grupo",
    premium: "Premium: ilimitados",
  },
] as const;

type ScreenId = (typeof SCREENS)[number]["id"];
type Mode = "claro" | "noturno";

export default function LandingAppShowcase() {
  const [screenId, setScreenId] = useState<ScreenId>("balanco");
  const [mode, setMode] = useState<Mode>("claro");
  const screen = SCREENS.find((item) => item.id === screenId) ?? SCREENS[0];

  return (
    <div className="mx-auto mt-12 max-w-5xl">
      {/* Abinha Normal e Noturno */}
      <div className="flex justify-center">
        <div
          role="group"
          aria-label="Modo de visualização do aplicativo"
          className="inline-flex rounded-full border p-1.5 shadow-[0_18px_40px_-24px_rgba(27,29,33,0.55)]"
          style={{ background: "var(--bg)", borderColor: "var(--border)" }}
        >
          {(
            [
              { id: "claro", label: "Normal", icon: IconSun },
              { id: "noturno", label: "Noturno", icon: IconMoon },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(id)}
                className={`font-display inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-extrabold transition sm:px-6 ${
                  active
                    ? "bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] text-white shadow-[0_14px_30px_-14px_rgba(255,122,26,0.9)]"
                    : "hover:opacity-80"
                }`}
                style={active ? undefined : { color: "var(--dim)" }}
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Seleção da tela */}
      <div
        role="group"
        aria-label="Escolher a tela do aplicativo"
        className="mt-6 flex gap-2 overflow-x-auto px-1 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {SCREENS.map((item) => {
          const active = item.id === screenId;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setScreenId(item.id)}
              className={`font-display min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-bold transition ${
                active ? "border-transparent bg-[#0d9488] text-white shadow-[0_14px_30px_-16px_rgba(13,148,136,0.9)]" : "hover:opacity-80"
              }`}
              style={active ? undefined : { background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1fr_auto_1fr] lg:gap-12">
        <div className="order-2 text-center lg:order-1 lg:text-right">
          <h3 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{screen.title}</h3>
          {"premium" in screen && screen.premium ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#fff1e6] px-3 py-1 text-xs font-extrabold text-[#c24e02]">
              <IconCrown size={14} aria-hidden="true" /> {screen.premium}
            </p>
          ) : null}
          <p className="mx-auto mt-3 max-w-sm leading-relaxed lg:ml-auto lg:mr-0" style={{ color: "var(--dim)" }}>
            {screen.caption}
          </p>
          <p className="mt-4 text-xs font-semibold" style={{ color: "var(--dim)" }}>
            Print real do aplicativo, conta de teste, modo {mode === "claro" ? "normal" : "noturno"}.
          </p>
        </div>

        <figure className="order-1 mx-auto w-full max-w-[280px] sm:max-w-[300px] lg:order-2">
          <div className="overflow-hidden rounded-[1.9rem] bg-gradient-to-br from-[#ff7a1a]/80 via-white/20 to-[#2dd4bf]/80 p-[2px] shadow-[0_30px_60px_-22px_rgba(232,93,4,0.45),0_18px_40px_-24px_rgba(13,148,136,0.55)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={`${screen.id}-${mode}`}
              src={`/landing/prints/${screen.id}-${mode}.svg`}
              alt={`${screen.alt}, no modo ${mode === "claro" ? "normal" : "noturno"}`}
              width={640}
              height={1279}
              loading="lazy"
              className="block aspect-[640/1279] h-auto w-full rounded-[1.6rem] object-cover"
            />
          </div>
        </figure>

        <div className="order-3 hidden lg:block" aria-hidden="true">
          <p className="font-display text-lg font-extrabold leading-snug">
            O mesmo aplicativo,
            <span className="block bg-gradient-to-r from-[#ff7a1a] to-[#0d9488] bg-clip-text text-transparent">
              de dia e de noite.
            </span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
            Toque em Noturno e veja a mesma tela como ela fica no escuro, sem mudar nada do conteúdo.
          </p>
        </div>
      </div>
    </div>
  );
}
