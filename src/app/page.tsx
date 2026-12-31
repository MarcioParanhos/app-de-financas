"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Spaces from "@/components/Spaces";
import Admin from "@/components/Admin";
import PurchaseSimulator from "@/components/PurchaseSimulator";
import UpdateNotice from "@/components/UpdateNotice";
import { AppOpeningSkeleton, BalanceSkeleton } from "@/components/BalanceSkeleton";
import ModalError from "@/components/ModalError";
import { FinancialHealthCard, FinancialHealthScreen } from "@/components/FinancialHealth";
import { computeFinancialHealth } from "@/lib/financial-health";
import { EmotionChips, EmotionPatternsScreen, EmotionTag } from "@/components/Emotion";
import { computeEmotionPatterns } from "@/lib/emotion";
import { fmtMoney, isDiscreetHidden, setDiscreetHidden } from "@/lib/discreet";
import EmailDomainHint from "@/components/EmailDomainHint";
import { checkEmailDomain } from "@/lib/email-domain";
import { historyRows, historyDiff } from "@/lib/history";
import { checkMoneyInput, formatMoneyInput, parseMoneyInput } from "@/lib/money-input";
import { LimitNote, PlanBadge, PremiumBadge, PremiumInviteModal, type PremiumInviteState } from "@/components/Premium";
import { FREE_LIMITS, shouldShowEmailConfirmation, type PremiumFeature } from "@/lib/plan";
import { NO_DOCUMENTS_OR_BANK_DATA_SHORT } from "@/lib/legal";
import { IconChartBar, IconCreditCard, IconListCheck, IconLogout, IconMoon, IconPlus, IconSun, IconTarget, IconTrash, IconTrendingUp, IconWallet, IconX, IconDownload, IconCheck, IconChevronDown, IconFileTypePdf, IconAlertTriangle, IconChevronLeft, IconChevronRight, IconPencil, IconDots, IconSettings, IconMail, IconLock, IconEye, IconEyeOff, IconArrowRight, IconShieldCheck, IconShoppingCart, IconRefresh, IconLink, IconUnlink, IconUsers, IconUser, IconShieldCheck as IconAdmin, IconFileExport, IconFileText, IconCrown, IconConfetti, IconBulb, IconShoppingBag, IconLayoutGrid, IconHeartbeat, IconHeart } from "@tabler/icons-react";

type Any = any;
// Reserva enquanto os dados carregam. A lista de verdade vem do banco,
// editável na Administração, aba Listas suspensas.
const CATEGORIES = ["Contas da casa", "Mercado", "Transporte", "Saúde", "Lazer", "Educação", "Assinaturas", "Outros"];
const CARD_COLORS = ["#0f766e", "#e85d04", "#eab308", "#7c3aed", "#2563eb", "#db2777", "#16a34a", "#27272a"];
const fmt = fmtMoney;
// Valor compacto e inteiro para coluna estreita (histórico no celular):
// "R$ 1,5" com a unidade "mil" embaixo. Nunca corta o número nem usa
// reticências. O valor cheio continua no aria-label do gráfico e no
// desktop, onde a coluna é larga.
const fmtCompact = (v: number): { main: string; unit: string } => {
  if (isDiscreetHidden()) return { main: "R$ ••••", unit: "" };
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  const one = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace(/,0$/, "");
  if (abs < 1000) return { main: `${sign}R$ ${Math.round(abs).toLocaleString("pt-BR")}`, unit: "" };
  if (abs < 100000) return { main: `${sign}R$ ${one(abs / 1000)}`, unit: "mil" };
  if (abs < 1000000) return { main: `${sign}R$ ${Math.round(abs / 1000).toLocaleString("pt-BR")}`, unit: "mil" };
  return { main: `${sign}R$ ${one(abs / 1000000)}`, unit: "mi" };
};
const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const addMonths = (m: string, n: number) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1 + n, 1); return monthKey(d); };
const monthDiff = (a: string, b: string) => { const [ay, am] = a.split("-").map(Number); const [by, bm] = b.split("-").map(Number); return (by - ay) * 12 + (bm - am); };
const monthLabel = (m: string) => { const [y, mo] = m.split("-").map(Number); const label = new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); return label.charAt(0).toUpperCase() + label.slice(1); };
const fit = (v: string, base = 28) => ({ fontSize: v.length > 13 ? base * 0.62 : v.length > 10 ? base * 0.78 : base });
// Fonte adaptativa para caber em uma linha só, sem quebrar nem truncar com "..."
const fitLine = (v: string, base: number, budget: number, min = 10) => ({ fontSize: Math.max(min, Math.min(base, budget / Math.max(1, v.length))) });
const readableOn = (hex?: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? "#18181b" : "#ffffff";
};

// Sobra mudando de valor sem pular: conta do valor anterior ao novo
// em menos de meio segundo. Quem prefere menos movimento vê o valor
// final direto. O leitor de tela ouve só o valor final.
// Último valor mostrado da sobra, guardado fora do componente para a
// contagem continuar certa mesmo trocando de aba e voltando.
let lastSobraShown: number | null = null;
function AnimatedMoney({ value }: { value: number }) {
  const [shown, setShown] = useState(() => lastSobraShown ?? value);
  const prevRef = useRef(lastSobraShown ?? value);
  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = value;
    lastSobraShown = value;
    if (from === value) { setShown(value); return; }
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    let raf = 0;
    const start = performance.now();
    const dur = 450;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(from + (value - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span aria-label={fmt(value)}><span aria-hidden="true">{fmt(shown)}</span></span>;
}

async function api(path: string, body?: Any, method = "POST") {
  const r = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err: Any = new Error(j.error || "Erro inesperado");
    err.code = j.code; err.feature = j.feature;
    err.suggestedEmail = j.suggestedEmail; err.suggestedDomain = j.suggestedDomain;
    throw err;
  }
  return j;
}

export default function Page() {
  const [user, setUser] = useState<Any>(undefined);
  const [data, setData] = useState<Any>(null);
  const [tab, setTab] = useState("balanco");
  const [month, setMonth] = useState(monthKey());
  const [modal, setModal] = useState<string | null>(null);
  const [form, setForm] = useState<Any>({});
  // Erro e estado de salvar da janelinha aberta: a mensagem fica
  // dentro dela, perto do botão Salvar, nunca atrás do modal.
  const [modalError, setModalError] = useState("");
  const [modalBusy, setModalBusy] = useState(false);
  const modalBusyRef = useRef(false);
  // Fechamento suave da janelinha: ela sai com movimento curto antes
  // de sumir, sem atrasar o toque nem segurar o salvamento.
  const [modalClosing, setModalClosing] = useState(false);
  const modalClosingRef = useRef(false);
  const closeModal = useCallback(() => {
    if (modalClosingRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setModal(null); return; }
    modalClosingRef.current = true;
    setModalClosing(true);
    window.setTimeout(() => { modalClosingRef.current = false; setModalClosing(false); setModal(null); }, 160);
  }, []);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);
  const [installEvt, setInstallEvt] = useState<Any>(null);
  const [installed, setInstalled] = useState(false);
  const [installHelp, setInstallHelp] = useState("");
  const [installDismissed, setInstallDismissed] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfMsg, setPdfMsg] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [namePromptDismissed, setNamePromptDismissed] = useState(false);
  // Primeiros passos fechado no X: preferência deste aparelho, por
  // conta, no mesmo padrão do aviso de nome. Null até ler, para o
  // card não piscar para quem já fechou.
  const [firstStepsDismissed, setFirstStepsDismissed] = useState<boolean | null>(null);
  // Modo discreto: um toque oculta os valores, outro mostra. Só
  // exibição, preferência deste aparelho por conta, sem migration.
  const [discreet, setDiscreet] = useState(false);
  const [contasKind, setContasKind] = useState<"fixed" | "variable">("fixed");
  const [market, setMarket] = useState<Any>(null);
  const [marketCode, setMarketCode] = useState("");
  const [marketBusy, setMarketBusy] = useState(false);
  const [marketMsg, setMarketMsg] = useState("");
  const [marketOpening, setMarketOpening] = useState(false);
  const [marketOpenError, setMarketOpenError] = useState("");
  // Botão do mercado no Balanço e na lateral: a pessoa escolhe se ele
  // aparece. A preferência fica neste aparelho, por conta, no mesmo
  // padrão do aviso de nome. Null enquanto ainda não leu a preferência,
  // para o botão não piscar para quem ocultou.
  const [marketButtonVisible, setMarketButtonVisible] = useState<boolean | null>(null);
  const marketOpeningTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [confirmState, setConfirmState] = useState<Any>(null);
  const [premiumInvite, setPremiumInvite] = useState<PremiumInviteState>(null);
  const [verifyMsg, setVerifyMsg] = useState("");
  const [verifyError, setVerifyError] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendMsg, setResendMsg] = useState("");
  const [resendError, setResendError] = useState(false);
  const [simulator, setSimulator] = useState<Any>(null);
  // Folha "Mais" do menu inferior mobile: guarda Saúde financeira,
  // Como você gastou, Receitas, Investir e Espaços para a barra
  // caber com cinco destinos folgados.
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreClosing, setMoreClosing] = useState(false);
  const moreClosingRef = useRef(false);
  const closeMore = useCallback(() => {
    if (moreClosingRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setMoreOpen(false); return; }
    moreClosingRef.current = true;
    setMoreClosing(true);
    window.setTimeout(() => { moreClosingRef.current = false; setMoreClosing(false); setMoreOpen(false); }, 160);
  }, []);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeMore(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen, closeMore]);

  useEffect(() => {
    const saved = localStorage.getItem("financas-theme");
    const d = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(d); document.documentElement.classList.toggle("dark", d);
    const h = (e: Any) => { e.preventDefault(); setInstallEvt(e); };
    const checkInstalled = () => setInstalled(window.matchMedia("(display-mode: standalone)").matches || !!(navigator as Any).standalone);
    const onInstalled = () => { setInstalled(true); setInstallEvt(null); setInstallHelp(""); };
    checkInstalled();
    setInstallDismissed(sessionStorage.getItem("myfinzy-install-dismissed") === "1");
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", onInstalled);
    const mq = window.matchMedia("(display-mode: standalone)");
    mq.addEventListener?.("change", checkInstalled);
    fetch("/api/auth/status").then(r => r.json()).then(j => setUser(j.user)).catch(() => setUser(null));
    return () => { window.removeEventListener("beforeinstallprompt", h); window.removeEventListener("appinstalled", onInstalled); mq.removeEventListener?.("change", checkInstalled); };
  }, []);

  // Link de confirmação de e-mail (?verifyToken=...): confirma na
  // abertura, limpa o endereço e recarrega o estado da conta.
  // Vale logado ou não: quem confirma a troca continua na conta.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("verifyToken");
    if (!t) return;
    window.history.replaceState(null, "", window.location.pathname);
    api("/api/auth/verify-email", { token: t })
      .then(async j => {
        setVerifyError(false);
        setVerifyMsg(j.message || "E-mail confirmado.");
        const st = await fetch("/api/auth/status").then(r => r.json()).catch(() => null);
        if (st?.user) setUser(st.user);
      })
      .catch(e => { setVerifyError(true); setVerifyMsg(e.message); });
  }, []);

  const load = useCallback(async () => { setData(await api("/api/data", undefined, "GET")); }, []);
  useEffect(() => { if (user) load().catch(e => setError(e.message)); }, [user, load]);
  useEffect(() => {
    if (user?.email) {
      setNamePromptDismissed(localStorage.getItem(`myfinzy-name-prompt-dismissed:${user.email}`) === "1");
      setFirstStepsDismissed(localStorage.getItem(`myfinzy-first-steps-dismissed:${user.email}`) === "1");
      setMarketButtonVisible(localStorage.getItem(`myfinzy-market-button-hidden:${user.email}`) !== "1");
      const savedDiscreet = localStorage.getItem(`myfinzy-discreet:${user.email}`) === "1";
      setDiscreetHidden(savedDiscreet);
      setDiscreet(savedDiscreet);
    } else {
      setDiscreetHidden(false);
      setDiscreet(false);
    }
  }, [user?.email]);
  // Ao voltar do mercado, o botão nunca pode ficar preso em
  // "Abrindo…": páginas restauradas do cache do navegador, foco
  // voltando para a janela e aba visível de novo resetam o estado.
  useEffect(() => {
    const reset = () => {
      if (marketOpeningTimer.current) { clearTimeout(marketOpeningTimer.current); marketOpeningTimer.current = null; }
      setMarketOpening(false);
    };
    const onVisible = () => { if (document.visibilityState === "visible") reset(); };
    window.addEventListener("pageshow", reset);
    window.addEventListener("focus", reset);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("focus", reset);
      document.removeEventListener("visibilitychange", onVisible);
      if (marketOpeningTimer.current) clearTimeout(marketOpeningTimer.current);
    };
  }, []);
  const toggleDiscreet = () => {
    const next = !discreet;
    setDiscreetHidden(next);
    setDiscreet(next);
    if (user?.email) {
      if (next) localStorage.setItem(`myfinzy-discreet:${user.email}`, "1");
      else localStorage.removeItem(`myfinzy-discreet:${user.email}`);
    }
  };
  const toggleMarketButton = () => {
    const next = marketButtonVisible === false;
    setMarketButtonVisible(next);
    if (user?.email) {
      if (next) localStorage.removeItem(`myfinzy-market-button-hidden:${user.email}`);
      else localStorage.setItem(`myfinzy-market-button-hidden:${user.email}`, "1");
    }
  };
  useEffect(() => {
    if (!modal && !confirmState && !settingsOpen && !premiumInvite && !simulator) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (simulator) setSimulator(null);
      
      else if (premiumInvite) setPremiumInvite(null);
      else if (confirmState) setConfirmState(null);
      else if (modal && !modalBusyRef.current) closeModal();
      else setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, confirmState, settingsOpen, premiumInvite, simulator, closeModal]);
  // Integração com o app de mercado: ao abrir, sincroniza o total da lista.
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const status = await api("/api/integration/market", undefined, "GET");
        setMarket(status);
        if (status.connected && status.premium) { setMarket(await api("/api/integration/market", { action: "sync" })); await load(); }
      } catch { /* sem conexão com o mercado: o app segue normal */ }
    })();
  }, [user, load]);
  const marketAct = async (action: string, extra: Any = {}) => {
    setMarketBusy(true); setMarketMsg("");
    try {
      setMarket(await api("/api/integration/market", { action, ...extra }));
      if (action === "connect") { setMarketCode(""); setMarketMsg("Mercado conectado. O total já entrou nos variáveis."); }
      if (action === "sync") setMarketMsg("Total atualizado.");
      if (action === "disconnect") setMarketMsg("Desconectado. O lançamento deste mês ficou.");
      if (action === "dismiss") setMarketMsg("");
      if (action === "undismiss") setMarketMsg("");
      await load();
    } catch (e: Any) { if (e.code === "premium_required") setPremiumInvite({ feature: e.feature || "market" }); else setMarketMsg(e.message); } finally { setMarketBusy(false); }
  };
  // Abrir o app de mercado já logado: o servidor gera uma passagem
  // curta de uso único e o mercado troca essa passagem pela sessão
  // dele, sem pedir e-mail e senha de novo. Conta Free também vai
  // com passagem e cai na tela de benefício Premium do mercado.
  const openMarket = async () => {
    if (marketOpening) return;
    setMarketOpening(true); setMarketOpenError("");
    // Rede de segurança: mesmo se nada mais acontecer, o botão volta
    // ao normal sozinho em poucos segundos.
    if (marketOpeningTimer.current) clearTimeout(marketOpeningTimer.current);
    marketOpeningTimer.current = setTimeout(() => setMarketOpening(false), 6000);
    try {
      const j = await api("/api/integration/market-handoff", {});
      if (!j.url) throw new Error("Não consegui abrir o mercado agora.");
      // Nova janela ou aba: o MyFinzy continua aberto atrás e, no
      // Android, é a forma que dá ao sistema a chance de entregar o
      // endereço ao app de mercado instalado, quando ele reconhece o
      // link. Navegar na mesma janela a partir de outro subdomínio
      // sempre cai na aba do navegador. Se a nova janela for
      // bloqueada, abre na mesma janela como reserva.
      const opened = window.open(j.url, "_blank");
      if (opened) {
        try { opened.opener = null; } catch { /* janela já entregue ao sistema */ }
        setMarketOpening(false);
      } else {
        window.location.href = j.url;
      }
    } catch (e: Any) {
      setMarketOpening(false);
      setMarketOpenError(e.message || "Não consegui abrir o mercado agora. Tente de novo.");
    }
  };

  const act = async (fn: () => Promise<Any>) => {
    // Com a janelinha aberta, o erro aparece dentro dela e o que a
    // pessoa digitou fica preservado. O botão mostra Salvando e o
    // toque duplo não duplica o lançamento.
    const inModal = !!modal;
    if (inModal && modalBusyRef.current) return;
    if (inModal) { modalBusyRef.current = true; setModalBusy(true); setModalError(""); }
    else setError("");
    try {
      await fn();
      if (inModal) { closeModal(); setForm({}); setModalError(""); }
      await load();
    } catch (e: Any) {
      if (e.code === "premium_required") { setModal(null); setModalClosing(false); modalClosingRef.current = false; setPremiumInvite({ feature: e.feature || "goals" }); }
      else if (inModal) setModalError(e.message || "Não consegui salvar agora. Confira os dados e tente de novo.");
      else setError(e.message);
    } finally {
      if (inModal) { modalBusyRef.current = false; setModalBusy(false); }
    }
  };
  const premium = !!user?.premium;
  const openPremium = (feature: PremiumFeature) => setPremiumInvite({ feature });
  const post = (type: string, d: Any) => act(() => api("/api/items", { type, data: d }));
  // Confirmação no modal próprio do app (nada de confirm() do navegador).
  const askConfirm = (opts: Any) => setConfirmState(opts);
  const del = (type: string, id: string, name?: string) => {
    const titles: Any = { expense: "Excluir gasto?", income: "Excluir receita?", card: "Excluir cartão?", installment: "Excluir parcelamento?", goal: "Excluir meta?", investment: "Excluir investimento?" };
    askConfirm({
      title: titles[type] || "Excluir este item?",
      message: name ? `\u201c${name}\u201d será excluído e essa ação não pode ser desfeita.` : "Essa ação não pode ser desfeita.",
      confirmLabel: "Excluir",
      danger: true,
      onConfirm: () => act(() => api("/api/items", { type, id }, "DELETE")),
    });
  };

  const calc = useMemo(() => {
    if (!data) return null;
    const incomes = data.incomes.filter((i: Any) => i.active && (i.recurring || i.month === month));
    const incomeTotal = incomes.reduce((s: number, i: Any) => s + i.amount, 0);
    const cardRows = data.cards.map((c: Any) => {
      const bill = c.bills.find((b: Any) => b.month === month);
      const parcels = c.installments.map((p: Any) => { const idx = monthDiff(p.startMonth, month); return idx >= 0 && idx < p.count ? { ...p, idx, value: p.total / p.count } : null; }).filter(Boolean);
      const parcelTotal = parcels.reduce((s: number, p: Any) => s + p.value, 0);
      // Fatura informada é a parte fora das parcelas cadastradas.
      const total = (bill?.amount || 0) + parcelTotal;
      return { card: c, bill, parcels, parcelTotal, total, paid: !!bill?.paid };
    });
    const expenses = data.expenses.filter((e: Any) => e.active && (e.kind === "fixed" ? (!e.month || e.month <= month) : e.month === month)).map((e: Any) => ({ ...e, paid: e.kind === "variable" || !!e.payments.find((p: Any) => p.month === month && p.paid) }));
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
      ...expenses.filter((e: Any) => e.kind === "fixed" && !e.paid && e.dueDay).map((e: Any) => ({ name: e.name, amount: e.amount, day: e.dueDay })),
    ].sort((a, b) => a.day - b.day).map(d => ({ ...d, status: !isCurrent ? "" : d.day < today.getDate() ? "atrasado" : d.day === today.getDate() ? "vence hoje" : d.day - today.getDate() <= 3 ? "falta pouco" : "" }));
    const byCategory = new Map<string, number>();
    expenses.forEach((e: Any) => { const c = e.category || "Outros"; byCategory.set(c, (byCategory.get(c) || 0) + e.amount); });
    if (billsTotal > 0) byCategory.set("Cartões", (byCategory.get("Cartões") || 0) + billsTotal);
    const ranked = [...byCategory.entries()].map(([name, amount]) => ({ name, amount })).filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount);
    const spending = ranked.length > 5
      ? [...ranked.slice(0, 4), { name: "Demais categorias", amount: ranked.slice(4).reduce((s, c) => s + c.amount, 0) }]
      : ranked;
    return { incomes, incomeTotal, cardRows, expenses, investments, billsTotal, expTotal, investPlanned, investDone, out, paid, remaining: incomeTotal - out - investPlanned, due, spending };
  }, [data, month]);

  const health = useMemo(() => data ? computeFinancialHealth(data, month, user?.createdAt ? String(user.createdAt).slice(0, 7) : null, new Date(), fmtMoney) : null, [data, month, user?.createdAt, discreet]);
  // Padrões de emoção e consumo do mês que a pessoa está vendo.
  // A marcação não entra na nota da saúde, só nesta leitura.
  const emotionPatterns = useMemo(() => data ? computeEmotionPatterns(data, month, fmtMoney) : null, [data, month, discreet]);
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
  const installBanner = !installed && !installDismissed && (
    <div className="mb-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconDownload size={19} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold font-display">Instalar o MyFinzy</p>
          <p className="mt-0.5 text-xs leading-snug text-[var(--dim)]">Adicione à tela inicial para abrir como um aplicativo.</p>
        </div>
        <button onClick={handleInstall} className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full bg-[var(--accent)] px-3.5 text-[13px] font-semibold text-[var(--on-accent)] font-display">Instalar</button>
        <button type="button" aria-label="Fechar aviso de instalar" title="Agora não" onClick={() => { setInstallDismissed(true); sessionStorage.setItem("myfinzy-install-dismissed", "1"); }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-2)]"><IconX size={15} /></button>
      </div>
      {installHelp && <p className="mt-3 rounded-xl bg-[var(--teal-soft)] px-3 py-2 text-sm leading-snug text-[var(--teal)]">{installHelp}</p>}
    </div>
  );

  if (user === undefined) return <><AppOpeningSkeleton /><UpdateNotice /></>;
  if (!user) return <><Auth onDone={setUser} installBanner={installBanner} verifyMsg={verifyMsg} verifyError={verifyError} /><UpdateNotice /></>;

  const tabs = [
    ["balanco", "Balanço", IconChartBar], ["contas", "Contas", IconListCheck], ["cartoes", "Cartões", IconCreditCard],
    ["metas", "Metas", IconTarget], ["investir", "Investir", IconTrendingUp], ["receitas", "Receitas", IconWallet], ["espacos", "Espaços", IconUsers], ["saude", "Saúde financeira", IconHeartbeat], ["emocao", "Como você gastou", IconHeart],
  ] as const;
  // Menu inferior mobile: cinco destinos na barra e o restante na
  // folha "Mais". Quem está em Receitas, Investir ou Espaços vê o
  // Mais ativo, para nunca perder onde está.
  const mobileTabs = tabs.slice(0, 4);
  const moreTabs = [
    ["saude", "Saúde financeira", "Sua nota de 0 a 100 e o que mais pesa.", IconHeartbeat],
    ["emocao", "Como você gastou", "Padrões entre emoção e consumo, só para você.", IconHeart],
    ["receitas", "Receitas", "Salário e rendas que entram no mês.", IconWallet],
    ["investir", "Investir", "Aportes e saldo das suas reservas.", IconTrendingUp],
    ["espacos", "Espaços", "Planejamento em grupo, separado do seu.", IconUsers],
  ] as const;
  const moreActive = moreTabs.some(([k]) => k === tab);
  const mobileActiveIndex = moreActive ? 4 : mobileTabs.findIndex(([k]) => k === tab);
  const F = (k: string) => ({ value: form[k] ?? "", onChange: (e: Any) => { setModalError(""); setForm({ ...form, [k]: e.target.value }); } });
  // Campo de dinheiro: aceita digitar 1.500,00 e mostra o valor já
  // salvo formatado ao editar. Sem type number, para o navegador
  // não barrar a vírgula em silêncio.
  const FM = (k: string) => ({
    value: typeof form[k] === "number" ? formatMoneyInput(form[k]) : form[k] ?? "",
    onChange: (e: Any) => { setModalError(""); setForm({ ...form, [k]: e.target.value }); },
  });
  const set = (k: string, v: Any) => { setModalError(""); setForm({ ...form, [k]: v }); };
  const open = (m: string, init: Any = {}) => { setForm(init); setModalError(""); setModalClosing(false); modalClosingRef.current = false; setModal(m); };
  const categories: string[] = data?.dropdowns?.expenseCategories?.length ? data.dropdowns.expenseCategories : CATEGORIES;
  const defaultCategory = (kind: string) => {
    const preferred = kind === "variable" ? "Outros" : "Contas da casa";
    return categories.includes(preferred) ? preferred : categories[0];
  };

  // Conferência da janelinha antes de enviar: valor em dinheiro do
  // jeito brasileiro, nome preenchido e dia válido. Se algo estiver
  // errado, a explicação aparece dentro da janelinha e nada do que
  // a pessoa digitou se perde.
  const submitModal = () => {
    if (modalBusyRef.current) return;
    const fail = (message: string) => setModalError(message);
    const name = String(form.name ?? "").trim();
    const dayCheck = (raw: Any, label: string) => {
      if (raw === "" || raw === null || raw === undefined) return { value: "", error: "" };
      const n = Number(String(raw).trim());
      return Number.isInteger(n) && n >= 1 && n <= 31
        ? { value: n, error: "" }
        : { value: "", error: `Informe ${label} com um dia de 1 a 31.` };
    };
    const monthCheck = (raw: Any, label: string) =>
      /^\d{4}-(0[1-9]|1[0-2])$/.test(String(raw ?? ""))
        ? ""
        : `Informe ${label}.`;

    if (modal === "income") {
      if (!name) return fail("Informe o nome da receita. Exemplo: Salário.");
      const amount = checkMoneyInput(form.amount, { label: "o valor da receita", required: true });
      if (amount.error) return fail(amount.error);
      const day = dayCheck(form.day, "o dia que cai");
      if (day.error) return fail(day.error);
      post(form.id ? "updateIncome" : "income", { ...form, name, amount: amount.value, day: day.value || 5, recurring: form.recurring !== "nao" });
    } else if (modal === "expense") {
      if (!name) return fail(form.kind === "variable" ? "Informe o nome do gasto. Exemplo: Mercado." : "Informe o nome da conta. Exemplo: Aluguel.");
      const amount = checkMoneyInput(form.amount, { label: "o valor", required: true });
      if (amount.error) return fail(amount.error);
      const dueDay = form.kind === "variable" ? { value: "", error: "" } : dayCheck(form.dueDay, "o vencimento");
      if (dueDay.error) return fail(dueDay.error);
      // Gasto variável novo pertence ao mês escolhido na janelinha,
      // que nasce no mês que a pessoa está vendo. Sem mês válido,
      // não salva: nada de cair no mês atual em silêncio.
      if (!form.id && form.kind === "variable") {
        const monthError = monthCheck(form.month ?? month, "o mês do gasto");
        if (monthError) return fail(monthError);
      }
      setContasKind(form.kind === "variable" ? "variable" : "fixed");
      post(form.id ? "updateExpense" : "expense", { ...form, name, amount: amount.value, category: form.category ?? defaultCategory(form.kind === "variable" ? "variable" : "fixed"), month: form.month ?? month, dueDay: dueDay.value, emotion: form.kind === "variable" ? (form.emotion ?? null) : null });
    } else if (modal === "card") {
      if (!name) return fail("Informe o nome do cartão. Exemplo: Ourocard.");
      const limit = checkMoneyInput(form.limit, { label: "o limite", allowZero: true });
      if (limit.error) return fail(limit.error);
      const dueDay = dayCheck(form.dueDay, "o vencimento");
      if (dueDay.error) return fail(dueDay.error);
      const closingDay = dayCheck(form.closingDay, "o fechamento");
      if (closingDay.error) return fail(closingDay.error);
      post(form.id ? "updateCard" : "card", { ...form, name, bank: String(form.bank ?? "").trim(), limit: limit.value ?? "", dueDay: dueDay.value || 10, closingDay: closingDay.value });
    } else if (modal === "bill") {
      const amount = checkMoneyInput(form.amount, { label: "o valor da fatura fora das parcelas", required: true, allowZero: true });
      if (amount.error) return fail(amount.error);
      post("bill", { ...form, amount: amount.value });
    } else if (modal === "installment") {
      if (!name) return fail("Informe o que você parcelou. Exemplo: Geladeira.");
      const total = checkMoneyInput(form.total, { label: "o valor total", required: true });
      if (total.error) return fail(total.error);
      const count = Number(String(form.count ?? "").trim());
      if (!Number.isInteger(count) || count < 1 || count > 60) return fail("Informe o número de parcelas, de 1 a 60.");
      const monthError = monthCheck(form.startMonth, "o mês da primeira parcela");
      if (monthError) return fail(monthError);
      post("installment", { ...form, name, total: total.value, count, emotion: form.emotion ?? null });
    } else if (modal === "goal") {
      if (!name) return fail("Informe o nome da meta. Exemplo: Reserva.");
      const target = checkMoneyInput(form.target, { label: "o valor alvo", required: true });
      if (target.error) return fail(target.error);
      const saved = checkMoneyInput(form.saved, { label: "o valor já guardado", allowZero: true });
      if (saved.error) return fail(saved.error);
      post("goal", { ...form, name, target: target.value, saved: saved.value ?? 0 });
    } else if (modal === "investment") {
      if (!name) return fail("Informe o nome do investimento. Exemplo: Caixinha.");
      const balance = checkMoneyInput(form.balance, { label: "o saldo atual", allowZero: true });
      if (balance.error) return fail(balance.error);
      const monthlyAmount = checkMoneyInput(form.monthlyAmount, { label: "o aporte mensal", allowZero: true });
      if (monthlyAmount.error) return fail(monthlyAmount.error);
      const monthError = monthCheck(form.startMonth, "o mês em que começa");
      if (monthError) return fail(monthError);
      post("investment", { ...form, name, bank: String(form.bank ?? "").trim(), balance: balance.value ?? 0, monthlyAmount: monthlyAmount.value ?? 0 });
    } else if (modal === "addExpense") {
      const delta = checkMoneyInput(form.delta, { label: "o valor a adicionar", required: true });
      if (delta.error) return fail(delta.error);
      post("addToExpense", { id: form.id, delta: delta.value });
    } else if (modal === "adjustGoal" || modal === "adjustInvestment") {
      const delta = checkMoneyInput(form.delta, { label: "o valor", required: true, allowNegative: true });
      if (delta.error) return fail(delta.error);
      post(modal, { ...form, delta: delta.value });
    } else if (modal) {
      post(modal, form);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-[calc(8.75rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:mx-0 lg:ml-[264px] lg:w-[calc(100%-264px)] lg:max-w-none lg:px-10 lg:pb-12 lg:pt-9 lg:desktop-shell 2xl:px-14 min-[1750px]:px-24">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-[var(--surface)] px-5 py-7 lg:flex lg:desktop-sidebar">
        <div className="flex min-w-0 items-center gap-2.5 px-1 lg:desktop-brand"><Logo size={42} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-1"><span className="whitespace-nowrap text-lg font-bold leading-tight font-display">MyFinzy</span><PlanBadge premium={premium} trial={!!user.trial} trialDays={user.trialDaysLeft || 0} /></div><div className="overflow-hidden whitespace-nowrap text-xs leading-snug text-[var(--dim)]" style={fitLine(user.name || user.email, 12, 300, 9.5)} title={user.email}>{user.name || user.email}</div></div></div>
        <p className="mt-8 px-4 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--dim)]/80 lg:desktop-nav-label">Menu principal</p>
        <nav aria-label="Seções do MyFinzy" className="mt-3 space-y-1.5">
          {tabs.map(([key, label, Icon]) => (
            <button key={key} onClick={() => setTab(key)} aria-current={tab === key ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-[15px] font-semibold transition-all hover:translate-x-0.5 font-display lg:desktop-nav ${tab === key ? "bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm ring-1 ring-[var(--accent)]/15 lg:desktop-nav-active" : "text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"}`}><Icon size={21} className="shrink-0" /><span className="min-w-0 flex-1 truncate text-left">{label}</span>{key === "investir" && !premium && <IconCrown size={15} className="shrink-0 text-[var(--accent)]" aria-label="Recurso Premium" />}</button>
          ))}
        </nav>
        {marketButtonVisible && <button onClick={openMarket} disabled={marketOpening} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-[var(--teal-soft)] px-4 py-3.5 text-[15px] font-bold text-[var(--teal)] transition-all hover:translate-x-0.5 disabled:opacity-60 font-display">
          <IconShoppingCart size={21} className="shrink-0" />
          <span className="min-w-0 flex-1 whitespace-nowrap text-left">{marketOpening ? "Abrindo mercado…" : "App de mercado"}</span>
          {!premium && <IconCrown size={15} className="shrink-0" aria-label="Benefício Premium" />}
          <IconArrowRight size={16} className="shrink-0" />
        </button>}
        <div className="mt-auto space-y-1.5 border-t border-[var(--border)] pt-5 lg:desktop-sidebar-foot">
          <button aria-pressed={discreet} aria-label={discreet ? "Modo discreto ligado, mostrar valores" : "Modo discreto desligado, ocultar valores"} title={discreet ? "Mostrar valores" : "Ocultar valores"} className={`flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-[13px] font-semibold font-display lg:desktop-nav ${discreet ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"}`} onClick={toggleDiscreet}>{discreet ? <IconEyeOff size={19} className="shrink-0" /> : <IconEye size={19} className="shrink-0" />}<span className="min-w-0 flex-1 whitespace-nowrap text-left">Modo discreto</span><span className="shrink-0 whitespace-nowrap text-[11px] font-bold">{discreet ? "Ligado" : "Desligado"}</span></button>
          <button className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] font-display lg:desktop-nav" onClick={() => { const d = !dark; setDark(d); document.documentElement.classList.toggle("dark", d); localStorage.setItem("financas-theme", d ? "dark" : "light"); }}>{dark ? <IconSun size={20} className="shrink-0" /> : <IconMoon size={20} className="shrink-0" />}{dark ? "Tema claro" : "Tema escuro"}</button>
          {user.isAdmin && <button onClick={() => setTab("admin")} aria-current={tab === "admin" ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold font-display lg:desktop-nav ${tab === "admin" ? "bg-[var(--accent-soft)] text-[var(--accent)] lg:desktop-nav-active" : "text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"}`}><IconAdmin size={20} className="shrink-0" />Administração</button>}
          <button className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] font-display lg:desktop-nav" onClick={() => setSettingsOpen(true)}><IconSettings size={20} className="shrink-0" />Configurações</button>
          <p className="px-4 pt-4 text-[10px] leading-none text-[var(--dim)]/70">Developer by Marcio Paranhos</p>
        </div>
      </aside>
      <header className="mb-5 flex items-center justify-between gap-1.5 lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-1.5"><Logo size={34} /><div className="min-w-0 flex-1"><h1 className="flex flex-wrap items-center gap-x-1.5 gap-y-1"><span className="whitespace-nowrap text-[17px] font-bold leading-tight font-display">MyFinzy</span><PlanBadge premium={premium} trial={!!user.trial} trialDays={user.trialDaysLeft || 0} /></h1><p className="overflow-hidden whitespace-nowrap text-xs leading-snug text-[var(--dim)]" style={fitLine(user.name || user.email, 12, 300, 9.5)} title={user.email}>{user.name || user.email}</p></div></div>
        <div className="flex shrink-0 gap-1">
          <button aria-pressed={discreet} aria-label={discreet ? "Modo discreto ligado, mostrar valores" : "Modo discreto desligado, ocultar valores"} title={discreet ? "Mostrar valores" : "Ocultar valores"} className={`grid h-10 w-10 place-items-center rounded-full border ${discreet ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`} onClick={toggleDiscreet}>{discreet ? <IconEyeOff size={19} /> : <IconEye size={19} />}</button>
          <button aria-label="Alternar tema" className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]" onClick={() => { const d = !dark; setDark(d); document.documentElement.classList.toggle("dark", d); localStorage.setItem("financas-theme", d ? "dark" : "light"); }}>{dark ? <IconSun size={18} /> : <IconMoon size={18} />}</button>
          {user.isAdmin && <button aria-label="Administração" title="Administração" className={`grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] ${tab === "admin" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--surface)] text-[var(--dim)]"}`} onClick={() => setTab(tab === "admin" ? "balanco" : "admin")}><IconAdmin size={18} /></button>}
          <button aria-label="Configurações" title="Configurações" className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]" onClick={() => setSettingsOpen(true)}><IconSettings size={18} /></button>
        </div>
      </header>

      {installBanner}
      {verifyMsg && (
        <div role="status" className={`mb-4 flex items-start gap-3 rounded-3xl border p-4 ${verifyError ? "border-red-500/30 bg-red-500/5" : "border-[var(--border)] bg-[var(--surface)]"}`}>
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${verifyError ? "bg-red-500/10 text-[var(--danger)]" : "bg-[var(--teal-soft)] text-[var(--teal)]"}`}>{verifyError ? <IconAlertTriangle size={19} /> : <IconCheck size={19} />}</span>
          <p className="min-w-0 flex-1 text-sm font-semibold leading-snug">{verifyMsg}</p>
          <button aria-label="Fechar aviso" onClick={() => setVerifyMsg("")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-2)]"><IconX size={15} /></button>
        </div>
      )}
      {shouldShowEmailConfirmation(user) && (
        <div className="mb-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:max-w-2xl">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconMail size={19} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-balance text-sm font-bold leading-snug font-display">{user.pendingEmail ? "Confirme seu novo e-mail" : "Confirme seu e-mail"}</p>
              <p className="mt-0.5 text-balance text-[13px] leading-snug text-[var(--dim)]">
                {user.pendingEmail
                  ? <>Enviamos um link para <strong className="break-all">{user.pendingEmail}</strong>. A troca só vale depois de confirmar por lá.</>
                  : user.premium
                    ? "Confirmar libera entrar no app de mercado."
                    : "Seu teste grátis acabou. Confirmar libera assinar o Premium e voltar ao app de mercado."}
              </p>
              {resendMsg && <p role="status" className={`mt-2 text-[13px] font-semibold leading-snug ${resendError ? "text-[var(--danger)]" : "text-[var(--teal)]"}`}>{resendMsg}</p>}
            </div>
          </div>
          <button disabled={resendBusy} onClick={async () => {
            setResendBusy(true); setResendMsg(""); setResendError(false);
            try { const j = await api("/api/auth/resend-verification", {}); setResendError(j.sent === false); setResendMsg(j.message || "Link enviado."); }
            catch (e: Any) { setResendError(true); setResendMsg(e.message); }
            finally { setResendBusy(false); }
          }} className="ml-[52px] mt-3 inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)] disabled:opacity-50 font-display">
            {resendBusy ? "Enviando…" : "Reenviar link"}
          </button>
        </div>
      )}
      {tab === "balanco" && !user.name && !namePromptDismissed && (
        <div className="relative mb-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:flex sm:items-center sm:gap-4 sm:p-4 sm:pr-12 lg:max-w-2xl">
          <div className="flex min-w-0 flex-1 items-start gap-3 pr-8 sm:pr-0">
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconUser size={19} /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug font-display sm:text-[15px]">Como você quer ser chamado?</p>
              <p className="mt-0.5 max-w-md text-[13px] leading-snug text-[var(--dim)]">Adicione seu nome para aparecer nos Espaços.</p>
            </div>
          </div>
          <button onClick={() => setSettingsOpen(true)} className="ml-[52px] mt-3 inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)] font-display sm:ml-0 sm:mt-0">Adicionar nome</button>
          <button aria-label="Dispensar aviso" title="Agora não" onClick={() => { setNamePromptDismissed(true); localStorage.setItem(`myfinzy-name-prompt-dismissed:${user.email}`, "1"); }} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-2)]"><IconX size={15} /></button>
        </div>
      )}
      <div className={`hidden lg:flex lg:min-h-[72px] lg:items-center lg:pr-[468px] ${(tab === "admin" || tab === "espacos") ? "lg:mb-7" : ""}`}>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)] lg:desktop-eyebrow">MyFinzy · {monthLabel(month)}</p>
          <h1 className="mt-1 truncate text-[28px] font-extrabold leading-none tracking-tight font-display lg:desktop-title">{{ balanco: "Balanço", contas: "Contas", cartoes: "Cartões", metas: "Metas", investir: "Investir", receitas: "Receitas", espacos: "Espaços", saude: "Saúde financeira", emocao: "Como você gastou", admin: "Administração" }[tab]}</h1>
          <p className="mt-1.5 truncate text-sm text-[var(--dim)] lg:desktop-subtitle">{{ balanco: "Acompanhe sua sobra, pagamentos e próximos vencimentos.", contas: "Contas fixas e gastos variáveis do dia a dia, separados em abas.", cartoes: "Faturas, parcelamentos e vencimentos dos seus cartões.", metas: "Acompanhe o progresso dos seus objetivos.", investir: "Aportes mensais e saldo das suas reservas.", receitas: "Salário e rendas extras que entram no mês.", espacos: "Planejamento em grupo, separado das suas finanças pessoais.", saude: "Sua nota de 0 a 100, o que compõe e o próximo passo.", emocao: "Padrões entre emoção e consumo, pelo que você marcou.", admin: "Usuários e planos, sem mostrar as finanças de ninguém." }[tab]}</p>
        </div>
      </div>
      {tab !== "espacos" && tab !== "admin" && <div className="sticky top-2 z-40 mb-5 flex items-center justify-between gap-2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-md backdrop-blur-xl backdrop-saturate-150 lg:static lg:backdrop-blur-none lg:-mt-[72px] lg:mb-9 lg:ml-auto lg:w-[440px] lg:rounded-[20px] lg:p-2.5 lg:desktop-monthbar">
        <button aria-label="Mês anterior" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]" onClick={() => setMonth(addMonths(month, -1))}><IconChevronLeft size={20} /></button>
        <div className="min-w-0 flex-1 text-center"><div className="truncate font-bold font-display">{monthLabel(month)}</div><div className="h-4 text-xs font-medium text-[var(--teal)]">{month === monthKey() ? "mês atual" : ""}</div></div>
        <button aria-label="Próximo mês" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]" onClick={() => setMonth(addMonths(month, 1))}><IconChevronRight size={20} /></button>
      </div>}
      {error && <p role="alert" className="mb-4 rounded-2xl border border-[var(--danger)]/30 bg-red-500/10 px-4 py-3 text-sm leading-snug text-[var(--danger)]">{error}</p>}
      {!calc ? <BalanceSkeleton /> : <>
        {tab === "balanco" && <section className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:space-y-0">
          {(() => {
            const hasIncome = data.incomes.some((i: Any) => i.active);
            const hasFixed = data.expenses.some((e: Any) => e.active && e.kind === "fixed");
            const marketDone = !!market?.connected;
            const showSteps = !hasIncome || !hasFixed;
            const trialUntil = user.trial && user.premiumUntil ? new Date(user.premiumUntil).toLocaleDateString("pt-BR") : null;
            if (!showSteps || firstStepsDismissed !== false) return null;
            const stepRow = (done: boolean, title: string, sub: string, action: () => void) => (
              <button type="button" onClick={action} className="flex w-full items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-left">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${done ? "bg-[var(--teal)] text-white" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}>{done ? <IconCheck size={16} stroke={3} /> : <IconArrowRight size={16} stroke={2.6} />}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-bold leading-snug font-display ${done ? "text-[var(--dim)] line-through" : ""}`}>{title}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-[var(--dim)]">{sub}</span>
                </span>
              </button>
            );
            return (
              <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:col-span-12 lg:rounded-[24px] lg:px-7 lg:py-6">
                <button type="button" aria-label="Fechar Primeiros passos" title="Fechar" onClick={() => { setFirstStepsDismissed(true); localStorage.setItem(`myfinzy-first-steps-dismissed:${user.email}`, "1"); }} className="absolute right-2.5 top-2.5 grid h-11 w-11 place-items-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] lg:right-4 lg:top-4"><IconX size={18} /></button>
                {showSteps && <>
                  <p className="pr-12 text-base font-extrabold leading-snug font-display">Primeiros passos</p>
                  <p className="mt-1 pr-12 text-sm leading-snug text-[var(--dim)]">Comece pelo que entra, depois pelo que sai todo mês. Leva poucos minutos.</p>
                  <div className="mt-3 space-y-2 lg:grid lg:grid-cols-3 lg:gap-3 lg:space-y-0">
                    {stepRow(hasIncome, "1. Cadastre quanto você recebe", "Salário ou outra renda do mês.", () => open("income", { day: 5, recurring: "sim", month }))}
                    {stepRow(hasFixed, "2. Cadastre uma conta fixa", "Aluguel, energia, internet e afins.", () => { setContasKind("fixed"); open("expense", { kind: "fixed", category: defaultCategory("fixed"), month }); })}
                    {stepRow(marketDone, "3. Conheça o app de mercado", "Lista de compras inclusa no teste grátis.", openMarket)}
                  </div>
                </>}
                {trialUntil && (
                  <p className={`${showSteps ? "mt-3" : ""} flex items-start gap-2 rounded-2xl bg-[var(--teal-soft)] px-4 py-3 text-[13px] font-semibold leading-snug text-[var(--teal)]`}>
                    <IconCrown size={16} className="mt-px shrink-0" />
                    <span>Teste grátis de Premium até {trialUntil}{user.trialDaysLeft ? `, ${user.trialDaysLeft === 1 ? "falta 1 dia" : `faltam ${user.trialDaysLeft} dias`}` : ""}. Sem cartão e sem cobrança automática. Quando acabar, você escolhe se assina.</span>
                  </p>
                )}
              </div>
            );
          })()}
          {calc.due.some((d: Any) => d.status) && (() => { const n = calc.due.filter((d: Any) => d.status).length; const late = calc.due.some((d: Any) => d.status === "atrasado"); return <div role="alert" className="flex items-center gap-2.5 rounded-2xl bg-[var(--accent-soft)] px-4 py-3 text-[13px] font-semibold leading-snug text-[var(--accent)] lg:col-span-12 lg:rounded-[20px] lg:px-5 lg:py-3.5 lg:text-sm lg:desktop-alert"><IconAlertTriangle size={18} className="shrink-0" /><span className="min-w-0">{n} {n === 1 ? "conta" : "contas"} {late ? "atrasada(s) ou vencendo" : "vencendo em até 3 dias"}</span></div>; })()}
          <SectionHeader title="Resumo do mês" action={<button disabled={pdfBusy} onClick={async () => { if (!premium) { openPremium("pdf"); return; } setPdfBusy(true); setPdfMsg(""); try { const { downloadMonthPdf } = await import("@/lib/pdf"); await downloadMonthPdf({ user, month, calc, goals: data.goals }); setPdfMsg("PDF gerado com sucesso."); setTimeout(() => setPdfMsg(""), 5000); } catch { setError("Não consegui gerar o PDF. Tente de novo."); } finally { setPdfBusy(false); } }} className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--teal-soft)] px-3.5 text-[13px] font-semibold text-[var(--teal)] disabled:opacity-50 font-display"><IconFileTypePdf size={16} />{pdfBusy ? "Gerando…" : "PDF do mês"}{!premium && <IconCrown size={13} className="shrink-0" aria-label="Recurso Premium" />}</button>} />
          {pdfMsg && <p role="status" aria-live="polite" className="flex items-center gap-2 rounded-2xl bg-[var(--teal-soft)] px-4 py-3 text-sm font-semibold text-[var(--teal)] lg:col-span-12"><IconCheck size={16} className="shrink-0" />{pdfMsg}</p>}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:col-span-7 lg:rounded-[28px] lg:p-9 lg:desktop-hero xl:col-span-8">
            <p className="text-sm text-[var(--dim)] lg:text-[11px] lg:font-bold lg:uppercase lg:tracking-[0.18em]">Sobra prevista no mês</p>
            <p className="whitespace-nowrap font-extrabold text-[var(--teal)] font-display lg:mt-1.5 lg:desktop-hero-value" style={fit(fmt(calc.remaining), 40)}><AnimatedMoney value={calc.remaining} /></p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[["Entra", calc.incomeTotal], ["Sai", calc.out], ["Você guarda", calc.investPlanned]].map(([label, v]: Any) => (
                <div key={label} className="min-w-0 overflow-hidden rounded-2xl bg-[var(--surface-2)] px-2 py-2.5 lg:rounded-[20px] lg:px-5 lg:py-4 lg:desktop-tile lg:desktop-stat"><div className="text-[11px] text-[var(--dim)]">{label}</div><div className="whitespace-nowrap font-bold font-display" style={fit(fmt(v), 14)}>{fmt(v)}</div></div>
              ))}
            </div>
            <p className="mt-2 text-xs text-[var(--dim)]">Contas e aportes usam {calc.incomeTotal ? Math.round(((calc.out + calc.investPlanned) / calc.incomeTotal) * 100) : 0}% da sua renda.</p>
            <div className="mt-4 flex justify-between gap-2 text-sm"><span className="whitespace-nowrap text-[var(--teal)]">Pago: {fmt(calc.paid)}</span><span className="whitespace-nowrap text-[var(--accent)]">Falta: {fmt(Math.max(0, calc.out - calc.paid))}</span></div>
            <div className="mt-1 h-3.5 overflow-hidden rounded-full bg-[var(--accent-soft)] lg:mt-2 lg:h-3 lg:desktop-progress"><div className="mf-progress-fill h-full bg-[var(--teal)] lg:desktop-progress-fill" style={{ width: `${calc.out ? Math.min(100, (calc.paid / calc.out) * 100) : 0}%` }} /></div>
            <div className="mt-4 border-t border-[var(--border)] pt-3 ">
              <div className="flex justify-between gap-2 text-sm"><span className="whitespace-nowrap text-[var(--teal)]">Investido: {fmt(calc.investDone)}</span><span className="whitespace-nowrap text-[var(--dim)]">meta: {fmt(calc.investPlanned)}</span></div>
              <div className="mt-1 h-3.5 overflow-hidden rounded-full bg-[var(--accent-soft)] lg:mt-2 lg:h-3 lg:desktop-progress"><div className="mf-progress-fill h-full bg-[var(--teal)] lg:desktop-progress-fill" style={{ width: `${calc.investPlanned ? Math.min(100, (calc.investDone / calc.investPlanned) * 100) : 0}%` }} /></div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 lg:col-span-5 lg:grid-cols-1 lg:grid-rows-3 lg:gap-3 xl:col-span-4">
            {[["Faturas", calc.billsTotal], ["Fixos", calc.expenses.filter((e: Any) => e.kind === "fixed").reduce((s: number, e: Any) => s + e.amount, 0)], ["Variáveis", calc.expenses.filter((e: Any) => e.kind === "variable").reduce((s: number, e: Any) => s + e.amount, 0)]].map(([label, v]: Any) => (
              <div key={label} className="min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-3 py-4 lg:flex lg:flex-col lg:items-start lg:justify-center lg:gap-2 lg:rounded-[24px] lg:px-8 lg:py-6 lg:desktop-card lg:desktop-kpi lg:desktop-stat"><div className="text-[11px] uppercase text-[var(--dim)] lg:desktop-kpi-label">{label}</div><div className="whitespace-nowrap font-bold font-display" style={fit(fmt(v), 15)}>{fmt(v)}</div></div>
            ))}
          </div>
          {health && <FinancialHealthCard health={health} onOpen={() => setTab("saude")} />}
          {marketButtonVisible && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 lg:col-span-12 lg:rounded-[20px] lg:px-5 lg:py-3 lg:desktop-card">
              <div className="flex items-center gap-2.5 lg:gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconShoppingCart size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 whitespace-nowrap text-sm font-bold leading-tight font-display">MyFinzy Market{!premium && <span className="hidden min-[480px]:block"><PremiumBadge /></span>}</p>
                  <p className="mt-0.5 hidden whitespace-nowrap text-xs leading-tight text-[var(--dim)] min-[480px]:block">{premium ? "Lista de compras com entrada direta." : "Lista de compras inclusa no Premium."}</p>
                </div>
                <button type="button" onClick={openMarket} disabled={marketOpening} className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 text-[13px] font-bold text-[var(--on-accent)] disabled:opacity-60 font-display lg:min-h-[40px] lg:px-4">
                  {marketOpening ? "Abrindo…" : <><span className="min-[480px]:hidden">Abrir</span><span className="hidden min-[480px]:inline">Abrir mercado</span></>}<IconArrowRight size={14} className="shrink-0" />
                </button>
                <button type="button" onClick={toggleMarketButton} aria-label="Ocultar botão do mercado" title="Ocultar botão do mercado" className="hidden h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] min-[400px]:grid"><IconEyeOff size={16} /></button>
              </div>
              {marketOpenError && <p role="alert" className="mt-2 rounded-xl bg-red-500/10 px-3 py-2 text-xs leading-snug text-[var(--danger)]">{marketOpenError}</p>}
            </div>
          )}
          <SpendingCard spending={calc.spending} total={calc.out} />
          <HistoryCard data={data} month={month} premium={premium} onPremium={() => openPremium("history")} accountStartMonth={user.createdAt ? String(user.createdAt).slice(0, 7) : null} />
          <Card title="Próximos vencimentos">
            {calc.due.length === 0 ? <Empty text="Nada pendente neste mês." icon={<IconConfetti size={19} className="shrink-0 text-[var(--teal)]" />} /> : <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 2xl:grid-cols-3">{calc.due.slice(0, 6).map((d: Any, i: number) => (
              <Row key={i} title={d.name} sub={`Vence dia ${d.day}${d.status ? ` · ${d.status}` : ""}`} danger={!!d.status} value={fmt(d.amount)} />
            ))}</div>}
          </Card>
        </section>}

        {tab === "contas" && (() => {
          const fixed = calc.expenses.filter((e: Any) => e.kind === "fixed");
          const variable = calc.expenses.filter((e: Any) => e.kind === "variable");
          const list = contasKind === "fixed" ? fixed : variable;
          const sum = (rows: Any[], f: (e: Any) => boolean = () => true) => rows.filter(f).reduce((acc: number, e: Any) => acc + e.amount, 0);
          return <section className="space-y-3 lg:space-y-6">
          <SectionHeader title="Contas do mês" action={contasKind === "fixed"
            ? <AddBtn label="Nova fixa" onClick={() => open("expense", { kind: "fixed", category: defaultCategory("fixed"), month })} />
            : <AddBtn label="Novo gasto" onClick={() => open("expense", { kind: "variable", category: defaultCategory("variable"), month })} />} />
          <div role="tablist" aria-label="Tipo de gasto" className="relative grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1 lg:max-w-xl lg:rounded-[22px] lg:p-1.5 lg:desktop-tabs">
            <span aria-hidden="true" className="mf-tab-indicator pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-6px)] rounded-xl bg-[var(--accent)] shadow-sm lg:bottom-1.5 lg:left-1.5 lg:top-1.5 lg:w-[calc(50%-7px)] lg:rounded-2xl lg:desktop-tab-active" style={{ transform: contasKind === "variable" ? "translateX(calc(100% + 4px))" : "translateX(0)" }} />
            {([["fixed", `Fixas (${fixed.length})`], ["variable", `Variáveis (${variable.length})`]] as const).map(([kind, label]) => (
              <button type="button" role="tab" aria-selected={contasKind === kind} key={kind} onClick={() => setContasKind(kind)}
                className={`relative z-10 min-h-[42px] min-w-0 whitespace-nowrap rounded-xl px-2 py-2.5 text-sm font-semibold font-display lg:min-h-[48px] lg:rounded-2xl lg:text-[15px] ${contasKind === kind ? "text-[var(--on-accent)]" : "text-[var(--dim)] lg:hover:text-[var(--text)]"}`}>{label}</button>
            ))}
          </div>
          <button type="button" onClick={() => setSimulator({})} className="flex w-full items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-left transition-colors hover:border-[var(--accent)] min-[400px]:gap-3 min-[400px]:px-4 lg:max-w-xl lg:rounded-[22px] lg:px-5 lg:py-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconShoppingBag size={19} /></span>
            <span className="min-w-0 flex-1">
              <span className="block whitespace-nowrap text-[14px] font-extrabold leading-tight font-display min-[400px]:text-[15px]">Posso comprar isso?</span>
              <span className="mt-0.5 block whitespace-nowrap text-[12px] leading-tight text-[var(--dim)]">Simule antes de parcelar</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--accent)] px-2.5 py-1.5 text-[12px] min-[400px]:px-3 font-bold text-[var(--on-accent)] font-display">Simular<IconArrowRight size={13} /></span>
          </button>
          {contasKind === "fixed" ? <>
            {fixed.length > 0 && <div className="grid grid-cols-3 gap-2 lg:gap-4">
              {[["Total", sum(fixed), ""], ["Pago", sum(fixed, (e: Any) => e.paid), "text-[var(--teal)]"], ["Falta", sum(fixed, (e: Any) => !e.paid), "text-[var(--accent)]"]].map(([label, v, cls]: Any) => (
                <div key={label} className="min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 lg:rounded-[28px] lg:px-7 lg:py-6 lg:desktop-card lg:desktop-stat"><div className="whitespace-nowrap text-[11px] uppercase tracking-wide lg:text-xs lg:tracking-[0.14em] text-[var(--dim)]">{label}</div><div className={`whitespace-nowrap font-bold font-display ${cls}`} style={fit(fmt(v), 15)}>{fmt(v)}</div></div>
              ))}
            </div>}
          </> : (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:rounded-[28px] lg:px-7 lg:py-6 lg:desktop-card lg:desktop-stat">
              <span className="whitespace-nowrap text-[11px] uppercase tracking-wide text-[var(--dim)] lg:text-xs lg:tracking-[0.14em]">Total dos variáveis</span>
              <span className="whitespace-nowrap font-bold text-[var(--accent)] font-display" style={fit(fmt(sum(variable)), 17)}>{fmt(sum(variable))}</span>
            </div>
          )}
          {contasKind === "variable" && market && !market.dismissed && (market.connected ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 lg:rounded-3xl lg:px-5 lg:py-3.5">
              <div className="flex items-center gap-2 lg:gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] lg:h-9 lg:w-9"><IconShoppingCart size={16} /></span>
                <div className="min-w-0 flex-1">
                  <p className="overflow-hidden whitespace-nowrap text-[13px] font-bold leading-tight font-display lg:text-sm" style={fitLine(market.paused ? "Mercado pausado" : "Mercado Conectado", 13, 185, 10)}>{market.paused ? "Mercado pausado" : "Mercado Conectado"}</p>
                  <p className="mt-0.5 overflow-hidden whitespace-nowrap text-[11px] leading-tight text-[var(--dim)]" style={fitLine(market.paused ? "Sincronização pausada" : market.lastSyncedAt ? `Atualizado ${new Date(market.lastSyncedAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : "Ainda não sincronizou", 11, 200, 9)}>{market.paused ? "Sincronização pausada" : market.lastSyncedAt ? `Atualizado ${new Date(market.lastSyncedAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : "Ainda não sincronizou"}</p>
                </div>
                <span className="shrink-0 whitespace-nowrap font-bold text-[var(--teal)] font-display" style={fit(fmt(market.lastTotal ?? 0), 14)}>{fmt(market.lastTotal ?? 0)}</span>
                {market.paused
                  ? <button type="button" aria-label="Conhecer o Premium" title="Conhecer o Premium" onClick={() => openPremium("market")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] lg:h-9 lg:w-9"><IconCrown size={15} /></button>
                  : <button type="button" disabled={marketBusy} aria-label="Atualizar agora" title="Atualizar agora" onClick={() => marketAct("sync")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)] transition-colors hover:text-[var(--text)] disabled:opacity-50 lg:h-9 lg:w-9"><IconRefresh size={15} className={marketBusy ? "animate-spin" : ""} /></button>}
                <RowMenu title="App de mercado" onDisconnect={() => askConfirm({ title: "Desconectar o mercado?", message: "O lançamento deste mês continua nos gastos variáveis.", confirmLabel: "Desconectar", danger: true, onConfirm: () => marketAct("disconnect") })} />
              </div>
              {marketMsg && <p className="mt-2.5 rounded-xl bg-[var(--teal-soft)] px-3 py-2 text-xs leading-snug text-[var(--teal)]">{marketMsg}</p>}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-6 lg:rounded-[28px] lg:px-9 lg:py-9 lg:desktop-card">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconShoppingCart size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 whitespace-nowrap text-sm font-bold font-display lg:text-base">App de mercado{!premium && <PremiumBadge />}</p>
                  <p className="whitespace-nowrap text-xs text-[var(--dim)]" style={fitLine("Opcional · total da lista entra sozinho", 12, 330, 9)}>Opcional · total da lista entra sozinho</p>
                </div>
                <button type="button" disabled={marketBusy} aria-label="Não tenho interesse no app de mercado" title="Não tenho interesse" onClick={() => marketAct("dismiss")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-2)] disabled:opacity-50"><IconX size={16} /></button>
              </div>
                <p className="mt-6 text-xs leading-loose text-[var(--dim)] lg:mt-7 lg:max-w-3xl lg:text-sm lg:leading-loose">{premium ? "Se quiser, no app de mercado abra o menu, toque em “Conectar ao MyFinzy”, gere o código e cole aqui. Sem conectar, é só lançar “Mercado” manualmente em Novo gasto, como qualquer gasto variável." : "Com o Premium, o total da sua lista entra sozinho aqui. No plano Grátis, é só lançar “Mercado” manualmente em Novo gasto, como qualquer gasto variável."}</p>
                {premium ? <>
                <div className="mt-8 flex gap-2.5 lg:mt-10 lg:max-w-2xl lg:gap-3">
                  <input value={marketCode} onChange={e => setMarketCode(e.target.value)} placeholder="Cole o código aqui" aria-label="Código de integração do app de mercado" className="min-h-[42px] min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-4 text-sm outline-none focus:border-[var(--accent)] lg:min-h-[46px] lg:rounded-2xl" />
                  <button disabled={marketBusy || !marketCode.trim()} onClick={() => marketAct("connect", { token: marketCode })} className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)] disabled:opacity-50 font-display lg:min-h-[46px] lg:rounded-2xl lg:text-sm"><IconLink size={15} />{marketBusy ? "Conectando…" : "Conectar"}</button>
                </div>
                </> : (
                <button type="button" onClick={() => openPremium("market")} className="mx-auto mt-6 flex w-fit min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-bold text-[var(--on-accent)] font-display lg:mt-7 lg:min-h-[46px] lg:rounded-2xl lg:px-5 lg:text-sm"><IconCrown size={15} className="shrink-0" />Conhecer o Premium</button>
                )}
                <button type="button" disabled={marketBusy} onClick={() => marketAct("dismiss")} className="mx-auto mt-6 block whitespace-nowrap text-center text-xs font-semibold text-[var(--dim)] underline-offset-2 hover:underline disabled:opacity-50 lg:mt-7">Não tenho interesse</button>
              {marketMsg && <p className="mt-6 rounded-xl bg-[var(--teal-soft)] px-3 py-2 text-xs leading-snug text-[var(--teal)]">{marketMsg}</p>}
            </div>
          ))}
          <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 2xl:grid-cols-3">
            {list.map((e: Any) => contasKind === "fixed"
              ? <Row key={e.id} title={e.name} sub={`${e.category}${e.dueDay ? ` · dia ${e.dueDay}` : ""}`} value={fmt(e.amount)} paid={e.paid} onToggle={() => post("toggleExpensePaid", { expenseId: e.id, month })} onEdit={() => open("expense", { id: e.id, name: e.name, amount: e.amount, kind: e.kind, category: e.category, dueDay: e.dueDay ?? "", month: e.month || month })} onDelete={() => del("expense", e.id, e.name)} />
              : e.source
                ? <Row key={e.id} title={e.name} sub={market?.paused ? "Do app de mercado · pausado" : "Do app de mercado · automático"} value={fmt(e.amount)} />
                : <Row key={e.id} title={e.name} sub={e._count?.additions ? `${e.category} · ${e._count.additions} ${e._count.additions === 1 ? "adição" : "adições"}` : e.category} tag={<EmotionTag emotion={e.emotion} />} value={fmt(e.amount)} onAdd={() => open("addExpense", { id: e.id, expenseName: e.name, currentAmount: e.amount, category: e.category, additions: e.additions || [], delta: "" })} onEdit={() => open("expense", { id: e.id, name: e.name, amount: e.amount, kind: e.kind, category: e.category, dueDay: e.dueDay ?? "", month: e.month || month, emotion: e.emotion ?? null })} onDelete={() => del("expense", e.id, e.name)} />
            )}
            {list.length === 0 && <Empty text={contasKind === "fixed" ? "Nenhuma conta fixa neste mês ainda." : "Nenhum gasto variável neste mês. Ex.: pão, carne, mercado…"} />}
          </div>
          {contasKind === "fixed" && fixed.length > 0 && <div className="hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-7 lg:block lg:desktop-card">
            <div className="flex items-end justify-between gap-6">
              <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--dim)]">Progresso de pagamentos</p>
              <p className="mt-2 text-lg font-bold font-display">{fixed.filter((e: Any) => e.paid).length} de {fixed.length} contas fixas pagas</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--dim)]">{fixed.filter((e: Any) => !e.paid).length === 0 ? <><IconConfetti size={17} className="shrink-0 text-[var(--teal)]" />Tudo pago neste mês.</> : `Ainda faltam ${fixed.filter((e: Any) => !e.paid).length} conta(s) fixa(s) para pagar.`}</p></div>
              <div className="shrink-0 text-right"><div className="text-3xl font-extrabold text-[var(--teal)] font-display">{sum(fixed) ? Math.round((sum(fixed, (e: Any) => e.paid) / sum(fixed)) * 100) : 0}%</div><div className="text-xs text-[var(--dim)]">do total fixo pago</div></div>
            </div>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-[var(--accent-soft)]"><div className="h-full rounded-full bg-[var(--teal)]" style={{ width: `${sum(fixed) ? Math.min(100, (sum(fixed, (e: Any) => e.paid) / sum(fixed)) * 100) : 0}%` }} /></div>
          </div>}
        </section>; })()}

        {tab === "cartoes" && <section className="space-y-4 lg:space-y-6">
          <SectionHeader title="Meus cartões" action={<AddBtn label="Novo cartão" onClick={() => open("card", { color: "#0f766e", dueDay: 10 })} />} />
          <div className="space-y-4 empty:hidden lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0 xl:grid-cols-3">
          {calc.cardRows.map((r: Any) => {
            const color = r.card.color || "#0f766e";
            const fg = readableOn(color);
            const limitPct = r.card.limit ? Math.min(100, Math.round((r.total / r.card.limit) * 100)) : null;
            return (
            <article key={r.card.id} className="overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_20px_40px_-28px_rgba(0,0,0,0.55)] lg:rounded-[30px] lg:shadow-[0_28px_50px_-30px_rgba(0,0,0,0.65)] lg:transition-transform lg:hover:-translate-y-1">
              {/* Frente do cartão, com cara de cartão de crédito de verdade */}
              <div className="relative overflow-hidden p-5 pb-5 lg:p-6" style={{ background: `linear-gradient(125deg, color-mix(in srgb, ${color} 72%, white) 0%, ${color} 42%, color-mix(in srgb, ${color} 52%, black) 100%)`, color: fg }}>
                <div aria-hidden className="pointer-events-none absolute -right-14 -top-20 h-52 w-52 rounded-full bg-white/15 blur-2xl" />
                <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-52 w-52 rounded-full bg-black/20 blur-2xl" />
                <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.14) 45%, transparent 60%)" }} />
                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="overflow-hidden whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.18em] opacity-75" style={fitLine(r.card.bank || "Cartão de crédito", 11, 300, 8)}>{r.card.bank || "Cartão de crédito"}</p>
                      <h3 className="mt-1 overflow-hidden whitespace-nowrap font-extrabold leading-tight tracking-tight font-display" style={fitLine(r.card.name, 21, 430, 12)}>{r.card.name}</h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <ContactlessMark />
                      <RowMenu title={r.card.name} onCard
                        onEdit={() => open("card", { id: r.card.id, name: r.card.name, nameTouched: true, bank: r.card.bank || "", color, limit: r.card.limit ?? "", dueDay: r.card.dueDay, closingDay: r.card.closingDay ?? "" })}
                        onDelete={() => del("card", r.card.id, r.card.name)} />
                    </div>
                  </div>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <CardChip />
                    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold font-display ${r.paid ? "bg-[#0d9488] text-white" : "bg-black/25 text-white"}`}>{r.paid ? <><IconCheck size={12} stroke={3} className="shrink-0" />Fatura paga</> : "Em aberto"}</span>
                  </div>
                  <p className="mt-4 overflow-hidden whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.14em] opacity-75" style={fitLine(`Fatura de ${monthLabel(month)}`, 12, 360, 9)}>Fatura de {monthLabel(month)}</p>
                  <p className="overflow-hidden whitespace-nowrap font-extrabold leading-tight tracking-tight font-display" style={fitLine(fmt(r.total), 34, 520, 18)}>{fmt(r.total)}</p>
                  <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/25 pt-3 text-[12px] font-semibold">
                    <span className="min-w-0 overflow-hidden whitespace-nowrap opacity-90" style={fitLine(`Vence dia ${r.card.dueDay}${r.card.closingDay ? ` · fecha dia ${r.card.closingDay}` : ""}`, 12, 340, 9)}>Vence dia {r.card.dueDay}{r.card.closingDay ? ` · fecha dia ${r.card.closingDay}` : ""}</span>
                    {r.card.limit ? <span className="shrink-0 whitespace-nowrap opacity-90">Limite {fmt(r.card.limit)}</span> : null}
                  </div>
                  {limitPct !== null && <>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-black/25"><div className="h-full rounded-full bg-white/90" style={{ width: `${Math.max(limitPct, r.total > 0 ? 3 : 0)}%` }} /></div>
                    <p className="mt-1.5 whitespace-nowrap text-[11px] font-semibold opacity-80">{limitPct}% do limite usado · {fmt(Math.max(0, r.card.limit - r.total))} disponível</p>
                  </>}
                </div>
              </div>
              {/* Parcelas e ações, fora da frente do cartão */}
              <div className="p-4 lg:p-5">
                {r.parcels.length > 0 && <div className="mb-3 space-y-1.5">
                  {r.parcels.map((p: Any) => <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">
                    <span className="flex min-w-0 items-center gap-1.5"><span className="min-w-0 overflow-hidden whitespace-nowrap" style={fitLine(`${p.name} · parcela ${p.idx + 1} de ${p.count}`, 13.5, 330, 10)}>{p.name} <span className="text-[var(--dim)]">· parcela {p.idx + 1} de ${p.count}</span></span><EmotionTag emotion={p.emotion} /></span>
                    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold font-display">{fmt(p.value)}<button aria-label={`Excluir parcelamento ${p.name}`} className="grid h-7 w-7 place-items-center rounded-lg text-[var(--dim)]" onClick={() => del("installment", p.id, p.name)}><IconTrash size={15} /></button></span>
                  </div>)}
                </div>}
                <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
                  <button className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-1 py-2.5 text-[12px] font-semibold tracking-tight text-[var(--text)] font-display lg:min-h-[48px] lg:rounded-2xl lg:text-[13px]" onClick={() => open("bill", { cardId: r.card.id, cardName: r.card.name, month, amount: r.bill?.amount ?? "" })}>Informar fatura</button>
                  <button className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-1 py-2.5 text-[12px] font-semibold tracking-tight text-[var(--text)] font-display lg:min-h-[48px] lg:rounded-2xl lg:text-[13px]" onClick={() => open("installment", { cardId: r.card.id, cardName: r.card.name, startMonth: month, count: 10 })}>Parcelamento</button>
                  <button className={`inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1 py-2.5 text-[12px] font-semibold tracking-tight font-display lg:min-h-[48px] lg:rounded-2xl lg:text-[13px] ${r.paid ? "bg-[var(--teal)] text-[#04211d]" : "bg-[var(--accent)] text-[var(--on-accent)]"}`} onClick={() => post("toggleBillPaid", { cardId: r.card.id, month })}>{r.paid ? <><IconCheck size={14} stroke={3} className="shrink-0" />Paga</> : "Marcar paga"}</button>
                </div>
              </div>
            </article>); })}
          </div>
          {data.cards.length === 0 && <Empty text="Cadastre seu primeiro cartão, ex.: BB ou Itaú." />}
        </section>}

        {tab === "metas" && <section className="space-y-4 lg:space-y-6">
          <SectionHeader title="Minhas metas" action={<AddBtn label="Nova meta" onClick={() => (!premium && data.goals.length >= FREE_LIMITS.goals ? openPremium("goals") : open("goal", {}))} />} />
          {!premium && (
            <LimitNote onPremium={() => openPremium("goals")}>
              {data.goals.length === 0
                ? "Plano Grátis: 1 meta. No Premium, metas ilimitadas."
                : data.goals.length === 1
                  ? "Meta do Grátis usada. No Premium, ilimitadas."
                  : "Suas metas continuam aqui. Criar novas é Premium."}
            </LimitNote>
          )}
          <div className="space-y-4 empty:hidden lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-6 lg:space-y-0">
          {data.goals.map((g: Any) => { const pct = g.target ? Math.min(100, (g.saved / g.target) * 100) : 0; const monthsLeft = g.deadlineMonth ? Math.max(1, monthDiff(month, g.deadlineMonth) + 1) : null; return (
            <div key={g.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:flex lg:flex-col lg:rounded-[28px] lg:p-8 lg:desktop-card lg:transition-all lg:hover:-translate-y-0.5">
              <div className="flex items-start justify-between gap-2"><strong className="min-w-0 line-clamp-2 break-words leading-snug lg:text-xl">{g.name}</strong><RowMenu title={g.name} onDelete={() => del("goal", g.id, g.name)} /></div>
              <p className="mt-1 whitespace-nowrap text-sm" style={fit(`${fmt(g.saved)} de ${fmt(g.target)}`, 15)}>{fmt(g.saved)} de {fmt(g.target)}</p>
              <div className="mt-2 h-3.5 overflow-hidden rounded-full bg-[var(--accent-soft)] lg:h-4 "><div className="mf-progress-fill h-full bg-[var(--teal)] lg:desktop-progress-fill" style={{ width: `${pct}%` }} /></div>
              <p className="mt-2 text-xs text-[var(--dim)]">Faltam {fmt(Math.max(0, g.target - g.saved))}{monthsLeft ? ` · guarde ${fmt(Math.max(0, g.target - g.saved) / monthsLeft)}/mês até ${monthLabel(g.deadlineMonth)}` : ""}</p>
              <div className="mt-3 flex gap-2 lg:mt-auto lg:pt-5"><button className="min-h-[44px] min-w-0 flex-1 whitespace-nowrap rounded-xl bg-[var(--accent)] px-2 py-2.5 text-sm font-semibold text-[var(--on-accent)] font-display lg:min-h-[52px] lg:rounded-2xl lg:text-[15px]" onClick={() => open("adjustGoal", { id: g.id, goalName: g.name, delta: "" })}>Guardar / retirar</button></div>
            </div>); })}
          {data.goals.length % 2 === 1 && <div className="hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-8 lg:flex lg:flex-col lg:justify-between lg:desktop-card">
            <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--dim)]">Resumo das metas</p>
            <p className="mt-3 text-sm text-[var(--dim)]">Guardado em {data.goals.length} {data.goals.length === 1 ? "meta ativa" : "metas ativas"}</p>
            <p className="mt-1 whitespace-nowrap text-[28px] font-extrabold text-[var(--teal)] font-display">{fmt(data.goals.reduce((s: number, g: Any) => s + g.saved, 0))}</p></div>
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[var(--dim)]"><span>Progresso geral</span><span className="text-[var(--teal)]">{data.goals.reduce((s: number, g: Any) => s + g.target, 0) ? Math.round(Math.min(100, (data.goals.reduce((s: number, g: Any) => s + g.saved, 0) / data.goals.reduce((s: number, g: Any) => s + g.target, 0)) * 100)) : 0}%</span></div>
              <div className="h-3 overflow-hidden rounded-full bg-[var(--accent-soft)]"><div className="mf-progress-fill h-full bg-[var(--teal)] lg:desktop-progress-fill" style={{ width: `${data.goals.reduce((s: number, g: Any) => s + g.target, 0) ? Math.min(100, (data.goals.reduce((s: number, g: Any) => s + g.saved, 0) / data.goals.reduce((s: number, g: Any) => s + g.target, 0)) * 100) : 0}%` }} /></div>
              <p className="mt-3 text-sm text-[var(--dim)]">Objetivo total de {fmt(data.goals.reduce((s: number, g: Any) => s + g.target, 0))}</p>
            </div>
          </div>}
          </div>
          {data.goals.length === 0 && <Empty text="Crie uma meta, ex.: reserva de emergência." />}
        </section>}

        {tab === "investir" && <section className="space-y-4 lg:space-y-6">
          <SectionHeader title="Investimentos" action={<AddBtn label="Novo investimento" onClick={() => (premium ? open("investment", { startMonth: month }) : openPremium("investments"))} />} />
          {!premium && (
            <LimitNote onPremium={() => openPremium("investments")}>
              {data.investments.length === 0
                ? "Caixinha, cofrinho e aportes são Premium."
                : "Investimentos visíveis. Mexer é Premium."}
            </LimitNote>
          )}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:rounded-[28px] lg:p-7 lg:desktop-card">
            <div className="grid grid-cols-2 gap-2 text-center lg:gap-4">
              <div className="min-w-0 overflow-hidden rounded-2xl bg-[var(--surface-2)] px-2 py-3 lg:rounded-3xl lg:px-6 lg:py-6 lg:desktop-stat"><div className="whitespace-nowrap text-[11px] text-[var(--dim)] lg:text-xs lg:uppercase lg:tracking-[0.14em]">Previsto no mês</div><div className="mt-0.5 whitespace-nowrap font-bold font-display" style={fit(fmt(calc.investPlanned), 18)}>{fmt(calc.investPlanned)}</div></div>
              <div className="min-w-0 overflow-hidden rounded-2xl bg-[var(--surface-2)] px-2 py-3 lg:rounded-3xl lg:px-6 lg:py-6 lg:desktop-stat"><div className="whitespace-nowrap text-[11px] text-[var(--dim)] lg:text-xs lg:uppercase lg:tracking-[0.14em]">Guardado</div><div className="mt-0.5 whitespace-nowrap font-bold text-[var(--teal)] font-display" style={fit(fmt(calc.investDone), 18)}>{fmt(calc.investDone)}</div></div>
            </div>
            <div className="mt-6 mb-2 hidden items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[var(--dim)] lg:flex"><span>Progresso do aporte do mês</span><span className="text-[var(--teal)]">{calc.investPlanned ? Math.round(Math.min(100, (calc.investDone / calc.investPlanned) * 100)) : 0}% guardado</span></div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--accent-soft)] lg:mt-0 lg:h-3"><div className="mf-progress-fill h-full bg-[var(--teal)] lg:desktop-progress-fill" style={{ width: `${calc.investPlanned ? Math.min(100, (calc.investDone / calc.investPlanned) * 100) : 0}%` }} /></div>
          </div>
          <div className="space-y-4 empty:hidden lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-6 lg:space-y-0">
          {calc.investments.map((i: Any) => (
            <div key={i.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:flex lg:flex-col lg:rounded-[28px] lg:p-8 lg:desktop-card lg:transition-all lg:hover:-translate-y-0.5">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><strong className="block line-clamp-2 break-words leading-snug lg:text-xl">{i.name}</strong><span className="break-words text-sm text-[var(--dim)] lg:text-base">{i.bank}</span></div>
                <div className="shrink-0 text-right lg:desktop-stat"><div className="text-[11px] text-[var(--dim)] lg:text-xs lg:uppercase lg:tracking-[0.14em]">saldo</div><div className="whitespace-nowrap font-extrabold text-[var(--teal)] font-display" style={fit(fmt(i.balance), 20)}>{fmt(i.balance)}</div></div></div>
              <p className="mt-2 whitespace-nowrap text-sm lg:mb-6 lg:mt-3" style={fit(`Aporte: ${fmt(i.monthlyAmount)}/mês`, 14)}>Aporte: {fmt(i.monthlyAmount)}/mês</p>
              <div className="mt-3 flex gap-2 lg:mt-auto">
                <button className={`min-h-[44px] min-w-0 flex-1 whitespace-nowrap rounded-xl px-1.5 py-2.5 text-[clamp(11px,3.2vw,15px)] font-semibold tracking-tight font-display lg:min-h-[52px] lg:rounded-2xl ${premium && i.done ? "bg-[var(--teal)] text-[#04211d]" : "bg-[var(--surface-2)]"}`} onClick={() => (premium ? post("toggleContribution", { investmentId: i.id, month }) : openPremium("investments"))}>
                  {!premium
                    ? <span className="inline-flex items-center gap-1"><IconLock size={14} className="shrink-0 text-[var(--accent)]" />{i.done ? "Guardado" : "Somente leitura"}</span>
                    : i.done ? <span className="inline-flex items-center gap-1"><IconCheck size={15} className="shrink-0" />Guardado</span> : "Marcar guardado"}
                </button>
                <button className="min-h-[44px] min-w-0 flex-1 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-1.5 py-2.5 text-[clamp(11px,3.2vw,15px)] font-semibold tracking-tight font-display lg:min-h-[52px] lg:rounded-2xl" onClick={() => (premium ? open("adjustInvestment", { id: i.id, investmentName: i.name, delta: "" }) : openPremium("investments"))}>Aporte / resgate</button>
                <button className="grid min-h-[44px] w-10 shrink-0 place-items-center rounded-xl bg-[var(--surface-2)] text-[var(--dim)] lg:min-h-[52px] lg:w-[52px] lg:rounded-2xl" aria-label="Excluir investimento" onClick={() => del("investment", i.id, i.name)}><IconTrash size={16} /></button>
              </div>
            </div>
          ))}
          {calc.investments.length % 2 === 1 && <div className="hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-8 lg:flex lg:flex-col lg:justify-between lg:desktop-card">
            <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--dim)]">Resumo das reservas</p>
            <p className="mt-3 text-sm text-[var(--dim)]">Total guardado em {calc.investments.length} {calc.investments.length === 1 ? "reserva ativa" : "reservas ativas"}</p>
            <p className="mt-1 whitespace-nowrap text-[28px] font-extrabold text-[var(--teal)] font-display">{fmt(calc.investments.reduce((s: number, i: Any) => s + i.balance, 0))}</p></div>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-3xl bg-[var(--surface-2)] px-5 py-4"><p className="text-xs uppercase tracking-[0.14em] text-[var(--dim)]">Aportes / mês</p><p className="mt-1 whitespace-nowrap text-lg font-bold font-display">{fmt(calc.investPlanned)}</p></div>
              <div className="rounded-3xl bg-[var(--surface-2)] px-5 py-4"><p className="text-xs uppercase tracking-[0.14em] text-[var(--dim)]">Guardado no mês</p><p className="mt-1 whitespace-nowrap text-lg font-bold text-[var(--teal)] font-display">{fmt(calc.investDone)}</p></div>
            </div>
          </div>}
          </div>
          {data.investments.length === 0 && <Empty text="Cadastre a Caixinha do Nubank, o Cofrinho do BB ou outro." />}
          <p className="w-full text-pretty text-xs leading-relaxed text-[var(--dim)]">Saldo informado por você, sem conexão com o banco. Confira de vez em quando para incluir os rendimentos.</p>
        </section>}

        {tab === "receitas" && <section className="space-y-3 lg:space-y-6">
          <SectionHeader title="Receitas do mês" action={<AddBtn label="Nova receita" onClick={() => open("income", { day: 5, recurring: "sim", month })} />} />
          {calc.incomes.length > 0 && <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:rounded-[28px] lg:px-7 lg:py-6 lg:desktop-card lg:desktop-stat">
            <span className="whitespace-nowrap text-[11px] uppercase tracking-wide text-[var(--dim)] lg:text-xs lg:tracking-[0.14em]">Total do mês</span>
            <span className="whitespace-nowrap font-bold text-[var(--teal)] font-display" style={fit(fmt(calc.incomes.reduce((s: number, i: Any) => s + i.amount, 0)), 17)}>{fmt(calc.incomes.reduce((s: number, i: Any) => s + i.amount, 0))}</span>
          </div>}
          <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 2xl:grid-cols-3">
            {calc.incomes.map((i: Any) => <Row key={i.id} title={i.name} sub={`${i.recurring ? "Todo mês" : "Só neste mês"} · dia ${i.day}`} value={fmt(i.amount)} tone="text-[var(--teal)]" onEdit={() => open("income", { id: i.id, name: i.name, amount: i.amount, day: i.day, recurring: i.recurring ? "sim" : "nao", month: i.month || month })} onDelete={() => del("income", i.id, i.name)} />)}
            {calc.incomes.length === 0 && <Empty text="Cadastre seu salário e rendas extras." />}
          </div>
        </section>}

        {tab === "saude" && health && <FinancialHealthScreen health={health} monthLabel={monthLabel(month)} onBack={() => setTab("balanco")} onNavigate={setTab} />}
        {tab === "emocao" && emotionPatterns && <EmotionPatternsScreen patterns={emotionPatterns} monthLabel={monthLabel(month)} fmt={fmt} onBack={() => setTab("balanco")} onNavigate={(t) => { if (t === "contas") setContasKind("variable"); setTab(t); }} />}
        {tab === "espacos" && <Spaces askConfirm={askConfirm} premium={premium} onPremium={() => openPremium("spaces")} />}
        {tab === "admin" && user.isAdmin && <Admin />}
      </>}

      <footer className="mt-auto pt-8 text-center text-[10px] leading-none text-[var(--dim)]/70 lg:hidden">Developer by Marcio Paranhos</footer>

      <nav aria-label="Seções do MyFinzy" className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 lg:hidden">
        <div className="mf-mobile-nav relative mx-auto grid max-w-md grid-cols-5 rounded-[26px] border border-[var(--border)] bg-[var(--surface)] p-1.5">
          <span aria-hidden="true" className="mf-tab-indicator pointer-events-none absolute bottom-1.5 left-1.5 top-1.5 w-[calc((100%-12px)/5)]" style={{ transform: `translateX(${Math.max(0, mobileActiveIndex) * 100}%)`, opacity: mobileActiveIndex >= 0 ? 1 : 0 }}><span className="mf-mobile-nav-pill block h-full rounded-[20px] bg-[var(--accent)]" /></span>
          {mobileTabs.map(([key, label, Icon]) => (
            <button key={key} onClick={() => setTab(key)} aria-current={tab === key ? "page" : undefined} className={`relative z-10 flex min-h-[58px] flex-col items-center justify-center gap-1 whitespace-nowrap rounded-[20px] px-1 py-2 text-[11px] leading-none font-display ${tab === key ? "font-bold text-[var(--on-accent)]" : "font-semibold text-[var(--dim)]"}`}><Icon size={22} stroke={tab === key ? 2.4 : 2} />{label}</button>
          ))}
          <button type="button" onClick={() => { setMoreClosing(false); moreClosingRef.current = false; setMoreOpen(true); }} aria-haspopup="dialog" aria-expanded={moreOpen} aria-current={moreActive ? "page" : undefined} className={`relative z-10 flex min-h-[58px] flex-col items-center justify-center gap-1 whitespace-nowrap rounded-[20px] px-1 py-2 text-[11px] leading-none font-display ${moreActive ? "font-bold text-[var(--on-accent)]" : "font-semibold text-[var(--dim)]"}`}><IconLayoutGrid size={22} stroke={moreActive ? 2.4 : 2} />Mais</button>
        </div>
      </nav>

      {moreOpen && (
        <div className={`mf-modal-backdrop fixed inset-0 z-[60] bg-black/55 lg:hidden ${moreClosing ? "mf-modal-closing" : ""}`} onClick={closeMore}>
          <div role="dialog" aria-modal="true" aria-label="Mais áreas do MyFinzy" className="mf-sheet-panel absolute inset-x-3 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] mx-auto max-w-md rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-3 shadow-2xl" onClick={e => e.stopPropagation()}>
            <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-10 rounded-full bg-[var(--border)]" />
            <div className="flex items-center justify-between gap-3 px-1.5 pb-2">
              <h2 className="text-[15px] font-extrabold leading-tight font-display">Mais áreas</h2>
              <button type="button" aria-label="Fechar Mais áreas" onClick={closeMore} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]"><IconX size={17} /></button>
            </div>
            <div className="space-y-2">
              {moreTabs.map(([key, label, desc, Icon]) => {
                const active = tab === key;
                return (
                  <button key={key} type="button" aria-current={active ? "page" : undefined} onClick={() => { setTab(key); closeMore(); }} className={`flex min-h-[72px] w-full items-center gap-3.5 rounded-3xl p-3.5 text-left ${active ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/30" : "bg-[var(--surface-2)]/60"}`}>
                    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${active ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]"}`}><Icon size={23} stroke={2.1} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-[15px] font-bold leading-tight font-display">{label}{key === "investir" && !premium && <IconCrown size={14} className="shrink-0 text-[var(--accent)]" aria-label="Recurso Premium" />}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-[var(--dim)]">{desc}</span>
                    </span>
                    {active
                      ? <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"><IconCheck size={15} stroke={3} /></span>
                      : <IconChevronRight size={18} className="shrink-0 text-[var(--dim)]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {modal && (
        <div className={`mf-modal-backdrop fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4 ${modalClosing ? "mf-modal-closing" : ""}`} onClick={() => { if (!modalBusy) closeModal(); }}>
          <div className="mf-modal-panel max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 pt-5 lg:max-w-xl lg:rounded-[28px] lg:px-8 lg:pt-8 lg:desktop-modal pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between gap-3">{(() => { const title = form.id && modal === "income" ? `Editar receita${form.name ? ` · ${form.name}` : ""}` : form.id && modal === "expense" ? `Editar gasto${form.name ? ` · ${form.name}` : ""}` : form.id && modal === "card" ? `Editar cartão${form.name ? ` · ${form.name}` : ""}` : ({ income: "Nova receita", card: "Novo cartão", bill: `Informar fatura${form.cardName ? ` · ${form.cardName}` : ""}`, installment: `Novo parcelamento${form.cardName ? ` · ${form.cardName}` : ""}`, expense: form.kind === "variable" ? "Novo gasto variável" : "Nova conta fixa", goal: "Nova meta", investment: "Novo investimento", adjustGoal: `Guardar / retirar${form.goalName ? ` · ${form.goalName}` : ""}`, adjustInvestment: `Aporte / resgate${form.investmentName ? ` · ${form.investmentName}` : ""}`, addExpense: `Adicionar valor${form.expenseName ? ` · ${form.expenseName}` : ""}` } as Any)[modal]; return <h2 className="min-w-0 overflow-hidden whitespace-nowrap font-bold font-display" style={fitLine(title, 18, 560, 12)}>{title}</h2>; })()}
              <button aria-label="Fechar" disabled={modalBusy} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)] disabled:opacity-50" onClick={closeModal}><IconX size={19} /></button></div>
            <form className="space-y-4" noValidate onSubmit={e => { e.preventDefault(); submitModal(); }}>
              {modal === "income" && <><div><label>Nome</label><input placeholder="Salário, renda extra…" {...F("name")} /></div><div><label>Valor (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("amount")} /></div><div><label>Dia que cai</label><input type="text" inputMode="numeric" autoComplete="off" placeholder="Ex.: 5" {...F("day")} /></div><div><label>Repete todo mês?</label><Segmented value={form.recurring ?? "sim"} onChange={(v: string) => set("recurring", v)} options={[["sim", "Sim"], ["nao", "Não, só neste mês"]]} /></div></>}
              {modal === "card" && <>{(() => { const color = form.color || "#0f766e"; const fg = readableOn(color); return (
                <div className="relative overflow-hidden rounded-3xl p-5 shadow-lg" style={{ background: `linear-gradient(125deg, color-mix(in srgb, ${color} 72%, white) 0%, ${color} 42%, color-mix(in srgb, ${color} 52%, black) 100%)`, color: fg }}>
                  <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="overflow-hidden whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.18em] opacity-75" style={fitLine(form.bank || "Banco", 10, 280, 8)}>{form.bank || "Banco"}</p>
                        <p className="mt-1 overflow-hidden whitespace-nowrap font-extrabold leading-tight font-display" style={fitLine(form.name || "Nome do cartão", 19, 400, 11)}>{form.name || "Nome do cartão"}</p>
                      </div>
                      <ContactlessMark />
                    </div>
                    <div className="mt-4"><CardChip /></div>
                    <p className="mt-3 overflow-hidden whitespace-nowrap text-[12px] font-semibold opacity-90" style={fitLine(`Vence dia ${form.dueDay || 10}${form.closingDay ? ` · fecha dia ${form.closingDay}` : ""}${parseMoneyInput(form.limit) ? ` · limite ${fmt(parseMoneyInput(form.limit) || 0)}` : ""}`, 12, 430, 9)}>Vence dia {form.dueDay || 10}{form.closingDay ? ` · fecha dia ${form.closingDay}` : ""}{form.limit ? ` · limite ${fmt(Number(form.limit) || 0)}` : ""}</p>
                  </div>
                </div>); })()}
                <div><label>Nome do cartão</label><input placeholder="Ourocard, Click…" {...F("name")} /></div>
                <div><label>Banco</label><input placeholder="Banco do Brasil, Itaú, Nubank…" {...F("bank")} /></div>
                <div className="grid grid-cols-2 gap-2"><div><label>Vencimento (dia)</label><input type="text" inputMode="numeric" autoComplete="off" placeholder="Ex.: 10" {...F("dueDay")} /></div><div><label>Fechamento (dia)</label><input type="text" inputMode="numeric" autoComplete="off" placeholder="Ex.: 3" {...F("closingDay")} /></div></div>
                <div><label>Limite (R$, opcional)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("limit")} /></div>
                <div><label>Cor do cartão</label>
                  <div className="flex flex-wrap items-center gap-2">
                    {CARD_COLORS.map(c => (
                      <button type="button" key={c} aria-label={`Cor ${c}`} aria-pressed={(form.color || "#0f766e") === c} onClick={() => set("color", c)}
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full shadow-sm ${(form.color || "#0f766e") === c ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]" : ""}`} style={{ background: `linear-gradient(130deg, ${c}, color-mix(in srgb, ${c} 55%, black))`, color: readableOn(c) }}>
                        {(form.color || "#0f766e") === c && <IconCheck size={17} stroke={3} />}
                      </button>
                    ))}
                    <label className="relative grid h-10 w-10 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-[var(--border)] text-[var(--dim)]" title="Outra cor">
                      <IconPlus size={17} />
                      <input type="color" aria-label="Outra cor" className="absolute inset-0 cursor-pointer opacity-0" {...F("color")} />
                    </label>
                  </div>
                </div></>}
              {modal === "bill" && <><p className="text-sm text-[var(--dim)]">Valor da fatura fora das parcelas cadastradas (as parcelas entram sozinhas).</p>
                <div><label>Valor fora das parcelas (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("amount")} /></div></>}
              {modal === "installment" && <><div><label>O que você parcelou</label><input placeholder="Geladeira, celular…" {...F("name")} /></div><div><label>Valor total (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("total")} /></div><div className="grid grid-cols-2 gap-2"><div><label>Nº de parcelas</label><input type="text" inputMode="numeric" autoComplete="off" placeholder="Ex.: 10" {...F("count")} /></div><div><label>Primeira parcela</label><input type="month" {...F("startMonth")} /></div></div><EmotionChips value={form.emotion} onChange={(v) => set("emotion", v)} /></>}
              {modal === "expense" && <><div><label>Nome</label><input placeholder={form.kind === "variable" ? "Pão, carne, mercado…" : "Aluguel, energia, internet…"} {...F("name")} /></div><div><label>Valor (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("amount")} /></div>{form.id && <div><label>Tipo</label><Segmented value={form.kind ?? "fixed"} onChange={(v: string) => set("kind", v)} options={[["fixed", "Fixo (todo mês)"], ["variable", "Variável (este mês)"]]} /></div>}{form.kind !== "variable" && <div><label>Vencimento (dia)</label><input type="text" inputMode="numeric" autoComplete="off" placeholder="Ex.: 10" {...F("dueDay")} /></div>}<div><label>Categoria</label><CustomSelect value={form.category ?? defaultCategory(form.kind === "variable" ? "variable" : "fixed")} onChange={(v: string) => set("category", v)} options={categories} /></div>{form.kind === "variable" && <EmotionChips value={form.emotion} onChange={(v) => set("emotion", v)} />}{!form.id && form.kind !== "variable" && Number(form.dueDay) >= 1 && Number(form.dueDay) < new Date().getDate() && (form.month || month) === monthKey() && (
                <div className="rounded-2xl bg-[var(--accent-soft)] px-4 py-3">
                  <p className="text-sm font-semibold leading-snug">O vencimento deste mês já passou. Você já pagou?</p>
                  <div className="mt-2.5"><Segmented value={form.paidThisMonth ? "sim" : "nao"} onChange={(v: string) => set("paidThisMonth", v === "sim")} options={[["sim", "Já paguei"], ["nao", "Ainda não"]]} /></div>
                </div>
              )}{!form.id && form.kind === "variable" && <div><label>Mês do gasto</label><input type="month" value={form.month ?? month} onChange={e => set("month", e.target.value)} /><p className="mt-1.5 text-[13px] leading-snug text-[var(--dim)]">{/^\d{4}-(0[1-9]|1[0-2])$/.test(form.month ?? month) ? <>Entra em <strong className="text-[var(--text)]">{monthLabel(form.month ?? month)}</strong>, mesmo se você gastou no fim do mês anterior com o dinheiro deste mês.</> : "Escolha o mês em que este gasto deve entrar."}</p></div>}{form.kind === "variable" && <p className="text-sm leading-snug text-[var(--dim)]">Gasto já feito: entra no Balanço junto com as contas fixas, sem vencimento e sem marcar como pago.</p>}</>}
              {modal === "goal" && <><div><label>Nome da meta</label><input placeholder="Reserva, viagem…" {...F("name")} /></div><div><label>Valor alvo (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("target")} /></div><div><label>Já guardado (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("saved")} /></div><div><label>Prazo (mês, opcional)</label><input type="month" {...F("deadlineMonth")} /></div></>}
              {modal === "investment" && <><div><label>Nome</label><input placeholder="Caixinha, Cofrinho…" {...F("name")} /></div><div><label>Banco</label><input placeholder="Nubank, Banco do Brasil…" {...F("bank")} /></div><div><label>Saldo atual (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("balance")} /></div><div><label>Aporte mensal (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("monthlyAmount")} /></div><div><label>Começando em</label><input type="month" {...F("startMonth")} /></div></>}
              {modal === "addExpense" && (() => { const delta = parseMoneyInput(form.delta) ?? 0; const valid = delta > 0; const current = Number(form.currentAmount) || 0; return <>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3.5 lg:rounded-3xl lg:px-5">
                  <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 overflow-hidden whitespace-nowrap text-sm text-[var(--dim)]" style={fitLine(form.expenseName || "Gasto variável", 14, 300, 10)}>{form.expenseName || "Gasto variável"}</span><span className="shrink-0 whitespace-nowrap font-bold font-display" style={fit(fmt(current), 16)}>{fmt(current)}</span></div>
                  <p className="mt-1 text-xs leading-snug text-[var(--dim)]">Valor atual neste mês. A soma entra neste lançamento, sem criar outro gasto.</p>
                </div>
                <div><label>Valor a adicionar (R$)</label><input autoFocus type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 50,00" {...FM("delta")} /></div>
                <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-[var(--teal-soft)] px-4 py-3.5 lg:rounded-3xl lg:px-5"><span className="whitespace-nowrap text-sm font-semibold">Novo total</span><span className="shrink-0 whitespace-nowrap font-extrabold text-[var(--teal)] font-display" style={fit(fmt(current + (valid ? delta : 0)), 19)}>{fmt(current + (valid ? delta : 0))}</span></div>
                {form.additions?.length > 0 && <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Adições anteriores</p>
                  <div className="space-y-1.5">{form.additions.slice(0, 5).map((a: Any) => <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)] py-1 pl-3 pr-1.5 text-sm"><span className="shrink-0 whitespace-nowrap text-[var(--dim)]">{new Date(a.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })}</span><span className="flex min-w-0 items-center gap-1"><span className="shrink-0 whitespace-nowrap font-semibold font-display" style={fit(`+ ${fmt(a.amount)}`, 14)}>+ {fmt(a.amount)}</span><button type="button" aria-label={`Desfazer adição de ${fmt(a.amount)}`} title="Desfazer esta adição" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[var(--dim)]" onClick={() => askConfirm({ title: "Desfazer esta adição?", message: `${fmt(a.amount)} será subtraído do total de ${form.expenseName || "este gasto"} e o registro desta adição será removido.`, confirmLabel: "Desfazer", danger: true, onConfirm: () => post("removeExpenseAddition", { id: a.id }) })}><IconTrash size={16} /></button></span></div>)}</div>
                </div>}
              </>; })()}
              {(modal === "adjustGoal" || modal === "adjustInvestment") && <div><label>Valor (use negativo para retirar)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 100,00 ou -50,00" {...FM("delta")} /></div>}
              <ModalError message={modalError} />
              <div className="grid grid-cols-[1fr_2fr] gap-2.5">
                <button type="button" disabled={modalBusy} onClick={closeModal} className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-50 font-display">Cancelar</button>
                <button disabled={modalBusy} className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--accent)] px-2 py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60 font-display">{modalBusy ? "Salvando…" : modal === "addExpense" ? "Adicionar e somar" : "Salvar"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {simulator && data && (
        <PurchaseSimulator
          data={data}
          startMonth={monthKey()}
          initialCardId={simulator.cardId}
          discreet={discreet}
          onToggleDiscreet={toggleDiscreet}
          onClose={() => setSimulator(null)}
          onAddInstallment={async (payload) => { await api("/api/items", { type: "installment", data: payload }); await load(); }}
        />
      )}

      {confirmState && (
        <div className="mf-modal-backdrop fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/55 p-4" onClick={() => setConfirmState(null)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="mf-modal-panel w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 pt-6 text-center shadow-2xl lg:max-w-md lg:rounded-[28px] lg:px-8 lg:pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))]" onClick={e => e.stopPropagation()}>
            <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${confirmState.danger ? "bg-red-500/10 text-[var(--danger)]" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}><IconTrash size={24} /></span>
            <h2 id="confirm-title" className="mt-4 overflow-hidden whitespace-nowrap font-bold font-display" style={fitLine(confirmState.title, 18, 560, 13)}>{confirmState.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{confirmState.message}</p>
            <div className="mt-6 grid grid-cols-2 gap-2.5 lg:gap-3">
              <button type="button" autoFocus onClick={() => setConfirmState(null)} className="min-h-[46px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-sm font-semibold font-display lg:min-h-[50px] lg:rounded-2xl lg:text-[15px]">Cancelar</button>
              <button type="button" onClick={() => { const fn = confirmState.onConfirm; setConfirmState(null); fn?.(); }} className={`min-h-[46px] min-w-0 whitespace-nowrap rounded-xl px-2 py-2.5 text-sm font-semibold font-display lg:min-h-[50px] lg:rounded-2xl lg:text-[15px] ${confirmState.danger ? "bg-[#dc2626] text-white" : "bg-[var(--accent)] text-[var(--on-accent)]"}`}>{confirmState.confirmLabel || "Confirmar"}</button>
            </div>
          </div>
        </div>
      )}


      <PremiumInviteModal invite={premiumInvite} billing={user.billing} onClose={() => setPremiumInvite(null)} />

      {settingsOpen && (
        <SettingsModal
          premium={premium}
          premiumUntil={user.premiumUntil}
          premiumSource={user.premiumSource}
          billing={user.billing}
          trial={!!user.trial}
          trialDays={user.trialDaysLeft || 0}
          onSubscribe={() => { setSettingsOpen(false); setPremiumInvite({}); }}
          onPlanChanged={async () => {
            const j = await fetch("/api/auth/status").then(r => r.json()).catch(() => null);
            if (j?.user) setUser(j.user);
          }}
          name={user.name}
          email={user.email}
          emailVerified={!!user.emailVerified}
          pendingEmail={user.pendingEmail || null}
          market={market}
          marketButtonVisible={marketButtonVisible !== false}
          onToggleMarketButton={toggleMarketButton}
          onMarketAction={async (action: string) => { setMarket(await api("/api/integration/market", { action })); }}
          onClose={() => setSettingsOpen(false)}
          onNameChanged={(name: string) => setUser({ ...user, name })}
          onEmailChanged={(patch: Any) => setUser({ ...user, ...patch })}
          onLogout={async () => { await api("/api/auth/logout"); setSettingsOpen(false); setUser(null); setData(null); }}
          onAccountDeleted={() => { setSettingsOpen(false); setUser(null); setData(null); }}
        />
      )}
      <UpdateNotice />
    </main>
  );
}

function CardChip() {
  const gid = `chip-g-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg width="44" height="34" viewBox="0 0 44 34" aria-hidden className="shrink-0 drop-shadow-sm">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6d365" /><stop offset="0.55" stopColor="#d9a441" /><stop offset="1" stopColor="#b97e1e" /></linearGradient></defs>
      <rect x="1" y="1" width="42" height="32" rx="7" fill={`url(#${gid})`} stroke="rgba(0,0,0,0.25)" />
      <path d="M1 12h14M1 22h14M29 12h14M29 22h14M15 12v10h14V12" fill="none" stroke="rgba(90,55,0,0.55)" strokeWidth="1.6" />
    </svg>
  );
}
function ContactlessMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className="shrink-0 opacity-90">
      <path d="M6 9a4.5 4.5 0 0 1 0 6M9.5 6.5a8 8 0 0 1 0 11M13 4a11.5 11.5 0 0 1 0 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function Logo({ size = 40 }: { size?: number }) {
  const gradientId = `myfinzy-g-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="MyFinzy" className="shrink-0">
      <defs><linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff7a1a" /><stop offset="1" stopColor="#e85d04" /></linearGradient></defs>
      <rect width="512" height="512" rx="112" fill={`url(#${gradientId})`} />
      <path d="M110 372V150l92 118 54-70 54 70 92-118v222" fill="none" stroke="#ffffff" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="402" cy="118" r="34" fill="#2dd4bf" />
    </svg>
  );
}
function Segmented({ value, onChange, options }: Any) {
  return <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1">
    {options.map(([v, label]: Any) => (
      <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}
        className={`min-w-0 whitespace-nowrap rounded-xl px-1 py-2.5 text-[13px] font-semibold font-display ${value === v ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--dim)]"}`}>{label}</button>
    ))}
  </div>;
}
function CustomSelect({ value, onChange, options, placement = "up" }: Any) {
  const [open, setOpen] = useState(false);
  const all = options.includes(value) ? options : [value, ...options];
  return <div className="relative">
    <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}
      className="flex w-full items-center justify-between gap-2 rounded-2xl border bg-[var(--bg)] px-4 py-3 text-left text-base outline-none"
      style={{ borderColor: open ? "var(--accent)" : "var(--border)" }}>
      <span className="min-w-0 truncate">{value}</span>
      <IconChevronDown size={18} className={`shrink-0 text-[var(--dim)] transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
    {open && <>
      <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
      <div role="listbox" className={`absolute left-0 z-20 max-h-60 w-full overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-2xl ${placement === "down" ? "top-full mt-1.5" : "bottom-full mb-1.5"}`}>
        {all.map((o: string) => (
          <button type="button" role="option" aria-selected={o === value} key={o} onClick={() => { onChange(o); setOpen(false); }}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[15px] ${o === value ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]" : ""}`}>
            <span className="min-w-0 truncate">{o}</span>
            {o === value && <IconCheck size={16} className="shrink-0" />}
          </button>
        ))}
      </div>
    </>}
  </div>;
}
const SPENDING_COLORS = ["#e85d04", "#0f9b8e", "#7c5cd6", "#2f7fd0", "#d94f70"];
function SpendingCard({ spending, total }: Any) {
  const top = spending?.[0];
  const pct = (v: number) => total ? Math.round((v / total) * 100) : 0;
  return <Card title="Onde você mais gasta">
    {!top ? <Empty text="Cadastre contas ou gastos para ver onde seu dinheiro está indo." icon={<IconBulb size={19} className="shrink-0 text-[var(--accent)]" />} /> : (
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-10">
        <div className="min-w-0 overflow-hidden rounded-2xl bg-[var(--accent-soft)] px-4 py-4 lg:rounded-[24px] lg:px-8 lg:py-8 lg:desktop-spending-top">
          <p className="whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">Maior gasto do mês</p>
          <p className="mt-1.5 overflow-hidden whitespace-nowrap font-extrabold leading-tight font-display" style={fitLine(top.name, 24, 420, 13)}>{top.name}</p>
          <p className="mt-1 overflow-hidden whitespace-nowrap font-bold text-[var(--accent)] font-display" style={fitLine(`${fmt(top.amount)} · ${pct(top.amount)}% das saídas`, 17, 460, 12)}>{fmt(top.amount)} · {pct(top.amount)}% das saídas</p>
        </div>
        <div className="mt-4 space-y-3.5 lg:mt-0 lg:space-y-4">
          {spending.map((c: Any, i: number) => (
            <div key={c.name} className="min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SPENDING_COLORS[i % SPENDING_COLORS.length] }} />
                  <span className="overflow-hidden whitespace-nowrap font-semibold leading-tight" style={fitLine(c.name, 14.5, 260, 10.5)}>{c.name}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-bold font-display" style={fitLine(`${fmt(c.amount)} · ${pct(c.amount)}%`, 14, 300, 11)}>{fmt(c.amount)} <span className="font-semibold text-[var(--dim)]">· {pct(c.amount)}%</span></span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)] lg:mt-2 lg:h-3 lg:desktop-rank-track">
                <div className="h-full rounded-full lg:desktop-rank-fill" style={{ width: `${top.amount ? Math.max(3, (c.amount / top.amount) * 100) : 0}%`, background: SPENDING_COLORS[i % SPENDING_COLORS.length] }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </Card>;
}

// Histórico e evolução de gastos (Premium): saídas dos últimos 6
// meses até o mês aberto no Balanço, sem inventar passado. Conta
// nova só mostra da criação em diante e conta fixa nova só entra
// do mês em que nasceu. A regra fica em src/lib/history.ts.
// No Free, o card vira convite: nenhum valor real é mostrado nem
// escondido, porque o dado continua nas outras telas do Balanço.
function HistoryCard({ data, month, premium, onPremium, accountStartMonth }: Any) {
  const rows = historyRows(data, month, accountStartMonth);
  const max = Math.max(1, ...rows.map((r: Any) => r.out));
  const diff = historyDiff(rows);
  const shortMonth = (m: string) => {
    const [y, mo] = m.split("-").map(Number);
    return new Date(y, mo - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  };
  return (
    <Card title="Histórico de gastos" action={!premium ? <PremiumBadge /> : undefined}>
      {premium ? (
        <>
          <div className="mx-auto flex items-end gap-1.5 sm:gap-2 lg:gap-4" style={{ maxWidth: rows.length < 6 ? `${rows.length * 96}px` : undefined }} role="img" aria-label={`Saídas dos últimos 6 meses: ${rows.map((r) => `${monthLabel(r.month)} ${fmt(r.out)}`).join(", ")}`}>
            {rows.map((r) => (
              <div key={r.month} className="min-w-0 flex-1">
                {/* Celular: valor compacto inteiro em duas linhas curtas,
                    sem cortar. Desktop: valor cheio, coluna larga. */}
                <p aria-hidden className="text-center font-bold leading-[1.15] font-display lg:hidden" title={fmt(r.out)}>
                  <span className="block whitespace-nowrap text-[10.5px] tracking-tight">{fmtCompact(r.out).main}</span>
                  <span className="block h-[11px] whitespace-nowrap text-[9px] font-semibold text-[var(--dim)]">{fmtCompact(r.out).unit}</span>
                </p>
                <p aria-hidden className="hidden whitespace-nowrap text-center font-bold font-display lg:block" style={fitLine(fmt(r.out), 13, 190, 10)}>{fmt(r.out)}</p>
                <div className="mt-1.5 flex h-24 items-end overflow-hidden rounded-xl bg-[var(--surface-2)] lg:mt-2.5 lg:h-36 lg:rounded-[18px] lg:desktop-history-track">
                  <div
                    className={`w-full rounded-t-xl lg:rounded-t-[14px] ${r.month === month ? "bg-[var(--accent)] lg:desktop-history-bar-current" : "bg-[var(--teal)] lg:desktop-history-bar"}`}
                    style={{ height: `${Math.max(r.out > 0 ? 6 : 0, (r.out / max) * 100)}%` }}
                  />
                </div>
                <p className={`mt-1.5 whitespace-nowrap text-center text-[11px] font-semibold capitalize ${r.month === month ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>{shortMonth(r.month)}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm leading-snug text-[var(--dim)]">
            {rows.length <= 1
              ? "Seu histórico começa neste mês. Nos próximos meses, a comparação aparece aqui."
              : diff === null
                ? "Sem mês anterior para comparar ainda."
              : diff === 0
                ? "Suas saídas ficaram iguais às do mês anterior."
                : `Suas saídas ${diff > 0 ? "subiram" : "caíram"} ${Math.abs(diff)}% em relação ao mês anterior.`}
          </p>
        </>
      ) : (
        <div className="lg:flex lg:items-center lg:gap-8">
          <div aria-hidden className="flex items-end gap-2 opacity-45 lg:w-1/2 lg:gap-3">
            {[42, 58, 47, 66, 55, 78].map((h, i) => (
              <div key={i} className="min-w-0 flex-1">
                <div className="flex h-20 items-end overflow-hidden rounded-xl bg-[var(--surface-2)] lg:h-24">
                  <div className={`w-full rounded-t-xl ${i === 5 ? "bg-[var(--accent)]" : "bg-[var(--teal)]"}`} style={{ height: `${h}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 min-w-0 lg:mt-0 lg:flex-1">
            <p className="text-sm leading-relaxed text-[var(--dim)]">
              Veja suas saídas mês a mês e perceba a evolução dos gastos ao longo do tempo.
            </p>
            <button
              type="button"
              onClick={onPremium}
              className="mx-auto mt-3 flex w-fit min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-bold text-[var(--on-accent)] font-display lg:min-h-[46px] lg:rounded-2xl lg:px-5 lg:text-sm"
            >
              <IconCrown size={15} className="shrink-0" />
              Conhecer o Premium
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

function Card({ title, action, children }: Any) { return <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-12 lg:rounded-[28px] lg:p-8 lg:desktop-card"><div className="mb-2 flex min-h-[40px] flex-wrap items-center justify-between gap-x-2 gap-y-1 lg:mb-5"><h2 className="whitespace-nowrap text-[15px] font-bold leading-tight font-display sm:text-base lg:text-[21px] lg:desktop-section-title">{title}</h2>{action}</div>{children}</div>; }
function SectionHeader({ title, subtitle, action }: Any) { return <div className="px-1 lg:col-span-full lg:px-0"><div className="flex min-h-[40px] flex-wrap items-center justify-between gap-x-2 gap-y-1"><h2 className="whitespace-nowrap text-[15px] font-bold leading-tight font-display sm:text-base lg:text-[23px] lg:desktop-section-title">{title}</h2>{action}</div>{subtitle && <p className="mt-1 whitespace-nowrap leading-snug text-[var(--dim)]" style={{ fontSize: subtitle.length > 44 ? 11 : 12 }}>{subtitle}</p>}</div>; }
function Empty({ text, icon }: Any) { return <p className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)] px-4 py-5 text-center text-sm leading-snug text-[var(--dim)] lg:rounded-3xl lg:bg-[var(--surface)]/60 lg:px-6 lg:py-10 lg:text-[15px]">{icon}<span className="min-w-0">{text}</span></p>; }
function AddBtn({ label, onClick }: Any) { return <button onClick={onClick} className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-[var(--accent)] px-3 text-[12.5px] font-semibold text-[var(--on-accent)] font-display lg:min-h-[46px] lg:rounded-2xl lg:px-5 lg:text-sm lg:transition-transform lg:hover:-translate-y-0.5 lg:desktop-primary-btn"><IconPlus size={14} />{label}</button>; }
function RowMenu({ title, onAdd, onEdit, onDelete, onDisconnect, onCard }: Any) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Any>(null);
  // Menu em posição fixa (coordenadas da tela): escapa do overflow-hidden dos
  // cards e abre por cima dos cards seguintes, no mobile e no desktop.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", close, true); };
  }, [open]);
  if (!onAdd && !onEdit && !onDelete && !onDisconnect) return null;
  const toggle = (e: Any) => {
    if (open) { setOpen(false); return; }
    const r = e.currentTarget.getBoundingClientRect();
    const up = r.bottom > window.innerHeight - 190;
    setPos({ right: Math.max(8, window.innerWidth - r.right), ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
    setOpen(true);
  };
  return <div className="relative shrink-0">
    <button type="button" aria-label={`Opções de ${title}`} aria-haspopup="menu" aria-expanded={open}
      onClick={toggle}
      className={onCard ? "grid h-9 w-9 place-items-center rounded-full bg-black/25 text-white active:bg-black/40" : "grid h-9 w-8 place-items-center rounded-full text-[var(--dim)] active:bg-[var(--surface-2)]"}><IconDots size={18} /></button>
    {open && pos && createPortal(<>
      <div className="fixed inset-0 z-[55]" onClick={() => setOpen(false)} />
      <div role="menu" style={pos} className="fixed z-[60] w-52 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text)] shadow-2xl">
        {onAdd && <button type="button" role="menuitem" onClick={() => { setOpen(false); onAdd(); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-[15px] active:bg-[var(--surface-2)]"><IconPlus size={16} className="shrink-0 text-[var(--accent)]" />Adicionar valor</button>}
        {onEdit && <button type="button" role="menuitem" onClick={() => { setOpen(false); onEdit(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[15px] active:bg-[var(--surface-2)]"><IconPencil size={16} className="shrink-0 text-[var(--dim)]" />Editar</button>}
        {onDisconnect && <button type="button" role="menuitem" onClick={() => { setOpen(false); onDisconnect(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[15px] active:bg-[var(--surface-2)]"><IconUnlink size={16} className="shrink-0 text-[var(--dim)]" />Desconectar</button>}
        {onDelete && <button type="button" role="menuitem" onClick={() => { setOpen(false); onDelete(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[15px] text-[var(--danger)] active:bg-[var(--surface-2)]"><IconTrash size={16} className="shrink-0" />Excluir</button>}
      </div>
    </>, document.body)}
  </div>;
}
function Row({ title, sub, subDesktop, tag, value, paid, danger, tone, onToggle, onAdd, onEdit, onDelete }: Any) {
  // Item em card próprio, estilo app Android: nome em uma linha só (fonte adaptativa,
  // sem quebrar e sem "..."), detalhes e valor na linha de baixo, também em uma linha só.
  const hasMenu = !!(onAdd || onEdit || onDelete);
  // Orçamentos de largura p/ tela ~360px: com menu ⋯ o conteúdo é mais estreito.
  // A margem negativa só existe com menu (estende o valor sob o botão); sem menu
  // ela empurrava o valor para fora do card (Próximos vencimentos).
  const subAvail = (onAdd ? 168 : hasMenu ? 208 : 214) - Math.min(110, String(value).length * 8.2);
  const content = <>
    <div className={`row-title max-w-full overflow-hidden whitespace-nowrap font-semibold leading-tight lg:col-start-1 lg:row-start-1 lg:overflow-visible ${paid ? "text-[var(--dim)] line-through" : ""}`} style={{ ...fitLine(title, 15.5, onAdd ? 240 : hasMenu ? 300 : 360), "--row-title-len": Math.max(1, String(title).length), "--row-value-len": Math.max(1, String(value).length) } as Any}>{title}</div>
    <div className={`${hasMenu ? "-mr-9" : ""} mt-1 flex max-w-full items-baseline justify-between gap-2 lg:contents`}>
      <span className={`min-w-0 overflow-hidden whitespace-nowrap leading-tight lg:hidden ${danger ? "font-semibold text-[var(--accent)]" : "text-[var(--dim)]"}`} style={fitLine(sub, 12, subAvail / 0.55, 9)}>{sub}</span>
      <span className={`row-sub hidden min-w-0 overflow-hidden whitespace-nowrap leading-tight lg:col-start-1 lg:row-start-2 lg:mt-1 lg:block lg:overflow-visible ${danger ? "font-semibold text-[var(--accent)]" : "text-[var(--dim)]"}`} style={{ "--row-sub-len": Math.max(1, String(subDesktop || sub).length), "--row-value-len": Math.max(1, String(value).length) } as Any}>{subDesktop || sub}</span>
      <span className={`row-value shrink-0 whitespace-nowrap font-bold font-display lg:col-start-2 ${tag ? "lg:row-span-3" : "lg:row-span-2"} lg:row-start-1 lg:self-center lg:pl-2 lg:text-right ${paid ? "text-[var(--dim)]" : tone || ""}`} style={{ ...fitLine(value, 15, 150, 11), "--row-value-len": Math.max(1, String(value).length) } as Any}>{value}</span>
    </div>
    {tag ? <div className="mt-1.5 lg:col-start-1 lg:row-start-3 lg:mt-1.5">{tag}</div> : null}
  </>;
  return <div className="flex items-center gap-2.5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 lg:rounded-3xl lg:p-5 lg:overflow-visible lg:desktop-card lg:desktop-row lg:transition-all lg:hover:-translate-y-0.5 lg:hover:border-[var(--accent)]/50">
    {onToggle
      ? <button aria-label={paid ? "Desmarcar pago" : "Marcar pago"} aria-pressed={!!paid} onClick={onToggle} className={`mf-paid-toggle grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 lg:h-11 lg:w-11 ${paid ? "mf-paid-check border-transparent bg-[var(--teal)] text-white" : "border-[var(--border)] bg-[var(--surface-2)] text-transparent"}`}><IconCheck size={17} stroke={3} /></button>
      : <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--teal-soft)] lg:h-11 lg:w-11 lg:rounded-2xl lg:text-[17px] lg:desktop-row-avatar font-bold text-[var(--teal)] font-display">{String(title || "?").trim().charAt(0).toUpperCase()}</span>}
    {onEdit
      ? <button type="button" aria-label={`Editar ${title}`} title="Toque para editar" onClick={onEdit} className="min-w-0 flex-1 rounded-xl px-0.5 py-0.5 text-left active:bg-[var(--surface-2)] lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-3">{content}</button>
      : <div className="min-w-0 flex-1 px-0.5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-3">{content}</div>}
    {onAdd && <button type="button" aria-label={`Adicionar valor em ${title}`} title="Adicionar valor" onClick={onAdd} className="grid h-9 w-9 shrink-0 place-items-center self-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] active:bg-[var(--surface-2)] lg:h-10 lg:w-10"><IconPlus size={18} stroke={2.4} /></button>}
    <div className="shrink-0 self-start"><RowMenu title={title} onAdd={onAdd} onEdit={onEdit} onDelete={onDelete} /></div>
  </div>;
}

function SettingsModal({ name, email, emailVerified, pendingEmail, premium, premiumUntil, premiumSource, billing, trial, trialDays, market, marketButtonVisible, onToggleMarketButton, onMarketAction, onSubscribe, onPlanChanged, onClose, onNameChanged, onEmailChanged, onLogout, onAccountDeleted }: Any) {
  const [settingsTab, setSettingsTab] = useState<"name" | "email" | "password" | "privacy">(name ? "email" : "name");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [displayNameValue, setDisplayNameValue] = useState(name || "");
  const [newEmail, setNewEmail] = useState("");
  const [keptNewEmail, setKeptNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const pixPaid = billing?.status === "PIX" && premiumSource === "payment";
  const pixDaysLeft = premiumUntil
    ? Math.ceil((new Date(premiumUntil).getTime() - Date.now()) / 86400000)
    : null;
  const pixRenewSoon = pixPaid && (pixDaysLeft === null || pixDaysLeft <= 7);

  const run = async (kind: string, fn: () => Promise<void>) => {
    setBusy(kind); setError(""); setSuccess("");
    try { await fn(); } catch (e: Any) { setError(e.message); } finally { setBusy(""); }
  };
  const switchTab = (t: "name" | "email" | "password" | "privacy") => { setSettingsTab(t); setError(""); setSuccess(""); };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4" onClick={onClose}>
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl lg:max-w-xl lg:rounded-[28px] lg:desktop-modal" onClick={e => e.stopPropagation()}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 lg:px-8">
          <h2 className="flex min-w-0 items-center gap-2 text-lg font-bold font-display"><IconSettings size={20} className="shrink-0 text-[var(--accent)]" />Configurações</h2>
          <button aria-label="Fechar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]" onClick={onClose}><IconX size={19} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 lg:px-8">
        <div className="mb-4 rounded-2xl bg-[var(--surface-2)] px-4 py-3" title={email}>
          <p className="text-xs font-semibold text-[var(--dim)]">Conta</p>
          {name ? <p className="mt-0.5 break-words font-bold leading-snug text-[var(--text)] font-display" style={fitLine(name, 15, 430, 11)}>{name}</p> : null}
          <p className={`${name ? "mt-0.5 text-[var(--dim)]" : "mt-0.5 font-semibold text-[var(--text)]"} break-all leading-snug`} style={fitLine(email, name ? 13 : 14, 430, 10)}>{email}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold leading-snug">
            {pendingEmail ? (
              <span className="text-[var(--accent)]">Troca aguardando confirmação: <span className="break-all">{pendingEmail}</span></span>
            ) : emailVerified ? (
              <span className="flex items-center gap-1.5 text-[var(--teal)]"><IconCheck size={14} className="shrink-0" />E-mail confirmado</span>
            ) : trial ? (
              <span className="text-[var(--dim)]">Confirmação do e-mail só depois do teste grátis</span>
            ) : (
              <span className="text-[var(--accent)]">E-mail ainda não confirmado</span>
            )}
          </p>
          <div className="mt-3 space-y-2.5 border-t border-[var(--border)] pt-3">
            <PlanBadge premium={premium} trial={trial} trialDays={trialDays} />
            <p className="text-balance text-[13px] leading-snug text-[var(--dim)]">
              {billing?.status === "PENDING"
                ? "Pagamento aguardando conclusão. Ao confirmar, o Premium libera sozinho."
                : billing?.status === "OVERDUE"
                  ? premiumUntil
                    ? `Pagamento em atraso. O Premium segue até ${new Date(premiumUntil).toLocaleDateString("pt-BR")}.`
                    : "Pagamento em atraso. Regularize para manter o Premium."
                  : pixPaid && premium && premiumUntil
                    ? pixRenewSoon
                      ? `Premium no Pix até ${new Date(premiumUntil).toLocaleDateString("pt-BR")}. Renove no Pix para não voltar ao Free.`
                      : `Premium pago no Pix, ativo até ${new Date(premiumUntil).toLocaleDateString("pt-BR")}, plano ${billing?.cycle === "YEARLY" ? "anual" : "mensal"}. Sem débito automático.`
                    : pixPaid && premiumUntil
                      ? `O Premium pago no Pix venceu em ${new Date(premiumUntil).toLocaleDateString("pt-BR")}. Renove no Pix e nada do que você cadastrou some.`
                      : billing?.status === "CANCELLED" && premium && premiumUntil
                        ? `Assinatura cancelada. O Premium segue até ${new Date(premiumUntil).toLocaleDateString("pt-BR")}.`
                    : premium && trial
                      ? `Teste grátis: ${trialDays === 1 ? "falta 1 dia" : `faltam ${trialDays} dias`}, até ${new Date(premiumUntil).toLocaleDateString("pt-BR")}. Sem cartão, nada é cobrado.`
                      : premium
                        ? premiumUntil
                          ? `Premium ativo até ${new Date(premiumUntil).toLocaleDateString("pt-BR")}${premiumSource === "payment" ? `, plano ${billing?.cycle === "YEARLY" ? "anual" : "mensal"}` : ""}.`
                          : "Premium ativo, sem vencimento."
                        : "Plano Grátis. O Premium libera mercado, investimentos e mais."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {billing?.status === "PENDING" && billing?.checkoutUrl ? (
                <a href={billing.checkoutUrl} className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 text-[12.5px] font-bold text-[var(--on-accent)] font-display">
                  <IconCrown size={14} className="shrink-0" />
                  Continuar pagamento
                </a>
              ) : billing?.status === "OVERDUE" && billing?.invoiceUrl ? (
                <a href={billing.invoiceUrl} className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 text-[12.5px] font-bold text-[var(--on-accent)] font-display">
                  <IconCrown size={14} className="shrink-0" />
                  Abrir fatura
                </a>
              ) : pixRenewSoon || (pixPaid && !premium) ? (
                <button type="button" onClick={onSubscribe} className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--teal)] px-3.5 text-[12.5px] font-bold text-[#04211d] font-display">
                  <IconCrown size={14} className="shrink-0" />
                  Renovar no Pix
                </button>
              ) : (!premium || billing?.status === "CANCELLED") && (
                <button type="button" onClick={onSubscribe} className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 text-[12.5px] font-bold text-[var(--on-accent)] font-display">
                  <IconCrown size={14} className="shrink-0" />
                  Assinar Premium
                </button>
              )}
              <a href="/planos" className="inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-full bg-[var(--surface)] px-3.5 text-[12.5px] font-bold text-[var(--dim)] ring-1 ring-inset ring-[var(--border)] font-display">
                Ver os planos
              </a>
              {(billing?.status === "ACTIVE" || billing?.status === "OVERDUE") && !cancelConfirm && (
                <button type="button" onClick={() => { setCancelConfirm(true); setError(""); setSuccess(""); }} className="inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-bold text-[var(--danger)] font-display">
                  Cancelar assinatura
                </button>
              )}
            </div>
            {cancelConfirm && (
              <div className="rounded-2xl bg-[var(--surface)] px-4 py-3.5 ring-1 ring-inset ring-[var(--border)]">
                <p className="text-[13px] leading-snug text-[var(--dim)]">
                  Cancelar a assinatura? O Premium continua até o fim do
                  período já pago e nada do que você cadastrou é apagado.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button type="button" disabled={!!busy} onClick={() => setCancelConfirm(false)} className="min-h-[42px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 text-[13px] font-semibold text-[var(--dim)] disabled:opacity-50 font-display">
                    Manter Premium
                  </button>
                  <button type="button" disabled={!!busy} onClick={() => run("cancelPlan", async () => {
                    await api("/api/billing", { action: "cancel" });
                    setCancelConfirm(false);
                    await onPlanChanged();
                    setSuccess("Assinatura cancelada. O Premium segue até o fim do período pago.");
                  })} className="min-h-[42px] min-w-0 whitespace-nowrap rounded-xl bg-red-500/10 px-2 text-[13px] font-bold text-[var(--danger)] disabled:opacity-50 font-display">
                    {busy === "cancelPlan" ? "Cancelando…" : "Sim, cancelar"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div role="tablist" aria-label="Configurações da conta" className="mb-5 grid grid-cols-4 rounded-2xl bg-[var(--surface-2)] p-1">
          {([["name", "Nome", IconUser], ["email", "E-mail", IconMail], ["password", "Senha", IconLock], ["privacy", "Privacidade", IconShieldCheck]] as const).map(([t, label, Icon]) => (
            <button type="button" role="tab" aria-selected={settingsTab === t} key={t} onClick={() => switchTab(t)} className={`flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1 py-2 text-[12px] font-semibold font-display sm:gap-1.5 sm:px-2 sm:text-sm ${settingsTab === t ? "bg-[var(--surface)] shadow-sm" : "text-[var(--dim)]"}`}><Icon size={15} className="hidden shrink-0 min-[420px]:block" />{label}</button>
          ))}
        </div>

        {error && <div className="mb-4"><ModalError message={error} /></div>}
        {success && <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-[var(--teal-soft)] px-4 py-3 text-sm font-semibold leading-snug text-[var(--teal)]"><IconCheck size={16} className="shrink-0" />{success}</p>}

        {settingsTab === "name" ? (
          <form className="space-y-4" noValidate onSubmit={e => { e.preventDefault();
            if (!displayNameValue.trim()) { setSuccess(""); setError("Informe seu nome para salvar."); return; }
            run("name", async () => {
            const j = await api("/api/auth/settings", { action: "changeName", name: displayNameValue });
            onNameChanged(j.name); setDisplayNameValue(j.name); setSuccess("Nome atualizado.");
          }); }}>
            <div><label>Seu nome</label><input type="text" autoComplete="name" maxLength={60} placeholder="Como você quer ser chamado" value={displayNameValue} onChange={e => setDisplayNameValue(e.target.value)} /></div>
            <p className="text-xs leading-snug text-[var(--dim)]">É esse nome que aparece nos Espaços compartilhados e na Administração, em vez do seu e-mail.</p>
            <button disabled={!!busy} className="min-h-[44px] w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50 font-display">{busy === "name" ? "Salvando…" : "Salvar nome"}</button>
          </form>
        ) : settingsTab === "email" ? (
          <form className="space-y-4" noValidate onSubmit={e => { e.preventDefault();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) { setSuccess(""); setError("Informe um e-mail válido. Exemplo: nome@email.com."); return; }
            const domainCheck = checkEmailDomain(newEmail);
            if (domainCheck.status !== "ok" && !(domainCheck.status === "confirm" && keptNewEmail === newEmail.trim().toLowerCase())) { setSuccess(""); setError(domainCheck.message); return; }
            if (!emailPassword) { setSuccess(""); setError("Informe sua senha atual para trocar o e-mail."); return; }
            run("email", async () => {
            const j = await api("/api/auth/settings", { action: "changeEmail", email: newEmail, currentPassword: emailPassword, domainConfirmed: keptNewEmail === newEmail.trim().toLowerCase() });
            onEmailChanged({ pendingEmail: j.pendingEmail }); setNewEmail(""); setKeptNewEmail(""); setEmailPassword(""); setSuccess(j.message || "Link de confirmação enviado.");
          }); }}>
            <div><label>Novo e-mail</label><input type="email" autoComplete="email" placeholder="novo@email.com" value={newEmail} onChange={e => { setNewEmail(e.target.value); setError(""); }} /><EmailDomainHint email={newEmail} keptEmail={keptNewEmail} onFix={v => { setNewEmail(v); setKeptNewEmail(""); setError(""); }} onKeep={setKeptNewEmail} /></div>
            <div><label>Senha atual</label><input type="password" autoComplete="current-password" value={emailPassword} onChange={e => setEmailPassword(e.target.value)} /></div>
            <p className="text-balance text-xs leading-snug text-[var(--dim)]">Enviamos um link para o novo endereço. A troca só vale depois de confirmar por lá, sem perder dados nem plano.</p>
            <button disabled={!!busy} className="min-h-[44px] w-full whitespace-nowrap rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50 font-display">{busy === "email" ? "Enviando…" : "Enviar link de confirmação"}</button>
            {pendingEmail && (
              <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-3.5">
                <p className="text-balance text-[13px] leading-snug text-[var(--dim)]">Aguardando confirmação de <strong className="break-all text-[var(--text)]">{pendingEmail}</strong>. O e-mail atual continua valendo até lá.</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button type="button" disabled={!!busy} onClick={() => run("resendEmail", async () => {
                    const j = await api("/api/auth/resend-verification", {});
                    setSuccess(j.message || "Link enviado.");
                  })} className="min-h-[42px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface)] px-2 text-[13px] font-semibold text-[var(--dim)] ring-1 ring-inset ring-[var(--border)] disabled:opacity-50 font-display">
                    {busy === "resendEmail" ? "Enviando…" : "Reenviar link"}
                  </button>
                  <button type="button" disabled={!!busy} onClick={() => run("cancelEmail", async () => {
                    await api("/api/auth/settings", { action: "cancelEmailChange" });
                    onEmailChanged({ pendingEmail: null });
                    setSuccess("Troca de e-mail cancelada.");
                  })} className="min-h-[42px] min-w-0 whitespace-nowrap rounded-xl bg-red-500/10 px-2 text-[13px] font-bold text-[var(--danger)] disabled:opacity-50 font-display">
                    {busy === "cancelEmail" ? "Cancelando…" : "Cancelar troca"}
                  </button>
                </div>
              </div>
            )}
            {!emailVerified && !pendingEmail && !trial && (
              <button type="button" disabled={!!busy} onClick={() => run("resendEmail", async () => {
                const j = await api("/api/auth/resend-verification", {});
                setSuccess(j.message || "Link enviado.");
              })} className="min-h-[44px] w-full whitespace-nowrap rounded-xl bg-[var(--surface-2)] py-2.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-50 font-display">
                {busy === "resendEmail" ? "Enviando…" : "Reenviar link para meu e-mail"}
              </button>
            )}
          </form>
        ) : settingsTab === "password" ? (
          <>
            <form className="space-y-4" noValidate onSubmit={e => { e.preventDefault();
              if (!currentPassword) { setSuccess(""); setError("Informe sua senha atual."); return; }
              if (newPassword.length < 8) { setSuccess(""); setError("A nova senha precisa de pelo menos 8 caracteres."); return; }
              if (newPassword !== confirmPassword) { setSuccess(""); setError("A confirmação não bate com a nova senha."); return; }
              run("password", async () => {
                await api("/api/auth/settings", { action: "changePassword", currentPassword, newPassword });
                setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setSuccess("Senha atualizada.");
              });
            }}>
              <div><label>Senha atual</label><input type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></div>
              <div><label>Nova senha (pelo menos 8 caracteres)</label><input type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} /></div>
              <div><label>Confirmar nova senha</label><input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></div>
              <button disabled={!!busy} className="min-h-[44px] w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50 font-display">{busy === "password" ? "Salvando…" : "Salvar nova senha"}</button>
            </form>

          </>
        ) : (
          <div className="space-y-4">
            <p className="text-sm leading-snug text-[var(--dim)]">Seus dados são só seus. Aqui você lê as regras, baixa uma cópia de tudo ou exclui sua conta.</p>
            <div className="grid grid-cols-2 gap-2.5">
              <a href="/privacidade" target="_blank" rel="noreferrer" className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-[13px] font-semibold text-[var(--text)] font-display"><IconShieldCheck size={16} className="shrink-0 text-[var(--accent)]" />Privacidade</a>
              <a href="/termos" target="_blank" rel="noreferrer" className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-[13px] font-semibold text-[var(--text)] font-display"><IconFileText size={16} className="shrink-0 text-[var(--accent)]" />Termos de Uso</a>
            </div>
            <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-4">
              <p className="flex items-center gap-2 whitespace-nowrap text-sm font-bold font-display"><IconFileExport size={17} className="shrink-0 text-[var(--teal)]" />Exportar meus dados</p>
              <p className="mt-1.5 text-sm leading-snug text-[var(--dim)]">Baixa um arquivo JSON com seu perfil, receitas, despesas, cartões, metas, investimentos e espaços. Sem senha e sem dados de outras pessoas.</p>
              <button disabled={!!busy} onClick={() => run("export", async () => {
                const r = await fetch("/api/account/export");
                if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || "Não foi possível exportar agora."); }
                const blob = await r.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url; a.download = `myfinzy-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
                setSuccess("Arquivo com seus dados baixado.");
              })} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--teal-soft)] py-2.5 text-sm font-semibold text-[var(--teal)] disabled:opacity-50 font-display">
                <IconDownload size={16} />{busy === "export" ? "Preparando…" : "Baixar meus dados (JSON)"}
              </button>
            </div>
            <div className="rounded-2xl border border-red-500/30 bg-red-500/5 px-4 py-4">
              <p className="flex items-center gap-2 whitespace-nowrap text-sm font-bold text-[var(--danger)] font-display"><IconAlertTriangle size={17} className="shrink-0" />Excluir minha conta</p>
              <p className="mt-1.5 text-sm leading-snug text-[var(--dim)]">Apaga sua conta e seus dados pessoais para sempre. Não tem volta. Espaço compartilhado seu com outras pessoas passa para o participante mais antigo; nos espaços dos outros, seus aportes e pagamentos são removidos.</p>
              {!deleteOpen ? (
                <button disabled={!!busy} onClick={() => { setDeleteOpen(true); setError(""); setSuccess(""); }} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-red-500/10 py-2.5 text-sm font-semibold text-[var(--danger)] disabled:opacity-50 font-display">
                  <IconTrash size={16} />Excluir minha conta
                </button>
              ) : (
                <form className="mt-3 space-y-3" noValidate onSubmit={e => { e.preventDefault();
                  if (!deletePassword) { setSuccess(""); setError("Informe sua senha atual para excluir a conta."); return; }
                  run("delete", async () => {
                  await api("/api/account/delete", { currentPassword: deletePassword, confirmation: deleteConfirm });
                  onAccountDeleted();
                }); }}>
                  <div><label>Senha atual</label><input type="password" autoComplete="current-password" value={deletePassword} onChange={e => setDeletePassword(e.target.value)} /></div>
                  <div><label>Digite EXCLUIR para confirmar</label><input type="text" autoComplete="off" placeholder="EXCLUIR" value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} /></div>
                  <button disabled={!!busy || deleteConfirm.trim().toUpperCase() !== "EXCLUIR"} className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--danger)] py-2.5 text-sm font-bold text-white disabled:opacity-40 font-display">
                    <IconTrash size={16} />{busy === "delete" ? "Excluindo…" : "Excluir para sempre"}
                  </button>
                  <button type="button" disabled={!!busy} onClick={() => { setDeleteOpen(false); setDeletePassword(""); setDeleteConfirm(""); }} className="min-h-[40px] w-full whitespace-nowrap rounded-xl py-2 text-sm font-semibold text-[var(--dim)] disabled:opacity-50 font-display">Cancelar</button>
                </form>
              )}
            </div>
          </div>
        )}

        <div className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="flex items-center gap-2 whitespace-nowrap text-sm font-bold font-display"><IconShoppingCart size={17} className="shrink-0 text-[var(--accent)]" />Botão do mercado</p>
          <p className="mt-1.5 text-sm leading-snug text-[var(--dim)]">{marketButtonVisible
            ? "O botão Abrir mercado aparece no Balanço. Ocultar não desliga o mercado nem a sincronização."
            : "O botão Abrir mercado está oculto no Balanço. Mostre de novo quando quiser."}</p>
          <button type="button" onClick={() => { onToggleMarketButton(); setSuccess(marketButtonVisible ? "Botão do mercado oculto." : "Botão do mercado visível no Balanço."); }} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--surface-2)] py-2.5 text-sm font-semibold text-[var(--dim)] font-display">
            {marketButtonVisible ? <IconEyeOff size={16} /> : <IconEye size={16} />}{marketButtonVisible ? "Ocultar botão do mercado" : "Mostrar botão do mercado"}
          </button>
        </div>

        {market && (
          <div className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="flex items-center gap-2 whitespace-nowrap text-sm font-bold font-display"><IconShoppingCart size={17} className="shrink-0 text-[var(--accent)]" />App de mercado <span className="font-semibold text-[var(--dim)]">(opcional)</span>{!premium && <PremiumBadge />}</p>
            <p className="mt-1.5 text-sm leading-snug text-[var(--dim)]">{market.connected
              ? market.paused
                ? `Conectado · ${market.listName}. A sincronização está pausada no plano Grátis e o lançamento manual continua normal.`
                : `Conectado · ${market.listName}. O total entra sozinho nos gastos variáveis.`
              : market.dismissed
                ? "O convite está oculto. Você pode lançar “Mercado” manualmente em Contas → Variáveis, ou reativar a opção de conectar."
                : "Sem conectar, lance “Mercado” manualmente em Contas → Variáveis. O card de conexão fica lá, se quiser usar."}</p>
            {!market.connected && (
              <button disabled={!!busy} onClick={() => run("market", async () => {
                await onMarketAction(market.dismissed ? "undismiss" : "dismiss");
                setSuccess(market.dismissed ? "Opção reativada em Contas → Variáveis." : "Convite oculto. Dá para reativar aqui quando quiser.");
              })} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--surface-2)] py-2.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-50 font-display">
                <IconShoppingCart size={16} />{busy === "market" ? "Salvando…" : market.dismissed ? "Conectar app de mercado" : "Ocultar convite do app de mercado"}
              </button>
            )}
          </div>
        )}

        </div>
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-8">
          <button disabled={!!busy} onClick={() => run("logout", onLogout)} className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-red-500/10 py-2.5 text-sm font-semibold text-[var(--danger)] disabled:opacity-50 font-display">
            <IconLogout size={17} />{busy === "logout" ? "Saindo…" : "Sair da conta"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Auth({ onDone, installBanner, verifyMsg, verifyError }: Any) {
  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">("login");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState(""); const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState(""); const [success, setSuccess] = useState(""); const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [keptEmail, setKeptEmail] = useState("");
  const [errorCode, setErrorCode] = useState("");

  // Link de recuperação (?resetToken=...) abre direto a tela de nova senha.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("resetToken");
    if (t) { setResetToken(t); setMode("reset"); return; }
    // Chegada da landing e do mercado: Começar agora abre direto
    // em Criar conta, Esqueci minha senha abre na recuperação.
    if (params.has("criar-conta")) setMode("register");
    else if (params.has("esqueci-senha")) setMode("forgot");
  }, []);

  const switchMode = (m: typeof mode) => { setMode(m); setError(""); setErrorCode(""); setSuccess(""); };
  const backToLogin = () => {
    window.history.replaceState(null, "", window.location.pathname);
    setResetToken(""); setPassword(""); setConfirmPassword(""); switchMode("login");
  };

  const titles = {
    login: ["Bem-vindo de volta", "Cartões, contas e metas num só lugar."],
    register: ["Criar sua conta", "Cartões, contas e metas num só lugar."],
    forgot: ["Esqueci minha senha", "Enviamos um link para criar nova senha."],
    reset: ["Criar nova senha", "Escolha uma nova senha para a sua conta."],
  } as const;

  const benefits = [
    "Balanço: quanto entra, sai e sobra",
    "Fixas e variáveis, separadas em abas",
    "Cartões, metas e investimentos",
    "PDF completo do mês no Premium",
  ];
  const fieldClass = "min-h-[52px] !rounded-2xl !py-3 pl-11 pr-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition-shadow placeholder:text-[var(--dim)] focus:shadow-[0_0_0_4px_var(--accent-soft)]";

  return <main className="relative grid min-h-dvh w-full place-items-center overflow-hidden px-4 py-8 sm:py-12">
    <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] h-[420px] w-[420px] rounded-full bg-[var(--accent)] opacity-[0.16] blur-[110px]" />
    <div aria-hidden className="pointer-events-none absolute -bottom-48 left-[-8%] h-[420px] w-[420px] rounded-full bg-[var(--teal)] opacity-[0.14] blur-[110px]" />
    <div className="relative grid w-full max-w-md overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] lg:max-w-4xl lg:grid-cols-[1.05fr_1fr] lg:rounded-[36px]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[linear-gradient(150deg,#2a1608_0%,#17130f_48%,#0b2422_100%)] p-10 text-white lg:flex">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#ff7a1a] opacity-25 blur-[80px]" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-[#2dd4bf] opacity-20 blur-[80px]" />
        <div className="relative flex items-center gap-3">
          <span className="rounded-2xl shadow-[0_12px_28px_-10px_rgba(255,122,26,0.8)]"><Logo size={48} /></span>
          <span className="text-[26px] font-extrabold tracking-tight font-display">MyFinzy</span>
        </div>
        <div className="relative py-10">
          <h2 className="max-w-[380px] text-[34px] font-extrabold leading-[1.15] tracking-tight font-display">Suas finanças do mês, <span className="bg-[linear-gradient(90deg,#ff7a1a,#ffb25e)] bg-clip-text text-transparent">sem complicação.</span></h2>
          <ul className="mt-7 space-y-3.5">
            {benefits.map(b => (
              <li key={b} className="flex items-center gap-3 whitespace-nowrap text-[15px] leading-snug text-white/85">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2dd4bf]/20 text-[#2dd4bf]"><IconCheck size={13} stroke={3} /></span>{b}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 whitespace-nowrap text-[13px] text-white/60"><IconShieldCheck size={16} className="shrink-0 text-[#2dd4bf]" />Sua conta é só sua, sem conectar no banco.</p>
      </aside>
    <form className="w-full p-6 sm:p-8 lg:p-10" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setError(""); setErrorCode(""); setSuccess("");
      try {
        if (mode === "forgot") {
          const j = await api("/api/auth/forgot-password", { email });
          setSuccess(j.message || "Se esse e-mail tiver conta no MyFinzy, enviamos as instruções para redefinir a senha.");
        } else if (mode === "reset") {
          if (password !== confirmPassword) { setError("A confirmação não bate com a nova senha."); return; }
          await api("/api/auth/reset-password", { token: resetToken, newPassword: password });
          backToLogin(); setSuccess("Senha redefinida. Entre com a nova senha.");
        } else {
          if (mode === "register") {
            const domainCheck = checkEmailDomain(email);
            if (domainCheck.status !== "ok" && !(domainCheck.status === "confirm" && keptEmail === email.trim().toLowerCase())) { setError(domainCheck.message); return; }
          }
          if (mode === "register" && !acceptedTerms) { setError("Para criar a conta, aceite os Termos de Uso e a Política de Privacidade."); return; }
          const j = await api(`/api/auth/${mode}`, mode === "register" ? { name, email, password, acceptedTerms, domainConfirmed: keptEmail === email.trim().toLowerCase() } : { email, password });
          const s = await fetch("/api/auth/status").then(r => r.json()).catch(() => null);
          onDone(s?.user || { name: j.name, email: j.email });
        }
      } catch (err: Any) { setError(err.message); setErrorCode(err.code || ""); } finally { setBusy(false); }
    }}>
      <div className="mb-1 flex items-center gap-3 lg:hidden">
        <span className="rounded-[18px] shadow-[0_12px_28px_-10px_rgba(255,122,26,0.75)]"><Logo size={52} /></span>
        <span className="text-2xl font-extrabold tracking-tight font-display">MyFinzy</span>
      </div>
      <h1 className="mt-5 text-[28px] font-extrabold leading-tight tracking-tight font-display lg:mt-0 lg:text-[32px]">{titles[mode][0]}</h1>
      <p className="mb-6 mt-1.5 whitespace-nowrap text-[13px] leading-relaxed text-[var(--dim)] sm:text-sm">{titles[mode][1]}</p>
      {installBanner}
      {verifyMsg && (
        <p role="status" className={`mb-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-semibold leading-snug ${verifyError ? "bg-red-500/10 text-[var(--danger)]" : "bg-[var(--teal-soft)] text-[var(--teal)]"}`}>
          {verifyError ? <IconAlertTriangle size={16} className="mt-0.5 shrink-0" /> : <IconCheck size={16} className="mt-0.5 shrink-0" />}
          {verifyMsg}
        </p>
      )}
      {(mode === "login" || mode === "register") && (
        <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
          {(["login", "register"] as const).map(m => <button type="button" key={m} aria-pressed={mode === m} onClick={() => switchMode(m)} className={`min-h-[44px] whitespace-nowrap rounded-xl py-2 text-sm font-semibold font-display ${mode === m ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_8px_20px_-8px_rgba(255,122,26,0.9)]" : "text-[var(--dim)] hover:text-[var(--text)]"}`}>{m === "login" ? "Entrar" : "Criar conta"}</button>)}
        </div>
      )}
      <div className="space-y-4">
        {mode === "register" && <div><label>Seu nome</label><div className="relative"><IconUser size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)]" /><input required type="text" autoComplete="name" maxLength={60} placeholder="Como você quer ser chamado" className={fieldClass} value={name} onChange={e => setName(e.target.value)} /></div></div>}
        {mode !== "reset" && <div><label>E-mail</label><div className="relative"><IconMail size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)]" /><input required type="email" autoComplete="email" placeholder="voce@email.com" className={fieldClass} value={email} onChange={e => { setEmail(e.target.value); if (mode === "register") setError(""); }} /></div>{mode === "register" && <EmailDomainHint email={email} keptEmail={keptEmail} onFix={v => { setEmail(v); setKeptEmail(""); setError(""); }} onKeep={setKeptEmail} />}</div>}
        {mode !== "forgot" && <div><label>{mode === "reset" ? "Nova senha (mín. 8 caracteres)" : mode === "register" ? "Senha (mín. 8 caracteres)" : "Senha"}</label><div className="relative"><IconLock size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)]" /><input required type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 8} placeholder="Sua senha" className={`${fieldClass} pr-12`} value={password} onChange={e => setPassword(e.target.value)} /><button type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShowPassword(!showPassword)} className="absolute right-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-[var(--dim)] hover:text-[var(--text)]">{showPassword ? <IconEyeOff size={19} /> : <IconEye size={19} />}</button></div></div>}
        {mode === "reset" && <div><label>Confirmar nova senha</label><div className="relative"><IconLock size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)]" /><input required type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Repita a nova senha" className={fieldClass} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></div></div>}
        {mode === "register" && (
          <label className="!mb-0 flex cursor-pointer items-start gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3.5 !text-[13px] leading-snug text-[var(--dim)]">
            <input type="checkbox" aria-required="true" checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)} className="!mt-0.5 h-5 w-5 shrink-0 !rounded-md !p-0 accent-[#e85d04]" />
            <span>Li e aceito os <a href="/termos" target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline">Termos de Uso</a> e a <a href="/privacidade" target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline">Política de Privacidade</a>.</span>
          </label>
        )}
        {mode === "register" && (
          <p className="flex items-start gap-2 rounded-2xl bg-[var(--accent-soft)] px-4 py-3 text-[13px] font-semibold leading-snug text-[var(--accent)]">
            <IconCrown size={17} className="mt-px shrink-0" />
            <span className="text-balance">7 dias de Premium grátis, sem cartão. Enviamos um link para confirmar seu e-mail.</span>
          </p>
        )}
        {mode === "register" && (
          <p className="flex items-start gap-2 rounded-2xl bg-[var(--teal-soft)] px-4 py-3 text-[13px] font-semibold leading-snug text-[var(--teal)]">
            <IconShieldCheck size={17} className="mt-px shrink-0" />
            <span>{NO_DOCUMENTS_OR_BANK_DATA_SHORT}</span>
          </p>
        )}
        {error && <div role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-[var(--danger)]"><p>{error}</p>{errorCode === "EMAIL_EXISTS" && (
          <span className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => switchMode("login")} className="inline-flex min-h-[38px] items-center whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 text-[13px] font-bold text-[var(--on-accent)] font-display">Entrar com esse e-mail</button>
            <button type="button" onClick={() => switchMode("forgot")} className="inline-flex min-h-[38px] items-center whitespace-nowrap rounded-full bg-[var(--surface)] px-3.5 text-[13px] font-semibold text-[var(--dim)] ring-1 ring-inset ring-[var(--border)] font-display">Esqueci minha senha</button>
          </span>
        )}</div>}
        {success && <p role="status" className="flex items-start gap-2 rounded-xl bg-[var(--teal-soft)] px-3 py-2 text-sm font-semibold leading-snug text-[var(--teal)]"><IconCheck size={16} className="mt-0.5 shrink-0" />{success}</p>}
        <button disabled={busy} className="flex min-h-[52px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[linear-gradient(135deg,#ff7a1a,#e85d04)] py-3 text-[15px] font-bold text-white shadow-[0_14px_28px_-12px_rgba(255,122,26,0.9)] transition hover:brightness-105 disabled:opacity-50 font-display">
          {busy ? "Aguarde…" : mode === "login" ? "Entrar" : mode === "register" ? "Criar conta" : mode === "forgot" ? "Enviar link de recuperação" : "Salvar nova senha"}
          {!busy && <IconArrowRight size={18} stroke={2.4} />}
        </button>
        {mode === "login" && (
          <p className="text-center"><button type="button" onClick={() => switchMode("forgot")} className="min-h-[40px] px-2 text-sm font-medium text-[var(--dim)] underline-offset-4 hover:text-[var(--accent)] hover:underline">Esqueci minha senha</button></p>
        )}
        {(mode === "forgot" || mode === "reset") && (
          <p className="text-center"><button type="button" onClick={backToLogin} className="min-h-[40px] px-2 text-sm font-medium text-[var(--dim)] underline-offset-4 hover:text-[var(--accent)] hover:underline">Voltar para entrar</button></p>
        )}
      </div>
      <p className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[12px] font-semibold">
        <a href="/privacidade" target="_blank" rel="noreferrer" className="inline-flex min-h-[36px] items-center text-[var(--dim)] underline-offset-4 hover:text-[var(--accent)] hover:underline">Política de Privacidade</a>
        <a href="/termos" target="_blank" rel="noreferrer" className="inline-flex min-h-[36px] items-center text-[var(--dim)] underline-offset-4 hover:text-[var(--accent)] hover:underline">Termos de Uso</a>
      </p>
      <p className="mt-2 text-center text-[11px] text-[var(--dim)]">Developer by Marcio Paranhos</p>
    </form>
    </div>
  </main>;
}
