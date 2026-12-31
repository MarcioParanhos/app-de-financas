"use client";
import {
  IconArrowRight,
  IconBasket,
  IconBolt,
  IconCalendarCheck,
  IconChevronLeft,
  IconGift,
  IconHeart,
  IconHistory,
  IconInfoCircle,
  IconShieldLock,
  IconSparkles,
  IconWind,
} from "@tabler/icons-react";
import { EMOTIONS, EMOTION_MIN_MARKED, emotionLabel, type EmotionKey, type EmotionPatterns } from "@/lib/emotion";

// Gastos por emoção na tela, no espírito da referência que o Marcio
// achou linda: arco grande abraçando o número principal, card suave
// de leitura, barra de insight com marcador, sentimentos em círculos
// e histórico leve. Traduzido para a identidade do MyFinzy, laranja
// e verde azulado com tons suaves derivados, claro e escuro, sem
// importar paleta pronta e sem emoji, só ícone Tabler.

const EMOTION_ICONS: Record<EmotionKey, typeof IconBasket> = {
  necessidade: IconBasket,
  impulso: IconBolt,
  ansioso: IconWind,
  recompensa: IconGift,
  planejada: IconCalendarCheck,
};

const EMOTION_COLORS: Record<EmotionKey, string> = {
  necessidade: "var(--teal)",
  impulso: "var(--accent)",
  ansioso: "#d97706",
  recompensa: "#db2777",
  planejada: "#2563eb",
};

const soft = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, var(--surface))`;

export function EmotionChips({
  value,
  onChange,
  label = "Como foi essa compra? (opcional)",
}: {
  value: string | null | undefined;
  onChange: (next: EmotionKey | null) => void;
  label?: string;
}) {
  const selected = EMOTIONS.find((e) => e.key === value);
  return (
    <div>
      <label>{label}</label>
      <div className="grid grid-cols-5 gap-1" role="group" aria-label={label}>
        {EMOTIONS.map(({ key, label: chipLabel, phrase }) => {
          const Icon = EMOTION_ICONS[key];
          const active = value === key;
          const color = EMOTION_COLORS[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              aria-label={phrase}
              title={phrase}
              onClick={() => onChange(active ? null : key)}
              className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0.5 py-1.5"
            >
              <span
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full border transition-transform duration-150"
                style={{
                  color,
                  borderColor: active ? color : "var(--border)",
                  background: active ? soft(color, 20) : "var(--surface-2)",
                  boxShadow: active ? `inset 0 0 0 1.5px ${color}, 0 8px 18px -10px ${color}` : undefined,
                  transform: active ? "scale(1.08)" : undefined,
                }}
              >
                <Icon size={21} />
              </span>
              <span
                className={`whitespace-nowrap text-[9px] font-bold leading-none tracking-[-0.03em] min-[400px]:text-[11px] min-[400px]:tracking-tight ${
                  active ? "text-[var(--text)]" : "text-[var(--dim)]"
                }`}
              >
                {chipLabel}
              </span>
            </button>
          );
        })}
      </div>
      <p
        className="mt-1.5 rounded-full px-3 py-1.5 text-center text-[13px] font-semibold leading-snug"
        style={
          selected
            ? { color: EMOTION_COLORS[selected.key], background: soft(EMOTION_COLORS[selected.key], 13) }
            : { color: "var(--dim)" }
        }
      >
        {selected ? `${selected.phrase}. Tocar de novo desmarca.` : "Um toque marca. Sem marcar, salva normal."}
      </p>
    </div>
  );
}

// Etiqueta discreta e bonita na lista: círculo com ícone e nome, em
// linha própria para nunca truncar a categoria.
export function EmotionTag({ emotion }: { emotion: unknown }) {
  const label = emotionLabel(emotion);
  if (!label) return null;
  const key = emotion as EmotionKey;
  const Icon = EMOTION_ICONS[key];
  const color = EMOTION_COLORS[key];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full py-0.5 pl-0.5 pr-2 text-[11px] font-bold"
      style={{ color, background: soft(color, 13) }}
    >
      <span className="grid h-4 w-4 place-items-center rounded-full" style={{ background: soft(color, 26) }}>
        <Icon size={11} />
      </span>
      {label}
    </span>
  );
}

// Arco grande em degradê das cores do MyFinzy abraçando o número
// principal, como na referência. O preenchimento é a proporção do
// número, sem inventar leitura quando ainda está aprendendo.
function EmotionArc({ pct, big, caption, pill }: { pct: number; big: string; caption: string; pill: string }) {
  const r = 84;
  const length = Math.PI * r;
  const filled = (Math.max(0, Math.min(100, pct)) / 100) * length;
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <svg viewBox="0 0 200 112" className="w-full" role="img" aria-label={`${caption}: ${big}. ${pill}`}>
        <defs>
          <linearGradient id="mf-emotion-arc" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--teal)" />
            <stop offset="55%" stopColor="#d9a441" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
        <path d="M16 100 A84 84 0 0 1 184 100" fill="none" stroke="var(--surface-2)" strokeWidth="11" strokeLinecap="round" />
        <path
          d="M16 100 A84 84 0 0 1 184 100"
          fill="none"
          stroke="url(#mf-emotion-arc)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${length}`}
          className="mf-progress-fill"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--dim)]">{caption}</p>
        <p className="font-display text-[44px] font-extrabold leading-none tracking-tight">{big}</p>
        <p
          className="mt-2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-bold"
          style={{ color: "var(--teal)", background: "var(--teal-soft)" }}
        >
          <IconHeart size={13} className="shrink-0" />
          {pill}
        </p>
      </div>
    </div>
  );
}

const monthShort = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  const name = new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  return `${name}/${String(y).slice(2)}`;
};

export function EmotionPatternsScreen({
  patterns,
  monthLabel,
  fmt,
  onBack,
  onNavigate,
}: {
  patterns: EmotionPatterns;
  monthLabel: string;
  fmt: (v: number) => string;
  onBack: () => void;
  onNavigate: (tab: string) => void;
}) {
  const { current, learning } = patterns;
  const markedSlices = current.slices.filter((s) => s.count > 0);
  const totalVariableCount = current.markedCount + current.unmarkedCount;

  // Número principal do arco: compras conscientes, necessidade mais
  // planejada sobre o valor marcado. É o lado positivo da leitura e
  // não pune quem marca impulso com sinceridade. Aprendendo, o arco
  // mostra o caminho até a primeira leitura, sem percentual inventado.
  const arc = learning
    ? {
        pct: (current.markedCount / EMOTION_MIN_MARKED) * 100,
        big: `${current.markedCount}/${EMOTION_MIN_MARKED}`,
        caption: "gastos marcados",
        pill: current.markedCount === 0 ? "Comece marcando um gasto" : "Ainda aprendendo seu padrão",
      }
    : {
        pct: current.calmShare,
        big: `${current.calmShare}%`,
        caption: "compras conscientes",
        pill:
          current.calmShare >= 60
            ? "Mês bem pensado"
            : current.calmShare >= 40
              ? "Equilíbrio em construção"
              : "Impulso pedindo um respiro",
      };

  return (
    <section className="space-y-4 lg:space-y-6">
      <div className="flex items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar para o Balanço"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
        >
          <IconChevronLeft size={20} />
        </button>
        <div className="min-w-0">
          <h2 className="whitespace-nowrap text-lg font-extrabold leading-tight font-display">Como você gastou</h2>
          <p className="text-[13px] leading-snug text-[var(--dim)]">{monthLabel}, pelo que você marcou.</p>
        </div>
      </div>

      {/* Vitrine: arco com o número principal e cobertura explícita */}
      <div
        className="overflow-hidden rounded-[28px] border border-[var(--border)] p-5 sm:p-6 lg:p-9"
        style={{
          background:
            "radial-gradient(420px 220px at 8% -10%, color-mix(in srgb, var(--teal) 16%, transparent), transparent 62%), radial-gradient(420px 220px at 96% -6%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 62%), var(--surface)",
        }}
      >
        <p className="text-center text-[13px] font-semibold text-[var(--dim)]">
          {learning ? "Seu padrão está nascendo" : "Seu mês, pelo que você marcou"}
        </p>
        <div className="mt-2">
          <EmotionArc {...arc} />
        </div>
        {!learning && (
          <p className="mx-auto mt-3 max-w-md text-center text-[13px] leading-snug text-[var(--dim)]">
            Necessidade e compra planejada sobre o valor marcado. O restante foi impulso, ansiedade ou recompensa.
          </p>
        )}
        {totalVariableCount > 0 && (
          <p className="mx-auto mt-3 max-w-md text-center text-[13px] leading-snug text-[var(--dim)]">
            {current.markedCount} de {totalVariableCount}{" "}
            {totalVariableCount === 1 ? "gasto variável marcado" : "gastos variáveis marcados"}
            {current.variableAmount > 0 ? `, ${current.coverage}% do valor variável` : ""}.
            {current.unmarkedCount > 0
              ? ` Sem marcação: ${current.unmarkedCount} ${current.unmarkedCount === 1 ? "gasto" : "gastos"}, ${fmt(current.unmarkedAmount)}. Os percentuais são sobre o que você marcou.`
              : " Tudo que é variável neste mês está marcado."}
          </p>
        )}
        {current.markedCount === 0 && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => onNavigate("contas")}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] font-display"
            >
              Lançar um gasto variável
              <IconArrowRight size={16} className="shrink-0" />
            </button>
          </div>
        )}
      </div>

      {/* Card suave de leitura do mês, no espírito da dica do dia */}
      <div
        className="rounded-[28px] border p-5 sm:p-6 lg:p-8"
        style={{
          borderColor: "color-mix(in srgb, var(--accent) 26%, var(--border))",
          background:
            "linear-gradient(120deg, color-mix(in srgb, var(--accent) 13%, var(--surface)), color-mix(in srgb, var(--teal) 11%, var(--surface)))",
        }}
      >
        <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--accent)]">
          <IconSparkles size={14} className="shrink-0" />
          Leitura do mês
        </p>
        <p className="mt-2 max-w-2xl text-[17px] font-extrabold leading-snug font-display lg:text-xl">{patterns.headline}</p>
        {!learning && current.impulseTopCategory && (
          <p className="mt-2 text-[13px] leading-snug text-[var(--dim)]">
            O impulso apareceu mais em <strong className="text-[var(--text)]">{current.impulseTopCategory.name}</strong>:{" "}
            {fmt(current.impulseTopCategory.amount)}, {current.impulseTopCategory.shareOfImpulse}% de tudo que foi marcado
            como impulso.
          </p>
        )}
      </div>

      {/* Insight com barra suave e marcador do mês anterior */}
      {patterns.comparison && (
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:p-8">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="whitespace-nowrap text-base font-extrabold leading-tight font-display">Insight do mês</h3>
            <p className="shrink-0 whitespace-nowrap text-[13px] font-bold text-[var(--dim)]">
              impulso e ansiedade: <span className="text-[var(--accent)]">{patterns.comparison.attentionShare}%</span>
            </p>
          </div>
          <div
            className="relative mt-5 h-3 rounded-full bg-[var(--surface-2)]"
            role="img"
            aria-label={`Impulso e ansiedade em ${patterns.comparison.attentionShare}% do marcado neste mês, contra ${patterns.comparison.previousAttentionShare}% no mês anterior`}
          >
            <div
              className="mf-progress-fill h-full rounded-full"
              style={{
                width: `${patterns.comparison.attentionShare}%`,
                background: "linear-gradient(90deg, var(--teal), var(--accent))",
              }}
            />
            <span
              className="absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-[var(--surface)] text-[var(--on-accent)] shadow"
              style={{
                left: `${Math.max(3, Math.min(97, patterns.comparison.attentionShare))}%`,
                background: "var(--accent)",
              }}
            >
              <IconBolt size={12} />
            </span>
            <span
              className="absolute top-1/2 h-5 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--dim)]"
              style={{ left: `${Math.max(1, Math.min(99, patterns.comparison.previousAttentionShare))}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-3 text-[12px] font-semibold text-[var(--dim)]">
            <span className="whitespace-nowrap">este mês {patterns.comparison.attentionShare}%</span>
            <span className="whitespace-nowrap">mês anterior {patterns.comparison.previousAttentionShare}%</span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">{patterns.comparison.reading}</p>
        </div>
      )}

      {/* Distribuição em barras leves, cor própria por emoção */}
      {markedSlices.length > 0 && (
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:p-9">
          <h3 className="text-base font-extrabold leading-tight font-display">
            {learning ? "O que você já marcou" : "Como o mês se dividiu"}
          </h3>
          <div className="mt-4 space-y-4">
            {(learning ? markedSlices : current.slices).map((s) => {
              const Icon = EMOTION_ICONS[s.key];
              const color = EMOTION_COLORS[s.key];
              return (
                <div key={s.key} className="flex items-center gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
                    style={{ color, background: soft(color, 15) }}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="whitespace-nowrap text-[13px] font-bold leading-snug font-display min-[400px]:text-sm">
                        {s.label}{" "}
                        <span className="font-semibold text-[var(--dim)]">
                          · {s.count} {s.count === 1 ? "gasto" : "gastos"}
                        </span>
                      </p>
                      <p className="shrink-0 whitespace-nowrap text-xs font-bold text-[var(--dim)] min-[400px]:text-[13px]">
                        {s.share}% · {fmt(s.amount)}
                      </p>
                    </div>
                    <div
                      className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]"
                      role="img"
                      aria-label={`${s.label}: ${s.share}% do valor marcado`}
                    >
                      <div
                        className="mf-progress-fill h-full rounded-full"
                        style={{ width: `${s.share}%`, background: `linear-gradient(90deg, ${soft(color, 55)}, ${color})` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!learning && (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <div
            className="rounded-[28px] border p-5 sm:p-6 lg:p-8"
            style={{ borderColor: soft("var(--accent)", 30), background: soft("var(--accent)", 8) }}
          >
            <h3 className="flex items-center gap-2 text-base font-extrabold leading-tight font-display">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ color: "var(--accent)", background: soft("var(--accent)", 16) }}>
                <IconBolt size={17} />
              </span>
              Impulso e ansiedade
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">{patterns.attentionReading}</p>
          </div>
          <div
            className="rounded-[28px] border p-5 sm:p-6 lg:p-8"
            style={{ borderColor: soft("var(--teal)", 30), background: soft("var(--teal)", 8) }}
          >
            <h3 className="flex items-center gap-2 text-base font-extrabold leading-tight font-display">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ color: "var(--teal)", background: soft("var(--teal)", 16) }}>
                <IconCalendarCheck size={17} />
              </span>
              Necessidade e planejada
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">{patterns.calmReading}</p>
          </div>
        </div>
      )}

      {/* Histórico leve das marcações recentes */}
      {patterns.recent.length > 0 && (
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:p-9">
          <h3 className="flex items-center gap-2 text-base font-extrabold leading-tight font-display">
            <IconHistory size={19} className="shrink-0 text-[var(--teal)]" />
            Marcações recentes
          </h3>
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {patterns.recent.map((r, i) => {
              const Icon = EMOTION_ICONS[r.emotion];
              const color = EMOTION_COLORS[r.emotion];
              return (
                <li key={`${r.month}-${r.name}-${i}`} className="flex items-center gap-3 py-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
                    style={{ color, background: soft(color, 15) }}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold leading-snug font-display">{r.name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-[var(--dim)]">
                      <EmotionTag emotion={r.emotion} />
                      <span className="whitespace-nowrap">
                        {r.category} · {monthShort(r.month)}
                      </span>
                    </p>
                  </div>
                  <p className="shrink-0 whitespace-nowrap text-sm font-extrabold font-display">{fmt(r.amount)}</p>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {patterns.evolution.length >= 2 && (
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:p-9">
          <h3 className="text-base font-extrabold leading-tight font-display">Com o tempo</h3>
          <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
            Impulso e ansiedade no valor marcado, por mês
          </p>
          <div
            className="mt-3 flex items-end gap-3"
            role="img"
            aria-label={patterns.evolution.map((m) => `${m.label}: ${m.attentionShare}%`).join(", ")}
          >
            {patterns.evolution.map((m) => (
              <div key={m.month} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="whitespace-nowrap text-[11px] font-bold text-[var(--dim)]">{m.attentionShare}%</span>
                <div
                  className="w-full max-w-12 rounded-t-xl"
                  style={{
                    height: Math.max(8, Math.round(m.attentionShare * 0.9)),
                    background:
                      m.month === patterns.month
                        ? "linear-gradient(180deg, var(--accent), color-mix(in srgb, var(--accent) 55%, var(--teal)))"
                        : "color-mix(in srgb, var(--teal) 55%, var(--surface-2))",
                  }}
                />
                <span
                  className={`whitespace-nowrap text-[11px] font-semibold capitalize ${
                    m.month === patterns.month ? "text-[var(--accent)]" : "text-[var(--dim)]"
                  }`}
                >
                  {m.label}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-xs leading-snug text-[var(--dim)]">
            Só entram meses com marcação. Mês sem marcar não vira zero aqui.
          </p>
        </div>
      )}

      {patterns.installments && (
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:p-9">
          <h3 className="text-base font-extrabold leading-tight font-display">Compras parceladas marcadas</h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">{patterns.installments.reading}</p>
          <p className="mt-2 text-[13px] leading-snug text-[var(--dim)]">
            Parcelada marcada fica fora da divisão dos variáveis, para a mesma compra não contar de novo a cada parcela.
          </p>
        </div>
      )}

      <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:p-9">
        <h3 className="flex items-center gap-2 text-base font-extrabold leading-tight font-display">
          <IconShieldLock size={19} className="shrink-0 text-[var(--teal)]" />
          Só para você enxergar
        </h3>
        <div className="mt-3 max-w-3xl space-y-2.5 text-sm leading-relaxed text-[var(--dim)]">
          <p>
            A marcação fica só na sua conta. Não aparece nos Espaços, não é compartilhada com ninguém e não é usada em
            anúncio.
          </p>
          <p>
            Marcar impulso ou ansiedade não baixa sua nota da Saúde financeira. A ideia é enxergar o padrão com
            sinceridade, não esconder a marcação com medo de punição.
          </p>
          <p className="flex items-start gap-2">
            <IconInfoCircle size={17} className="mt-0.5 shrink-0 text-[var(--teal)]" />
            <span>
              Isto é leitura do que você marcou, não diagnóstico. Gasto sem marcação não entra no percentual, e a
              cobertura no topo mostra quanto do mês ficou de fora.
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("saude")}
          className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-5 text-sm font-bold font-display"
        >
          Ver Saúde financeira
          <IconArrowRight size={16} className="shrink-0" />
        </button>
      </div>
    </section>
  );
}
