"use client";
import { useMemo, useRef, useState } from "react";
import { IconAlertTriangle, IconBulb, IconCalendarClock, IconCheck, IconCreditCard, IconEye, IconEyeOff, IconShoppingBag, IconX } from "@tabler/icons-react";
import { addMonthsKey, simulatePurchase, type SimulatorData } from "@/lib/purchase-simulator";
import ModalError from "@/components/ModalError";
import { parseMoneyInput } from "@/lib/money-input";
import { fmtMoney, isDiscreetHidden } from "@/lib/discreet";
import { EmotionChips } from "@/components/Emotion";
import type { EmotionKey } from "@/lib/emotion";

type Any = any;

const fmt = fmtMoney;
const monthName = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "long" });
};
const monthShort = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  const label = new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  return mo === 1 ? `${label}/${String(y).slice(2)}` : label;
};
const parseValue = (v: string) => parseMoneyInput(v) ?? 0;

export default function PurchaseSimulator({
  data,
  startMonth,
  initialCardId,
  discreet,
  onToggleDiscreet,
  onClose,
  onAddInstallment,
}: {
  data: Any;
  startMonth: string;
  initialCardId?: string;
  discreet: boolean;
  onToggleDiscreet: () => void;
  onClose: () => void;
  onAddInstallment: (payload: { cardId: string; name: string; total: number; count: number; startMonth: string; emotion: EmotionKey | null }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [valueText, setValueText] = useState("1800");
  const [count, setCount] = useState(10);
  const [cardId, setCardId] = useState(initialCardId || "");
  const [delay, setDelay] = useState(0);
  const [manualText, setManualText] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  // Marcação opcional de como a compra aconteceu, só na confirmação:
  // simular continua sem atrito e salvar sem marcar é normal.
  const [emotion, setEmotion] = useState<EmotionKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const cardSelectRef = useRef<HTMLSelectElement | null>(null);

  const value = parseValue(valueText);
  const simData: SimulatorData = useMemo(
    () => ({
      incomes: data?.incomes || [],
      expenses: data?.expenses || [],
      cards: data?.cards || [],
      investments: data?.investments || [],
    }),
    [data]
  );
  const manualLeftover = manualText.trim() === "" ? null : parseValue(manualText);
  const result = useMemo(
    () => simulatePurchase(simData, { startMonth, value, count, delayMonths: delay, manualLeftover }),
    [simData, startMonth, value, count, delay, manualLeftover]
  );
  const card = (data?.cards || []).find((c: Any) => c.id === cardId);
  const firstParcelMonth = addMonthsKey(startMonth, delay);
  const chartMonths = result.months.slice(0, 12);
  const maxAbs = Math.max(1, ...chartMonths.map((m) => Math.abs(m.leftover)));
  const wait = result.waitSuggestion;
  const showWait = !!wait && delay < wait.delayMonths && result.verdict !== "good";
  const showMoreParcels = result.verdict !== "good" && count < 12;

  const verdictStyle =
    result.verdict === "good"
      ? "bg-[var(--teal-soft)] text-[var(--teal)]"
      : result.verdict === "tight"
        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
        : "bg-red-500/10 text-[var(--danger)]";
  const verdictTitle =
    value <= 0
      ? "Informe o valor da compra."
      : result.verdict === "good"
        ? "Pode comprar tranquilo."
        : result.verdict === "tight"
          ? `Pode, mas ${monthName(result.tightest.month)} vai apertar.`
          : "Não cabe assim.";
  const verdictText =
    value <= 0
      ? "A simulação aparece aqui na hora, com os seus dados."
      : count === 1
        ? `À vista de ${fmt(value)} em ${monthName(firstParcelMonth)}. O mês mais apertado é ${monthName(result.tightest.month)}, com ${result.tightest.leftover < 0 ? `falta de ${fmt(Math.abs(result.tightest.leftover))}` : `sobra de ${fmt(result.tightest.leftover)}`}.`
        : `Parcela de ${fmt(result.parcelValue)} por mês, começando em ${monthName(firstParcelMonth)}. O mês mais apertado é ${monthName(result.tightest.month)}, com ${result.tightest.leftover < 0 ? `falta de ${fmt(Math.abs(result.tightest.leftover))}` : `sobra de ${fmt(result.tightest.leftover)}`}.`;

  const askAdd = () => {
    setError("");
    if (value <= 0) { setError("Informe o valor da compra antes de adicionar."); return; }
    if (!cardId) {
      setError("Escolha o cartão da compra para adicionar a parcela.");
      cardSelectRef.current?.focus();
      cardSelectRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setConfirming(true);
  };
  const confirmAdd = async () => {
    if (busy || saved) return;
    setBusy(true); setError("");
    try {
      await onAddInstallment({
        cardId,
        name: name.trim() || "Compra simulada",
        total: Math.round(value * 100) / 100,
        count,
        startMonth: firstParcelMonth,
        emotion,
      });
      setSaved(true);
      setConfirming(false);
    } catch (e: Any) {
      setError(e?.message || "Não consegui adicionar a parcela. Tente de novo.");
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-x-hidden overflow-y-auto bg-black/55 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Posso comprar isso?"
        className="max-h-[92dvh] w-full min-w-0 max-w-lg overflow-x-hidden overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 pt-5 shadow-2xl lg:max-w-2xl lg:rounded-[28px] lg:px-8 lg:pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 flex items-center justify-between gap-3">
          <h2 className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap text-[15px] font-bold font-display min-[400px]:text-[17px] sm:text-lg">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-[var(--on-accent)]"><IconShoppingBag size={19} /></span>
            Posso comprar isso?
          </h2>
          <span className="flex shrink-0 gap-1.5">
            <button aria-pressed={discreet} aria-label={discreet ? "Modo discreto ligado, mostrar valores" : "Modo discreto desligado, ocultar valores"} title={discreet ? "Mostrar valores" : "Ocultar valores"} className={`grid h-10 w-10 place-items-center rounded-full ${discreet ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--surface-2)] text-[var(--dim)]"}`} onClick={onToggleDiscreet}>
              {discreet ? <IconEyeOff size={19} /> : <IconEye size={19} />}
            </button>
            <button aria-label="Fechar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]" onClick={onClose}>
              <IconX size={19} />
            </button>
          </span>
        </div>
        <p className="mb-4 text-sm leading-snug text-[var(--dim)]">
          Simule antes de parcelar e veja o mês que aperta, usando suas receitas e contas recorrentes e as parcelas já cadastradas.
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
            <div>
              <label>O que você quer comprar (opcional)</label>
              <input placeholder="Celular, geladeira, viagem…" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label>Valor total (R$)</label>
              <input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.800,00" value={valueText} onChange={(e) => { setError(""); setValueText(e.target.value); }} />
            </div>
          </div>
          <input
            type="range"
            aria-label="Ajustar valor da compra"
            aria-valuetext={discreet ? "Valor oculto no modo discreto" : undefined}
            min={100}
            max={10000}
            step={50}
            value={Math.min(10000, Math.max(100, value || 100))}
            onChange={(e) => setValueText(e.target.value)}
            className="w-full accent-[var(--accent)]"
          />
          <div>
            <label>Parcelas</label>
            <div className="flex flex-wrap items-center gap-1.5">
              {[1, 3, 6, 10, 12].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={count === n}
                  onClick={() => setCount(n)}
                  className={`min-h-[40px] min-w-[52px] rounded-full px-3 text-sm font-bold font-display ${count === n ? "bg-[var(--teal)] text-white" : "bg-[var(--surface-2)] text-[var(--text)]"}`}
                >
                  {n === 1 ? "À vista" : `${n}x`}
                </button>
              ))}
              <span className="flex items-center gap-1.5 text-sm text-[var(--dim)]">
                outra:
                <input
                  type="number"
                  aria-label="Outro número de parcelas"
                  min={1}
                  max={60}
                  value={count}
                  onChange={(e) => setCount(Math.min(60, Math.max(1, Math.round(Number(e.target.value) || 1))))}
                  className="!w-20 !px-3 !py-2 text-center"
                />
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
            <div>
              <label>Cartão (opcional)</label>
              <select ref={cardSelectRef} value={cardId} onChange={(e) => setCardId(e.target.value)}>
                <option value="">Sem cartão por enquanto</option>
                {(data?.cards || []).map((c: Any) => (
                  <option key={c.id} value={c.id}>{c.name}{c.bank ? ` · ${c.bank}` : ""}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Quando começa</label>
              <select value={delay} onChange={(e) => setDelay(Number(e.target.value))}>
                <option value={0}>Agora, na próxima fatura</option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>Esperar {n} {n === 1 ? "mês" : "meses"}, começa em {monthName(addMonthsKey(startMonth, n))}</option>
                ))}
              </select>
            </div>
          </div>

          {!result.hasRecurringIncome && (
            <div className="rounded-2xl bg-[var(--accent-soft)] px-4 py-3.5">
              <p className="flex items-start gap-2 text-sm font-semibold leading-snug text-[var(--accent)]">
                <IconAlertTriangle size={17} className="mt-0.5 shrink-0" />
                Você ainda não tem receita recorrente cadastrada, então a projeção completa fica sem base.
              </p>
              <div className="mt-3">
                <label>Quanto sobra por mês hoje, depois das contas? (R$)</label>
                <input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 500,00" value={manualText} onChange={(e) => setManualText(e.target.value)} />
              </div>
            </div>
          )}

          <div role="status" className={`rounded-2xl px-4 py-3.5 ${verdictStyle}`}>
            <p className="text-[17px] font-extrabold leading-tight font-display">{verdictTitle}</p>
            <p className="mt-1 text-sm leading-snug">{verdictText}</p>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Quanto sobra em cada mês</p>
            <div className="grid items-end gap-1.5" style={{ gridTemplateColumns: `repeat(${chartMonths.length}, minmax(0, 1fr))` }}>
              {chartMonths.map((m) => {
                const tight = m.month === result.tightest.month;
                const h = Math.max(6, Math.round((Math.abs(m.leftover) / maxAbs) * 72));
                return (
                  <div key={m.month} className="flex min-w-0 flex-col items-center justify-end gap-1" title={`${monthName(m.month)}: sobra ${fmt(m.leftover)}${m.parcel ? `, com parcela de ${fmt(m.parcel)}` : ""}`}>
                    <span className={`whitespace-nowrap text-[10px] font-bold ${tight ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>
                      {isDiscreetHidden() ? "••••" : <>{m.leftover < 0 ? "-" : ""}{Math.abs(m.leftover) >= 1000 ? `${(Math.abs(m.leftover) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : Math.round(Math.abs(m.leftover)).toLocaleString("pt-BR")}</>}
                    </span>
                    <div
                      className={`w-full rounded-t-lg ${m.leftover < 0 ? "bg-[#dc2626]" : tight && result.verdict !== "good" ? "bg-[var(--accent)]" : "bg-[var(--teal)]"} ${m.parcel ? "" : "opacity-35"}`}
                      style={{ height: h }}
                    />
                    <span className={`whitespace-nowrap text-[10.5px] font-semibold ${tight ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>{monthShort(m.month)}</span>
                  </div>
                );
              })}
            </div>
            {result.months.length > chartMonths.length && (
              <p className="mt-1.5 text-xs text-[var(--dim)]">Gráfico dos primeiros {chartMonths.length} meses. O veredito considera {result.months.length} meses.</p>
            )}
          </div>

          {(showWait || showMoreParcels) && (
            <div className="space-y-2">
              {showWait && wait && (
                <button
                  type="button"
                  onClick={() => setDelay(wait.delayMonths)}
                  className="flex w-full items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-left text-sm leading-snug"
                >
                  <IconCalendarClock size={18} className="mt-0.5 shrink-0 text-[var(--teal)]" />
                  <span>
                    <strong>Esperar até {monthName(wait.freeMonth)} ajuda:</strong> a parcela de {wait.installmentName} termina e libera {fmt(wait.freedAmount)} por mês. Toque para simular esperando.
                  </span>
                </button>
              )}
              {showMoreParcels && (
                <button
                  type="button"
                  onClick={() => setCount(12)}
                  className="flex w-full items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-left text-sm leading-snug"
                >
                  <IconBulb size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                  <span>
                    <strong>Em 12x a parcela cai para {fmt(value / 12)}.</strong> Toque para ver se o aperto some.
                  </span>
                </button>
              )}
            </div>
          )}

          <p className="text-xs leading-snug text-[var(--dim)]">
            Estimativa com o que está cadastrado hoje: receitas e contas recorrentes, faturas e parcelas atuais{result.usedManualLeftover ? " e a sobra mensal que você informou" : ""}. Compras novas fora daqui e renda que muda alteram o resultado.
          </p>

          <ModalError message={error} />
          {saved && (
            <p role="status" className="flex items-center gap-2 rounded-xl bg-[var(--teal-soft)] px-3 py-2.5 text-sm font-semibold text-[var(--teal)]">
              <IconCheck size={17} className="shrink-0" /> Parcela adicionada ao cartão {card?.name}. Ela já entra nas próximas faturas.
            </p>
          )}

          {confirming ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3.5">
              <p className="text-sm leading-snug">
                Adicionar <strong>{name.trim() || "Compra simulada"}</strong> de <strong>{fmt(value)}</strong>
                {count === 1 ? " à vista" : ` em ${count}x de ${fmt(result.parcelValue)}`} no cartão <strong>{card?.name}</strong>, primeira parcela em <strong>{monthName(firstParcelMonth)}</strong>?
              </p>
              <div className="mt-3.5">
                <EmotionChips value={emotion} onChange={setEmotion} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="min-h-[46px] whitespace-nowrap rounded-xl bg-[var(--surface)] px-2 py-2.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-60 font-display">Voltar</button>
                <button type="button" disabled={busy} onClick={confirmAdd} className="min-h-[46px] whitespace-nowrap rounded-xl bg-[var(--accent)] px-2 py-2.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-60 font-display">
                  {busy ? "Adicionando…" : "Confirmar compra"}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-[1fr_2fr] gap-2.5">
              <button type="button" onClick={onClose} className="min-h-[48px] whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-sm font-semibold text-[var(--dim)] font-display">Fechar</button>
              <button
                type="button"
                disabled={saved}
                onClick={askAdd}
                className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-2 py-2.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-60 font-display"
              >
                <IconCreditCard size={17} className="shrink-0" />
                {saved ? "Parcela adicionada" : count === 1 ? "Comprei, adicionar ao cartão" : "Comprei, adicionar parcela"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
