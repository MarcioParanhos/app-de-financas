"use client";
import { IconCrown, IconSparkles, IconX } from "@tabler/icons-react";
import {
  PREMIUM_FEATURE_TEXT,
  PREMIUM_PRICE_MONTHLY_LABEL,
  PREMIUM_PRICE_YEARLY_LABEL,
  trialDaysLabel,
  type PremiumFeature,
} from "@/lib/plan";

// Peças da divisão Free/Premium na tela: selo discreto, aviso de
// limite antes de encher e o convite elegante para assinar. O
// convite nunca é um erro: explica o recurso, lembra que nada do que
// já foi cadastrado some e leva para a página de planos. A cobrança
// pelo Asaas entra na próxima etapa, por isso o botão aponta para
// /planos, onde os valores já estão publicados.

export type PremiumInviteState = { feature: PremiumFeature } | null;

export function PremiumBadge({ label = "Premium" }: { label?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.04em] text-[var(--accent)] font-display">
      <IconCrown size={11} className="shrink-0" />
      {label}
    </span>
  );
}

export function PlanBadge({ premium, trial = false, trialDays = 0 }: { premium: boolean; trial?: boolean; trialDays?: number }) {
  if (premium && trial) {
    return (
      <span
        title={`Premium de teste grátis, ${trialDaysLabel(trialDays)}`}
        className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-[var(--teal-soft)] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.04em] text-[var(--teal)] font-display"
      >
        <IconCrown size={11} className="shrink-0" />
        Teste · {trialDays}d
      </span>
    );
  }
  return premium ? (
    <PremiumBadge />
  ) : (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.04em] text-[var(--dim)] font-display">
      Grátis
    </span>
  );
}

// Aviso curto de limite, mostrado antes de a pessoa bater nele.
export function LimitNote({ children, onPremium }: { children: React.ReactNode; onPremium?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-center lg:gap-3 lg:rounded-3xl lg:px-5 lg:py-4">
      <p className="w-full min-w-0 text-balance text-[13px] leading-snug text-[var(--dim)] lg:text-sm">{children}</p>
      {onPremium && (
        <button
          type="button"
          onClick={onPremium}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-3.5 text-[12.5px] font-bold text-[var(--accent)] font-display"
        >
          <IconCrown size={14} className="shrink-0" />
          Conhecer o Premium
        </button>
      )}
    </div>
  );
}

export function PremiumInviteModal({
  invite,
  onClose,
}: {
  invite: PremiumInviteState;
  onClose: () => void;
}) {
  if (!invite) return null;
  const info = PREMIUM_FEATURE_TEXT[invite.feature];
  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-invite-title"
        className="w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl lg:max-w-md lg:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative overflow-hidden bg-[#101215] px-6 pb-6 pt-7 text-[#f4f1ea] lg:px-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-[#e85d04]/40 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-20 -left-8 h-44 w-44 rounded-full bg-[#0d9488]/35 blur-3xl"
          />
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white/80"
          >
            <IconX size={17} />
          </button>
          <div className="relative">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#ff7a1a] to-[#e85d04] text-white shadow-lg">
              <IconCrown size={24} />
            </span>
            <p className="mt-4 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffb27a]">
              <IconSparkles size={13} className="shrink-0" />
              MyFinzy Premium
            </p>
            <h2
              id="premium-invite-title"
              className="mt-1.5 text-balance pr-8 text-[21px] font-extrabold leading-tight tracking-tight font-display lg:text-2xl"
            >
              {info.title}
            </h2>
          </div>
        </div>
        <div className="px-6 py-5 lg:px-8 lg:py-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p className="text-pretty text-sm leading-relaxed text-[var(--dim)]">{info.text}</p>
          <p className="mt-3 text-balance rounded-2xl bg-[var(--teal-soft)] px-4 py-3 text-[13px] font-semibold leading-snug text-[var(--teal)]">
            Nada que você cadastrou some, em nenhum plano.
          </p>
          <p className="mt-4 whitespace-nowrap text-center text-sm text-[var(--dim)]">
            <strong className="text-base text-[var(--text)] font-display">{PREMIUM_PRICE_MONTHLY_LABEL}/mês</strong>
            {" ou "}
            <strong className="text-base text-[var(--text)] font-display">{PREMIUM_PRICE_YEARLY_LABEL}/ano</strong>
          </p>
          <div className="mt-4 grid grid-cols-[1fr_1.6fr] gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-sm font-semibold text-[var(--dim)] font-display lg:min-h-[50px] lg:rounded-2xl"
            >
              Agora não
            </button>
            <a
              href="/planos"
              className="flex min-h-[46px] min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-2 py-2.5 text-sm font-bold text-[var(--on-accent)] font-display lg:min-h-[50px] lg:rounded-2xl"
            >
              <IconCrown size={16} className="shrink-0" />
              Ver os planos
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
