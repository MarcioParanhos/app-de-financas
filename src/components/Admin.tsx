"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { IconChevronRight, IconCrown, IconSearch, IconShieldCheck, IconUsers, IconX } from "@tabler/icons-react";
import { PREMIUM_SOURCE_LABEL } from "@/lib/plan";

type Any = any;

const fmtDate = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

const STATUS_LABEL: Record<string, string> = {
  free: "Free",
  ativo: "Premium ativo",
  "sem-vencimento": "Premium sem vencimento",
  vencido: "Premium vencido",
};

const DURATIONS = [
  ["30d", "30 dias"],
  ["90d", "90 dias"],
  ["1y", "1 ano"],
  ["lifetime", "Sem vencimento"],
] as const;

async function api(path: string, body?: Any) {
  const r = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Erro inesperado");
  return j;
}

export default function Admin() {
  const [users, setUsers] = useState<Any[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"todos" | "premium" | "free">("todos");
  const [grantFor, setGrantFor] = useState<Any>(null);
  const [duration, setDuration] = useState<string>("1y");
  const [confirmRevoke, setConfirmRevoke] = useState<Any>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setUsers((await api("/api/admin/users")).users); }
    catch (e: Any) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => {
    const list = users || [];
    const in30 = Date.now() + 30 * 24 * 60 * 60 * 1000;
    return {
      total: list.length,
      premium: list.filter(u => u.premium).length,
      free: list.filter(u => !u.premium).length,
      expiring: list.filter(u => u.premium && u.premiumUntil && new Date(u.premiumUntil).getTime() <= in30).length,
    };
  }, [users]);

  const visible = useMemo(() => (users || []).filter(u => {
    if (filter === "premium" && !u.premium) return false;
    if (filter === "free" && u.premium) return false;
    return u.email.toLowerCase().includes(search.trim().toLowerCase());
  }), [users, filter, search]);

  const detail = (users || []).find(u => u.id === detailId) || null;

  const act = async (body: Any) => {
    setBusy(true); setError("");
    try {
      const { user } = await api("/api/admin/users", body);
      setUsers(list => (list || []).map(u => (u.id === user.id ? user : u)));
      setGrantFor(null); setConfirmRevoke(null);
    } catch (e: Any) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-start gap-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconShieldCheck size={22} /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold font-display">Administração</h2>
          <p className="mt-0.5 text-sm leading-snug text-[var(--dim)]">Usuários e planos do MyFinzy. Aqui não aparecem as finanças de ninguém.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {[["Usuários", stats.total], ["Premium", stats.premium], ["Free", stats.free], ["Vencem em 30 dias", stats.expiring]].map(([label, v]) => (
          <div key={label as string} className="min-w-0 rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-center">
            <div className="text-2xl font-extrabold font-display">{v}</div>
            <div className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-[var(--dim)]">{label}</div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <IconSearch size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
            <input aria-label="Buscar usuário pelo e-mail" placeholder="Buscar pelo e-mail…" value={search} onChange={e => setSearch(e.target.value)} className="!pl-10" />
          </div>
          <div className="grid shrink-0 grid-cols-3 rounded-2xl bg-[var(--surface-2)] p-1" role="tablist" aria-label="Filtrar por plano">
            {(["todos", "premium", "free"] as const).map(f => (
              <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={`min-h-[38px] whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold capitalize font-display ${filter === f ? "bg-[var(--surface)] shadow-sm" : "text-[var(--dim)]"}`}>{f}</button>
            ))}
          </div>
        </div>

        {error && <p role="alert" className="mt-4 rounded-2xl border border-[var(--danger)]/30 bg-red-500/10 px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}
        {users === null && !error && <p className="py-10 text-center text-sm text-[var(--dim)]">Carregando usuários…</p>}
        {users !== null && visible.length === 0 && <p className="py-10 text-center text-sm text-[var(--dim)]">Nenhum usuário encontrado.</p>}

        <div className="mt-4 divide-y divide-[var(--border)]">
          {visible.map(u => (
            <div key={u.id} className="flex items-center gap-3 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="break-all text-[15px] font-bold leading-snug font-display">{u.email}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--dim)]">
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${u.premium ? "bg-[var(--teal-soft)] text-[var(--teal)]" : "bg-[var(--surface-2)] text-[var(--dim)]"}`}>
                    {u.premium && <IconCrown size={12} />}{u.premium ? "Premium" : u.status === "vencido" ? "Premium vencido" : "Free"}
                  </span>
                  {u.isAdmin && <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent)]">Admin</span>}
                  {u.premium && u.premiumUntil && <span className="whitespace-nowrap">Vence em {fmtDate(u.premiumUntil)}</span>}
                </p>
              </div>
              <button onClick={() => setDetailId(u.id)} aria-label={`Detalhar ${u.email}`} className="inline-flex min-h-[40px] shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] font-semibold font-display">
                Detalhar<IconChevronRight size={15} className="text-[var(--dim)]" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {detail && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Detalhe do usuário" onClick={() => setDetailId(null)}>
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl bg-[var(--surface)] p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-bold font-display">Detalhe do usuário</h3>
                <p className="mt-1 break-all text-sm leading-snug text-[var(--dim)]">{detail.email}</p>
              </div>
              <button aria-label="Fechar" onClick={() => setDetailId(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]"><IconX size={17} /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {detail.isAdmin && <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent)]">Admin</span>}
              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${detail.premium ? "bg-[var(--teal-soft)] text-[var(--teal)]" : "bg-[var(--surface-2)] text-[var(--dim)]"}`}>
                {detail.premium && <IconCrown size={12} />}{STATUS_LABEL[detail.status] || detail.status}
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
              <div className="min-w-0"><dt className="text-[var(--dim)]">Cadastro</dt><dd className="whitespace-nowrap font-semibold">{fmtDate(detail.createdAt)}</dd></div>
              <div className="min-w-0"><dt className="text-[var(--dim)]">Plano</dt><dd className="whitespace-nowrap font-semibold">{detail.premium ? "Premium" : "Free"}</dd></div>
              <div className="min-w-0"><dt className="text-[var(--dim)]">Origem do Premium</dt><dd className="font-semibold leading-snug">{detail.premiumSource ? PREMIUM_SOURCE_LABEL[detail.premiumSource] || detail.premiumSource : "—"}</dd></div>
              <div className="min-w-0"><dt className="text-[var(--dim)]">Início</dt><dd className="whitespace-nowrap font-semibold">{fmtDate(detail.premiumSince)}</dd></div>
              <div className="min-w-0"><dt className="text-[var(--dim)]">Vencimento</dt><dd className="whitespace-nowrap font-semibold">{detail.plan === "premium" && !detail.premiumUntil ? "Sem vencimento" : fmtDate(detail.premiumUntil)}</dd></div>
              <div className="min-w-0"><dt className="text-[var(--dim)]">Concedido em</dt><dd className="whitespace-nowrap font-semibold">{fmtDate(detail.premiumGrantedAt)}</dd></div>
            </dl>
            {detail.premiumGrantedBy && (
              <p className="mt-3 break-all text-xs leading-snug text-[var(--dim)]">Concedido por {detail.premiumGrantedBy}</p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={() => { setDuration("1y"); setGrantFor(detail); }} className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)] font-display">
                <IconCrown size={15} />{detail.premium ? "Alterar duração" : "Tornar Premium"}
              </button>
              {detail.plan === "premium" && (
                <button onClick={() => setConfirmRevoke(detail)} className="inline-flex min-h-[42px] items-center whitespace-nowrap rounded-full bg-[var(--surface-2)] px-4 text-[13px] font-semibold text-[var(--danger)] font-display">Voltar para Free</button>
              )}
            </div>
          </div>
        </div>
      )}

      {grantFor && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Tornar Premium">
          <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="flex min-w-0 items-center gap-2 text-lg font-bold font-display"><IconCrown size={20} className="shrink-0 text-[var(--accent)]" />Tornar Premium</h3>
              <button aria-label="Fechar" onClick={() => setGrantFor(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]"><IconX size={17} /></button>
            </div>
            <p className="mt-2 break-all text-sm leading-snug text-[var(--dim)]">{grantFor.email} vira Premium manualmente, sem pagar. Por quanto tempo?</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {DURATIONS.map(([value, label]) => (
                <button key={value} onClick={() => setDuration(value)} aria-pressed={duration === value} className={`min-h-[44px] whitespace-nowrap rounded-2xl px-3 text-sm font-semibold font-display ${duration === value ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface-2)] text-[var(--dim)]"}`}>{label}</button>
              ))}
            </div>
            <button disabled={busy} onClick={() => act({ action: "grantPremium", userId: grantFor.id, duration })} className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)] disabled:opacity-50 font-display">
              <IconCrown size={17} />{busy ? "Concedendo…" : "Conceder Premium"}
            </button>
          </div>
        </div>
      )}

      {confirmRevoke && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Voltar para Free">
          <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-5">
            <h3 className="flex items-center gap-2 text-lg font-bold font-display"><IconUsers size={20} className="shrink-0 text-[var(--danger)]" />Voltar para Free?</h3>
            <p className="mt-2 break-all text-sm leading-snug text-[var(--dim)]">{confirmRevoke.email} perde o Premium agora. Os dados da conta não são apagados.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button onClick={() => setConfirmRevoke(null)} className="min-h-[46px] whitespace-nowrap rounded-2xl bg-[var(--surface-2)] text-sm font-semibold text-[var(--dim)] font-display">Cancelar</button>
              <button disabled={busy} onClick={() => act({ action: "revokePremium", userId: confirmRevoke.id })} className="min-h-[46px] whitespace-nowrap rounded-2xl bg-red-500/15 text-sm font-bold text-[var(--danger)] disabled:opacity-50 font-display">{busy ? "Voltando…" : "Voltar para Free"}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
