"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  IconActivity, IconAlertTriangle, IconCheck, IconDatabase,
  IconGauge, IconRefresh, IconServer, IconUsers,
} from "@tabler/icons-react";

type Any = any;

const STATUS: Record<string, { label: string; text: string; chip: string; bar: string }> = {
  rapido: {
    label: "Saudável",
    text: "Respondendo rápido",
    chip: "bg-[var(--teal-soft)] text-[var(--teal)] ring-[var(--teal)]/25",
    bar: "var(--teal)",
  },
  atencao: {
    label: "Atenção",
    text: "Um pouco lento agora",
    chip: "bg-amber-500/10 text-amber-600 ring-amber-500/25",
    bar: "#f59e0b",
  },
  lento: {
    label: "Lento",
    text: "Engasgando agora",
    chip: "bg-red-500/10 text-[var(--danger)] ring-[var(--danger)]/25",
    bar: "var(--danger)",
  },
};
const probeLabel: Record<string, string> = {
  rapido: "Rápido",
  atencao: "Atenção",
  lento: "Lento",
};

const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2).replace(".", ",")} s` : `${ms} ms`);
const fmtWhen = (v: string) =>
  new Date(v).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const fmtUptime = (s: number) => {
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
};

export default function Monitoring() {
  const [data, setData] = useState<Any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/admin/monitoring", { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Erro inesperado");
      setData(j);
    } catch (e: Any) {
      setError(e.message || "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const historyStats = useMemo(() => {
    const h = data?.history || [];
    if (!h.length) return null;
    const avgDb = Math.round(h.reduce((s: number, x: Any) => s + x.dbMs, 0) / h.length);
    const worst = h.reduce((a: Any, b: Any) => (b.totalMs > a.totalMs ? b : a), h[0]);
    const slow = h.filter((x: Any) => x.status !== "rapido").length;
    return { avgDb, worst, slow, total: h.length };
  }, [data]);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center gap-2 card rounded-[28px] border border-[var(--border)] bg-[var(--surface)] py-14 text-sm text-[var(--dim)]">
        <IconActivity size={26} className="animate-pulse opacity-60" />
        Medindo o aplicativo…
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="card rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 text-center">
        <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>
        <button onClick={load} className="mt-4 inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-bold text-white font-display" style={{ background: "linear-gradient(135deg,#ff7a1a,#e85d04)" }}>
          <IconRefresh size={16} />Tentar de novo
        </button>
      </div>
    );
  }
  if (!data) return null;

  const st = STATUS[data.status] || STATUS.rapido;
  const maxProbe = Math.max(...data.probes.map((p: Any) => p.ms), 1);
  const cards = [
    { label: "Banco de dados", value: fmtMs(data.probes.find((p: Any) => p.label === "Banco de dados")?.ms ?? 0), hint: "consulta simples", Icon: IconDatabase },
    { label: "Medição total", value: fmtMs(data.totalMs), hint: "todas as partes", Icon: IconGauge },
    { label: "Usuários", value: data.counts.users, hint: "contas criadas", Icon: IconUsers },
    { label: "Registros", value: data.counts.records, hint: "contas e cartões", Icon: IconActivity },
  ];
  const serverRows: [string, string, boolean?][] = [
    ["Versão do app", data.server.version],
    ["Ambiente", data.server.environment],
    ["Região", data.server.region],
    ["Publicação", data.server.commit],
    ["Node", data.server.node],
    ["No ar há", fmtUptime(data.server.uptimeSeconds)],
    ["Memória", `${data.server.memoryMb} MB`],
    ["Espaços e membros", `${data.counts.spaces} espaços · ${data.counts.spaceMembers} membros`, true],
  ];

  return (
    <div className="space-y-4">
      {/* Saúde geral */}
      <div className="relative overflow-hidden card rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full opacity-[0.12] blur-3xl" style={{ background: st.bar }} />
        <div className="relative">
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[20px] text-white shadow-md" style={{ background: `linear-gradient(135deg, ${st.bar}, ${st.bar})` }}>
              {data.status === "rapido" ? <IconCheck size={28} /> : <IconAlertTriangle size={28} />}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="whitespace-nowrap text-xl font-extrabold leading-tight tracking-tight font-display">{st.label}</h3>
              <span className={`mt-1.5 inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${st.chip}`}>{st.text}</span>
            </div>
            <button
              onClick={load}
              disabled={loading}
              className="hidden min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50 font-display sm:inline-flex"
              style={{ background: "linear-gradient(135deg,#ff7a1a,#e85d04)" }}
            >
              <IconRefresh size={16} className={loading ? "animate-spin" : ""} />
              {loading ? "Medindo…" : "Atualizar"}
            </button>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-[var(--dim)] sm:text-sm">
            <span className="block whitespace-nowrap sm:inline">Medido em {fmtWhen(data.measuredAt)}.</span>{" "}
            <span className="block whitespace-nowrap sm:inline">Parte mais demorada: {data.bottleneck.toLowerCase()}.</span>
          </p>
          <button
            onClick={load}
            disabled={loading}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50 font-display sm:hidden"
            style={{ background: "linear-gradient(135deg,#ff7a1a,#e85d04)" }}
          >
            <IconRefresh size={16} className={loading ? "animate-spin" : ""} />
            {loading ? "Medindo…" : "Atualizar"}
          </button>
        </div>
        {error && <p role="alert" className="relative mt-4 rounded-2xl border border-[var(--danger)]/30 bg-red-500/10 px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}
      </div>

      {/* Números principais */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, hint, Icon }) => (
          <div key={label} className="min-w-0 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Icon size={18} /></span>
            <div className="mt-3 whitespace-nowrap text-[22px] font-extrabold leading-none tracking-tight font-display sm:text-[28px]">{value}</div>
            <div className="mt-1.5 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--dim)] sm:text-[11px]">{label}</div>
            <div className="mt-0.5 whitespace-nowrap text-[11px] text-[var(--dim)] sm:text-xs">{hint}</div>
          </div>
        ))}
      </div>

      {/* Tempo de cada parte */}
      <div className="card rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="px-1 text-base font-bold tracking-tight font-display">Tempo de resposta de cada parte</h3>
        <p className="px-1 pt-1 text-xs leading-relaxed text-[var(--dim)]">
          Medido agora, no servidor. Até 500 ms é rápido.
          <span className="block">Até 1,5 s pede atenção. Acima disso, lento.</span>
        </p>
        <div className="mt-4 space-y-3">
          {data.probes.map((p: Any) => {
            const ps = STATUS[p.status] || STATUS.rapido;
            return (
              <div key={p.label} className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="whitespace-nowrap text-[13px] font-semibold sm:text-sm">{p.label}</span>
                  <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-bold font-display sm:gap-2 sm:text-sm">
                    {fmtMs(p.ms)}
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${ps.chip}`}>{probeLabel[p.status]}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(4, Math.round((p.ms / maxProbe) * 100))}%`, background: ps.bar }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Histórico */}
      <div className="card rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="px-1 text-base font-bold tracking-tight font-display">Histórico recente</h3>
        <p className="px-1 pt-1 text-xs leading-relaxed text-[var(--dim)]">
          Uma medição por minuto ao abrir esta aba.
          <span className="block">O histórico apaga após 14 dias.</span>
        </p>
        {historyStats ? (
          <>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5">
              <div className="min-w-0 rounded-2xl bg-[var(--surface-2)]/60 px-2.5 py-3 sm:px-3.5">
                <div className="whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--dim)] sm:text-[11px]">Banco médio</div>
                <div className="mt-1 whitespace-nowrap font-bold font-display">{fmtMs(historyStats.avgDb)}</div>
              </div>
              <div className="min-w-0 rounded-2xl bg-[var(--surface-2)]/60 px-2.5 py-3 sm:px-3.5">
                <div className="whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--dim)] sm:text-[11px]">Pior tempo</div>
                <div className="mt-1 whitespace-nowrap font-bold font-display">{fmtMs(historyStats.worst.totalMs)}</div>
              </div>
              <div className="min-w-0 rounded-2xl bg-[var(--surface-2)]/60 px-2.5 py-3 sm:px-3.5">
                <div className="whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--dim)] sm:text-[11px]">Engasgos</div>
                <div className="mt-1 whitespace-nowrap font-bold font-display">{historyStats.slow} de {historyStats.total}</div>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {data.history.slice(0, 8).map((h: Any) => {
                const hs = STATUS[h.status] || STATUS.rapido;
                return (
                  <div key={h.id} className="flex items-center justify-between gap-2 rounded-[16px] bg-[var(--surface-2)]/45 px-3 py-2.5 text-[13px] sm:gap-3 sm:px-3.5 sm:text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: hs.bar }} />
                      <span className="whitespace-nowrap font-medium">{fmtWhen(h.createdAt)}</span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-[var(--dim)]">
                      banco {fmtMs(h.dbMs)} · total {fmtMs(h.totalMs)}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <p className="mt-4 rounded-2xl bg-[var(--surface-2)]/60 px-4 py-3 text-sm text-[var(--dim)]">
            Ainda sem histórico. As medições aparecem aqui conforme você abre esta aba.
          </p>
        )}
      </div>

      {/* Servidor */}
      <div className="card rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="flex items-center gap-2 px-1 text-base font-bold tracking-tight font-display">
          <IconServer size={18} className="text-[var(--accent)]" />Servidor
        </h3>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-[13px] sm:gap-2.5 lg:grid-cols-4">
          {serverRows.map(([label, value, wide]) => (
            <div key={label} className={`min-w-0 rounded-2xl bg-[var(--surface-2)]/60 px-3 py-3 sm:px-3.5 ${wide ? "col-span-2 lg:col-span-1" : ""}`}>
              <dt className="whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--dim)] sm:text-[11px]">{label}</dt>
              <dd className="mt-1 whitespace-nowrap font-semibold" title={value}>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 rounded-2xl bg-[var(--surface-2)]/60 px-4 py-3 text-xs leading-relaxed text-[var(--dim)]">
          Não disponível neste plano: processador, tráfego em tempo real e erros de outros usuários.
          A instância pode reiniciar sozinha, então o tempo no ar é só dela, não do site.
        </p>
      </div>
    </div>
  );
}
