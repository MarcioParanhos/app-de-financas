"use client";

import { useMemo, useState } from "react";
import { IconArrowRight, IconShoppingBag } from "@tabler/icons-react";
import { simulatePurchase } from "@/lib/purchase-simulator";

const APP_URL = "https://app.myfinzy.com.br";
const money = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v % 1 === 0 ? 0 : 2 });
const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
};

export default function LandingPurchaseDemo() {
  const [value, setValue] = useState(1800);
  const [count, setCount] = useState(10);
  const [leftover, setLeftover] = useState(900);
  const startMonth = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }, []);
  const result = useMemo(
    () =>
      simulatePurchase(
        { incomes: [], expenses: [], cards: [], investments: [] },
        { startMonth, value, count, delayMonths: 0, manualLeftover: leftover },
      ),
    [startMonth, value, count, leftover],
  );
  const months = result.months.slice(0, 10);
  const max = Math.max(leftover, ...months.map((m) => Math.abs(m.leftover)), 1);
  const verdict =
    result.verdict === "good"
      ? { title: "Pode comprar tranquilo.", color: "#2dd4bf", bg: "rgba(13,148,136,.16)" }
      : result.verdict === "tight"
        ? { title: "Pode, mas vai apertar.", color: "#ffb27a", bg: "rgba(255,122,26,.16)" }
        : { title: "Não cabe assim.", color: "#fda4af", bg: "rgba(225,29,72,.16)" };

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#171a20]/95 p-5 shadow-[0_35px_75px_-35px_rgba(0,0,0,.9)] sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#ff7a1a]/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#2dd4bf]/20 blur-3xl" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff7a1a] to-[#e85d04] text-white">
            <IconShoppingBag size={23} />
          </span>
          <div className="min-w-0">
            <p className="font-display whitespace-nowrap text-[clamp(15px,4.6vw,18px)] font-extrabold leading-tight text-[#f4f1ea]">Teste agora, sem cadastro</p>
            <p className="text-sm text-[#9aa0ab]">Nada do que você digitar sai do seu aparelho.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-[#c9cdd6]">Valor da compra</span>
            <span className="mt-2 flex items-center rounded-2xl border border-white/10 bg-black/30 px-4 focus-within:border-[#2dd4bf]/60">
              <span className="text-sm font-bold text-[#9aa0ab]">R$</span>
              <input
                type="number" min={0} max={100000} step={50} value={value}
                onChange={(e) => setValue(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-w-0 border-0 bg-transparent px-2 py-3.5 shadow-none outline-none ring-0 font-display text-lg font-extrabold text-white outline-none"
                aria-label="Valor da compra em reais"
              />
            </span>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-[#c9cdd6]">Quanto sobra por mês hoje</span>
            <span className="mt-2 flex items-center rounded-2xl border border-white/10 bg-black/30 px-4 focus-within:border-[#2dd4bf]/60">
              <span className="text-sm font-bold text-[#9aa0ab]">R$</span>
              <input
                type="number" min={0} max={100000} step={50} value={leftover}
                onChange={(e) => setLeftover(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-w-0 border-0 bg-transparent px-2 py-3.5 shadow-none outline-none ring-0 font-display text-lg font-extrabold text-white outline-none"
                aria-label="Quanto sobra por mês hoje em reais"
              />
            </span>
          </label>
        </div>

        <input
          type="range" min={100} max={8000} step={50} value={Math.min(8000, Math.max(100, value))}
          onChange={(e) => setValue(Number(e.target.value))}
          className="mt-5 w-full accent-[#ff7a1a]"
          aria-label="Ajustar valor da compra"
        />

        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Número de parcelas">
          {[1, 3, 6, 10, 12].map((n) => (
            <button
              key={n} type="button" onClick={() => setCount(n)} aria-pressed={count === n}
              className={`min-h-[42px] whitespace-nowrap rounded-full px-3 text-[13px] font-extrabold transition sm:px-4 sm:text-sm ${count === n ? "bg-[#14b8a6] text-white" : "bg-white/8 text-[#c9cdd6] hover:bg-white/15"}`}
              style={count === n ? undefined : { background: "rgba(255,255,255,.08)" }}
            >
              {n === 1 ? "À vista" : `${n}x`}
            </button>
          ))}
          <span className="w-full text-right text-sm font-semibold text-[#9aa0ab] sm:ml-auto sm:w-auto">
            {count === 1 ? money(value) : `${money(result.parcelValue)} por mês`}
          </span>
        </div>

        <div className="mt-6 rounded-3xl p-5" style={{ background: verdict.bg }} aria-live="polite">
          <p className="font-display whitespace-nowrap text-[clamp(19px,5.6vw,24px)] font-extrabold leading-tight" style={{ color: verdict.color }}>{verdict.title}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#e7e4dc]">
            {result.verdict === "bad"
              ? `A parcela passa da sua sobra e faltariam ${money(Math.abs(result.tightest.leftover))} por mês. Tente mais parcelas ou um valor menor.`
              : `Depois da parcela, ainda sobram ${money(result.tightest.leftover)} por mês nessa estimativa rápida.`}
          </p>
        </div>

        <div className="mt-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#9aa0ab]">Quanto sobra em cada mês</p>
          <div className="mt-3 flex h-28 items-end gap-1.5 sm:gap-2" aria-hidden="true">
            {months.map((m, i) => (
              <div key={m.month} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
                <span className={`text-[10px] font-bold leading-none sm:text-[11px] ${m.leftover < 0 ? "text-[#fda4af]" : "text-[#9aa0ab]"}`}>
                  {Math.round(m.leftover).toLocaleString("pt-BR")}
                </span>
                <div
                  className="w-full rounded-t-lg transition-all duration-500"
                  style={{
                    height: `${Math.max(8, (Math.abs(m.leftover) / max) * 72)}px`,
                    background: m.leftover < 0 ? "#e11d48" : i === 0 ? "#ff7a1a" : "#14b8a6",
                  }}
                />
                <span className="text-[10px] font-semibold capitalize leading-none text-[#9aa0ab] sm:text-[11px]">{monthLabel(m.month)}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#9aa0ab]">
          Estimativa rápida com um número só. Com conta, o MyFinzy cruza suas receitas, contas, faturas e parcelas reais, mostra qual mês aperta e se vale esperar uma parcela terminar.
        </p>
        <a
          href={APP_URL}
          className="lp-btn font-display mt-5 inline-flex min-h-[50px] max-w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-4 py-3.5 text-[clamp(14px,4.1vw,16px)] font-extrabold text-white shadow-[0_18px_36px_-14px_rgba(255,122,26,.85)] transition hover:-translate-y-0.5 sm:px-6"
        >
          Simular com dados reais <IconArrowRight size={18} className="shrink-0" />
        </a>
        <p className="mt-3 whitespace-nowrap text-[13px] font-semibold text-[#5eead4] sm:text-sm">7 dias de Premium grátis, sem cartão.</p>
      </div>
    </div>
  );
}
