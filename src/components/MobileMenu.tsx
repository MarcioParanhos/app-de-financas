"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconArrowUpRight, IconX } from "@tabler/icons-react";

export type MobileMenuLink = {
  label: string;
  href: string;
  current?: boolean;
};

// Menu das páginas públicas (landing e planos), só no mobile e tablet: no
// desktop os links continuam na navbar, como já eram.
//
// Proposta: em vez do painel genérico abaixo da navbar, o menu toma a tela
// inteira nascendo do botão hambúrguer (círculo que expande a partir do
// canto), com aurora laranja e teal da marca, grade sutil e a linha de
// gráfico subindo ao fundo, a mesma ideia do M da logo. Os itens são
// grandes, numerados e entram em cascata. Fecha ao tocar num link, fora
// dos itens ou na tecla Escape, com a animação reversa.
//
// O painel é renderizado em portal no body, fora da navbar: a navbar tem
// backdrop-filter, e isso faz dela o bloco de referência de qualquer filho
// fixed, prendendo o painel na altura da navbar (foi o que quebrou no
// celular real: só uma faixa no topo, sem itens). No body, fixed inset-0
// cobre a tela inteira de verdade.
//
// Rolagem lateral: as auroras decorativas nascem fora das bordas (direita
// e esquerda) para o brilho entrar na tela. Sem corte, elas criam área
// rolável para o lado, porque painel com overflow-y auto ganha overflow-x
// auto também, e o gesto do dedo arrastava o menu cortando os itens.
// Por isso toda a decoração vive dentro de uma camada absolute inset-0
// com overflow-hidden, o painel tem overflow-x-hidden e touch-pan-y, e
// html e body ficam travados enquanto o menu está aberto.
//
// Fechamento sem piscar: a trava de rolagem depende só de `open`, nunca
// de `closing`. Antes o efeito dependia dos dois, então ao começar a
// fechar ele destravava e travava de novo (a barra de rolagem aparecia
// e sumia: primeira piscada) e ao desmontar destravava outra vez
// (segunda piscada). Agora a trava é aplicada uma vez ao abrir e
// restaurada uma vez, só depois que o menu já saiu da tela. O `close`
// é estável (guarda em ref, sem depender de estado) para o efeito não
// rodar de novo a cada troca de estado. Os atrasos da cascata de
// entrada vão numa variável CSS, para a animação de saída começar na
// hora, sem herdar o atraso da entrada e sumir com os itens de uma vez.
export default function MobileMenu({ links }: { links: MobileMenuLink[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    timer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closingRef.current = false;
    }, 320);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        if (timer.current) clearTimeout(timer.current);
        closingRef.current = false;
        setOpen(false);
        setClosing(false);
      }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open, close]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="lg:hidden">
      <style>{`
        .mm-overlay{clip-path:circle(0% at calc(100% - 46px) 46px);animation:mm-open .55s cubic-bezier(.22,1,.36,1) forwards}
        .mm-overlay.mm-closing{animation:mm-close .32s cubic-bezier(.55,0,.55,.2) both}
        @keyframes mm-open{to{clip-path:circle(150% at calc(100% - 46px) 46px)}}
        @keyframes mm-close{from{clip-path:circle(150% at calc(100% - 46px) 46px)}to{clip-path:circle(0% at calc(100% - 46px) 46px)}}
        .mm-item{opacity:0;animation:mm-item .55s cubic-bezier(.22,1,.36,1) forwards;animation-delay:var(--mm-delay,0s)}
        .mm-closing .mm-item{animation:mm-item-out .2s ease both;animation-delay:0s}
        @keyframes mm-item{from{opacity:0;transform:translateY(26px);filter:blur(6px)}to{opacity:1;transform:translateY(0);filter:blur(0)}}
        @keyframes mm-item-out{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(12px)}}
        .mm-fade{opacity:0;animation:mm-item .6s cubic-bezier(.22,1,.36,1) forwards;animation-delay:var(--mm-delay,0s)}
        .mm-closing .mm-fade{animation:mm-item-out .2s ease both;animation-delay:0s}
        .mm-aurora{animation:mm-drift 9s ease-in-out infinite alternate}
        .mm-aurora-late{animation:mm-drift 11s ease-in-out -4s infinite alternate-reverse}
        @keyframes mm-drift{from{transform:translate(0,0) scale(1)}to{transform:translate(-36px,28px) scale(1.15)}}
        .mm-chart path{stroke-dasharray:900;stroke-dashoffset:900;animation:mm-draw 1.4s .25s cubic-bezier(.22,1,.36,1) forwards}
        .mm-chart circle{opacity:0;animation:mm-dot .4s forwards}
        @keyframes mm-draw{to{stroke-dashoffset:0}}
        @keyframes mm-dot{to{opacity:1}}
        .mm-bar{transform-origin:bottom;animation:mm-bar .7s cubic-bezier(.22,1,.36,1) both}
        @keyframes mm-bar{from{transform:scaleY(0)}to{transform:scaleY(1)}}
        .mm-close-btn{animation:mm-spin-in .5s .15s cubic-bezier(.22,1,.36,1) both}
        @keyframes mm-spin-in{from{opacity:0;transform:rotate(-90deg) scale(.6)}to{opacity:1;transform:rotate(0) scale(1)}}
        .mm-link .mm-arrow{transition:transform .3s cubic-bezier(.22,1,.36,1),background .3s,color .3s,border-color .3s}
        .mm-link:active .mm-arrow,.mm-link:hover .mm-arrow{transform:translate(3px,-3px) rotate(0deg);background:linear-gradient(135deg,#ff7a1a,#e85d04);border-color:transparent;color:#fff}
        .mm-link .mm-label{transition:transform .3s cubic-bezier(.22,1,.36,1)}
        .mm-link:active .mm-label,.mm-link:hover .mm-label{transform:translateX(6px)}
        @media (prefers-reduced-motion:reduce){
          .mm-overlay,.mm-overlay.mm-closing{animation:none;clip-path:none}
          .mm-item,.mm-fade,.mm-aurora,.mm-aurora-late,.mm-bar,.mm-close-btn{animation:none;opacity:1}
          .mm-chart path{animation:none;stroke-dashoffset:0}
          .mm-chart circle{animation:none;opacity:1}
        }
      `}</style>

      {/* Botão hambúrguer: duas linhas desenhadas, a de baixo mais curta */}
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        title={open ? "Fechar menu" : "Abrir menu"}
        className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
      >
        <span className="flex flex-col items-end gap-[5px]" aria-hidden="true">
          <span className="block h-[2.5px] w-5 rounded-full bg-current transition-all duration-300 group-hover:w-4" />
          <span className="block h-[2.5px] w-3.5 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#2dd4bf] transition-all duration-300 group-hover:w-5" />
        </span>
      </button>

      {open &&
        mounted &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          onClick={close}
          className={`mm-overlay fixed inset-0 z-[90] flex h-[100dvh] w-full max-w-full touch-pan-y flex-col overflow-x-hidden overflow-y-auto overscroll-contain text-left ${
            closing ? "mm-closing" : ""
          }`}
          style={{
            background:
              "linear-gradient(165deg, #1b1e26 0%, #101215 55%, #0c1414 100%)",
            paddingTop: "env(safe-area-inset-top)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
        >
          {/* Decoração cortada nas bordas da tela: nada vaza para os
              lados, então não existe rolagem horizontal no menu */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
          {/* Aurora da marca e grade */}
          <div className="mm-aurora absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#ff7a1a]/35 blur-3xl" />
          <div className="mm-aurora-late absolute -left-28 bottom-[8%] h-80 w-80 rounded-full bg-[#2dd4bf]/25 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.13]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(244,241,234,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(244,241,234,0.5) 1px, transparent 1px)",
              backgroundSize: "52px 52px",
              maskImage:
                "radial-gradient(ellipse 95% 75% at 50% 40%, black, transparent)",
              WebkitMaskImage:
                "radial-gradient(ellipse 95% 75% at 50% 40%, black, transparent)",
            }}
          />
          {/* Linha de gráfico subindo, a ideia do M da logo */}
          <svg
            aria-hidden="true"
            className="mm-chart pointer-events-none absolute bottom-0 left-0 h-56 w-full"
            viewBox="0 0 400 220"
            preserveAspectRatio="none"
            fill="none"
          >
            <defs>
              <linearGradient id="mm-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#ff7a1a" stopOpacity="0.15" />
                <stop offset="55%" stopColor="#ff7a1a" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            <path
              d="M-10 205 L70 160 L130 182 L205 105 L265 132 L340 48 L415 18"
              stroke="url(#mm-line)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="205" cy="105" r="5" fill="#ff7a1a" style={{ animationDelay: "0.95s" }} />
            <circle cx="340" cy="48" r="5" fill="#2dd4bf" style={{ animationDelay: "1.35s" }} />
          </svg>
          </div>

          {/* Topo do menu: marca e fechar */}
          <div
            className="relative flex w-full min-w-0 items-center justify-between px-6 pt-5"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff7a1a] to-[#e85d04] shadow-[0_12px_28px_-10px_rgba(255,122,26,0.9)]"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
                  <path
                    d="M4 18V7l4 5 4-6 4 6 4-5v11"
                    stroke="#fff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#2dd4bf]" />
              </span>
              <span className="font-display text-lg font-extrabold text-[#f4f1ea]">
                MyFinzy
              </span>
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Fechar menu"
              title="Fechar menu"
              className="mm-close-btn flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <IconX size={22} stroke={2.2} aria-hidden="true" />
            </button>
          </div>

          {/* Itens grandes e numerados, em cascata */}
          <nav
            aria-label="Menu"
            className="relative flex w-full min-w-0 flex-1 flex-col justify-center px-6 py-6"
            onClick={(event) => event.stopPropagation()}
          >
            <p
              className="mm-fade mb-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.32em] text-[#5eead4]"
              style={{ "--mm-delay": "0.1s" } as React.CSSProperties}
            >
              Menu
              <span
                aria-hidden="true"
                className="h-px flex-1 bg-gradient-to-r from-[#2dd4bf]/60 via-white/15 to-transparent"
              />
            </p>
            <ul className="flex flex-col">
              {links.map((link, index) => (
                <li
                  key={link.href + link.label}
                  className="mm-item border-b border-white/[0.07] last:border-b-0"
                  style={{ "--mm-delay": `${0.16 + index * 0.055}s` } as React.CSSProperties}
                >
                  <a
                    href={link.href}
                    aria-current={link.current ? "page" : undefined}
                    onClick={() => {
                      if (timer.current) clearTimeout(timer.current);
                      closingRef.current = false;
                      setOpen(false);
                      setClosing(false);
                    }}
                    className="mm-link group flex w-full min-w-0 items-center gap-4 py-3"
                  >
                    <span
                      aria-hidden="true"
                      className={`font-display w-8 shrink-0 text-sm font-extrabold tabular-nums ${
                        link.current ? "text-[#2dd4bf]" : "text-[#ff7a1a]/90"
                      }`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`mm-label font-display min-w-0 flex-1 whitespace-nowrap text-[clamp(1.15rem,5.7vw,2.15rem)] font-extrabold leading-tight ${
                        link.current
                          ? "bg-gradient-to-r from-[#ff7a1a] via-[#ffb27a] to-[#2dd4bf] bg-clip-text text-transparent"
                          : "text-[#f4f1ea]"
                      }`}
                    >
                      {link.label}
                    </span>
                    {link.current && (
                      <span className="shrink-0 rounded-full border border-[#2dd4bf]/50 bg-[#0c2b28]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5eead4]">
                        Você está aqui
                      </span>
                    )}
                    <span
                      aria-hidden="true"
                      className="mm-arrow flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#c9cdd6]"
                    >
                      <IconArrowUpRight size={18} stroke={2.2} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Assinatura da marca */}
          <div
            className="mm-fade relative flex w-full min-w-0 items-end justify-between gap-4 px-6 pb-7"
            style={{ "--mm-delay": `${0.22 + links.length * 0.055}s` } as React.CSSProperties}
            onClick={(event) => event.stopPropagation()}
          >
            <div>
              <p className="font-display text-base font-bold text-[#f4f1ea]">
                Suas finanças do mês,
              </p>
              <p className="font-display bg-gradient-to-r from-[#ff7a1a] to-[#2dd4bf] bg-clip-text text-base font-bold text-transparent">
                sem complicação.
              </p>
              <p className="mt-2 text-xs font-medium text-[#8b909c]">
                myfinzy.com.br
              </p>
            </div>
            <div aria-hidden="true" className="flex items-end gap-1.5 pb-1">
              {[
                { h: 14, c: "#ff7a1a", d: "0.5s" },
                { h: 22, c: "#ff8a3d", d: "0.58s" },
                { h: 18, c: "#ffb27a", d: "0.66s" },
                { h: 30, c: "#5eead4", d: "0.74s" },
                { h: 40, c: "#2dd4bf", d: "0.82s" },
              ].map((bar, index) => (
                <span
                  key={index}
                  className="mm-bar w-2 rounded-full"
                  style={{
                    height: bar.h,
                    background: bar.c,
                    animationDelay: bar.d,
                  }}
                />
              ))}
            </div>
          </div>
        </div>,
        document.body
        )}
    </div>
  );
}
