"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  IconCalendarEvent, IconCashBanknoteHeart, IconCheck, IconChevronLeft, IconConfetti,
  IconCopy, IconCrown, IconDoorExit, IconDots, IconLayoutDashboard, IconClipboardList, IconListCheck, IconPencil, IconPlus,
  IconReceipt, IconRefresh, IconTarget, IconTrash, IconUnlink,
  IconUserPlus, IconUsers, IconX,
} from "@tabler/icons-react";
import { displayName } from "@/lib/user-name";
import { LimitNote } from "@/components/Premium";
import { FREE_LIMITS } from "@/lib/plan";
import ModalError from "@/components/ModalError";
import { checkMoneyInput, formatMoneyInput } from "@/lib/money-input";

// Espaços compartilhados (casal, família, amigos): área separada das
// finanças pessoais — nada aqui entra no Balanço. Só os membros veem
// os itens, orçamentos e a poupança do espaço.

type Any = any;
const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fitLine = (v: string, base: number, budget: number, min = 10) => ({
  fontSize: Math.max(min, Math.min(base, budget / Math.max(1, v.length))),
});
// Valores em cards de 3 colunas: a fonte encolhe pelo comprimento do
// valor (ex.: "R$ 25.000,00") e acompanha a largura da tela, para nunca
// cortar no celular e crescer no desktop.
const fitMoney = (v: string, base = 15, desktop = 21) => {
  const mobile = Math.max(9, Math.min(base, 132 / Math.max(1, v.length)));
  return { fontSize: `clamp(${mobile}px, ${(mobile / 3.6).toFixed(2)}vw, ${desktop}px)` };
};
// Linha inteira do card de item: encolhe pelo comprimento total no
// celular (ex.: "Pago R$ 1.500,00 de R$ 12.000,00" + "Falta ...") e
// volta ao tamanho normal no desktop.
const fitRow = (v: string, base: number, budget: number, min = 9) => {
  const mobile = Math.max(min, Math.min(base, budget / Math.max(1, v.length)));
  return { fontSize: `clamp(${mobile}px, ${(mobile / 3.6).toFixed(2)}vw, ${base}px)` };
};
// Nome cadastrado; sem nome (contas antigas), a parte do e-mail.
const personName = (person: { name?: string | null; email?: string | null }, isMe: boolean) =>
  isMe ? "Você" : displayName(person);
const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const fullDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
const dateInput = (iso?: string | null) => (iso ? String(iso).slice(0, 10) : "");

// Contagem regressiva da data alvo + quanto guardar por mês/pessoa
// para atingir o total pretendido, considerando o já guardado.
const targetInfo = (space: Any, t: Any) => {
  if (!space.targetDate) return null;
  const target = new Date(space.targetDate);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const targetDay = new Date(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  const days = Math.round((targetDay.getTime() - today.getTime()) / 86400000);
  const months = Math.max(1, Math.round(days / 30.44));
  const countdown =
    days < 0 ? `data alvo passou há ${-days} ${-days === 1 ? "dia" : "dias"}`
    : days === 0 ? "é hoje!"
    : days === 1 ? "falta 1 dia"
    : days <= 31 ? `faltam ${days} dias`
    : `faltam ${months} ${months === 1 ? "mês" : "meses"}`;
  const monthly = days > 0 && t.missing > 0 ? t.missing / months : 0;
  return {
    countdown,
    monthly,
    perPerson: monthly && space.members.length ? monthly / space.members.length : 0,
  };
};
const STATUS: Any = {
  pesquisando: { label: "Pesquisando", cls: "bg-[var(--accent-soft)] text-[var(--accent)]" },
  decidido: { label: "Decidido", cls: "bg-[var(--teal-soft)] text-[var(--teal)]" },
  pago: { label: "Pago", cls: "bg-[var(--teal)] text-[#04211d]" },
};

async function api(body?: Any, method = "POST") {
  const r = await fetch("/api/spaces", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err: Any = new Error(j.error || "Erro inesperado");
    err.code = j.code; err.feature = j.feature;
    throw err;
  }
  return j;
}

// Total do planejamento: orçamento escolhido quando houver, senão o
// valor médio pretendido de cada item.
const spaceTotals = (space: Any) => {
  const planned = space.items.reduce((s: number, i: Any) => {
    const chosen = i.quotes.find((q: Any) => q.chosen);
    return s + (chosen ? chosen.amount : i.targetAmount);
  }, 0);
  const saved = space.contributions.reduce((s: number, c: Any) => s + c.amount, 0);
  return { planned, saved, missing: Math.max(0, planned - saved), pct: planned ? Math.min(100, (saved / planned) * 100) : 0 };
};

export default function Spaces({ askConfirm, premium, onPremium }: Any) {
  const [spaces, setSpaces] = useState<Any[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<string | null>(null);
  const [form, setForm] = useState<Any>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try { setSpaces((await api(undefined, "GET")).spaces); }
    catch (e: Any) { setError(e.message); setSpaces([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setModal(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  const act = async (action: string, data: Any = {}, keepModal = false) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true); setError("");
    try {
      const j = await api({ action, data });
      setSpaces(j.spaces);
      if (!keepModal) { setModal(null); setForm({}); }
      if (action === "createSpace" || action === "joinSpace") {
        const newest = j.spaces[j.spaces.length - 1];
        if (newest) setSelectedId(newest.id);
      }
      if (action === "leaveSpace" || action === "deleteSpace") setSelectedId(null);
      return true;
    } catch (e: Any) {
      if (e.code === "premium_required") { setModal(null); onPremium?.(); }
      else setError(e.message);
      return false;
    }
    finally { busyRef.current = false; setBusy(false); }
  };

  const open = (m: string, init: Any = {}) => { setForm(init); setError(""); setCopied(false); setModal(m); };
  const F = (k: string) => ({ value: form[k] ?? "", onChange: (e: Any) => { setError(""); setForm({ ...form, [k]: e.target.value }); } });
  const FM = (k: string) => ({
    value: typeof form[k] === "number" ? formatMoneyInput(form[k]) : form[k] ?? "",
    onChange: (e: Any) => { setError(""); setForm({ ...form, [k]: e.target.value }); },
  });
  const space = spaces?.find((s) => s.id === selectedId) || null;
  // Limite do Free é de espaços criados. Entrar por convite é sempre
  // grátis, então espaços dos outros não contam aqui.
  const ownedCount = (spaces || []).filter((s) => s.isOwner).length;
  const atFreeSpaceLimit = !premium && ownedCount >= FREE_LIMITS.ownedSpaces;

  const confirmDelete = (title: string, message: string, action: string, data: Any) =>
    askConfirm({ title, message, confirmLabel: "Excluir", danger: true, onConfirm: () => act(action, data) });

  if (spaces === null) return <p className="py-10 text-center text-sm text-[var(--dim)]">Carregando espaços…</p>;

  return (
    <section className="min-w-0 max-w-full space-y-4 lg:space-y-6">
      {error && !modal && (
        <p role="alert" className="rounded-2xl border border-[var(--danger)]/30 bg-red-500/10 px-4 py-3 text-sm leading-snug text-[var(--danger)]">{error}</p>
      )}

      {!space ? (
        <>
          <div className="flex min-h-[40px] flex-wrap items-center justify-between gap-x-2 gap-y-2 px-1 lg:px-0">
            <h2 className="whitespace-nowrap text-[15px] font-bold leading-tight font-display sm:text-base lg:text-[23px] lg:desktop-section-title">Meus espaços</h2>
            <div className="flex shrink-0 gap-2">
              <button onClick={() => open("joinSpace")} className="inline-flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-3 text-[12.5px] font-semibold font-display lg:min-h-[44px] lg:rounded-2xl lg:px-5 lg:text-sm">
                <IconUserPlus size={15} />Entrar com código
              </button>
              <button onClick={() => (atFreeSpaceLimit ? onPremium?.() : open("createSpace"))} className="inline-flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-full bg-[var(--accent)] px-3 text-[12.5px] font-semibold text-[var(--on-accent)] font-display lg:min-h-[44px] lg:rounded-2xl lg:px-5 lg:text-sm">
                <IconPlus size={14} />Novo espaço
              </button>
            </div>
          </div>
          <p className="px-1 text-sm leading-snug text-[var(--dim)] lg:px-0">
            Planejamento em grupo: casal, família ou amigos. Área separada, sem entrar no seu Balanço.
          </p>
          {!premium && (
            <LimitNote onPremium={onPremium}>
              {ownedCount === 0
                ? "Plano Grátis: crie 1 espaço. Entrar por convite é sempre grátis."
                : ownedCount === 1
                  ? "Espaço do Grátis criado. Convite continua grátis."
                  : "Seus espaços seguem aqui. Criar novos é Premium."}
            </LimitNote>
          )}
          {spaces.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-5 text-center text-sm leading-snug text-[var(--dim)] lg:rounded-3xl lg:bg-[var(--surface)]/60 lg:px-6 lg:py-10 lg:text-[15px]">
              Crie um espaço, ex.: “Nosso casamento”, e convide quem vai planejar com você.
            </p>
          ) : (
            <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
              {spaces.map((s) => {
                const t = spaceTotals(s);
                return (
                  <button key={s.id} onClick={() => setSelectedId(s.id)} className="block w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left lg:rounded-[28px] lg:p-7 lg:desktop-card lg:transition-all lg:hover:-translate-y-0.5">
                    <span className="flex items-center gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconUsers size={21} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block overflow-hidden whitespace-nowrap font-bold leading-tight font-display lg:text-lg" style={fitRow(s.name, 16, 330, 10)}>{s.name}</span>
                        <span className="mt-0.5 block overflow-hidden whitespace-nowrap text-xs text-[var(--dim)]" style={fitRow(`${s.members.length} participantes · ${s.items.length} itens${s.targetDate ? ` · ${targetInfo(s, t)?.countdown}` : ""}`, 12, 330, 8)}>
                          {s.members.length} {s.members.length === 1 ? "participante" : "participantes"} · {s.items.length} {s.items.length === 1 ? "item" : "itens"}
                          {s.targetDate ? ` · ${targetInfo(s, t)?.countdown}` : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[11px] text-[var(--dim)]">guardado</span>
                        <span className="block whitespace-nowrap font-extrabold text-[var(--teal)] font-display" style={fitRow(fmt(t.saved), 16, 190, 11)}>{fmt(t.saved)}</span>
                      </span>
                    </span>
                    <span className="mt-4 block h-2.5 overflow-hidden rounded-full bg-[var(--accent-soft)]">
                      <span className="block h-full rounded-full bg-[var(--teal)]" style={{ width: `${t.pct}%` }} />
                    </span>
                    <span className="mt-2 flex justify-between gap-2 text-xs text-[var(--dim)]">
                      <span className="whitespace-nowrap">{Math.round(t.pct)}% do pretendido</span>
                      <span className="whitespace-nowrap" style={fitRow(`pretendido: ${fmt(t.planned)}`, 12, 320, 9)}>pretendido: {fmt(t.planned)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <SpaceDetail
          space={space}
          busy={busy}
          onBack={() => setSelectedId(null)}
          open={open}
          act={act}
          confirmDelete={confirmDelete}
          askConfirm={askConfirm}
        />
      )}

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4" onClick={() => { if (!busy) setModal(null); }}>
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl lg:max-w-xl lg:rounded-[28px] lg:px-8 lg:pt-8 lg:desktop-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="min-w-0 overflow-hidden whitespace-nowrap font-bold font-display" style={fitLine(modalTitle(modal, form), 18, 560, 13)}>{modalTitle(modal, form)}</h2>
              <button aria-label="Fechar" disabled={busy} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--dim)] disabled:opacity-50" onClick={() => setModal(null)}><IconX size={19} /></button>
            </div>
            {error && modal === "members" && <div className="mb-4"><ModalError message={error} /></div>}

            {modal === "members" && space ? (
              <MembersBody
                space={space}
                busy={busy}
                copied={copied}
                onCopy={async () => {
                  try { await navigator.clipboard.writeText(space.inviteCode || ""); setCopied(true); } catch { setCopied(false); }
                }}
                act={act}
                open={open}
                askConfirm={askConfirm}
                close={() => setModal(null)}
              />
            ) : (
              <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); submitModal(modal, form, space, act, setError); }}>
                {modal === "createSpace" && (
                  <>
                    <div><label>Nome do espaço</label><input autoFocus placeholder="Nosso casamento, Viagem em família…" {...F("name")} /></div>
                    <div><label>Data alvo (opcional)</label><input type="date" {...F("targetDate")} /></div>
                  </>
                )}
                {modal === "targetDate" && (
                  <>
                    <div><label>Data alvo do planejamento</label><input type="date" autoFocus {...F("targetDate")} /></div>
                    <p className="text-xs leading-snug text-[var(--dim)]">
                      Com a data, o espaço mostra a contagem regressiva e quanto guardar por mês. Deixe vazio para remover.
                    </p>
                  </>
                )}
                {modal === "task" && space && (
                  <>
                    <div><label>Tarefa</label><input autoFocus placeholder="Pedir orçamento do buffet…" {...F("title")} /></div>
                    <div>
                      <label>Responsável</label>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" aria-pressed={!form.assigneeId}
                          onClick={() => setForm({ ...form, assigneeId: "" })}
                          className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-semibold font-display ${!form.assigneeId ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface-2)] text-[var(--dim)]"}`}>
                          Ninguém
                        </button>
                        {space.members.map((m: Any) => (
                          <button type="button" key={m.userId} aria-pressed={form.assigneeId === m.userId}
                            onClick={() => setForm({ ...form, assigneeId: m.userId })}
                            className={`min-h-[38px] max-w-full overflow-hidden whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-semibold font-display ${form.assigneeId === m.userId ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface-2)] text-[var(--dim)]"}`}
                            style={fitLine(personName(m, m.isMe), 12.5, 260, 10)}>
                            {personName(m, m.isMe)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div><label>Prazo (opcional)</label><input type="date" {...F("dueDate")} /></div>
                  </>
                )}
                {modal === "payment" && (
                  <>
                    <div><label>Valor pago (R$)</label><input autoFocus type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("amount")} /></div>
                    <div><label>Observação (opcional)</label><input placeholder="Entrada, 1ª parcela…" {...F("note")} /></div>
                  </>
                )}
                {modal === "joinSpace" && (
                  <div><label>Código de convite</label><input autoFocus placeholder="Ex.: ABCD-1234" className="uppercase" {...F("code")} /></div>
                )}
                {modal === "renameSpace" && (
                  <div><label>Nome do espaço</label><input autoFocus {...F("name")} /></div>
                )}
                {modal === "item" && (
                  <>
                    <div><label>Item do planejamento</label><input autoFocus placeholder="Buffet, espaço, fotógrafo…" {...F("name")} /></div>
                    <div><label>Valor médio pretendido (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("targetAmount")} /></div>
                    <div>
                      <label>Status</label>
                      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1">
                        {Object.entries(STATUS).map(([v, s]: Any) => (
                          <button type="button" key={v} aria-pressed={(form.status || "pesquisando") === v}
                            onClick={() => setForm({ ...form, status: v })}
                            className={`min-w-0 whitespace-nowrap rounded-xl px-1 py-2.5 text-[12.5px] font-semibold font-display ${(form.status || "pesquisando") === v ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--dim)]"}`}>
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
                {modal === "quote" && (
                  <>
                    <div><label>Fornecedor</label><input autoFocus placeholder="Nome de quem passou o orçamento" {...F("supplier")} /></div>
                    <div><label>Valor do orçamento (R$)</label><input type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("amount")} /></div>
                  </>
                )}
                {modal === "contribution" && (
                  <>
                    <div><label>Quanto você guardou (R$)</label><input autoFocus type="text" inputMode="decimal" autoComplete="off" placeholder="Ex.: 1.500,00" {...FM("amount")} /></div>
                    <div><label>Observação (opcional)</label><input placeholder="Ex.: salário de dezembro" {...F("note")} /></div>
                  </>
                )}
                <ModalError message={error} />
                <div className="grid grid-cols-[1fr_2fr] gap-2.5">
                  <button type="button" disabled={busy} onClick={() => setModal(null)} className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-50 font-display">Cancelar</button>
                  <button disabled={busy} className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl bg-[var(--accent)] px-2 py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50 font-display">
                    {busy ? "Salvando…" : modal === "joinSpace" ? "Entrar no espaço" : modal === "createSpace" ? "Criar espaço" : "Salvar"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function modalTitle(modal: string, form: Any) {
  if (modal === "item") return form.id ? `Editar ${form.name || "item"}` : "Novo item";
  if (modal === "quote") return `Orçamento · ${form.itemName || "item"}`;
  if (modal === "payment") return `Pagamento · ${form.itemName || "item"}`;
  if (modal === "task") return form.id ? "Editar tarefa" : "Nova tarefa";
  return ({
    createSpace: "Novo espaço compartilhado",
    joinSpace: "Entrar num espaço",
    renameSpace: `Renomear espaço${form.spaceName ? ` · ${form.spaceName}` : ""}`,
    contribution: `Guardar na poupança${form.spaceName ? ` · ${form.spaceName}` : ""}`,
    targetDate: `Data alvo${form.spaceName ? ` · ${form.spaceName}` : ""}`,
    members: `Participantes${form.spaceName ? ` · ${form.spaceName}` : ""}`,
  } as Any)[modal] || "Espaço";
}

function submitModal(modal: string, form: Any, space: Any, act: Any, setError: (message: string) => void) {
  const fail = (message: string) => setError(message);
  const text = (v: Any) => String(v ?? "").trim();
  if (modal === "createSpace") {
    if (!text(form.name)) return fail("Informe o nome do espaço. Exemplo: Nosso casamento.");
    act("createSpace", { name: text(form.name), targetDate: form.targetDate });
  } else if (modal === "targetDate") {
    act("setTargetDate", { spaceId: space.id, targetDate: form.targetDate });
  } else if (modal === "task") {
    if (!text(form.title)) return fail("Informe a tarefa. Exemplo: Pedir orçamento do buffet.");
    act(form.id ? "updateTask" : "createTask", { ...form, title: text(form.title), spaceId: space.id });
  } else if (modal === "payment") {
    const amount = checkMoneyInput(form.amount, { label: "o valor pago", required: true });
    if (amount.error) return fail(amount.error);
    act("createItemPayment", { itemId: form.itemId, amount: amount.value, note: form.note });
  } else if (modal === "joinSpace") {
    if (!text(form.code)) return fail("Informe o código de convite. Exemplo: ABCD-1234.");
    act("joinSpace", { code: text(form.code) });
  } else if (modal === "renameSpace") {
    if (!text(form.name)) return fail("Informe o nome do espaço.");
    act("renameSpace", { spaceId: space.id, name: text(form.name) });
  } else if (modal === "item") {
    if (!text(form.name)) return fail("Informe o item do planejamento. Exemplo: Buffet.");
    const targetAmount = checkMoneyInput(form.targetAmount, { label: "o valor médio pretendido", allowZero: true });
    if (targetAmount.error) return fail(targetAmount.error);
    act(form.id ? "updateItem" : "createItem", { ...form, name: text(form.name), targetAmount: targetAmount.value ?? 0, spaceId: space.id });
  } else if (modal === "quote") {
    if (!text(form.supplier)) return fail("Informe o fornecedor do orçamento.");
    const amount = checkMoneyInput(form.amount, { label: "o valor do orçamento", required: true });
    if (amount.error) return fail(amount.error);
    act("createQuote", { itemId: form.itemId, supplier: text(form.supplier), amount: amount.value });
  } else if (modal === "contribution") {
    const amount = checkMoneyInput(form.amount, { label: "quanto você guardou", required: true });
    if (amount.error) return fail(amount.error);
    act("createContribution", { spaceId: space.id, amount: amount.value, note: form.note });
  }
}

// Menu ⋯ no padrão das outras telas: posição fixa (coordenadas da
// tela) para abrir acima dos cards seguintes, sem ficar atrás do
// overflow-hidden; fecha ao tocar fora, rolar ou redimensionar.
function SpaceMenu({ title, onEdit, onDelete, deleteDisabled, small }: Any) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Any>(null);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", close, true); };
  }, [open]);
  if (!onEdit && !onDelete) return null;
  const toggle = (e: Any) => {
    if (open) { setOpen(false); return; }
    const r = e.currentTarget.getBoundingClientRect();
    const up = r.bottom > window.innerHeight - 190;
    setPos({ right: Math.max(8, window.innerWidth - r.right), ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
    setOpen(true);
  };
  return (
    <div className="relative shrink-0">
      <button type="button" aria-label={`Opções de ${title}`} aria-haspopup="menu" aria-expanded={open}
        onClick={toggle}
        className={`grid place-items-center rounded-full text-[var(--dim)] transition-colors active:bg-[var(--surface-2)] ${small ? "h-7 w-7" : "h-9 w-8"}`}>
        <IconDots size={small ? 16 : 18} />
      </button>
      {open && pos && createPortal(
        <>
          <div className="fixed inset-0 z-[55]" onClick={() => setOpen(false)} />
          <div role="menu" style={pos} className="fixed z-[60] w-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text)] shadow-2xl">
            {onEdit && (
              <button type="button" role="menuitem" onClick={() => { setOpen(false); onEdit(); }}
                className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-[15px] active:bg-[var(--surface-2)]">
                <IconPencil size={16} className="shrink-0 text-[var(--dim)]" />Editar
              </button>
            )}
            {onDelete && (
              <button type="button" role="menuitem" disabled={deleteDisabled} onClick={() => { setOpen(false); onDelete(); }}
                className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-[15px] text-[var(--danger)] active:bg-[var(--surface-2)] disabled:opacity-50">
                <IconTrash size={16} className="shrink-0" />Excluir
              </button>
            )}
          </div>
        </>, document.body)}
    </div>
  );
}

function SpaceDetail({ space, busy, onBack, open, act, confirmDelete, askConfirm }: Any) {
  const [tab, setTab] = useState("resumo");
  useEffect(() => { setTab("resumo"); }, [space.id]);
  const t = spaceTotals(space);
  const pendingTasks = space.tasks.filter((x: Any) => !x.done)
    .slice().sort((a: Any, b: Any) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999")).slice(0, 3);
  const decidedItems = space.items.filter((i: Any) => i.status !== "pesquisando" || i.quotes.some((q: Any) => q.chosen));
  const highlightItems = (decidedItems.length ? decidedItems : space.items).slice(0, 3);
  const quotesCount = space.items.reduce((n: number, i: Any) => n + i.quotes.length, 0);
  const paidTotal = space.items.reduce((n: number, i: Any) => n + (i.payments || []).reduce((m: number, pay: Any) => m + pay.amount, 0), 0);
  const TABS = [
    ["resumo", "Resumo", IconLayoutDashboard],
    ["itens", "Itens", IconClipboardList],
    ["poupanca", "Poupança", IconCashBanknoteHeart],
    ["tarefas", "Tarefas", IconListCheck],
  ] as const;
  const perPerson = space.members.map((m: Any) => ({
    ...m,
    total: space.contributions.filter((c: Any) => c.userId === m.userId).reduce((s: number, c: Any) => s + c.amount, 0),
  }));

  return (
    <>
      <div className="flex items-start gap-2 px-1 lg:px-0">
        <button onClick={onBack} aria-label="Voltar para meus espaços" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]">
          <IconChevronLeft size={19} />
        </button>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="break-words text-[19px] font-bold leading-tight font-display lg:text-[23px] lg:desktop-section-title">{space.name}</h2>
          <p className="mt-0.5 whitespace-nowrap text-xs text-[var(--dim)]">Fora do Balanço</p>
        </div>
        <button onClick={() => open("members", { spaceName: space.name })} aria-label={`Participantes (${space.members.length})`} title="Participantes" className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-[13px] font-semibold font-display lg:h-11 lg:px-4 lg:text-sm">
          <IconUsers size={16} />{space.members.length}
        </button>
      </div>

      <div role="tablist" aria-label="Seções do espaço" className="grid min-w-0 grid-cols-4 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1 lg:rounded-3xl lg:p-1.5">
        {TABS.map(([key, label, Icon]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={`flex min-h-[46px] min-w-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl px-1 text-[11.5px] font-semibold font-display transition-colors sm:text-[12.5px] lg:min-h-[48px] lg:flex-row lg:gap-2 lg:rounded-2xl lg:text-sm ${tab === key ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-sm" : "text-[var(--dim)] active:bg-[var(--surface-2)]"}`}>
            <Icon size={17} className="shrink-0" />{label}
          </button>
        ))}
      </div>

      {tab === "resumo" && (
      <>
      <div className="min-w-0 max-w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:rounded-[28px] lg:p-7 lg:desktop-card">
        <div className="grid grid-cols-3 gap-2 text-center lg:gap-4">
          {[["Pretendido", t.planned, ""], ["Guardado", t.saved, "text-[var(--teal)]"], ["Falta", t.missing, "text-[var(--accent)]"]].map(([label, v, cls]: Any) => (
            <div key={label} className="min-w-0 overflow-hidden rounded-2xl bg-[var(--surface-2)] px-1.5 py-3 sm:px-2 lg:rounded-3xl lg:px-6 lg:py-5">
              <div className="whitespace-nowrap text-[11px] text-[var(--dim)] lg:text-xs lg:uppercase lg:tracking-[0.14em]">{label}</div>
              <div className={`mt-0.5 whitespace-nowrap font-extrabold font-display ${cls}`} style={fitMoney(fmt(v))}>{fmt(v)}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-[var(--accent-soft)] lg:h-3.5">
          <div className="h-full rounded-full bg-[var(--teal)]" style={{ width: `${t.pct}%` }} />
        </div>
        <p className="mt-2 overflow-hidden whitespace-nowrap text-xs text-[var(--dim)]" style={fitLine(`${Math.round(t.pct)}% do total pretendido já guardado na poupança do espaço`, 12, 560, 10)}>
          {Math.round(t.pct)}% do total pretendido já guardado na poupança do espaço
        </p>
        {(() => {
          const ti = targetInfo(space, t);
          return ti ? (
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[var(--accent-soft)] px-4 py-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--surface)] text-[var(--accent)]">
                <IconTarget size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block overflow-hidden whitespace-nowrap text-sm font-bold leading-tight font-display" style={fitLine(`Data alvo: ${fullDate(space.targetDate)} · ${ti.countdown}`, 14, 520, 11)}>
                  Data alvo: {fullDate(space.targetDate)} · {ti.countdown}
                </span>
                <span className="mt-0.5 block overflow-hidden whitespace-nowrap text-xs leading-tight text-[var(--dim)]" style={fitLine(t.missing <= 0 ? "Total pretendido já guardado" : ti.monthly ? `Guardar ${fmt(ti.monthly)}/mês · ${fmt(ti.perPerson)} por pessoa` : "Falta guardar o restante até lá", 12, 520, 10)}>
                  {t.missing <= 0
                    ? "Total pretendido já guardado"
                    : ti.monthly
                      ? <>Guardar <strong className="text-[var(--accent)]">{fmt(ti.monthly)}/mês</strong> · {fmt(ti.perPerson)} por pessoa</>
                      : "Falta guardar o restante até lá"}
                </span>
              </span>
              <button aria-label="Editar data alvo" onClick={() => open("targetDate", { targetDate: dateInput(space.targetDate), spaceName: space.name })}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--dim)] active:bg-[var(--surface)]">
                <IconPencil size={15} />
              </button>
            </div>
          ) : (
            <button onClick={() => open("targetDate", { targetDate: "", spaceName: space.name })}
              className="mt-4 inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-3.5 text-[12.5px] font-semibold font-display">
              <IconCalendarEvent size={15} />Definir data alvo
            </button>
          );
        })()}
      </div>

      <div className="grid min-w-0 grid-cols-3 gap-2 lg:gap-4">
        {[
          [`${decidedItems.length} de ${space.items.length}`, "itens decididos"],
          [`${space.tasks.filter((x: Any) => x.done).length} de ${space.tasks.length}`, "tarefas feitas"],
          [fmt(paidTotal), "já pago nos itens"],
        ].map(([v, label]) => (
          <div key={label} className="min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-1.5 py-3.5 text-center sm:px-2 lg:rounded-[28px] lg:p-5 lg:desktop-card">
            <div className="whitespace-nowrap font-extrabold font-display" style={fitMoney(v, 14, 18)}>{v}</div>
            <div className="mt-0.5 whitespace-nowrap text-[10.5px] text-[var(--dim)] lg:text-xs">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="min-w-0 max-w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:rounded-[28px] lg:p-6 lg:desktop-card">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
            <h3 className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[14px] font-bold font-display sm:text-[15px] lg:text-lg">
              <IconClipboardList size={19} className="shrink-0 text-[var(--accent)]" />Itens em destaque
            </h3>
            <button onClick={() => setTab("itens")} className="shrink-0 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--dim)] font-display">Ver itens</button>
          </div>
          {highlightItems.length === 0 ? (
            <p className="text-sm leading-snug text-[var(--dim)]">Nenhum item ainda. Adicione buffet, espaço e o que mais forem planejar.</p>
          ) : (
            <div className="space-y-2">
              {highlightItems.map((i: Any) => {
                const chosen = i.quotes.find((q: Any) => q.chosen);
                const st = STATUS[i.status] || STATUS.pesquisando;
                return (
                  <div key={i.id} className="flex min-w-0 items-center gap-2 rounded-2xl bg-[var(--surface-2)] px-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block overflow-hidden whitespace-nowrap text-sm font-semibold leading-tight" style={fitRow(i.name, 14, 280, 9)}>{i.name}</span>
                      <span className="block overflow-hidden whitespace-nowrap text-xs leading-tight text-[var(--dim)]" style={fitRow(chosen ? `orçamento escolhido · ${chosen.supplier}` : `${i.quotes.length} ${i.quotes.length === 1 ? "orçamento" : "orçamentos"}`, 12, 280, 8)}>
                        {chosen ? `orçamento escolhido · ${chosen.supplier}` : `${i.quotes.length} ${i.quotes.length === 1 ? "orçamento" : "orçamentos"}`}
                      </span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-sm font-bold font-display" style={fitRow(fmt(chosen ? chosen.amount : i.targetAmount), 13, 165, 10.5)}>{fmt(chosen ? chosen.amount : i.targetAmount)}</span>
                    <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-1 text-[10.5px] font-bold ${st.cls}`}>{st.label}</span>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-3 whitespace-nowrap text-xs text-[var(--dim)]">{quotesCount} {quotesCount === 1 ? "orçamento recebido" : "orçamentos recebidos"} no espaço</p>
        </div>

        <div className="min-w-0 max-w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:rounded-[28px] lg:p-6 lg:desktop-card">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
            <h3 className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[14px] font-bold font-display sm:text-[15px] lg:text-lg">
              <IconListCheck size={19} className="shrink-0 text-[var(--accent)]" />Próximas tarefas
            </h3>
            <button onClick={() => setTab("tarefas")} className="shrink-0 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--dim)] font-display">Ver tarefas</button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="flex items-center gap-1.5 text-sm leading-snug text-[var(--dim)]">{space.tasks.length ? <><IconConfetti size={17} className="shrink-0 text-[var(--teal)]" />Tudo feito por aqui.</> : "Nenhuma tarefa ainda. Ex.: “Pedir orçamento do buffet”."}</p>
          ) : (
            <div className="space-y-2">
              {pendingTasks.map((task: Any) => (
                <div key={task.id} className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-3 py-2.5">
                  <span aria-hidden className="h-6 w-6 shrink-0 rounded-full border-2 border-[var(--dim)]/50" />
                  <span className="min-w-0 flex-1">
                    <span className="block overflow-hidden whitespace-nowrap text-sm font-semibold leading-tight" style={fitRow(task.title, 14, 450, 9.5)}>{task.title}</span>
                    <span className="block overflow-hidden whitespace-nowrap text-xs leading-tight text-[var(--dim)]" style={fitRow(`${task.assigneeEmail ? personName({ name: task.assigneeName, email: task.assigneeEmail }, task.assigneeIsMe) : "sem responsável"}${task.dueDate ? ` · prazo ${fullDate(task.dueDate)}` : ""}`, 12, 450, 8.5)}>
                      {task.assigneeEmail ? personName({ name: task.assigneeName, email: task.assigneeEmail }, task.assigneeIsMe) : "sem responsável"}{task.dueDate ? ` · prazo ${fullDate(task.dueDate)}` : ""}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </>
      )}

      {tab === "poupanca" && (
        /* Poupança do espaço */
        <div className="min-w-0 max-w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:rounded-[28px] lg:p-7 lg:desktop-card">
          <div className="mb-3 flex min-h-[40px] min-w-0 items-center justify-between gap-2">
            <h3 className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[14px] font-bold font-display sm:gap-2 sm:text-[15px] lg:text-xl">
              <IconCashBanknoteHeart size={20} className="shrink-0 text-[var(--teal)]" />Poupança do espaço
            </h3>
            <button onClick={() => open("contribution", { spaceName: space.name })} className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-2.5 text-[12px] font-semibold text-[var(--on-accent)] font-display sm:gap-1 sm:px-3 sm:text-[12.5px] lg:min-h-[44px] lg:rounded-2xl lg:px-5 lg:text-sm">
              <IconPlus size={14} />Guardar
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {perPerson.map((p: Any) => (
              <span key={p.userId} className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--teal-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--teal)]">
                <span className="overflow-hidden" style={fitRow(personName(p, p.isMe), 12, 320, 9)}>{personName(p, p.isMe)}</span>
                · {fmt(p.total)}
              </span>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            {space.contributions.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-4 text-center text-sm leading-snug text-[var(--dim)]">
                Ninguém guardou ainda. Registrem aqui o que forem juntando.
              </p>
            ) : space.contributions.map((c: Any) => (
              <div key={c.id} className="flex items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5">
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--teal-soft)] font-bold text-[var(--teal)] font-display">
                  {personName(c, c.isMe).charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block overflow-hidden whitespace-nowrap text-sm font-semibold leading-tight" style={fitRow(personName(c, c.isMe), 14, 340, 9.5)}>{personName(c, c.isMe)}</span>
                  <span className="block overflow-hidden whitespace-nowrap text-xs leading-tight text-[var(--dim)]" style={fitRow(`${dateLabel(c.createdAt)}${c.note ? ` · ${c.note}` : ""}`, 12, 340, 8.5)}>
                    {dateLabel(c.createdAt)}{c.note ? ` · ${c.note}` : ""}
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-bold text-[var(--teal)] font-display" style={fitRow(fmt(c.amount), 14, 175, 10.5)}>{fmt(c.amount)}</span>
                {(c.isMe || space.isOwner) && (
                  <SpaceMenu title="aporte" deleteDisabled={busy}
                    onDelete={() => confirmDelete("Excluir aporte?", `${fmt(c.amount)} de ${personName(c, c.isMe)} sairá da poupança do espaço.`, "deleteContribution", { id: c.id })} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "tarefas" && (
        /* Tarefas do planejamento */
        <div className="min-w-0 max-w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:rounded-[28px] lg:p-7 lg:desktop-card">
          <div className="mb-3 flex min-h-[40px] min-w-0 items-center justify-between gap-2">
            <h3 className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[14px] font-bold font-display sm:gap-2 sm:text-[15px] lg:text-xl">
              <IconListCheck size={20} className="shrink-0 text-[var(--accent)]" />Tarefas
              {space.tasks.length > 0 && (
                <span className="whitespace-nowrap text-xs font-semibold text-[var(--dim)]">
                  {space.tasks.filter((x: Any) => x.done).length} de {space.tasks.length} feitas
                </span>
              )}
            </h3>
            <button onClick={() => open("task", { assigneeId: "", dueDate: "" })} className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-2.5 text-[12px] font-semibold text-[var(--on-accent)] font-display sm:gap-1 sm:px-3 sm:text-[12.5px] lg:min-h-[44px] lg:rounded-2xl lg:px-5 lg:text-sm">
              <IconPlus size={14} />Nova tarefa
            </button>
          </div>
          <div className="space-y-2">
            {space.tasks.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-4 text-center text-sm leading-snug text-[var(--dim)]">
                Nenhuma tarefa ainda. Ex.: “Pedir orçamento do buffet”.
              </p>
            ) : space.tasks.map((task: Any) => {
              const overdue = !task.done && task.dueDate && new Date(task.dueDate).getTime() < Date.now() - 86400000;
              const sub = [
                task.assigneeEmail ? personName({ name: task.assigneeName, email: task.assigneeEmail }, task.assigneeIsMe) : "sem responsável",
                task.dueDate ? `prazo ${fullDate(task.dueDate)}` : null,
              ].filter(Boolean).join(" · ");
              return (
                <div key={task.id} className="flex items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5">
                  <button aria-label={task.done ? "Desmarcar tarefa" : "Marcar tarefa como feita"} disabled={busy}
                    onClick={() => act("toggleTask", { id: task.id }, true)}
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${task.done ? "border-[var(--teal)] bg-[var(--teal)] text-[#04211d]" : "border-[var(--dim)]/50 text-transparent"}`}>
                    <IconCheck size={15} stroke={3} />
                  </button>
                  <span className="min-w-0 flex-1">
                    <span className={`block overflow-hidden whitespace-nowrap text-sm font-semibold leading-tight ${task.done ? "text-[var(--dim)] line-through" : ""}`} style={fitRow(task.title, 14, 390, 9.5)}>{task.title}</span>
                    <span className={`block overflow-hidden whitespace-nowrap text-xs leading-tight ${overdue ? "font-semibold text-[var(--danger)]" : "text-[var(--dim)]"}`} style={fitRow(overdue ? `${sub} · atrasada` : sub, 12, 390, 8.5)}>
                      {sub}{overdue ? " · atrasada" : ""}
                    </span>
                  </span>
                  <SpaceMenu title={task.title} deleteDisabled={busy}
                    onEdit={() => open("task", { id: task.id, title: task.title, assigneeId: task.assigneeId || "", dueDate: dateInput(task.dueDate) })}
                    onDelete={() => confirmDelete("Excluir tarefa?", `“${task.title}” sairá do espaço.`, "deleteTask", { id: task.id })} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "itens" && (
        /* Itens do planejamento */
        <div className="min-w-0 space-y-3 lg:space-y-4">
          <div className="flex min-h-[40px] min-w-0 items-center justify-between gap-2 px-1 lg:px-0">
            <h3 className="min-w-0 whitespace-nowrap text-[14px] font-bold font-display sm:text-[15px] lg:text-xl">Itens do planejamento</h3>
            <button onClick={() => open("item", { status: "pesquisando" })} className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-2.5 text-[12px] font-semibold text-[var(--on-accent)] font-display sm:gap-1 sm:px-3 sm:text-[12.5px] lg:min-h-[44px] lg:rounded-2xl lg:px-5 lg:text-sm">
              <IconPlus size={14} />Novo item
            </button>
          </div>
          {space.items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-5 text-center text-sm leading-snug text-[var(--dim)] lg:rounded-3xl lg:bg-[var(--surface)]/60 lg:py-8">
              Adicione itens como buffet e espaço, com o valor que pretendem gastar.
            </p>
          ) : (
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
              {space.items.map((item: Any) => (
                <ItemCard key={item.id} item={item} busy={busy} open={open} act={act} confirmDelete={confirmDelete} spaceIsOwner={space.isOwner} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function ItemCard({ item, busy, open, act, confirmDelete, spaceIsOwner }: Any) {
  const chosen = item.quotes.find((q: Any) => q.chosen);
  const value = chosen ? chosen.amount : item.targetAmount;
  const paid = (item.payments || []).reduce((sum: number, p: Any) => sum + p.amount, 0);
  const settled = value > 0 && paid >= value - 0.005;
  const st = STATUS[settled ? "pago" : item.status] || STATUS.pesquisando;
  const pct = value ? Math.min(100, (paid / value) * 100) : 0;
  const payLine = `Pago ${fmt(paid)} de ${fmt(value)}`;
  const faltaText = settled ? "Quitado" : `Falta ${fmt(Math.max(0, value - paid))}`;
  const payFit = fitRow(payLine + faltaText, 12, 470, 9);
  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5 lg:rounded-[28px] lg:p-6 lg:desktop-card">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="break-words text-[17px] font-bold leading-tight font-display lg:text-lg">{item.name}</p>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />{st.label}
        </span>
        <div className="-mr-1 shrink-0">
          <SpaceMenu title={item.name} deleteDisabled={busy}
            onEdit={() => open("item", { id: item.id, name: item.name, targetAmount: item.targetAmount, status: item.status })}
            onDelete={() => confirmDelete("Excluir item?", `“${item.name}” e os orçamentos dele sairão do espaço.`, "deleteItem", { id: item.id })} />
        </div>
      </div>
      {/* Largura total do card: na coluna do título o valor cortava */}
      <p className="mt-1 overflow-hidden whitespace-nowrap leading-snug text-[var(--dim)]" style={fitRow(`Pretendem gastar ${fmt(item.targetAmount)}`, 12.5, 330, 10)}>
        Pretendem gastar <strong className="font-display text-[var(--text)]">{fmt(item.targetAmount)}</strong>
      </p>

      <p className="mt-4 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--dim)]">
        Orçamentos{item.quotes.length ? ` · ${item.quotes.length}` : ""}
      </p>
      <div className="mt-2 space-y-2">
        {item.quotes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--border)] px-3.5 py-3 text-center text-xs text-[var(--dim)]">Nenhum orçamento ainda.</p>
        ) : item.quotes.map((q: Any) => {
          const diff = q.amount - item.targetAmount;
          const diffText = diff === 0 ? "no valor pretendido" : diff < 0 ? `${fmt(-diff)} abaixo do pretendido` : `${fmt(diff)} acima do pretendido`;
          return (
            <div key={q.id} className={`min-w-0 rounded-2xl px-3.5 py-3 ${q.chosen ? "bg-[var(--teal-soft)] ring-1 ring-[var(--teal)]/50" : "bg-[var(--surface-2)]"}`}>
              <div className="flex min-w-0 items-start gap-2">
                <p className="min-w-0 flex-1 break-words text-[14.5px] font-semibold leading-snug">{q.supplier}</p>
                <div className="-mr-1.5 -mt-1 shrink-0">
                  <SpaceMenu title={`orçamento de ${q.supplier}`} deleteDisabled={busy}
                    onDelete={() => confirmDelete("Excluir orçamento?", `O orçamento de “${q.supplier}” sairá deste item.`, "deleteQuote", { id: q.id })} />
                </div>
              </div>
              <div className="mt-2 flex min-w-0 items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="block whitespace-nowrap font-extrabold leading-tight font-display" style={fitRow(fmt(q.amount), 15, 220, 12)}>{fmt(q.amount)}</span>
                  <span className={`mt-0.5 block whitespace-nowrap leading-tight ${diff <= 0 ? "text-[var(--teal)]" : "text-[var(--accent)]"}`} style={fitRow(diffText, 11, 300, 9.5)}>{diffText}</span>
                </span>
                <button disabled={busy} onClick={() => act("chooseQuote", { id: q.id }, true)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-bold font-display ${q.chosen ? "bg-[var(--teal)] text-[#04211d]" : "bg-[var(--surface)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>
                  {q.chosen && <IconCheck size={13} stroke={3} />}{q.chosen ? "Escolhido" : "Escolher"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagamentos parciais (entrada, parcelas) */}
      <div className="mt-4 border-t border-[var(--border)] pt-3.5">
        {/* items-center + leading-none nos dois lados: com items-baseline o
            ícone (mais alto que o texto) desalinhava Pago de Falta/Quitado */}
        <div className="flex min-w-0 items-center justify-between gap-2 font-bold leading-none font-display" style={payFit}>
          <p className="flex min-w-0 items-center gap-1.5 whitespace-nowrap leading-none">
            <IconReceipt size={15} className="shrink-0 text-[var(--teal)]" />
            <span className="overflow-hidden leading-none">{payLine}</span>
          </p>
          <span className={`shrink-0 whitespace-nowrap leading-none ${settled ? "text-[var(--teal)]" : "text-[var(--accent)]"}`}>
            {faltaText}
          </span>
        </div>
        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[var(--accent-soft)]">
          <div className="h-full rounded-full bg-[var(--teal)] transition-all" style={{ width: `${pct}%` }} />
        </div>
        {(item.payments || []).length > 0 && (
          <div className="mt-2.5 space-y-1.5">
            {item.payments.map((pay: Any) => (
              <div key={pay.id} className="flex items-center gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2">
                <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap leading-tight text-[var(--dim)]" style={fitRow(`${dateLabel(pay.createdAt)} · ${personName(pay, pay.isMe)}${pay.note ? ` · ${pay.note}` : ""}`, 12, 320, 9.5)}>
                  {dateLabel(pay.createdAt)} · {personName(pay, pay.isMe)}{pay.note ? ` · ${pay.note}` : ""}
                </span>
                <span className="shrink-0 whitespace-nowrap font-bold text-[var(--teal)] font-display" style={fitRow(fmt(pay.amount), 12, 170, 10)}>{fmt(pay.amount)}</span>
                {(pay.isMe || spaceIsOwner) && (
                  <SpaceMenu small title="pagamento" deleteDisabled={busy}
                    onDelete={() => confirmDelete("Excluir pagamento?", `${fmt(pay.amount)} sairá dos pagamentos de “${item.name}”.`, "deleteItemPayment", { id: pay.id })} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <button aria-label="Adicionar orçamento" onClick={() => open("quote", { itemId: item.id, itemName: item.name })}
          className="inline-flex min-h-[42px] min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-2xl bg-[var(--surface-2)] px-2 text-[13px] font-semibold font-display">
          <IconPlus size={14} className="shrink-0" />Orçamento
        </button>
        <button aria-label="Registrar pagamento" onClick={() => open("payment", { itemId: item.id, itemName: item.name })}
          className="inline-flex min-h-[42px] min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-2xl bg-[var(--teal-soft)] px-2 text-[13px] font-semibold text-[var(--teal)] font-display">
          <IconPlus size={14} className="shrink-0" />Pagamento
        </button>
      </div>
    </div>
  );
}

function MembersBody({ space, busy, copied, onCopy, act, open, askConfirm, close }: Any) {
  return (
    <div className="space-y-5">
      {space.isOwner && (
        <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-4">
          <p className="whitespace-nowrap text-sm font-bold font-display">Convidar para o espaço</p>
          {space.inviteCode ? (
            <>
              <div className="mt-3 flex items-center gap-2">
                <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap rounded-xl bg-[var(--bg)] px-4 py-3 text-center text-lg font-extrabold tracking-[0.14em] font-display">{space.inviteCode}</span>
                <button onClick={onCopy} className="inline-flex min-h-[46px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-3.5 text-sm font-semibold text-[var(--on-accent)] font-display">
                  {copied ? <IconCheck size={16} stroke={3} /> : <IconCopy size={16} />}{copied ? "Copiado" : "Copiar"}
                </button>
              </div>
              <p className="mt-2.5 text-xs leading-snug text-[var(--dim)]">
                Quem tiver o código entra no espaço e vê só os itens daqui. As finanças pessoais de cada um continuam privadas.
              </p>
              <div className="mt-3 flex gap-2">
                <button disabled={busy} onClick={() => act("regenerateCode", { spaceId: space.id }, true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--surface)] px-3 text-xs font-semibold font-display">
                  <IconRefresh size={14} />Gerar novo código
                </button>
                <button disabled={busy} onClick={() => act("revokeCode", { spaceId: space.id }, true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--danger)] font-display">
                  <IconUnlink size={14} />Revogar
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm leading-snug text-[var(--dim)]">O convite está revogado. Gere um código para convidar.</p>
              <button disabled={busy} onClick={() => act("regenerateCode", { spaceId: space.id }, true)}
                className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--on-accent)] font-display">
                <IconRefresh size={15} />Gerar código
              </button>
            </>
          )}
        </div>
      )}

      <div>
        <p className="mb-2 whitespace-nowrap text-sm font-bold font-display">Quem participa</p>
        <div className="space-y-2">
          {space.members.map((m: Any) => (
            <div key={m.id} className="flex items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5">
              <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] font-bold text-[var(--accent)] font-display">
                {personName(m, m.isMe).charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-sm font-semibold leading-tight" style={fitLine(personName(m, m.isMe), 14, 320, 11)}>
                  {personName(m, m.isMe)}
                  {m.isOwner && <IconCrown size={14} className="shrink-0 text-[var(--accent)]" />}
                </span>
                <span className="block overflow-hidden whitespace-nowrap text-xs leading-tight text-[var(--dim)]" style={fitLine(m.email, 12, 380, 10)}>{m.email}</span>
              </span>
              {space.isOwner && !m.isOwner && (
                <button disabled={busy}
                  onClick={() => askConfirm({
                    title: "Remover participante?",
                    message: `${personName(m, false)} não verá mais os itens deste espaço.`,
                    confirmLabel: "Remover", danger: true,
                    onConfirm: () => act("removeMember", { spaceId: space.id, userId: m.userId }, true),
                  })}
                  className="shrink-0 whitespace-nowrap rounded-full bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--danger)] font-display">
                  Remover
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--border)] pt-4">
        {space.isOwner ? (
          <>
            <button onClick={() => open("renameSpace", { name: space.name, spaceName: space.name })}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--surface-2)] px-3 text-sm font-semibold font-display">
              <IconPencil size={16} />Renomear espaço
            </button>
            <button disabled={busy}
              onClick={() => askConfirm({
                title: "Excluir espaço?",
                message: `“${space.name}”, os itens, orçamentos e a poupança sairão para todos os participantes.`,
                confirmLabel: "Excluir", danger: true,
                onConfirm: async () => { close(); await act("deleteSpace", { spaceId: space.id }); },
              })}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-red-500/10 px-3 text-sm font-semibold text-[var(--danger)] font-display">
              <IconTrash size={16} />Excluir espaço
            </button>
          </>
        ) : (
          <button disabled={busy}
            onClick={() => askConfirm({
              title: "Sair do espaço?",
              message: `Você não verá mais os itens de “${space.name}”. Para voltar, precisará do código de convite.`,
              confirmLabel: "Sair", danger: true,
              onConfirm: async () => { close(); await act("leaveSpace", { spaceId: space.id }); },
            })}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-red-500/10 px-3 text-sm font-semibold text-[var(--danger)] font-display">
            <IconDoorExit size={16} />Sair do espaço
          </button>
        )}
      </div>
    </div>
  );
}
