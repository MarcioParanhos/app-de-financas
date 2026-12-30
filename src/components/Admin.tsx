"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IconCalendarClock, IconChevronRight, IconClockExclamation, IconCrown,
  IconSearch, IconShieldCheck, IconUser, IconUsers, IconX,
} from "@tabler/icons-react";
import { PREMIUM_SOURCE_LABEL } from "@/lib/plan";
import { displayName } from "@/lib/user-name";
import Monitoring from "@/components/Monitoring";
import DropdownsAdmin from "@/components/DropdownsAdmin";
import AdminVisits from "@/components/AdminVisits";
import ModalError from "@/components/ModalError";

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

// E-mail em uma linha só: a fonte encolhe pelo comprimento no celular
// e volta ao tamanho normal no desktop, para nunca cortar.
const fitEmail = (v: string, base = 15) => {
  const mobile = Math.max(10.5, Math.min(base, 300 / Math.max(1, v.length)));
  return { fontSize: `clamp(${mobile}px, ${(mobile / 3.6).toFixed(2)}vw, ${base}px)` };
};

// Avatar com a inicial do e-mail; a cor é estável por usuário.
const AVATAR_GRADIENTS = [
  "linear-gradient(135deg,#ff7a1a,#e85d04)",
  "linear-gradient(135deg,#2dd4bf,#0d9488)",
  "linear-gradient(135deg,#f59e0b,#d97706)",
  "linear-gradient(135deg,#38bdf8,#0284c7)",
  "linear-gradient(135deg,#a78bfa,#7c3aed)",
  "linear-gradient(135deg,#fb7185,#e11d48)",
];
const avatarStyle = (email: string) => {
  let h = 0;
  for (const ch of email.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { background: AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length] };
};
const initial = (label: string) => (label.trim()[0] || "?").toUpperCase();

function Avatar({ email, name, size = 44 }: { email: string; name?: string | null; size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-2xl font-extrabold text-white shadow-sm font-display"
      style={{ ...avatarStyle(email), width: size, height: size, fontSize: size * 0.42 }}
    >
      {initial(displayName({ name, email }))}
    </span>
  );
}

function PlanBadge({ user, full = false }: { user: Any; full?: boolean }) {
  const label = user.premium && user.premiumSource === "trial"
    ? "Teste grátis"
    : user.premium && user.premiumSource === "payment"
      ? "Premium · Pagamento"
    : full
      ? STATUS_LABEL[user.status] || user.status
      : user.premium ? "Premium" : user.status === "vencido" ? "Premium vencido" : "Free";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${
      user.premium
        ? "bg-[var(--teal-soft)] text-[var(--teal)] ring-1 ring-inset ring-[var(--teal)]/25"
        : user.status === "vencido"
          ? "bg-red-500/10 text-[var(--danger)] ring-1 ring-inset ring-[var(--danger)]/25"
          : "bg-[var(--surface-2)] text-[var(--dim)] ring-1 ring-inset ring-[var(--border)]"
    }`}>
      {user.premium ? <IconCrown size={12} /> : <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {label}
    </span>
  );
}

const AdminBadge = () => (
  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent)] ring-1 ring-inset ring-[var(--accent)]/25">
    <IconShieldCheck size={12} />Admin
  </span>
);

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
  const busyRef = useRef(false);
  const [section, setSection] = useState<"usuarios" | "visualizacoes" | "monitoramento" | "listas">("usuarios");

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
    const q = search.trim().toLowerCase();
    return u.email.toLowerCase().includes(q) || (u.name || "").toLowerCase().includes(q);
  }), [users, filter, search]);

  const detail = (users || []).find(u => u.id === detailId) || null;

  const act = async (body: Any) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true); setError("");
    try {
      const { user } = await api("/api/admin/users", body);
      setUsers(list => (list || []).map(u => (u.id === user.id ? user : u)));
      setGrantFor(null); setConfirmRevoke(null);
    } catch (e: Any) { setError(e.message || "Não consegui salvar agora. Tente de novo."); } finally { busyRef.current = false; setBusy(false); }
  };

  const premiumPct = stats.total ? Math.round((stats.premium / stats.total) * 100) : 0;
  const statCards = [
    { label: "Usuários", value: stats.total, hint: "contas cadastradas", Icon: IconUsers, chip: "bg-[var(--accent-soft)] text-[var(--accent)]" },
    { label: "Premium", value: stats.premium, hint: `${premiumPct}% dos usuários`, Icon: IconCrown, chip: "bg-[var(--teal-soft)] text-[var(--teal)]" },
    { label: "Free", value: stats.free, hint: "plano gratuito", Icon: IconUser, chip: "bg-[var(--surface-2)] text-[var(--dim)]" },
    { label: "Vencem em 30 dias", value: stats.expiring, hint: stats.expiring ? "precisam de atenção" : "nenhum vencimento próximo", Icon: IconClockExclamation, chip: "bg-red-500/10 text-[var(--danger)]" },
  ];
  const filterTabs = [
    ["todos", "Todos", stats.total],
    ["premium", "Premium", stats.premium],
    ["free", "Free", stats.free],
  ] as const;

  return (
    <section className="space-y-4">
      {/* Cabeçalho */}
      <div className="relative overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:p-8 lg:desktop-hero">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[var(--accent)] opacity-[0.13] blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 right-32 h-40 w-40 rounded-full bg-[var(--teal)] opacity-[0.10] blur-3xl" />
        <div className="relative flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[20px] text-white shadow-md" style={{ background: "linear-gradient(135deg,#ff7a1a,#e85d04)" }}>
            <IconShieldCheck size={28} />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold leading-tight tracking-tight font-display sm:text-2xl">Administração</h2>
            <p className="mt-1 max-w-xl text-sm leading-snug text-[var(--dim)]">
              Usuários e planos do MyFinzy. Aqui não aparecem as finanças de ninguém.
            </p>
          </div>
        </div>
      </div>

      {/* Abas da Administração */}
      <div className="grid grid-cols-2 gap-1 rounded-[24px] bg-[var(--surface-2)] p-1 sm:max-w-2xl sm:grid-cols-4 sm:rounded-full" role="tablist" aria-label="Seções da Administração">
        {([["usuarios", "Usuários"], ["visualizacoes", "Visualizações"], ["monitoramento", "Monitoramento"], ["listas", "Listas suspensas"]] as const).map(([value, label]) => (
          <button
            key={value}
            role="tab"
            aria-selected={section === value}
            onClick={() => setSection(value)}
            className={`inline-flex min-h-[42px] min-w-0 items-center justify-center whitespace-nowrap rounded-full px-1.5 text-[12.5px] font-semibold transition font-display sm:px-3 sm:text-sm ${
              section === value ? "bg-[var(--surface)] shadow-sm" : "text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === "visualizacoes" ? <AdminVisits /> : section === "monitoramento" ? <Monitoring /> : section === "listas" ? <DropdownsAdmin /> : (<>
      {/* Contadores */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {statCards.map(({ label, value, hint, Icon, chip }) => (
          <div key={label} className="min-w-0 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/40 sm:p-5">
            <span className={`grid h-9 w-9 place-items-center rounded-xl ${chip}`}><Icon size={18} /></span>
            <div className="mt-3 text-[28px] font-extrabold leading-none tracking-tight font-display">{value}</div>
            <div className="mt-1.5 truncate text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">{label}</div>
            <div className="mt-0.5 truncate text-xs text-[var(--dim)]">{hint}</div>
          </div>
        ))}
      </div>

      {/* Lista de usuários */}
      <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:p-7 lg:desktop-card">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h3 className="text-base font-bold tracking-tight font-display">Usuários</h3>
          <span className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--dim)]">
            {users === null ? "carregando…" : `${visible.length} de ${stats.total}`}
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <IconSearch size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
            <input
              aria-label="Buscar usuário por nome ou e-mail"
              placeholder="Buscar por nome ou e-mail…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="!rounded-full !pl-11 !pr-11"
            />
            {search && (
              <button aria-label="Limpar busca" onClick={() => setSearch("")} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[var(--dim)] transition hover:bg-[var(--surface-2)]">
                <IconX size={15} />
              </button>
            )}
          </div>
          <div className="grid shrink-0 grid-cols-3 rounded-full bg-[var(--surface-2)] p-1" role="tablist" aria-label="Filtrar por plano">
            {filterTabs.map(([f, label, count]) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold transition font-display ${
                  filter === f ? "bg-[var(--surface)] shadow-sm" : "text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                {label}
                <span className={`rounded-full px-1.5 py-px text-[10px] font-bold leading-tight ${filter === f ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--surface)] text-[var(--dim)]"}`}>{count}</span>
              </button>
            ))}
          </div>
        </div>

        {error && <p role="alert" className="mt-4 rounded-2xl border border-[var(--danger)]/30 bg-red-500/10 px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}
        {users === null && !error && (
          <div className="flex flex-col items-center gap-2 py-12 text-sm text-[var(--dim)]">
            <IconUsers size={26} className="opacity-50" />Carregando usuários…
          </div>
        )}
        {users !== null && visible.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-[var(--dim)]">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--surface-2)]"><IconSearch size={20} /></span>
            Nenhum usuário encontrado.
            {(search || filter !== "todos") && (
              <button onClick={() => { setSearch(""); setFilter("todos"); }} className="font-semibold text-[var(--accent)]">Limpar busca e filtro</button>
            )}
          </div>
        )}

        <div className="mt-3 space-y-2">
          {visible.map(u => (
            <div key={u.id} className="flex items-center gap-3 rounded-[20px] border border-transparent bg-[var(--surface-2)]/45 px-3 py-3 transition hover:border-[var(--border)] hover:bg-[var(--surface-2)]/80 sm:px-4">
              <Avatar email={u.email} name={u.name} />
              <div className="min-w-0 flex-1">
                <p className="overflow-hidden whitespace-nowrap font-bold leading-tight font-display" style={fitEmail(displayName(u))} title={u.name ? `${u.name} · ${u.email}` : u.email}>{displayName(u)}</p>
                {u.name && <p className="mt-0.5 overflow-hidden whitespace-nowrap text-xs leading-tight text-[var(--dim)]" style={fitEmail(u.email, 12)} title={u.email}>{u.email}</p>}
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--dim)]">
                  <PlanBadge user={u} />
                  {u.isAdmin && <AdminBadge />}
                  {u.premium && u.premiumUntil && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap"><IconCalendarClock size={13} />Vence em {fmtDate(u.premiumUntil)}</span>
                  )}
                  {u.premium && !u.premiumUntil && <span className="whitespace-nowrap">Sem vencimento</span>}
                </p>
              </div>
              <button
                onClick={() => setDetailId(u.id)}
                aria-label={`Detalhar ${displayName(u)}`}
                className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-full bg-[var(--surface)] px-2.5 text-[13px] font-semibold ring-1 ring-inset ring-[var(--border)] transition hover:text-[var(--accent)] hover:ring-[var(--accent)]/50 font-display sm:px-3.5"
              >
                <span className="hidden sm:inline">Detalhar</span><IconChevronRight size={16} className="text-[var(--dim)]" />
              </button>
            </div>
          ))}
        </div>
      </div>

      </>)}

      {detail && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Detalhe do usuário" onClick={() => setDetailId(null)}>
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-5 shadow-2xl sm:p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-3.5">
              <Avatar email={detail.email} name={detail.name} size={52} />
              <div className="min-w-0 flex-1">
                <h3 className="overflow-hidden whitespace-nowrap text-lg font-extrabold leading-tight tracking-tight font-display" style={fitEmail(displayName(detail), 18)} title={displayName(detail)}>{displayName(detail)}</h3>
                <p className="mt-0.5 overflow-hidden whitespace-nowrap text-sm text-[var(--dim)]" style={fitEmail(detail.email, 14)} title={detail.email}>{detail.email}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <PlanBadge user={detail} full />
                  {detail.isAdmin && <AdminBadge />}
                </div>
              </div>
              <button aria-label="Fechar" onClick={() => setDetailId(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)] transition hover:text-[var(--text)]"><IconX size={17} /></button>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-2.5 text-[13px]">
              {[
                ["Cadastro", fmtDate(detail.createdAt)],
                ["Plano", detail.premium ? "Premium" : "Free"],
                ["Origem", detail.premiumSource ? PREMIUM_SOURCE_LABEL[detail.premiumSource] || detail.premiumSource : "—"],
                ["Início", fmtDate(detail.premiumSince)],
                ["Vencimento", detail.plan === "premium" && !detail.premiumUntil ? "Sem vencimento" : fmtDate(detail.premiumUntil)],
                ["Concedido em", fmtDate(detail.premiumGrantedAt)],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-2xl bg-[var(--surface-2)]/60 px-3.5 py-3">
                  <dt className="truncate text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">{label}</dt>
                  <dd className="mt-1 whitespace-nowrap font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            {detail.premiumGrantedBy && (
              <p className="mt-3 break-all text-xs leading-snug text-[var(--dim)]">Concedido por {detail.premiumGrantedBy}</p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={() => { setDuration("1y"); setError(""); setGrantFor(detail); }} className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13px] font-bold text-white shadow-sm transition hover:brightness-110 font-display" style={{ background: "linear-gradient(135deg,#ff7a1a,#e85d04)" }}>
                <IconCrown size={15} />{detail.premium ? "Alterar duração" : "Tornar Premium"}
              </button>
              {detail.plan === "premium" && (
                <button onClick={() => { setError(""); setConfirmRevoke(detail); }} className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full bg-[var(--surface-2)] px-4 text-[13px] font-semibold text-[var(--danger)] transition hover:bg-red-500/10 font-display">Voltar para Free</button>
              )}
            </div>
          </div>
        </div>
      )}

      {grantFor && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Tornar Premium">
          <div className="w-full max-w-md rounded-[28px] bg-[var(--surface)] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="flex min-w-0 items-center gap-2 text-lg font-extrabold tracking-tight font-display"><IconCrown size={20} className="shrink-0 text-[var(--accent)]" />Tornar Premium</h3>
              <button aria-label="Fechar" disabled={busy} onClick={() => setGrantFor(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)] transition hover:text-[var(--text)]"><IconX size={17} /></button>
            </div>
            <p className="mt-2 break-all text-sm leading-snug text-[var(--dim)]">{displayName(grantFor)} ({grantFor.email}) vira Premium manualmente, sem pagar. Por quanto tempo?</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {DURATIONS.map(([value, label]) => (
                <button key={value} onClick={() => setDuration(value)} aria-pressed={duration === value} className={`min-h-[46px] whitespace-nowrap rounded-2xl px-3 text-sm font-semibold transition font-display ${duration === value ? "text-white shadow-sm" : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"}`} style={duration === value ? { background: "linear-gradient(135deg,#ff7a1a,#e85d04)" } : undefined}>{label}</button>
              ))}
            </div>
            {error && <div className="mt-4"><ModalError message={error} /></div>}
            <button disabled={busy} onClick={() => act({ action: "grantPremium", userId: grantFor.id, duration })} className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50 font-display" style={{ background: "linear-gradient(135deg,#ff7a1a,#e85d04)" }}>
              <IconCrown size={17} />{busy ? "Concedendo…" : "Conceder Premium"}
            </button>
          </div>
        </div>
      )}

      {confirmRevoke && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Voltar para Free">
          <div className="w-full max-w-md rounded-[28px] bg-[var(--surface)] p-5 shadow-2xl sm:p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight font-display"><IconUsers size={20} className="shrink-0 text-[var(--danger)]" />Voltar para Free?</h3>
            <p className="mt-2 break-all text-sm leading-snug text-[var(--dim)]">{displayName(confirmRevoke)} ({confirmRevoke.email}) perde o Premium agora. Os dados da conta não são apagados.</p>
            {error && <div className="mt-4"><ModalError message={error} /></div>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button disabled={busy} onClick={() => setConfirmRevoke(null)} className="min-h-[48px] whitespace-nowrap rounded-2xl bg-[var(--surface-2)] text-sm font-semibold text-[var(--dim)] transition hover:text-[var(--text)] font-display">Cancelar</button>
              <button disabled={busy} onClick={() => act({ action: "revokePremium", userId: confirmRevoke.id })} className="min-h-[48px] whitespace-nowrap rounded-2xl bg-red-500/15 text-sm font-bold text-[var(--danger)] transition hover:bg-red-500/20 disabled:opacity-50 font-display">{busy ? "Voltando…" : "Voltar para Free"}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
