"use client";

import { useCallback, useEffect, useState } from "react";
import {
  IconChartBar, IconDeviceMobile, IconGlobe, IconRefresh,
  IconShoppingBag, IconWorld,
} from "@tabler/icons-react";
import type { VisitPeriods, VisitsPayload } from "@/lib/admin-visits";

// Aba Visualizações da Administração: visitas separadas de landing, app
// de finanças e mercado, para conferir sem depender de relatório.
const fmt = (n: number) => n.toLocaleString("pt-BR");

function PeriodRows({ data }: { data: VisitPeriods }) {
  const rows = [
    ["Hoje", data.today],
    ["Ontem", data.yesterday],
    ["Últimos 7 dias", data.last7],
  ] as const;
  return (
    <div className="mt-4 space-y-2">
      {rows.map(([label, counts]) => (
        <div key={label} className="flex items-baseline justify-between gap-3">
          <span className="whitespace-nowrap text-sm text-[var(--dim)]">{label}</span>
          <span className="whitespace-nowrap text-sm">
            <strong className="font-display text-base font-extrabold">{fmt(counts.visitors)}</strong>{" "}
            visitantes · <strong className="font-display text-base font-extrabold">{fmt(counts.pageviews)}</strong>{" "}
            visualizações
          </span>
        </div>
      ))}
    </div>
  );
}

function SplitRows({ installed, browser }: { installed: VisitPeriods; browser: VisitPeriods }) {
  return (
    <div className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-3 text-sm text-[var(--dim)]">
      <div className="flex items-baseline justify-between gap-3">
        <span className="whitespace-nowrap">App instalado, hoje</span>
        <span className="whitespace-nowrap">
          {fmt(installed.today.visitors)} visitantes · {fmt(installed.today.pageviews)} visualizações
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="whitespace-nowrap">Pelo navegador, hoje</span>
        <span className="whitespace-nowrap">
          {fmt(browser.today.visitors)} visitantes · {fmt(browser.today.pageviews)} visualizações
        </span>
      </div>
    </div>
  );
}

function AreaCard({
  title, hint, Icon, chip, children,
}: {
  title: string; hint: string; Icon: any; chip: string; children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${chip}`}>
          <Icon size={18} />
        </span>
        <div className="min-w-0">
          <div className="truncate font-display text-base font-extrabold leading-tight">{title}</div>
          <div className="truncate text-xs text-[var(--dim)]">{hint}</div>
        </div>
      </div>
      {children}
    </div>
  );
}

export default function AdminVisits() {
  const [data, setData] = useState<VisitsPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/visits");
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error || "Não consegui ler as visitas agora.");
      setData(json);
    } catch (e: any) {
      setError(e.message || "Não consegui ler as visitas agora.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const maxDay = Math.max(1, ...(data?.days || []).map((d) => d.site + d.app + d.market));

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 font-display text-lg font-extrabold leading-tight">
            <IconChartBar size={20} className="shrink-0 text-[var(--accent)]" />
            Visualizações
          </h3>
          <p className="mt-0.5 text-sm text-[var(--dim)]">
            Visitas separadas do site, do app e do mercado.
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-4 text-sm font-semibold transition hover:text-[var(--accent)] disabled:opacity-60"
        >
          <IconRefresh size={16} className={loading ? "animate-spin" : ""} />
          Atualizar
        </button>
      </div>

      {loading && !data ? (
        <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--dim)]">
          Lendo as visitas...
        </div>
      ) : error ? (
        <div className="rounded-[24px] border border-red-500/30 bg-red-500/10 p-5 text-sm">
          <p className="font-semibold">{error}</p>
          <p className="mt-1 text-[var(--dim)]">O restante da Administração continua funcionando.</p>
        </div>
      ) : data?.setupRequired ? (
        <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 text-sm leading-relaxed">
          <p className="font-display text-base font-extrabold">Falta ligar a leitura das visitas</p>
          <p className="mt-2 text-[var(--dim)]">
            A aba está pronta. Para os números aparecerem, falta uma chave de leitura da Vercel
            guardada no servidor do app. Ela é criada no painel da Vercel e colada direto lá,
            nunca aqui no app nem em conversa.
          </p>
        </div>
      ) : data ? (
        <>
          <div className="grid gap-2.5 sm:gap-3 lg:grid-cols-3">
            <AreaCard title="Landing" hint="myfinzy.com.br" Icon={IconWorld} chip="bg-[var(--accent-soft)] text-[var(--accent)]">
              {data.site ? <PeriodRows data={data.site} /> : null}
            </AreaCard>
            <AreaCard title="App de finanças" hint="app.myfinzy.com.br" Icon={IconDeviceMobile} chip="bg-[var(--teal-soft)] text-[var(--teal)]">
              {data.app ? (
                <>
                  <PeriodRows data={data.app} />
                  <SplitRows installed={data.app.installed} browser={data.app.browser} />
                </>
              ) : null}
            </AreaCard>
            <AreaCard title="Mercado" hint="market.myfinzy.com.br" Icon={IconShoppingBag} chip="bg-[var(--surface-2)] text-[var(--dim)]">
              {data.market ? (
                <>
                  <PeriodRows data={data.market} />
                  <SplitRows installed={data.market.installed} browser={data.market.browser} />
                </>
              ) : (
                <p className="mt-4 text-sm leading-relaxed text-[var(--dim)]">
                  {data.marketError || "Sem leitura do mercado por enquanto."}
                </p>
              )}
            </AreaCard>
          </div>

          {data.days.length ? (
            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-display text-base font-extrabold">Visualizações por dia</h4>
                <div className="flex gap-3 text-xs text-[var(--dim)]">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]" />Site</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--teal)]" />App</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--dim)]" />Mercado</span>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-7 items-end gap-2 sm:gap-3">
                {data.days.map((day) => {
                  const total = day.site + day.app + day.market;
                  const height = Math.max(4, Math.round((total / maxDay) * 120));
                  const label = new Date(`${day.date}T12:00:00Z`).toLocaleDateString("pt-BR", {
                    day: "2-digit", month: "2-digit", timeZone: "UTC",
                  });
                  return (
                    <div key={day.date} className="flex min-w-0 flex-col items-center gap-1.5">
                      <span className="text-xs font-bold">{fmt(total)}</span>
                      <div className="flex w-full max-w-[44px] flex-col-reverse overflow-hidden rounded-t-lg bg-[var(--surface-2)]" style={{ height }}>
                        <div className="bg-[var(--accent)]" style={{ height: `${total ? (day.site / total) * 100 : 0}%` }} />
                        <div className="bg-[var(--teal)]" style={{ height: `${total ? (day.app / total) * 100 : 0}%` }} />
                        <div className="bg-[var(--dim)]" style={{ height: `${total ? (day.market / total) * 100 : 0}%` }} />
                      </div>
                      <span className="whitespace-nowrap text-[11px] text-[var(--dim)]">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-[var(--dim)]">
            <IconGlobe size={14} className="mt-0.5 shrink-0" />
            <span>
              Contagem agregada e sem cookies, sem identificar ninguém. Quem usa o app instalado
              e também o navegador pode aparecer nos dois grupos. O dia vira às 21h no horário de
              Salvador, pelo relógio da Vercel.
            </span>
          </p>
        </>
      ) : null}
    </section>
  );
}
