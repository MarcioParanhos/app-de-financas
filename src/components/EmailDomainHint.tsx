"use client";
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react";
import { checkEmailDomain } from "@/lib/email-domain";

// Pergunta de correção do domínio do e-mail, colada no campo.
// Erro óbvio de provedor conhecido, por exemplo gmail.comn, só
// sai daqui corrigindo com um toque. Domínio parecido que pode
// ser legítimo também oferece manter o que foi digitado, e essa
// confirmação é o que o servidor exige para aceitar.
export default function EmailDomainHint({
  email,
  keptEmail,
  onFix,
  onKeep,
}: {
  email: string;
  keptEmail: string;
  onFix: (suggestedEmail: string) => void;
  onKeep: (email: string) => void;
}) {
  const check = checkEmailDomain(email);
  if (check.status === "ok") return null;
  if (check.status === "confirm" && keptEmail === email.trim().toLowerCase()) return null;
  return (
    <div
      role="alert"
      className="mt-2 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3"
    >
      <p className="flex items-start gap-2 text-sm font-semibold leading-snug text-[var(--text)]">
        <IconAlertTriangle size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" />
        <span className="min-w-0">
          Você quis dizer:
          <span className="block break-all font-bold">{check.suggestedEmail}</span>
          <span className="mt-0.5 block text-[13px] font-medium text-[var(--dim)]">
            Com o domínio digitado, a confirmação e a recuperação de senha não chegam.
          </span>
        </span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onFix(check.suggestedEmail)}
          className="flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-3.5 text-[13px] font-bold text-[var(--on-accent)] font-display"
        >
          <IconCheck size={15} stroke={2.6} />
          Corrigir para {check.suggestedDomain}
        </button>
        {check.status === "confirm" && (
          <button
            type="button"
            onClick={() => onKeep(email.trim().toLowerCase())}
            className="min-h-[42px] whitespace-nowrap rounded-xl bg-[var(--surface)] px-3.5 text-[13px] font-semibold text-[var(--dim)] ring-1 ring-inset ring-[var(--border)] font-display"
          >
            Manter como digitei
          </button>
        )}
      </div>
    </div>
  );
}
