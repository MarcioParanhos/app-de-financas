"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  IconArrowDown, IconArrowUp, IconCheck, IconEye, IconEyeOff,
  IconListDetails, IconPencil, IconPlus, IconTrash, IconX,
} from "@tabler/icons-react";
import ModalError from "@/components/ModalError";

type Any = any;

async function api(body?: Any) {
  const r = await fetch("/api/admin/dropdowns", {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Erro inesperado");
  return j;
}

// Aba Listas suspensas da Administração: CRUD completo das opções
// que aparecem nos selects do app, agrupado por lista. Opção em uso
// não exclui, só desativa. Renomear acompanha os registros que usam a opção.
export default function DropdownsAdmin() {
  const [lists, setLists] = useState<Any[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [newLabel, setNewLabel] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{ listKey: string; id: string; label: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ listKey: string; option: Any } | null>(null);

  const load = useCallback(async () => {
    try { setLists((await api()).lists); }
    catch (e: Any) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (body: Any, done: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true); setError(""); setNotice("");
    try {
      setLists((await api(body)).lists);
      setNotice(done);
      setEditing(null); setConfirmDelete(null);
      if (body.action === "create") setNewLabel((v) => ({ ...v, [body.listKey]: "" }));
    } catch (e: Any) { setError(e.message || "Não consegui salvar agora. Tente de novo."); } finally { busyRef.current = false; setBusy(false); }
  };

  if (lists === null && !error) {
    return <p className="py-10 text-center text-sm text-[var(--dim)]">Carregando listas…</p>;
  }

  const iconBtn = "grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-full text-[var(--dim)] transition hover:bg-[var(--surface)] hover:text-[var(--text)] disabled:opacity-35";

  return (
    <div className="space-y-4">
      <p className="px-1 text-sm leading-snug text-[var(--dim)]">
        As opções daqui aparecem nos selects do app para todos os usuários. Desativar tira a opção do select sem apagar nada. Opção em uso não pode ser excluída.
      </p>
      {error && <p role="alert" className="rounded-2xl border border-[var(--danger)]/30 bg-red-500/10 px-4 py-3 text-sm leading-snug text-[var(--danger)]">{error}</p>}
      {notice && <p role="status" className="flex items-center gap-2 rounded-2xl bg-[var(--teal-soft)] px-4 py-3 text-sm font-semibold text-[var(--teal)]"><IconCheck size={16} className="shrink-0" />{notice}</p>}

      {(lists || []).map((list) => (
        <div key={list.key} className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:p-7 lg:desktop-card">
          <div className="flex items-start gap-3 px-1">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><IconListDetails size={20} /></span>
            <div className="min-w-0">
              <h3 className="whitespace-nowrap text-base font-bold tracking-tight font-display">{list.title}</h3>
              <p className="mt-0.5 text-[13px] leading-snug text-[var(--dim)]">{list.description}</p>
            </div>
            <span className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--dim)]">
              {list.options.filter((o: Any) => o.active).length} ativas
            </span>
          </div>

          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const label = (newLabel[list.key] || "").trim();
              if (!label) { setError("Informe o nome da nova opção."); return; }
              act({ action: "create", listKey: list.key, label }, `Opção ${label} criada.`);
            }}
          >
            <input
              aria-label={`Nova opção em ${list.title}`}
              placeholder="Nova opção, ex.: Pets"
              maxLength={60}
              value={newLabel[list.key] || ""}
              onChange={(e) => setNewLabel((v) => ({ ...v, [list.key]: e.target.value }))}
              className="!rounded-full min-w-0 flex-1"
            />
            <button disabled={busy} className="inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-bold text-[var(--on-accent)] disabled:opacity-50 font-display">
              <IconPlus size={15} />Adicionar
            </button>
          </form>

          <div className="mt-3 space-y-2">
            {list.options.map((option: Any, index: number) => {
              const isEditing = editing?.id === option.id;
              return (
                <div key={option.id} className={`flex items-center gap-1.5 rounded-[20px] bg-[var(--surface-2)]/55 py-2 pl-4 pr-2 sm:gap-2 sm:pr-3 ${option.active ? "" : "opacity-60"}`}>
                  {isEditing ? (
                    <form
                      className="flex min-w-0 flex-1 items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const label = (editing?.label || "").trim();
                        if (!label) { setError("Informe o nome da opção."); return; }
                        act({ action: "rename", listKey: list.key, id: option.id, label }, `Opção renomeada para ${label}.`);
                      }}
                    >
                      <input
                        autoFocus
                        aria-label="Novo nome da opção"
                        maxLength={60}
                        value={editing?.label || ""}
                        onChange={(e) => editing && setEditing({ ...editing, label: e.target.value })}
                        className="!rounded-full min-w-0 flex-1"
                      />
                      <button disabled={busy} aria-label="Salvar nome" title="Salvar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--teal-soft)] text-[var(--teal)] disabled:opacity-50"><IconCheck size={17} /></button>
                      <button type="button" aria-label="Cancelar edição" title="Cancelar" onClick={() => setEditing(null)} className={iconBtn}><IconX size={16} /></button>
                    </form>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="truncate whitespace-nowrap text-sm font-semibold font-display" title={option.label}>{option.label}</p>
                        <p className="truncate whitespace-nowrap text-[10.5px] text-[var(--dim)] sm:text-[11px]">
                          {option.active ? "Ativa" : "Desativada"}
                          {option.usage > 0 ? ` · ${option.usage} ${option.usage === 1 ? "registro" : "registros"}` : " · sem uso"}
                        </p>
                      </div>
                      <button disabled={busy || index === 0} aria-label={`Mover ${option.label} para cima`} title="Subir" onClick={() => act({ action: "move", listKey: list.key, id: option.id, direction: "up" }, "Ordem atualizada.")} className={iconBtn}><IconArrowUp size={16} /></button>
                      <button disabled={busy || index === list.options.length - 1} aria-label={`Mover ${option.label} para baixo`} title="Descer" onClick={() => act({ action: "move", listKey: list.key, id: option.id, direction: "down" }, "Ordem atualizada.")} className={iconBtn}><IconArrowDown size={16} /></button>
                      <button disabled={busy} aria-label={`Editar ${option.label}`} title="Editar" onClick={() => setEditing({ listKey: list.key, id: option.id, label: option.label })} className={iconBtn}><IconPencil size={16} /></button>
                      <button disabled={busy} aria-label={option.active ? `Desativar ${option.label}` : `Ativar ${option.label}`} title={option.active ? "Desativar" : "Ativar"} onClick={() => act({ action: "toggle", listKey: list.key, id: option.id }, option.active ? `${option.label} desativada. Saiu dos selects.` : `${option.label} ativada.`)} className={iconBtn}>
                        {option.active ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                      </button>
                      <button disabled={busy} aria-label={`Excluir ${option.label}`} title="Excluir" onClick={() => { setError(""); setConfirmDelete({ listKey: list.key, option }); }} className={`${iconBtn} hover:!bg-red-500/10 hover:!text-[var(--danger)]`}><IconTrash size={16} /></button>
                    </>
                  )}
                </div>
              );
            })}
            {list.options.length === 0 && (
              <p className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-5 text-center text-sm text-[var(--dim)]">Nenhuma opção nesta lista ainda.</p>
            )}
          </div>
        </div>
      ))}

      {confirmDelete && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Excluir opção">
          <div className="w-full max-w-md rounded-[28px] bg-[var(--surface)] p-5 shadow-2xl sm:p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight font-display"><IconTrash size={20} className="shrink-0 text-[var(--danger)]" />Excluir opção?</h3>
            <p className="mt-2 text-sm leading-snug text-[var(--dim)]">
              {confirmDelete.option.usage > 0
                ? `${confirmDelete.option.label} está em uso em ${confirmDelete.option.usage} ${confirmDelete.option.usage === 1 ? "registro" : "registros"}. A exclusão será bloqueada para não quebrar nada. Desative a opção para ela sair dos selects.`
                : `${confirmDelete.option.label} sai da lista de vez. Nenhum registro usa esta opção.`}
            </p>
            {error && <div className="mt-4"><ModalError message={error} /></div>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button disabled={busy} onClick={() => setConfirmDelete(null)} className="min-h-[48px] whitespace-nowrap rounded-2xl bg-[var(--surface-2)] text-sm font-semibold text-[var(--dim)] font-display">Cancelar</button>
              <button disabled={busy} onClick={() => act({ action: "delete", listKey: confirmDelete.listKey, id: confirmDelete.option.id }, `${confirmDelete.option.label} excluída.`)} className="min-h-[48px] whitespace-nowrap rounded-2xl bg-red-500/15 text-sm font-bold text-[var(--danger)] disabled:opacity-50 font-display">
                {busy ? "Excluindo…" : "Excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
