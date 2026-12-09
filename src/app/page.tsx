"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { IconChartBar, IconCreditCard, IconListCheck, IconLogout, IconMoon, IconPlus, IconSun, IconTarget, IconTrash, IconTrendingUp, IconWallet, IconX, IconDownload, IconCheck } from "@tabler/icons-react";

type Any = any;
const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const addMonths = (m: string, n: number) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1 + n, 1); return monthKey(d); };
const monthDiff = (a: string, b: string) => { const [ay, am] = a.split("-").map(Number); const [by, bm] = b.split("-").map(Number); return (by - ay) * 12 + (bm - am); };
const monthLabel = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); };
const fit = (v: string, base = 28) => ({ fontSize: v.length > 14 ? base * 0.62 : v.length > 11 ? base * 0.78 : base });
const readableOn = (hex?: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? "#18181b" : "#ffffff";
};

async function api(path: string, body?: Any, method = "POST") {
  const r = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Erro inesperado");
  return j;
}

export default function Page() {
  const [user, setUser] = useState<Any>(undefined);
  const [data, setData] = useState<Any>(null);
  const [tab, setTab] = useState("balanco");
  const [month, setMonth] = useState(monthKey());
  const [modal, setModal] = useState<string | null>(null);
  const [form, setForm] = useState<Any>({});
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);
  const [installEvt, setInstallEvt] = useState<Any>(null);
  const [installed, setInstalled] = useState(false);
  const [installHelp, setInstallHelp] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("financas-theme");
    const d = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(d); document.documentElement.classList.toggle("dark", d);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const h = (e: Any) => { e.preventDefault(); setInstallEvt(e); };
    const checkInstalled = () => setInstalled(window.matchMedia("(display-mode: standalone)").matches || !!(navigator as Any).standalone);
    const onInstalled = () => { setInstalled(true); setInstallEvt(null); setInstallHelp(""); };
    checkInstalled();
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", onInstalled);
    const mq = window.matchMedia("(display-mode: standalone)");
    mq.addEventListener?.("change", checkInstalled);
    fetch("/api/auth/status").then(r => r.json()).then(j => setUser(j.user)).catch(() => setUser(null));
    return () => { window.removeEventListener("beforeinstallprompt", h); window.removeEventListener("appinstalled", onInstalled); mq.removeEventListener?.("change", checkInstalled); };
  }, []);

  const load = useCallback(async () => { setData(await api("/api/data", undefined, "GET")); }, []);
  useEffect(() => { if (user) load().catch(e => setError(e.message)); }, [user, load]);

  const act = async (fn: () => Promise<Any>) => { try { setError(""); await fn(); setModal(null); setForm({}); await load(); } catch (e: Any) { setError(e.message); } };
  const post = (type: string, d: Any) => act(() => api("/api/items", { type, data: d }));
  const del = (type: string, id: string) => { if (confirm("Excluir este item?")) act(() => api("/api/items", { type, id }, "DELETE")); };

  const calc = useMemo(() => {
    if (!data) return null;
    const incomes = data.incomes.filter((i: Any) => i.active && (i.recurring || i.month === month));
    const incomeTotal = incomes.reduce((s: number, i: Any) => s + i.amount, 0);
    const cardRows = data.cards.map((c: Any) => {
      const bill = c.bills.find((b: Any) => b.month === month);
      const parcels = c.installments.map((p: Any) => { const idx = monthDiff(p.startMonth, month); return idx >= 0 && idx < p.count ? { ...p, idx, value: p.total / p.count } : null; }).filter(Boolean);
      const parcelTotal = parcels.reduce((s: number, p: Any) => s + p.value, 0);
      return { card: c, bill, parcels, total: (bill?.amount || 0) + parcelTotal, paid: !!bill?.paid };
    });
    const expenses = data.expenses.filter((e: Any) => e.active && (e.kind === "fixed" || e.month === month)).map((e: Any) => ({ ...e, paid: !!e.payments.find((p: Any) => p.month === month && p.paid) }));
    const investments = data.investments.filter((i: Any) => i.active && monthDiff(i.startMonth, month) >= 0).map((i: Any) => ({ ...i, done: !!i.contributions.find((c: Any) => c.month === month && c.done) }));
    const billsTotal = cardRows.reduce((s: number, r: Any) => s + r.total, 0);
    const expTotal = expenses.reduce((s: number, e: Any) => s + e.amount, 0);
    const investPlanned = investments.reduce((s: number, i: Any) => s + i.monthlyAmount, 0);
    const investDone = investments.filter((i: Any) => i.done).reduce((s: number, i: Any) => s + i.monthlyAmount, 0);
    const out = billsTotal + expTotal;
    const paid = cardRows.filter((r: Any) => r.paid).reduce((s: number, r: Any) => s + r.total, 0) + expenses.filter((e: Any) => e.paid).reduce((s: number, e: Any) => s + e.amount, 0);
    const today = new Date(); const isCurrent = month === monthKey();
    const due = [
      ...cardRows.filter((r: Any) => r.total > 0 && !r.paid).map((r: Any) => ({ name: `Fatura ${r.card.name}`, amount: r.total, day: r.card.dueDay })),
      ...expenses.filter((e: Any) => !e.paid && e.dueDay).map((e: Any) => ({ name: e.name, amount: e.amount, day: e.dueDay })),
    ].sort((a, b) => a.day - b.day).map(d => ({ ...d, status: !isCurrent ? "" : d.day < today.getDate() ? "atrasado" : d.day === today.getDate() ? "vence hoje" : d.day - today.getDate() <= 3 ? "falta pouco" : "" }));
    return { incomes, incomeTotal, cardRows, expenses, investments, billsTotal, expTotal, investPlanned, investDone, out, paid, remaining: incomeTotal - out - investPlanned, due };
  }, [data, month]);

  const handleInstall = async () => {
    if (installEvt) {
      installEvt.prompt();
      const choice = await installEvt.userChoice.catch(() => null);
      setInstallEvt(null);
      if (choice?.outcome === "accepted") setInstalled(true);
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setInstallHelp(ios
      ? "No Safari, toque em Compartilhar e depois em \u201cAdicionar à Tela de Início\u201d."
      : "No menu do navegador (três pontinhos), toque em \u201cInstalar app\u201d ou \u201cAdicionar à tela inicial\u201d.");
  };
  const installBanner = !installed && (
    <div className="mb-4">
      <button onClick={handleInstall} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 py-3 font-semibold text-white shadow-sm">
        <IconDownload size={19} /> Instalar app
      </button>
      <p className="mt-1.5 text-center text-xs text-zinc-500">Adicione à tela inicial do celular para abrir como um aplicativo.</p>
      {installHelp && <p className="mt-2 rounded-xl bg-teal-50 px-3 py-2 text-center text-sm text-teal-800 dark:bg-teal-950 dark:text-teal-200">{installHelp}</p>}
    </div>
  );

  if (user === undefined) return <main className="grid min-h-dvh place-items-center">Carregando…</main>;
  if (!user) return <Auth onDone={setUser} installBanner={installBanner} />;

  const tabs = [
    ["balanco", "Balanço", IconChartBar], ["contas", "Contas", IconListCheck], ["cartoes", "Cartões", IconCreditCard],
    ["metas", "Metas", IconTarget], ["investir", "Investir", IconTrendingUp], ["receitas", "Receitas", IconWallet],
  ] as const;
  const F = (k: string) => ({ value: form[k] ?? "", onChange: (e: Any) => setForm({ ...form, [k]: e.target.value }) });
  const open = (m: string, init: Any = {}) => { setForm(init); setModal(m); };

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-5">
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="min-w-0"><h1 className="truncate text-lg font-bold">App de Finanças</h1><p className="truncate text-xs text-zinc-500">{user.email}</p></div>
        <div className="flex shrink-0 gap-2">
          <button aria-label="Alternar tema" className="rounded-full bg-white p-2.5 shadow dark:bg-zinc-900" onClick={() => { const d = !dark; setDark(d); document.documentElement.classList.toggle("dark", d); localStorage.setItem("financas-theme", d ? "dark" : "light"); }}>{dark ? <IconSun size={18} /> : <IconMoon size={18} />}</button>
          <button aria-label="Sair" className="rounded-full bg-white p-2.5 shadow dark:bg-zinc-900" onClick={async () => { await api("/api/auth/logout"); setUser(null); setData(null); }}><IconLogout size={18} /></button>
        </div>
      </header>

      {installBanner}
      <div className="mb-4 flex items-center justify-between rounded-2xl bg-white px-3 py-2 shadow-sm dark:bg-zinc-900">
        <button className="px-2 text-xl" onClick={() => setMonth(addMonths(month, -1))}>‹</button>
        <div className="text-center"><div className="font-semibold capitalize">{monthLabel(month)}</div>{month === monthKey() && <div className="text-xs text-teal-600">mês atual</div>}</div>
        <button className="px-2 text-xl" onClick={() => setMonth(addMonths(month, 1))}>›</button>
      </div>
      {error && <p className="mb-3 rounded-xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
      {!calc ? <p>Carregando dados…</p> : <>
        {tab === "balanco" && <section className="space-y-3">
          {calc.due.some((d: Any) => d.status) && <div className="rounded-2xl bg-orange-100 px-4 py-3 text-sm text-orange-800 dark:bg-orange-950 dark:text-orange-200">⚠️ {calc.due.filter((d: Any) => d.status).length} conta(s) atrasada(s), vencendo hoje ou nos próximos 3 dias.</div>}
          <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-zinc-900">
            <p className="text-sm text-zinc-500">Sobra prevista no mês</p>
            <p className="whitespace-nowrap font-extrabold text-teal-600" style={fit(fmt(calc.remaining), 40)}>{fmt(calc.remaining)}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[["Entra", calc.incomeTotal], ["Sai", calc.out], ["Você guarda", calc.investPlanned]].map(([label, v]: Any) => (
                <div key={label} className="min-w-0 overflow-hidden rounded-xl bg-zinc-100 px-1 py-2 dark:bg-zinc-800"><div className="text-[11px] text-zinc-500">{label}</div><div className="whitespace-nowrap font-bold" style={fit(fmt(v), 14)}>{fmt(v)}</div></div>
              ))}
            </div>
            <p className="mt-2 text-xs text-zinc-500">Contas e aportes usam {calc.incomeTotal ? Math.round(((calc.out + calc.investPlanned) / calc.incomeTotal) * 100) : 0}% da sua renda.</p>
            <div className="mt-4 flex justify-between gap-2 text-sm"><span className="whitespace-nowrap text-teal-600">Pago: {fmt(calc.paid)}</span><span className="whitespace-nowrap text-orange-600">Falta: {fmt(Math.max(0, calc.out - calc.paid))}</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className="h-full bg-teal-500" style={{ width: `${calc.out ? Math.min(100, (calc.paid / calc.out) * 100) : 0}%` }} /></div>
            <div className="mt-4 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <div className="flex justify-between gap-2 text-sm"><span className="whitespace-nowrap text-teal-600">Investido: {fmt(calc.investDone)}</span><span className="whitespace-nowrap text-zinc-500">meta: {fmt(calc.investPlanned)}</span></div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className="h-full bg-teal-500" style={{ width: `${calc.investPlanned ? Math.min(100, (calc.investDone / calc.investPlanned) * 100) : 0}%` }} /></div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[["Faturas", calc.billsTotal], ["Fixos", calc.expenses.filter((e: Any) => e.kind === "fixed").reduce((s: number, e: Any) => s + e.amount, 0)], ["Variáveis", calc.expenses.filter((e: Any) => e.kind === "variable").reduce((s: number, e: Any) => s + e.amount, 0)]].map(([label, v]: Any) => (
              <div key={label} className="min-w-0 overflow-hidden rounded-2xl bg-white px-2 py-3 shadow-sm dark:bg-zinc-900"><div className="text-[11px] uppercase text-zinc-500">{label}</div><div className="whitespace-nowrap font-bold" style={fit(fmt(v), 15)}>{fmt(v)}</div></div>
            ))}
          </div>
          <Card title="Próximos vencimentos">
            {calc.due.length === 0 ? <Empty text="Nada pendente neste mês. 🎉" /> : calc.due.slice(0, 6).map((d: Any, i: number) => (
              <Row key={i} title={d.name} sub={`vence dia ${d.day}${d.status ? ` — ${d.status}` : ""}`} danger={!!d.status} value={fmt(d.amount)} />
            ))}
          </Card>
        </section>}

        {tab === "contas" && <section className="space-y-3">
          <AddBtn label="Novo gasto" onClick={() => open("expense", { kind: "fixed", category: "Contas da casa", month })} />
          <Card title="Contas do mês">
            {calc.cardRows.filter((r: Any) => r.total > 0).map((r: Any) => (
              <Row key={r.card.id} title={`Fatura ${r.card.name}`} sub={`vence dia ${r.card.dueDay}`} value={fmt(r.total)} paid={r.paid} onToggle={() => post("toggleBillPaid", { cardId: r.card.id, month })} />
            ))}
            {calc.expenses.map((e: Any) => (
              <Row key={e.id} title={e.name} sub={`${e.category} · ${e.kind === "fixed" ? "fixo" : "variável"}${e.dueDay ? ` · dia ${e.dueDay}` : ""}`} value={fmt(e.amount)} paid={e.paid} onToggle={() => post("toggleExpensePaid", { expenseId: e.id, month })} onDelete={() => del("expense", e.id)} />
            ))}
            {calc.expenses.length === 0 && calc.cardRows.every((r: Any) => r.total === 0) && <Empty text="Nenhuma conta neste mês ainda." />}
          </Card>
        </section>}

        {tab === "cartoes" && <section className="space-y-3">
          <AddBtn label="Novo cartão" onClick={() => open("card", { color: "#0f766e", dueDay: 10 })} />
          {calc.cardRows.map((r: Any) => (
            <div key={r.card.id} className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-5 pl-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: r.card.color || "#0f766e" }} />
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: r.card.color || "#0f766e", color: readableOn(r.card.color) }}><IconCreditCard size={20} /></span>
                  <div className="min-w-0"><div className="truncate font-bold">{r.card.name}</div><div className="truncate text-sm text-zinc-500 dark:text-zinc-400">{r.card.bank} · vence dia {r.card.dueDay}{r.card.limit ? ` · limite ${fmt(r.card.limit)}` : ""}</div></div>
                </div>
                <button aria-label="Excluir cartão" className="shrink-0 text-zinc-400" onClick={() => del("card", r.card.id)}><IconTrash size={18} /></button></div>
              <div className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">Fatura de {monthLabel(month)}</div>
              <div className="whitespace-nowrap font-extrabold" style={fit(fmt(r.total), 30)}>{fmt(r.total)}</div>
              {r.parcels.map((p: Any) => <div key={p.id} className="mt-1 flex items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-300"><span className="min-w-0 truncate">{p.name} · parcela {p.idx + 1} de {p.count}</span><span className="flex shrink-0 items-center gap-2">{fmt(p.value)}<button aria-label="Excluir parcelamento" className="text-zinc-400" onClick={() => del("installment", p.id)}><IconTrash size={15} /></button></span></div>)}
              <div className="mt-4 grid grid-cols-3 gap-1.5">
                <button className="min-w-0 whitespace-nowrap rounded-xl bg-zinc-100 px-1 py-2 text-[12px] font-semibold tracking-tight dark:bg-zinc-800" onClick={() => open("bill", { cardId: r.card.id, month, amount: r.bill?.amount ?? "" })}>Informar fatura</button>
                <button className="min-w-0 whitespace-nowrap rounded-xl bg-zinc-100 px-1 py-2 text-[12px] font-semibold tracking-tight dark:bg-zinc-800" onClick={() => open("installment", { cardId: r.card.id, startMonth: month, count: 10 })}>Parcelamento</button>
                <button className="min-w-0 whitespace-nowrap rounded-xl px-1 py-2 text-[12px] font-semibold tracking-tight" style={r.paid ? { background: "#0d9488", color: "#ffffff" } : { background: r.card.color || "#0f766e", color: readableOn(r.card.color) }} onClick={() => post("toggleBillPaid", { cardId: r.card.id, month })}>{r.paid ? "Paga ✓" : "Marcar paga"}</button>
              </div>
            </div>
          ))}
          {data.cards.length === 0 && <Empty text="Cadastre seu primeiro cartão, ex.: BB ou Itaú." />}
        </section>}

        {tab === "metas" && <section className="space-y-3">
          <AddBtn label="Nova meta" onClick={() => open("goal", {})} />
          {data.goals.map((g: Any) => { const pct = g.target ? Math.min(100, (g.saved / g.target) * 100) : 0; const monthsLeft = g.deadlineMonth ? Math.max(1, monthDiff(month, g.deadlineMonth) + 1) : null; return (
            <div key={g.id} className="rounded-3xl bg-white p-5 shadow-sm dark:bg-zinc-900">
              <div className="flex justify-between gap-2"><strong className="min-w-0 truncate">{g.name}</strong><button aria-label="Excluir meta" onClick={() => del("goal", g.id)}><IconTrash size={17} /></button></div>
              <p className="mt-1 whitespace-nowrap text-sm" style={fit(`${fmt(g.saved)} de ${fmt(g.target)}`, 15)}>{fmt(g.saved)} de {fmt(g.target)}</p>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className="h-full bg-teal-500" style={{ width: `${pct}%` }} /></div>
              <p className="mt-2 text-xs text-zinc-500">Faltam {fmt(Math.max(0, g.target - g.saved))}{monthsLeft ? ` · guarde ${fmt(Math.max(0, g.target - g.saved) / monthsLeft)}/mês até ${monthLabel(g.deadlineMonth)}` : ""}</p>
              <div className="mt-3 flex gap-2"><button className="min-w-0 flex-1 whitespace-nowrap rounded-xl bg-teal-600 px-2 py-2 text-sm font-semibold text-white" onClick={() => open("adjustGoal", { id: g.id, delta: "" })}>Guardar / retirar</button></div>
            </div>); })}
          {data.goals.length === 0 && <Empty text="Crie uma meta, ex.: reserva de emergência." />}
        </section>}

        {tab === "investir" && <section className="space-y-3">
          <AddBtn label="Novo investimento" onClick={() => open("investment", { startMonth: month })} />
          <p className="text-sm text-zinc-500">Previsto no mês: {fmt(calc.investPlanned)} · guardado: {fmt(calc.investDone)}</p>
          {calc.investments.map((i: Any) => (
            <div key={i.id} className="rounded-3xl bg-white p-5 shadow-sm dark:bg-zinc-900">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><strong className="block truncate">{i.name}</strong><span className="text-sm text-zinc-500">{i.bank}</span></div>
                <div className="shrink-0 text-right"><div className="text-[11px] text-zinc-500">saldo</div><div className="whitespace-nowrap font-extrabold text-teal-600" style={fit(fmt(i.balance), 20)}>{fmt(i.balance)}</div></div></div>
              <p className="mt-2 whitespace-nowrap text-sm" style={fit(`Aporte: ${fmt(i.monthlyAmount)}/mês`, 14)}>Aporte: {fmt(i.monthlyAmount)}/mês</p>
              <button className={`mt-3 w-full whitespace-nowrap rounded-xl py-2.5 text-sm font-semibold ${i.done ? "bg-teal-500 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`} onClick={() => post("toggleContribution", { investmentId: i.id, month })}>
                {i.done ? <span className="inline-flex items-center gap-1"><IconCheck size={16} /> Aporte guardado</span> : "Marcar aporte guardado"}
              </button>
              <div className="mt-2 flex gap-2">
                <button className="min-w-0 flex-1 whitespace-nowrap rounded-xl bg-zinc-100 px-2 py-2 text-sm dark:bg-zinc-800" onClick={() => open("adjustInvestment", { id: i.id, delta: "" })}>Aporte / resgate</button>
                <button className="rounded-xl bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800" aria-label="Excluir investimento" onClick={() => del("investment", i.id)}><IconTrash size={16} /></button>
              </div>
            </div>
          ))}
          {data.investments.length === 0 && <Empty text="Cadastre a Caixinha do Nubank, o Cofrinho do BB ou outro." />}
          <p className="text-xs text-zinc-500">O saldo é o que você informa — sem conexão com o banco. Confira de vez em quando para incluir os rendimentos.</p>
        </section>}

        {tab === "receitas" && <section className="space-y-3">
          <AddBtn label="Nova receita" onClick={() => open("income", { day: 5, recurring: "sim", month })} />
          <Card title="Receitas do mês">
            {calc.incomes.map((i: Any) => <Row key={i.id} title={i.name} sub={`${i.recurring ? "todo mês" : "só neste mês"} · dia ${i.day}`} value={fmt(i.amount)} onDelete={() => del("income", i.id)} />)}
            {calc.incomes.length === 0 && <Empty text="Cadastre seu salário e rendas extras." />}
          </Card>
        </section>}
      </>}

      <nav className="fixed inset-x-0 bottom-0 border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto grid max-w-md grid-cols-6">
          {tabs.map(([key, label, Icon]) => (
            <button key={key} onClick={() => setTab(key)} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${tab === key ? "font-bold text-orange-600" : "text-zinc-500"}`}><Icon size={21} />{label}</button>
          ))}
        </div>
      </nav>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setModal(null)}>
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl dark:bg-zinc-900" onClick={e => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{({ income: "Nova receita", card: "Novo cartão", bill: "Informar fatura", installment: "Nova compra parcelada", expense: "Novo gasto", goal: "Nova meta", investment: "Novo investimento", adjustGoal: "Guardar / retirar", adjustInvestment: "Aporte / resgate" } as Any)[modal]}</h2>
              <button aria-label="Fechar" onClick={() => setModal(null)}><IconX size={20} /></button></div>
            <form className="space-y-3" onSubmit={e => { e.preventDefault();
              if (modal === "income") post("income", { ...form, recurring: form.recurring !== "nao" });
              else if (modal === "adjustGoal" || modal === "adjustInvestment") post(modal, form);
              else post(modal, form);
            }}>
              {modal === "income" && <><div><label>Nome</label><input required placeholder="Salário, renda extra…" {...F("name")} /></div><div><label>Valor (R$)</label><input required type="number" step="0.01" min="0" {...F("amount")} /></div><div><label>Dia que cai</label><input type="number" min="1" max="31" {...F("day")} /></div><div><label>Repete todo mês?</label><select {...F("recurring")}><option value="sim">Sim</option><option value="nao">Não, só neste mês</option></select></div></>}
              {modal === "card" && <><div><label>Nome do cartão</label><input required placeholder="Ourocard, Click…" {...F("name")} /></div><div><label>Banco</label><input placeholder="Banco do Brasil, Itaú, Nubank…" {...F("bank")} /></div><div className="grid grid-cols-2 gap-2"><div><label>Vencimento (dia)</label><input type="number" min="1" max="31" {...F("dueDay")} /></div><div><label>Fechamento (dia)</label><input type="number" min="1" max="31" {...F("closingDay")} /></div></div><div><label>Limite (R$, opcional)</label><input type="number" step="0.01" min="0" {...F("limit")} /></div><div><label>Cor</label><input type="color" className="h-11 p-1" {...F("color")} /></div></>}
              {modal === "bill" && <><p className="text-sm text-zinc-500">Valor da fatura fora das parcelas cadastradas (as parcelas entram sozinhas).</p><div><label>Valor (R$)</label><input required type="number" step="0.01" min="0" {...F("amount")} /></div></>}
              {modal === "installment" && <><div><label>O que você parcelou</label><input required placeholder="Geladeira, celular…" {...F("name")} /></div><div><label>Valor total (R$)</label><input required type="number" step="0.01" min="0" {...F("total")} /></div><div className="grid grid-cols-2 gap-2"><div><label>Nº de parcelas</label><input required type="number" min="1" max="60" {...F("count")} /></div><div><label>Primeira parcela</label><input required type="month" {...F("startMonth")} /></div></div></>}
              {modal === "expense" && <><div><label>Nome</label><input required placeholder="Aluguel, energia, mercado…" {...F("name")} /></div><div><label>Valor (R$)</label><input required type="number" step="0.01" min="0" {...F("amount")} /></div><div className="grid grid-cols-2 gap-2"><div><label>Tipo</label><select {...F("kind")}><option value="fixed">Fixo (todo mês)</option><option value="variable">Variável (este mês)</option></select></div><div><label>Vencimento (dia)</label><input type="number" min="1" max="31" {...F("dueDay")} /></div></div><div><label>Categoria</label><input {...F("category")} /></div></>}
              {modal === "goal" && <><div><label>Nome da meta</label><input required placeholder="Reserva, viagem…" {...F("name")} /></div><div><label>Valor alvo (R$)</label><input required type="number" step="0.01" min="0" {...F("target")} /></div><div><label>Já guardado (R$)</label><input type="number" step="0.01" min="0" {...F("saved")} /></div><div><label>Prazo (mês, opcional)</label><input type="month" {...F("deadlineMonth")} /></div></>}
              {modal === "investment" && <><div><label>Nome</label><input required placeholder="Caixinha, Cofrinho…" {...F("name")} /></div><div><label>Banco</label><input placeholder="Nubank, Banco do Brasil…" {...F("bank")} /></div><div><label>Saldo atual (R$)</label><input type="number" step="0.01" min="0" {...F("balance")} /></div><div><label>Aporte mensal (R$)</label><input type="number" step="0.01" min="0" {...F("monthlyAmount")} /></div><div><label>Começando em</label><input required type="month" {...F("startMonth")} /></div></>}
              {(modal === "adjustGoal" || modal === "adjustInvestment") && <div><label>Valor (use negativo para retirar)</label><input required type="number" step="0.01" {...F("delta")} /></div>}
              <button className="w-full rounded-xl bg-orange-600 py-3 font-semibold text-white">Salvar</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function Card({ title, children }: Any) { return <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-zinc-900"><h2 className="mb-2 font-bold">{title}</h2>{children}</div>; }
function Empty({ text }: Any) { return <p className="py-3 text-sm text-zinc-500">{text}</p>; }
function AddBtn({ label, onClick }: Any) { return <button onClick={onClick} className="flex w-full items-center justify-center gap-1 rounded-2xl bg-orange-600 py-3 font-semibold text-white"><IconPlus size={18} />{label}</button>; }
function Row({ title, sub, value, paid, danger, onToggle, onDelete }: Any) {
  return <div className="flex items-center gap-2 border-b border-zinc-100 py-3 last:border-0 dark:border-zinc-800">
    {onToggle && <button aria-label={paid ? "Desmarcar pago" : "Marcar pago"} onClick={onToggle} className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border ${paid ? "border-teal-500 bg-teal-500 text-white" : "border-zinc-300 text-transparent dark:border-zinc-700"}`}><IconCheck size={16} /></button>}
    <div className="min-w-0 flex-1"><div className={`truncate font-medium ${paid ? "text-zinc-400 line-through" : ""}`}>{title}</div><div className={`truncate text-xs ${danger ? "font-semibold text-orange-600" : "text-zinc-500"}`}>{sub}</div></div>
    <div className="shrink-0 whitespace-nowrap font-bold" style={fit(value, 15)}>{value}</div>
    {onDelete && <button aria-label="Excluir" className="shrink-0 text-zinc-400" onClick={onDelete}><IconTrash size={16} /></button>}
  </div>;
}

function Auth({ onDone, installBanner }: Any) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  return <main className="grid min-h-dvh place-items-center px-4">
    <form className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-sm dark:bg-zinc-900" onSubmit={async e => { e.preventDefault(); setBusy(true); setError("");
      try { const j = await api(`/api/auth/${mode}`, { email, password }); onDone({ email: j.email }); } catch (err: Any) { setError(err.message); } finally { setBusy(false); } }}>
      <div className="mb-1 flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 font-extrabold text-white">R$</span><h1 className="text-xl font-bold">App de Finanças</h1></div>
      <p className="mb-5 text-sm text-zinc-500">Cartões, contas, metas e investimentos num só lugar.</p>
      {installBanner}
      <div className="mb-4 grid grid-cols-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
        {(["login", "register"] as const).map(m => <button type="button" key={m} onClick={() => setMode(m)} className={`rounded-lg py-2 text-sm font-semibold ${mode === m ? "bg-white shadow dark:bg-zinc-900" : "text-zinc-500"}`}>{m === "login" ? "Entrar" : "Criar conta"}</button>)}
      </div>
      <div className="space-y-3">
        <div><label>E-mail</label><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div><label>Senha</label><input required type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} /></div>
        {error && <p className="rounded-xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-orange-600 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}</button>
      </div>
    </form>
  </main>;
}
