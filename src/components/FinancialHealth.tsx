"use client";
import { IconArrowRight, IconChevronLeft, IconChevronRight, IconHeart, IconHeartbeat, IconInfoCircle } from "@tabler/icons-react";
import type { FinancialHealth as Health } from "@/lib/financial-health";

// Saúde financeira: no Balanço só um informativo compacto com a nota
// grande, uma frase e seta. A leitura inteira mora na tela própria,
// para o Balanço não virar mais um bloco disputando atenção.

const scoreColor = (score: number | null) =>
  score === null ? "var(--dim)" : score >= 65 ? "var(--teal)" : score >= 50 ? "var(--accent)" : "var(--danger)";

export function FinancialHealthCard({ health, onOpen }: { health: Health; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={health.score === null ? "Saúde financeira, completar cadastro para ver a nota" : `Saúde financeira ${health.score} de 100, abrir detalhes`}
      className="block w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-left shadow-sm transition-all hover:-translate-y-0.5 min-[400px]:px-5 lg:col-span-12 lg:rounded-[24px] lg:px-7 lg:py-5"
    >
      <span className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--teal-soft)] text-[var(--teal)]">
          <IconHeartbeat size={21} />
        </span>
        <span className="min-w-0 flex-1 whitespace-nowrap text-[15px] font-extrabold leading-tight font-display">Saúde financeira</span>
        {health.score === null ? (
          <span className="shrink-0 whitespace-nowrap text-[15px] font-extrabold text-[var(--accent)] font-display">Completar</span>
        ) : (
          <span className="ml-2 shrink-0 whitespace-nowrap font-display">
            <span className="text-[32px] font-extrabold leading-none" style={{ color: scoreColor(health.score) }}>{health.score}</span>
            <span className="text-sm font-bold text-[var(--dim)]">/100</span>
          </span>
        )}
        <IconChevronRight size={19} className="shrink-0 text-[var(--dim)]" />
      </span>
      <span className="mt-2 flex items-center gap-2">
        <span className="line-clamp-2 min-w-0 flex-1 text-[13px] leading-snug text-[var(--dim)]">{health.phrase}</span>
        {health.partial && (
          <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">nota parcial</span>
        )}
      </span>
    </button>
  );
}

export function FinancialHealthScreen({
  health,
  monthLabel,
  onBack,
  onNavigate,
}: {
  health: Health;
  monthLabel: string;
  onBack: () => void;
  onNavigate: (tab: string) => void;
}) {
  // Ligação discreta para os padrões de emoção e consumo. A marcação
  // não entra na nota: se punisse, a pessoa pararia de marcar.
  const weakest = health.weakest;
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
          <h2 className="whitespace-nowrap text-lg font-extrabold leading-tight font-display lg:text-xl">Saúde financeira</h2>
          <p className="text-[13px] leading-snug text-[var(--dim)]">{monthLabel}, com base no que está cadastrado no MyFinzy.</p>
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:rounded-[28px] lg:p-9">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          {health.score === null ? (
            <p className="text-3xl font-extrabold leading-tight font-display">Nota parcial</p>
          ) : (
            <p className="whitespace-nowrap font-display">
              <span className="text-[64px] font-extrabold leading-none" style={{ color: scoreColor(health.score) }}>{health.score}</span>
              <span className="text-xl font-bold text-[var(--dim)]">/100</span>
            </p>
          )}
          <div className="min-w-0 pb-1.5">
            <p className="flex flex-wrap items-center gap-2">
              <span className="whitespace-nowrap text-base font-extrabold font-display">{health.band}</span>
              {health.partial && health.score !== null && (
                <span className="whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">nota parcial</span>
              )}
              {health.previousDiff !== null && health.previousDiff !== 0 && (
                <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${health.previousDiff > 0 ? "bg-[var(--teal-soft)] text-[var(--teal)]" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}>
                  {health.previousDiff > 0 ? `+${health.previousDiff}` : health.previousDiff} para o mês anterior
                </span>
              )}
              {health.previousDiff === 0 && (
                <span className="whitespace-nowrap rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--dim)]">igual ao mês anterior</span>
              )}
            </p>
            <p className="mt-1 max-w-xl text-sm leading-snug text-[var(--dim)]">{health.phrase}</p>
          </div>
        </div>
        {health.missing.length > 0 && (
          <div className="mt-4 rounded-2xl bg-[var(--accent-soft)] px-4 py-3">
            <p className="text-sm font-bold leading-snug">Para a nota ficar completa</p>
            <ul className="mt-1 space-y-0.5 text-[13px] leading-snug text-[var(--dim)]">
              {health.missing.map((m) => <li key={m}>{m}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:rounded-[28px] lg:p-9">
        <h3 className="text-base font-extrabold leading-tight font-display">O que compõe a nota</h3>
        <div className="mt-4 space-y-5">
          {health.factors.map((f) => (
            <div key={f.key}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 whitespace-nowrap text-[13px] font-bold leading-snug font-display min-[400px]:text-sm">{f.label}</p>
                <p className="shrink-0 whitespace-nowrap text-xs font-bold text-[var(--dim)] min-[400px]:text-[13px]">
                  {f.available ? `${Math.round(f.points)} de ${f.weight}` : "ainda não entra"}
                </p>
              </div>
              <div
                className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]"
                role="img"
                aria-label={f.available ? `${f.label}: ${Math.round(f.ratio * 100)}% do peso` : `${f.label}: ainda não entra na nota`}
              >
                <div
                  className="mf-progress-fill h-full rounded-full"
                  style={{
                    width: `${f.available ? Math.round(f.ratio * 100) : 0}%`,
                    background: f.ratio >= 0.65 ? "var(--teal)" : f.ratio >= 0.4 ? "var(--accent)" : "var(--danger)",
                  }}
                />
              </div>
              <p className="mt-1.5 text-[13px] leading-snug text-[var(--dim)]">{f.reading}</p>
            </div>
          ))}
        </div>
      </div>

      {weakest && health.score !== null && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:rounded-[28px] lg:p-9">
          <h3 className="text-base font-extrabold leading-tight font-display">O que mais pesa hoje</h3>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
            <strong className="text-[var(--text)]">{weakest.label}.</strong> {weakest.action}
          </p>
          <button
            type="button"
            onClick={() => onNavigate(weakest.actionTab)}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] font-display"
          >
            Ver onde mexer
            <IconArrowRight size={16} className="shrink-0" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => onNavigate("emocao")}
        className="flex w-full items-center gap-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-left transition-colors hover:border-[var(--accent)] min-[400px]:px-5 lg:rounded-[24px] lg:px-7 lg:py-5"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <IconHeart size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block whitespace-nowrap text-[15px] font-extrabold leading-tight font-display">Como você gastou</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-[var(--dim)]">Padrões entre emoção e consumo, sem mexer na nota.</span>
        </span>
        <IconChevronRight size={19} className="shrink-0 text-[var(--dim)]" />
      </button>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:rounded-[28px] lg:p-9">
        <h3 className="flex items-center gap-2 text-base font-extrabold leading-tight font-display">
          <IconInfoCircle size={19} className="shrink-0 text-[var(--teal)]" />
          Como a nota é calculada
        </h3>
        <div className="mt-3 max-w-3xl space-y-2.5 text-sm leading-relaxed text-[var(--dim)]">
          <p>
            A nota soma cinco pontos: comprometimento da renda vale 30, percentual de economia vale 25,
            controle de gastos vale 20, dívidas existentes valem 15 e regularidade financeira vale 10.
            O mês que você está vendo é o mês da nota.
          </p>
          <p>
            Comprometimento compara contas fixas e faturas com a renda. Economia é o que sobra depois de
            todas as contas, contando o aporte planejado. Controle olha os gastos variáveis. Dívidas olham
            as parcelas do mês e o saldo que ainda falta pagar. Regularidade olha as contas vencidas que
            foram marcadas como pagas nos últimos meses.
          </p>
          <p>
            A nota usa só o que está cadastrado no MyFinzy: receitas, contas, cartões, parcelas e aportes.
            Espaços não entram. Dívida fora do app, como empréstimo não cadastrado, não aparece aqui.
            O app não guarda o dia exato em que cada conta foi paga, então regularidade mede conta vencida
            marcada como paga, sem julgar atraso de poucos dias.
          </p>
          <p>
            Falta de dado não vira nota baixa. Sem receita ou sem contas cadastradas, a nota espera o
            cadastro. Sem histórico de pagamentos, ela sai parcial e diz o que falta. A nota é calculada
            no seu aparelho e não fica salva no banco.
          </p>
        </div>
      </div>
    </section>
  );
}
