// Forms and shared UI pieces: bottom sheet, money input (type digits,
// they become cents — the way Brazilian banking apps do it), and the
// create/edit forms for incomes, cards, expenses and card bills.

import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import {
  CARD_COLORS,
  CATEGORIES,
  currentMonthKey,
  fmt,
  monthLabel,
  shiftMonth,
} from "./lib";

const FIELDS = actionFields<typeof Actions>();

export type MonthData = ApiResponse<typeof api, "getMonth">;
export type Income = MonthData["incomes"][number];
export type CardWithBill = MonthData["cards"][number];
export type ExpenseRow = MonthData["fixedExpenses"][number];
export type Installment = MonthData["installments"][number];
export type Goal = MonthData["goals"][number];
export type Investment = MonthData["investments"][number];

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 pb-safe-offset-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-[var(--surface)] px-5 pt-5 pb-safe-offset-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[var(--text)]">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function MoneyInput({
  label,
  cents,
  onChange,
  autoFocus,
}: {
  label: string;
  cents: number;
  onChange: (cents: number) => void;
  autoFocus?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">
        {label}
      </span>
      <span className="flex items-baseline gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 focus-within:border-[var(--accent)]">
        <span className="text-sm font-semibold text-[var(--dim)]">R$</span>
        <input
          aria-label={label}
          inputMode="numeric"
          autoFocus={autoFocus}
          className="w-full bg-transparent font-display text-2xl font-bold text-[var(--text)] outline-none"
          value={cents === 0 ? "" : (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          placeholder="0,00"
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
            onChange(digits === "" ? 0 : Number.parseInt(digits, 10));
          }}
        />
      </span>
      <span className="mt-1 block text-xs text-[var(--dim)]">
        Digite só os números: 15000 vira {fmt(15000)}.
      </span>
    </label>
  );
}

export function TextField({
  label,
  fieldProps,
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  label: string;
  fieldProps?: Record<string, unknown>;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">
        {label}
      </span>
      <input
        {...fieldProps}
        aria-label={label}
        autoFocus={autoFocus}
        className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function DayField({
  label,
  value,
  onChange,
  optional,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  optional?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">
        {label}
        {optional ? " (opcional)" : ""}
      </span>
      <input
        aria-label={label}
        type="number"
        min={1}
        max={31}
        inputMode="numeric"
        className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
        value={value ?? ""}
        placeholder="—"
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "") return onChange(null);
          const n = Number.parseInt(raw, 10);
          if (!Number.isNaN(n)) onChange(Math.min(31, Math.max(1, n)));
        }}
      />
    </label>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm font-medium text-[var(--danger)]">
      {message}
    </p>
  );
}

export function SaveButton({
  pending,
  label,
}: {
  pending: boolean;
  label: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-2xl bg-[var(--accent)] px-4 py-3.5 font-display text-base font-bold text-[var(--on-accent)] disabled:opacity-50"
    >
      {pending ? "Salvando…" : label}
    </button>
  );
}

export function DeleteButton({
  pending,
  onDelete,
}: {
  pending: boolean;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="w-full rounded-2xl px-4 py-3 text-sm font-semibold text-[var(--danger)]"
      >
        Excluir
      </button>
    );
  }
  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={onDelete}
        className="flex-1 rounded-2xl bg-[var(--danger)] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {pending ? "Excluindo…" : "Confirmar exclusão"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="flex-1 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold text-[var(--text)]"
      >
        Cancelar
      </button>
    </div>
  );
}

function useInvalidateMonth() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["month"] });
    void queryClient.invalidateQueries({ queryKey: ["widget-month"] });
  };
}

function errText(error: unknown): string {
  return error instanceof Error ? error.message : "Algo deu errado. Tente de novo.";
}

/* ------------------------------ Income form ------------------------------ */

export function IncomeForm({
  token,
  income,
  onDone,
}: {
  token: string;
  income?: Income;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [label, setLabel] = useState(income?.label ?? "");
  const [cents, setCents] = useState(income?.amountCents ?? 0);
  const [kind, setKind] = useState<"salario" | "extra">(income?.kind ?? "salario");
  const [day, setDay] = useState<number | null>(income?.day ?? null);
  const [active, setActive] = useState(income?.active ?? true);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (income) {
        return await api.updateIncome({
          token, id: income.id, label, amountCents: cents, kind, day,
          active,
        });
      }
      return await api.addIncome({ token, label, amountCents: cents, kind, day });
    },
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const remove = useMutation({
    mutationFn: async () => await api.deleteIncome({ token, id: income!.id }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!label.trim()) return setError("Dê um nome à receita.");
        if (cents <= 0) return setError("Informe um valor maior que zero.");
        setError(null);
        save.mutate();
      }}
    >
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de receita">
        {(
          [
            { key: "salario", text: "Salário" },
            { key: "extra", text: "Renda extra" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={kind === opt.key}
            onClick={() => setKind(opt.key)}
            className={`rounded-2xl px-3 py-3 font-display text-sm font-bold ${
              kind === opt.key
                ? "bg-[var(--teal)] text-[#04211d]"
                : "bg-[var(--surface-2)] text-[var(--dim)]"
            }`}
          >
            {opt.text}
          </button>
        ))}
      </div>
      <TextField
        label="Nome"
        fieldProps={FIELDS.addIncome.label}
        value={label}
        onChange={setLabel}
        placeholder={kind === "salario" ? "Ex.: Salário da empresa" : "Ex.: Freelance, vendas, aluguel"}
        autoFocus={!income}
      />
      <MoneyInput label="Valor mensal" cents={cents} onChange={setCents} />
      <DayField label="Dia que cai na conta" value={day} onChange={setDay} optional />
      {income ? (
        <label className="flex items-center gap-3 text-sm font-medium text-[var(--text)]">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#0d9488]"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Receita ativa (entra no balanço do mês)
        </label>
      ) : null}
      <FormError message={error} />
      <SaveButton pending={save.isPending} label={income ? "Salvar alterações" : "Adicionar receita"} />
      {income ? (
        <DeleteButton pending={remove.isPending} onDelete={() => remove.mutate()} />
      ) : null}
    </form>
  );
}

/* ------------------------------- Card form ------------------------------- */

export function CardForm({
  token,
  card,
  onDone,
}: {
  token: string;
  card?: CardWithBill;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [bank, setBank] = useState(card?.bank ?? "");
  const [name, setName] = useState(card?.name ?? "");
  const [color, setColor] = useState(card?.color ?? "grafite");
  const [limit, setLimit] = useState(card?.limitCents ?? 0);
  const [hasLimit, setHasLimit] = useState(card ? card.limitCents != null : false);
  const [dueDay, setDueDay] = useState<number | null>(card?.dueDay ?? 10);
  const [closingDay, setClosingDay] = useState<number | null>(card?.closingDay ?? null);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        token,
        name: name.trim() || bank.trim(),
        bank,
        color,
        limitCents: hasLimit ? limit : null,
        dueDay: dueDay ?? 10,
        closingDay,
      };
      if (card) return await api.updateCard({ ...payload, id: card.id });
      return await api.addCard(payload);
    },
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const remove = useMutation({
    mutationFn: async () => await api.deleteCard({ token, id: card!.id }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!bank.trim()) return setError("Informe o banco do cartão.");
        if (dueDay == null) return setError("Informe o dia de vencimento da fatura.");
        setError(null);
        save.mutate();
      }}
    >
      <TextField
        label="Banco"
        fieldProps={FIELDS.addCard.bank}
        value={bank}
        onChange={setBank}
        placeholder="Ex.: Banco do Brasil, Itaú, Nubank"
        autoFocus={!card}
      />
      <TextField
        label="Nome do cartão"
        fieldProps={FIELDS.addCard.name}
        value={name}
        onChange={setName}
        placeholder="Ex.: Ourocard, Click, cartão da loja"
      />
      <div>
        <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Cor do cartão</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cor do cartão">
          {CARD_COLORS.map((c) => (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={color === c.key}
              aria-label={c.label}
              onClick={() => setColor(c.key)}
              className={`h-10 w-10 rounded-full border-2 ${
                color === c.key ? "border-[var(--text)]" : "border-transparent"
              }`}
              style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
            />
          ))}
        </div>
      </div>
      <label className="flex items-center gap-3 text-sm font-medium text-[var(--text)]">
        <input
          type="checkbox"
          className="h-5 w-5 accent-[#0d9488]"
          checked={hasLimit}
          onChange={(e) => setHasLimit(e.target.checked)}
        />
        Tem limite definido
      </label>
      {hasLimit ? (
        <MoneyInput label="Limite do cartão" cents={limit} onChange={setLimit} />
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <DayField label="Dia de vencimento" value={dueDay} onChange={setDueDay} />
        <DayField label="Dia de fechamento" value={closingDay} onChange={setClosingDay} optional />
      </div>
      <FormError message={error} />
      <SaveButton pending={save.isPending} label={card ? "Salvar alterações" : "Adicionar cartão"} />
      {card ? (
        <DeleteButton pending={remove.isPending} onDelete={() => remove.mutate()} />
      ) : null}
    </form>
  );
}

/* ------------------------------ Expense form ----------------------------- */

export function ExpenseForm({
  token,
  month,
  kind,
  expense,
  onDone,
}: {
  token: string;
  month: string;
  kind: "fixo" | "variavel";
  expense?: ExpenseRow;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [name, setName] = useState(expense?.name ?? "");
  const [cents, setCents] = useState(expense?.amountCents ?? 0);
  const [category, setCategory] = useState(expense?.category ?? "Outros");
  const [dueDay, setDueDay] = useState<number | null>(expense?.dueDay ?? null);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (expense) {
        return await api.updateExpense({
          token, id: expense.id, name, amountCents: cents, category, dueDay,
        });
      }
      return await api.addExpense({
        token, name, amountCents: cents, kind, category, dueDay,
        month: kind === "variavel" ? month : null,
      });
    },
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const remove = useMutation({
    mutationFn: async () => await api.deleteExpense({ token, id: expense!.id }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Dê um nome ao gasto.");
        if (cents <= 0) return setError("Informe um valor maior que zero.");
        setError(null);
        save.mutate();
      }}
    >
      <TextField
        label="Nome do gasto"
        fieldProps={FIELDS.addExpense.name}
        value={name}
        onChange={setName}
        placeholder={kind === "fixo" ? "Ex.: Aluguel, internet, academia" : "Ex.: Mercado, farmácia, presente"}
        autoFocus={!expense}
      />
      <MoneyInput label="Valor" cents={cents} onChange={setCents} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Categoria</span>
        <select
          aria-label="Categoria"
          className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>
      <DayField
        label={kind === "fixo" ? "Dia de vencimento" : "Dia do gasto"}
        value={dueDay}
        onChange={setDueDay}
        optional
      />
      <FormError message={error} />
      <SaveButton pending={save.isPending} label={expense ? "Salvar alterações" : "Adicionar gasto"} />
      {expense ? (
        <DeleteButton pending={remove.isPending} onDelete={() => remove.mutate()} />
      ) : null}
    </form>
  );
}

/* ------------------------------- Bill form ------------------------------- */

export function BillForm({
  token,
  month,
  card,
  onDone,
}: {
  token: string;
  month: string;
  card: CardWithBill;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [cents, setCents] = useState(card.bill?.amountCents ?? 0);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () =>
      await api.setBillAmount({ token, cardId: card.id, month, amountCents: cents }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (cents <= 0) return setError("Informe o valor da fatura.");
        setError(null);
        save.mutate();
      }}
    >
      <p className="text-sm text-[var(--dim)]">
        Fatura de <strong className="text-[var(--text)]">{card.bank} · {card.name}</strong>,
        vencimento dia {card.dueDay}.
      </p>
      <MoneyInput label="Valor da fatura" cents={cents} onChange={setCents} autoFocus />
      {card.installmentCents > 0 ? (
        <p className="rounded-xl bg-[var(--accent-soft)] px-3 py-2 text-sm font-medium text-[var(--accent)]">
          Este valor é só o que você gastou fora das parcelas. Os{" "}
          {fmt(card.installmentCents)} de parcelamentos deste mês já entram
          na fatura sozinhos.
        </p>
      ) : null}
      <FormError message={error} />
      <SaveButton pending={save.isPending} label="Salvar fatura" />
    </form>
  );
}

/* --------------------------- Installment form --------------------------- */

export function InstallmentForm({
  token,
  month,
  cards,
  installment,
  presetCardId,
  onDone,
}: {
  token: string;
  month: string;
  cards: CardWithBill[];
  installment?: Installment;
  presetCardId?: number;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [cardId, setCardId] = useState<number>(
    installment?.cardId ?? presetCardId ?? cards[0]?.id ?? 0,
  );
  const [name, setName] = useState(installment?.name ?? "");
  const [cents, setCents] = useState(installment?.totalCents ?? 0);
  const [count, setCount] = useState(installment?.count ?? 10);
  const [startMonth, setStartMonth] = useState(installment?.startMonth ?? month);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        token,
        cardId,
        name,
        totalCents: cents,
        count,
        startMonth,
      };
      if (installment) return await api.updateInstallment({ ...payload, id: installment.id });
      return await api.addInstallment(payload);
    },
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const remove = useMutation({
    mutationFn: async () => await api.deleteInstallment({ token, id: installment!.id }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const perParcel = count > 0 ? Math.round(cents / count) : 0;
  const monthOptions = Array.from({ length: 13 }, (_, i) =>
    shiftMonth(currentMonthKey(), i - 6),
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Dê um nome à compra parcelada.");
        if (cents <= 0) return setError("Informe o valor total da compra.");
        if (cardId === 0) return setError("Escolha o cartão da compra.");
        setError(null);
        save.mutate();
      }}
    >
      <TextField
        label="O que você parcelou"
        fieldProps={FIELDS.addInstallment.name}
        value={name}
        onChange={setName}
        placeholder="Ex.: Geladeira, celular, passagem aérea"
        autoFocus={!installment}
      />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Cartão</span>
        <select
          aria-label="Cartão"
          className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
          value={cardId}
          onChange={(e) => setCardId(Number(e.target.value))}
        >
          {cards.map((c) => (
            <option key={c.id} value={c.id}>
              {c.bank} · {c.name}
            </option>
          ))}
        </select>
      </label>
      <MoneyInput label="Valor total da compra" cents={cents} onChange={setCents} />
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Nº de parcelas</span>
          <input
            {...FIELDS.addInstallment.count}
            aria-label="Número de parcelas"
            type="number"
            inputMode="numeric"
            className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
            value={count === 0 ? "" : count}
            onChange={(e) => {
              const n = Number.parseInt(e.target.value, 10);
              setCount(Number.isNaN(n) ? 0 : Math.min(60, Math.max(0, n)));
            }}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Primeira parcela</span>
          <select
            aria-label="Mês da primeira parcela"
            className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
            value={startMonth}
            onChange={(e) => setStartMonth(e.target.value)}
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {cents > 0 && count >= 2 ? (
        <p className="rounded-xl bg-[var(--teal-soft)] px-3 py-2 text-sm font-medium text-[var(--teal)]">
          {count} parcelas de aproximadamente {fmt(perParcel)} — cada uma entra
          sozinha na fatura do cartão, de {monthLabel(startMonth)} até{" "}
          {monthLabel(shiftMonth(startMonth, count - 1))}.
        </p>
      ) : null}
      <FormError message={error} />
      <SaveButton
        pending={save.isPending}
        label={installment ? "Salvar alterações" : "Adicionar parcelamento"}
      />
      {installment ? (
        <DeleteButton pending={remove.isPending} onDelete={() => remove.mutate()} />
      ) : null}
    </form>
  );
}

/* ------------------------------- Goal form ------------------------------ */

export function GoalForm({
  token,
  goal,
  onDone,
}: {
  token: string;
  goal?: Goal;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [name, setName] = useState(goal?.name ?? "");
  const [cents, setCents] = useState(goal?.targetCents ?? 0);
  const [hasDeadline, setHasDeadline] = useState(goal ? goal.deadlineMonth != null : false);
  const [deadline, setDeadline] = useState(goal?.deadlineMonth ?? shiftMonth(currentMonthKey(), 6));
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        token,
        name,
        targetCents: cents,
        deadlineMonth: hasDeadline ? deadline : null,
      };
      if (goal) return await api.updateGoal({ ...payload, id: goal.id });
      return await api.addGoal(payload);
    },
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const remove = useMutation({
    mutationFn: async () => await api.deleteGoal({ token, id: goal!.id }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const monthOptions = Array.from({ length: 37 }, (_, i) =>
    shiftMonth(currentMonthKey(), i),
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Dê um nome à meta.");
        if (cents <= 0) return setError("Informe o valor da meta.");
        setError(null);
        save.mutate();
      }}
    >
      <TextField
        label="Nome da meta"
        fieldProps={FIELDS.addGoal.name}
        value={name}
        onChange={setName}
        placeholder="Ex.: Viagem, reserva de emergência, carro"
        autoFocus={!goal}
      />
      <MoneyInput label="Quanto você quer juntar" cents={cents} onChange={setCents} />
      <label className="flex items-center gap-3 text-sm font-medium text-[var(--text)]">
        <input
          type="checkbox"
          className="h-5 w-5 accent-[#0d9488]"
          checked={hasDeadline}
          onChange={(e) => setHasDeadline(e.target.checked)}
        />
        Tem prazo para alcançar
      </label>
      {hasDeadline ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Quero alcançar até</span>
          <select
            aria-label="Mês do prazo da meta"
            className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <FormError message={error} />
      <SaveButton pending={save.isPending} label={goal ? "Salvar alterações" : "Criar meta"} />
      {goal ? (
        <DeleteButton pending={remove.isPending} onDelete={() => remove.mutate()} />
      ) : null}
    </form>
  );
}

/* ---------------------------- Goal deposit form ---------------------------- */

export function GoalDepositForm({
  token,
  goal,
  onDone,
}: {
  token: string;
  goal: Goal;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [mode, setMode] = useState<"save" | "withdraw">("save");
  const [cents, setCents] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () =>
      await api.adjustGoalSaved({
        token,
        id: goal.id,
        deltaCents: mode === "save" ? cents : -cents,
      }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (cents <= 0) return setError("Informe um valor maior que zero.");
        if (mode === "withdraw" && cents > goal.savedCents)
          return setError("Você não pode retirar mais do que já guardou.");
        setError(null);
        save.mutate();
      }}
    >
      <p className="text-sm text-[var(--dim)]">
        Meta <strong className="text-[var(--text)]">{goal.name}</strong>: você já
        guardou <strong className="text-[var(--text)]">{fmt(goal.savedCents)}</strong>{" "}
        de {fmt(goal.targetCents)}.
      </p>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Guardar ou retirar">
        {(
          [
            { key: "save", text: "Guardei dinheiro" },
            { key: "withdraw", text: "Retirei dinheiro" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={mode === opt.key}
            onClick={() => setMode(opt.key)}
            className={`rounded-2xl px-3 py-3 font-display text-sm font-bold ${
              mode === opt.key
                ? "bg-[var(--teal)] text-[#04211d]"
                : "bg-[var(--surface-2)] text-[var(--dim)]"
            }`}
          >
            {opt.text}
          </button>
        ))}
      </div>
      <MoneyInput
        label={mode === "save" ? "Quanto você guardou" : "Quanto você retirou"}
        cents={cents}
        onChange={setCents}
        autoFocus
      />
      <FormError message={error} />
      <SaveButton pending={save.isPending} label="Salvar" />
    </form>
  );
}

/* ---------------------------- Investment form ---------------------------- */

export function InvestmentForm({
  token,
  investment,
  onDone,
}: {
  token: string;
  investment?: Investment;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [name, setName] = useState(investment?.name ?? "");
  const [bank, setBank] = useState(investment?.bank ?? "");
  const [balance, setBalance] = useState(investment?.balanceCents ?? 0);
  const [hasMonthly, setHasMonthly] = useState(
    investment ? investment.monthlyCents != null : false,
  );
  const [monthly, setMonthly] = useState(investment?.monthlyCents ?? 0);
  const [startMonth, setStartMonth] = useState(
    investment?.startMonth ?? currentMonthKey(),
  );
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        token,
        name,
        bank,
        balanceCents: balance,
        monthlyCents: hasMonthly ? monthly : null,
        startMonth: hasMonthly ? startMonth : null,
      };
      if (investment) return await api.updateInvestment({ ...payload, id: investment.id });
      return await api.addInvestment(payload);
    },
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const remove = useMutation({
    mutationFn: async () => await api.deleteInvestment({ token, id: investment!.id }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  const monthOptions = Array.from({ length: 13 }, (_, i) =>
    shiftMonth(currentMonthKey(), i - 12),
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Dê um nome ao investimento.");
        if (!bank.trim()) return setError("Informe o banco ou corretora.");
        if (hasMonthly && monthly <= 0)
          return setError("Informe o valor do aporte mensal.");
        setError(null);
        save.mutate();
      }}
    >
      <TextField
        label="Nome do investimento"
        fieldProps={FIELDS.addInvestment.name}
        value={name}
        onChange={setName}
        placeholder="Ex.: Cofrinho do BB, Caixinha do Nubank, Tesouro Selic"
        autoFocus={!investment}
      />
      <TextField
        label="Banco ou corretora"
        fieldProps={FIELDS.addInvestment.bank}
        value={bank}
        onChange={setBank}
        placeholder="Ex.: Banco do Brasil, Nubank, Itaú"
      />
      <MoneyInput
        label="Quanto você já tem guardado lá"
        cents={balance}
        onChange={setBalance}
      />
      <label className="flex items-center gap-3 text-sm font-medium text-[var(--text)]">
        <input
          type="checkbox"
          className="h-5 w-5 accent-[#0d9488]"
          checked={hasMonthly}
          onChange={(e) => setHasMonthly(e.target.checked)}
        />
        Guardo um valor todo mês
      </label>
      {hasMonthly ? (
        <>
          <MoneyInput label="Aporte mensal" cents={monthly} onChange={setMonthly} />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Guardo desde</span>
            <select
              aria-label="Mês em que começou a guardar"
              className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
          </label>
          <p className="rounded-xl bg-[var(--teal-soft)] px-3 py-2 text-sm font-medium text-[var(--teal)]">
            O aporte de {fmt(monthly)} entra todo mês na conta do balanço: a
            sobra do mês já desconta esse valor, e na aba Investir você marca
            quando guardar.
          </p>
        </>
      ) : null}
      <FormError message={error} />
      <SaveButton
        pending={save.isPending}
        label={investment ? "Salvar alterações" : "Adicionar investimento"}
      />
      {investment ? (
        <DeleteButton pending={remove.isPending} onDelete={() => remove.mutate()} />
      ) : null}
    </form>
  );
}

/* ------------------------- Investment adjust form ------------------------- */

export function InvestmentAdjustForm({
  token,
  investment,
  onDone,
}: {
  token: string;
  investment: Investment;
  onDone: () => void;
}) {
  const invalidate = useInvalidateMonth();
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [cents, setCents] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () =>
      await api.adjustInvestmentBalance({
        token,
        id: investment.id,
        deltaCents: mode === "deposit" ? cents : -cents,
      }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) => setError(errText(e)),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (cents <= 0) return setError("Informe um valor maior que zero.");
        if (mode === "withdraw" && cents > investment.balanceCents)
          return setError("Você não pode resgatar mais do que o saldo guardado.");
        setError(null);
        save.mutate();
      }}
    >
      <p className="text-sm text-[var(--dim)]">
        <strong className="text-[var(--text)]">{investment.name}</strong> (
        {investment.bank}): saldo atual de{" "}
        <strong className="text-[var(--text)]">{fmt(investment.balanceCents)}</strong>.
      </p>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Aporte ou resgate">
        {(
          [
            { key: "deposit", text: "Aportei dinheiro" },
            { key: "withdraw", text: "Resgatei dinheiro" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={mode === opt.key}
            onClick={() => setMode(opt.key)}
            className={`rounded-2xl px-3 py-3 font-display text-sm font-bold ${
              mode === opt.key
                ? "bg-[var(--teal)] text-[#04211d]"
                : "bg-[var(--surface-2)] text-[var(--dim)]"
            }`}
          >
            {opt.text}
          </button>
        ))}
      </div>
      <MoneyInput
        label={mode === "deposit" ? "Quanto você aportou" : "Quanto você resgatou"}
        cents={cents}
        onChange={setCents}
        autoFocus
      />
      <FormError message={error} />
      <SaveButton pending={save.isPending} label="Salvar" />
    </form>
  );
}
