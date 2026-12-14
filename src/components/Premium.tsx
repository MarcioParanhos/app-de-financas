"use client";
import { useState } from "react";
import {
  IconCheck,
  IconCrown,
  IconCreditCard,
  IconQrcode,
  IconShieldCheck,
  IconSparkles,
  IconX,
} from "@tabler/icons-react";
import {
  PREMIUM_FEATURE_TEXT,
  PREMIUM_PRICE_MONTHLY_LABEL,
  PREMIUM_PRICE_YEARLY_LABEL,
  PREMIUM_PRICE_YEARLY_MONTHLY_LABEL,
  PREMIUM_YEARLY_SAVINGS_PERCENT,
  trialDaysLabel,
  type PremiumFeature,
} from "@/lib/plan";

// Peças da divisão Free/Premium na tela: selo discreto, aviso de
// limite antes de encher e o convite elegante para assinar. O
// convite nunca é um erro: explica o recurso, lembra que nada do que
// já foi cadastrado some e abre a assinatura. O pagamento acontece
// na página do Asaas, em duas formas honestas: Pix avulso, que
// libera o período sem débito automático, ou cartão e boleto
// recorrentes, que renovam sozinhos. O documento do pagador é
// informado direto lá. O MyFinzy não pede CPF nem cartão.

export type PremiumInviteState = { feature?: PremiumFeature } | null;

export type BillingInfo = {
  configured?: boolean;
  cycle?: string | null;
  method?: string | null;
  status?: string | null;
  checkoutUrl?: string | null;
  invoiceUrl?: string | null;
  premiumUntil?: string | null;
} | null;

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
  billing,
  onClose,
}: {
  invite: PremiumInviteState;
  billing?: BillingInfo;
  onClose: () => void;
}) {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("yearly");
  const [method, setMethod] = useState<"pix" | "recurrent">("pix");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!invite) return null;
  const info = invite.feature
    ? PREMIUM_FEATURE_TEXT[invite.feature]
    : {
        title: "Assine o MyFinzy Premium",
        text: "Mercado conectado, metas e espaços ilimitados, investimentos, PDF completo e histórico de gastos.",
      };
  const configured = Boolean(billing?.configured);
  const pending =
    billing?.status === "PENDING" &&
    billing?.checkoutUrl &&
    (billing?.method === "PIX") === (method === "pix") &&
    (billing?.cycle === "YEARLY") === (cycle === "yearly");

  const subscribe = async () => {
    if (pending && billing?.checkoutUrl) {
      window.location.href = billing.checkoutUrl;
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "subscribe", cycle, method }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.checkoutUrl) {
        throw new Error(
          data.error || "Não consegui abrir o pagamento agora. Tente de novo.",
        );
      }
      window.location.href = data.checkoutUrl;
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  };

  const planCard = (
    value: "monthly" | "yearly",
    label: string,
    price: string,
    hint: string,
  ) => (
    <button
      type="button"
      aria-pressed={cycle === value}
      onClick={() => setCycle(value)}
      className={`relative min-w-0 rounded-2xl border px-3.5 py-3.5 text-left transition ${
        cycle === value
          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
          : "border-[var(--border)] bg-[var(--surface-2)]"
      }`}
    >
      {value === "yearly" && (
        <span className="absolute -top-2.5 right-3 whitespace-nowrap rounded-full bg-[var(--teal)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#04211d]">
          Economize {PREMIUM_YEARLY_SAVINGS_PERCENT}%
        </span>
      )}
      <span className="flex items-center justify-between gap-2">
        <span className="whitespace-nowrap text-[13px] font-bold font-display">
          {label}
        </span>
        <span
          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
            cycle === value
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "bg-[var(--surface)] text-transparent ring-1 ring-inset ring-[var(--border)]"
          }`}
        >
          <IconCheck size={12} />
        </span>
      </span>
      <span className="mt-1 block whitespace-nowrap text-lg font-extrabold leading-tight font-display">
        {price}
      </span>
      <span className="mt-0.5 block whitespace-nowrap text-[11.5px] text-[var(--dim)]">
        {hint}
      </span>
    </button>
  );

  const methodCard = (
    value: "pix" | "recurrent",
    label: string,
    hint: string,
    Icon: typeof IconQrcode,
  ) => (
    <button
      type="button"
      aria-pressed={method === value}
      onClick={() => setMethod(value)}
      className={`min-w-0 rounded-2xl border px-3.5 py-3 text-left transition ${
        method === value
          ? "border-[var(--teal)] bg-[var(--teal-soft)]"
          : "border-[var(--border)] bg-[var(--surface-2)]"
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-bold font-display">
          <Icon size={16} className="shrink-0 text-[var(--teal)]" />
          {label}
        </span>
        <span
          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
            method === value
              ? "bg-[var(--teal)] text-[#04211d]"
              : "bg-[var(--surface)] text-transparent ring-1 ring-inset ring-[var(--border)]"
          }`}
        >
          <IconCheck size={12} />
        </span>
      </span>
      <span className="mt-1 block text-balance text-[11.5px] leading-snug text-[var(--dim)]">
        {hint}
      </span>
    </button>
  );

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

          {configured ? (
            <>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {planCard(
                  "monthly",
                  "Mensal",
                  `${PREMIUM_PRICE_MONTHLY_LABEL}/mês`,
                  method === "pix" ? "30 dias de Premium" : "Renova todo mês",
                )}
                {planCard(
                  "yearly",
                  "Anual",
                  `${PREMIUM_PRICE_YEARLY_LABEL}/ano`,
                  method === "pix"
                    ? "1 ano de Premium"
                    : `${PREMIUM_PRICE_YEARLY_MONTHLY_LABEL}/mês no ano`,
                )}
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {methodCard(
                  "pix",
                  "Pix",
                  "Paga uma vez, sem débito automático",
                  IconQrcode,
                )}
                {methodCard(
                  "recurrent",
                  "Cartão/boleto",
                  "Renova sozinho, cancele quando quiser",
                  IconCreditCard,
                )}
              </div>
              <p className="mt-3.5 flex items-start gap-2 text-[12.5px] leading-snug text-[var(--dim)]">
                <IconShieldCheck size={16} className="mt-px shrink-0 text-[var(--teal)]" />
                <span>
                  {method === "pix"
                    ? "Pagamento no Pix, na página do Asaas. Libera o período escolhido e o app avisa para renovar perto do vencimento."
                    : "Assinatura no cartão ou boleto, na página do Asaas. Renova sozinha e você cancela quando quiser nas Configurações."}{" "}
                  O documento é informado direto lá. Aqui, sem CPF nem
                  cartão.
                </span>
              </p>
              {error && (
                <p role="alert" className="mt-3 rounded-2xl bg-red-500/10 px-4 py-3 text-[13px] leading-snug text-[var(--danger)]">
                  {error}
                </p>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={subscribe}
                className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[var(--accent)] px-4 text-[15px] font-bold text-[var(--on-accent)] disabled:opacity-50 font-display"
              >
                <IconCrown size={17} className="shrink-0" />
                {busy
                  ? "Abrindo pagamento…"
                  : pending
                    ? "Continuar pagamento"
                    : method === "pix"
                      ? "Pagar com Pix"
                      : "Assinar Premium"}
              </button>
            </>
          ) : (
            <p className="mt-4 rounded-2xl bg-[var(--teal-soft)] px-4 py-3.5 text-center text-[13px] font-semibold leading-snug text-[var(--teal)]">
              Pagamento em breve. O Premium já está pronto e a
              assinatura abre por aqui assim que for liberada.
            </p>
          )}

          <p className="mt-3.5 text-balance text-center text-[12.5px] font-semibold leading-snug text-[var(--dim)]">
            Nada que você cadastrou some, em nenhum plano.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-sm font-semibold text-[var(--dim)] font-display lg:rounded-2xl"
            >
              Agora não
            </button>
            <a
              href="/planos"
              className="flex min-h-[44px] min-w-0 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-sm font-semibold text-[var(--text)] font-display lg:rounded-2xl"
            >
              Ver os planos
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
