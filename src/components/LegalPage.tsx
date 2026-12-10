import Link from "next/link";
import { IconArrowLeft, IconShieldCheck } from "@tabler/icons-react";
import {
  LEGAL_UPDATED_LABEL,
  NO_DOCUMENTS_OR_BANK_DATA_TEXT,
  NO_DOCUMENTS_OR_BANK_DATA_TITLE,
  PAYMENT_PROVIDER_TEXT,
  PRIVACY_EMAIL,
} from "@/lib/legal";

export type LegalSection = { title: string; paragraphs: string[]; bullets?: string[] };

function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="shrink-0">
      <rect width="512" height="512" rx="112" fill="#f06414" />
      <path d="M110 372V150l92 118 54-70 54 70 92-118v222" fill="none" stroke="#ffffff" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="402" cy="118" r="34" fill="#2dd4bf" />
    </svg>
  );
}

// Página legal (privacidade/termos) no visual do app/landing:
// funciona no domínio da landing e no do app, mobile e desktop.
export default function LegalPage({
  eyebrow,
  title,
  intro,
  sections,
  otherHref,
  otherLabel,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  otherHref: string;
  otherLabel: string;
}) {
  return (
    <main className="min-h-dvh" style={{ background: "var(--bg)", color: "var(--text)" }}>
      <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:py-12">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex min-h-[44px] items-center gap-2.5">
            <Logo size={36} />
            <span className="font-display text-xl font-extrabold tracking-tight">MyFinzy</span>
          </Link>
          <Link
            href="/"
            className="font-display inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold"
            style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--dim)" }}
          >
            <IconArrowLeft size={16} className="shrink-0" /> Voltar
          </Link>
        </header>

        <div
          className="relative mt-8 overflow-hidden rounded-[28px] px-6 py-8 text-white sm:px-9"
          style={{ background: "radial-gradient(520px 260px at 88% -30%, rgba(45,212,191,0.4), transparent 60%), linear-gradient(135deg, #2a1608 0%, #17130f 52%, #0b2422 100%)" }}
        >
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#ffb25e]">
            <IconShieldCheck size={16} className="shrink-0" /> {eyebrow}
          </p>
          <h1 className="font-display mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-xl leading-relaxed text-white/85">{intro}</p>
          <p className="mt-4 text-[13px] font-semibold text-white/60">Última atualização: {LEGAL_UPDATED_LABEL}</p>
        </div>

        <div
          className="mt-6 flex items-start gap-3.5 rounded-[28px] px-6 py-6 sm:px-8"
          style={{ background: "var(--teal-soft)", border: "1px solid var(--border)" }}
        >
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl"
            style={{ background: "var(--surface)", color: "var(--teal)" }}
          >
            <IconShieldCheck size={23} />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[17px] font-extrabold leading-snug">
              {NO_DOCUMENTS_OR_BANK_DATA_TITLE}
            </p>
            <p className="mt-1.5 leading-relaxed" style={{ color: "var(--dim)" }}>
              {NO_DOCUMENTS_OR_BANK_DATA_TEXT}
            </p>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
              {PAYMENT_PROVIDER_TEXT}
            </p>
          </div>
        </div>

        <article
          className="mt-6 rounded-[28px] px-6 py-7 sm:px-9 sm:py-9"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
        >
          {sections.map((s, i) => (
            <section key={s.title} className={i > 0 ? "mt-9" : undefined}>
              <h2 className="font-display text-lg font-extrabold leading-snug sm:text-xl">
                <span style={{ color: "var(--accent)" }}>{i + 1}.</span> {s.title}
              </h2>
              {s.paragraphs.map((p) => (
                <p key={p.slice(0, 40)} className="mt-2.5 leading-relaxed" style={{ color: "var(--dim)" }}>
                  {p}
                </p>
              ))}
              {s.bullets && (
                <ul className="mt-3 space-y-2">
                  {s.bullets.map((b) => (
                    <li key={b.slice(0, 40)} className="flex gap-2.5 leading-relaxed" style={{ color: "var(--dim)" }}>
                      <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--accent)" }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>

        <footer className="mt-8 text-center text-sm" style={{ color: "var(--dim)" }}>
          <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href={otherHref} className="inline-flex min-h-[40px] items-center font-semibold underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>
              {otherLabel}
            </Link>
            <a href={`mailto:${PRIVACY_EMAIL}`} className="inline-flex min-h-[40px] items-center font-semibold underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>
              {PRIVACY_EMAIL}
            </a>
          </p>
          <p className="mt-3 text-xs">Developer by Marcio Paranhos</p>
        </footer>
      </div>
    </main>
  );
}
