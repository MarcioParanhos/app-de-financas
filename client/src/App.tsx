// App de Finanças — password-gated personal finance tracker.
//
// Flow: create password (first run) or log in → month view with the
// balance hero (sobra do mês), then tabs for Contas (bills + expenses
// checklist with paid toggles), Cartões and Receitas.

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import {
BillForm,
CardForm,
ExpenseForm,
FormError,
GoalDepositForm,
GoalForm,
IncomeForm,
InstallmentForm,
InvestmentAdjustForm,
InvestmentForm,
Sheet,
type CardWithBill,
type ExpenseRow,
type Goal,
type Income,
type Installment,
type Investment,
type MonthData,
} from "./forms";
import {
cardColor,
currentMonthKey,
daysInMonth,
dueStatus,
dueStatusLabel,
fitMoney,
fmt,
loadToken,
monthDiff,
monthLabel,
monthShortLabel,
saveToken,
shiftMonth,
type DueStatus,
} from "./lib";

const FIELDS = actionFields<typeof Actions>();

type Tab = "balanco" | "contas" | "cartoes" | "metas" | "investir" | "receitas";
type SheetState =
  | { kind: "income"; income?: Income }
  | { kind: "card"; card?: CardWithBill }
  | { kind: "expense"; expenseKind: "fixo" | "variavel"; expense?: ExpenseRow }
  | { kind: "bill"; card: CardWithBill }
  | { kind: "installment"; installment?: Installment; cardId?: number }
  | { kind: "goal"; goal?: Goal }
  | { kind: "goalDeposit"; goal: Goal }
  | { kind: "investment"; investment?: Investment }
  | { kind: "investmentAdjust"; investment: Investment }
  | { kind: "settings" }
  | null;

export function App() {
  const [token, setToken] = useState<string | null>(() => loadToken());

  const status = useQuery({
    queryKey: ["auth-status"],
    queryFn: () => api.authStatus({}),
    enabled: token === null,
  });

  if (token) {
    return (
      <Main
        token={token}
        onLogout={() => {
          saveToken(null);
          setToken(null);
        }}
      />
    );
  }

  if (status.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <p className="text-sm text-[var(--dim)]">Carregando…</p>
      </div>
    );
  }

  return (
    <AuthScreen
      hasPassword={status.data?.hasPassword ?? false}
      onAuthed={(t) => {
        saveToken(t);
        setToken(t);
      }}
    />
  );
}

/* --------------------------------- Auth --------------------------------- */

function AuthScreen({
  hasPassword,
  onAuthed,
}: {
  hasPassword: boolean;
  onAuthed: (token: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: async () => {
      if (hasPassword) return await api.login({ password });
      return await api.setupPassword({ password });
    },
    onSuccess: (data) => onAuthed(data.token),
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Algo deu errado. Tente de novo."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!hasPassword && password !== confirm) {
      setError("As senhas não conferem. Digite a mesma senha nos dois campos.");
      return;
    }
    setError(null);
    submit.mutate();
  };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-10">
        <div className="mb-8">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)]">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
              <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
              <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[var(--text)]">
            {hasPassword ? "Bem-vindo de volta" : "Suas finanças, sob controle"}
          </h1>
          <p className="mt-2 text-base text-[var(--dim)]">
            {hasPassword
              ? "Digite sua senha para ver cartões, contas e o balanço do mês."
              : "Crie uma senha para proteger o app. Depois é só cadastrar salário, cartões e gastos — o balanço sai sozinho."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">
              {hasPassword ? "Senha" : "Crie uma senha"}
            </span>
            {hasPassword ? (
              <input
                {...FIELDS.login.password}
                aria-label="Senha"
                type="password"
                autoComplete="current-password"
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-lg text-[var(--text)] outline-none focus:border-[var(--accent)]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            ) : (
              <input
                {...FIELDS.setupPassword.password}
                aria-label="Senha"
                type="password"
                autoComplete="new-password"
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-lg text-[var(--text)] outline-none focus:border-[var(--accent)]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </label>
          {!hasPassword ? (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">
                Confirme a senha
              </span>
              <input
                aria-label="Confirme a senha"
                type="password"
                autoComplete="new-password"
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-lg text-[var(--text)] outline-none focus:border-[var(--accent)]"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
          ) : null}
          <FormError message={error} />
          <button
            type="submit"
            disabled={submit.isPending || password.length === 0}
            className="rounded-2xl bg-[var(--accent)] px-4 py-4 font-display text-base font-bold text-[var(--on-accent)] disabled:opacity-50"
          >
            {submit.isPending
              ? "Entrando…"
              : hasPassword
                ? "Entrar"
                : "Criar senha e entrar"}
          </button>
        </form>
      </main>
    </div>
  );
}

/* --------------------------------- Main --------------------------------- */

function Main({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [month, setMonth] = useState(currentMonthKey());
  const [tab, setTab] = useState<Tab>("balanco");
  const [sheet, setSheet] = useState<SheetState>(null);
  const queryClient = useQueryClient();

  const data = useQuery({
    queryKey: ["month", month],
    queryFn: () => api.getMonth({ token, month }),
  });

  useEffect(() => {
    if (
      data.error instanceof Error &&
      data.error.message.includes("Sessão expirada")
    ) {
      onLogout();
    }
  }, [data.error, onLogout]);

  const logout = useMutation({
    mutationFn: async () => await api.logout({ token }),
    onSettled: () => {
      queryClient.clear();
      onLogout();
    },
  });

  const monthData = data.data;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />

      {/* Month header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <div className="text-center">
            <p className="font-display text-base font-bold">{monthLabel(month)}</p>
            {month === currentMonthKey() ? (
              <p className="text-xs font-medium text-[var(--teal)]">mês atual</p>
            ) : (
              <button
                type="button"
                className="text-xs font-medium text-[var(--accent)] underline"
                onClick={() => setMonth(currentMonthKey())}
              >
                voltar ao mês atual
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Próximo mês"
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
            <button
              type="button"
              aria-label="Ajustes e sair"
              onClick={() => setSheet({ kind: "settings" })}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pt-5 pb-32">
        {data.isPending ? (
          <p className="py-16 text-center text-sm text-[var(--dim)]">Carregando suas finanças…</p>
        ) : data.error ? (
          <div className="py-16 text-center">
            <p className="text-sm text-[var(--danger)]">Não foi possível carregar. Verifique a conexão e tente de novo.</p>
            <button
              type="button"
              onClick={() => void data.refetch()}
              className="mt-4 rounded-full bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold"
            >
              Tentar novamente
            </button>
          </div>
        ) : monthData ? (
          <>
            {tab === "balanco" ? (
              <BalanceTab
                data={monthData}
                month={month}
                onGoContas={() => setTab("contas")}
                onAddIncome={() => setSheet({ kind: "income" })}
                onAddCard={() => setSheet({ kind: "card" })}
                onAddExpense={(k) => setSheet({ kind: "expense", expenseKind: k })}
                onAddInvestment={() => setSheet({ kind: "investment" })}
              />
            ) : null}
            {tab === "contas" ? (
              <BillsTab
                token={token}
                data={monthData}
                month={month}
                openSheet={setSheet}
              />
            ) : null}
            {tab === "cartoes" ? (
              <CardsTab
                data={monthData}
                month={month}
                openSheet={setSheet}
              />
            ) : null}
            {tab === "metas" ? (
              <GoalsTab data={monthData} openSheet={setSheet} />
            ) : null}
            {tab === "investir" ? (
              <InvestmentsTab
                token={token}
                data={monthData}
                month={month}
                openSheet={setSheet}
              />
            ) : null}
            {tab === "receitas" ? (
              <IncomesTab data={monthData} openSheet={setSheet} />
            ) : null}
          </>
        ) : null}
      </main>

      {/* Bottom tab bar */}
      <nav
        aria-label="Seções do app"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/97 pb-safe backdrop-blur"
      >
        <div className="mx-auto grid w-full max-w-3xl grid-cols-6">
          {(
            [
              { key: "balanco", label: "Balanço", icon: <path d="M3 3v18h18" /> },
              { key: "contas", label: "Contas", icon: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="m3.5 6 1 1 2-2" /><path d="m3.5 12 1 1 2-2" /><path d="m3.5 18 1 1 2-2" /></> },
              { key: "cartoes", label: "Cartões", icon: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></> },
              { key: "metas", label: "Metas", icon: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></> },
              { key: "investir", label: "Investir", icon: <><path d="m3 17 6-6 4 4 8-8" /><path d="M14 7h7v7" /></> },
              { key: "receitas", label: "Receitas", icon: <><path d="M12 2v20" /><path d="M17 6.5c-.7-1.2-2.6-2-5-2-3 0-5 1.3-5 3.2 0 4.6 10 2.4 10 6.6 0 1.9-2 3.2-5 3.2-2.4 0-4.3-.8-5-2" /></> },
            ] as { key: Tab; label: string; icon: React.ReactNode }[]
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              aria-current={tab === t.key ? "page" : undefined}
              onClick={() => setTab(t.key)}
              className={`flex flex-col items-center gap-1 py-2.5 text-xs font-semibold ${
                tab === t.key ? "text-[var(--accent)]" : "text-[var(--dim)]"
              }`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Sheets */}
      {sheet?.kind === "income" ? (
        <Sheet
          title={sheet.income ? "Editar receita" : "Nova receita"}
          onClose={() => setSheet(null)}
        >
          <IncomeForm token={token} income={sheet.income} onDone={() => setSheet(null)} />
        </Sheet>
      ) : null}
      {sheet?.kind === "card" ? (
        <Sheet
          title={sheet.card ? "Editar cartão" : "Novo cartão"}
          onClose={() => setSheet(null)}
        >
          <CardForm token={token} card={sheet.card} onDone={() => setSheet(null)} />
        </Sheet>
      ) : null}
      {sheet?.kind === "expense" ? (
        <Sheet
          title={
            sheet.expense
              ? "Editar gasto"
              : sheet.expenseKind === "fixo"
                ? "Novo gasto fixo"
                : "Novo gasto variável"
          }
          onClose={() => setSheet(null)}
        >
          <ExpenseForm
            token={token}
            month={month}
            kind={sheet.expenseKind}
            expense={sheet.expense}
            onDone={() => setSheet(null)}
          />
        </Sheet>
      ) : null}
      {sheet?.kind === "bill" ? (
        <Sheet title="Valor da fatura" onClose={() => setSheet(null)}>
          <BillForm token={token} month={month} card={sheet.card} onDone={() => setSheet(null)} />
        </Sheet>
      ) : null}
      {sheet?.kind === "installment" ? (
        <Sheet
          title={sheet.installment ? "Editar parcelamento" : "Nova compra parcelada"}
          onClose={() => setSheet(null)}
        >
          <InstallmentForm
            token={token}
            month={month}
            cards={monthData?.cards ?? []}
            installment={sheet.installment}
            presetCardId={sheet.cardId}
            onDone={() => setSheet(null)}
          />
        </Sheet>
      ) : null}
      {sheet?.kind === "goal" ? (
        <Sheet
          title={sheet.goal ? "Editar meta" : "Nova meta de economia"}
          onClose={() => setSheet(null)}
        >
          <GoalForm token={token} goal={sheet.goal} onDone={() => setSheet(null)} />
        </Sheet>
      ) : null}
      {sheet?.kind === "goalDeposit" ? (
        <Sheet title="Guardar ou retirar" onClose={() => setSheet(null)}>
          <GoalDepositForm token={token} goal={sheet.goal} onDone={() => setSheet(null)} />
        </Sheet>
      ) : null}
      {sheet?.kind === "investment" ? (
        <Sheet
          title={sheet.investment ? "Editar investimento" : "Novo investimento"}
          onClose={() => setSheet(null)}
        >
          <InvestmentForm token={token} investment={sheet.investment} onDone={() => setSheet(null)} />
        </Sheet>
      ) : null}
      {sheet?.kind === "investmentAdjust" ? (
        <Sheet title="Aporte ou resgate" onClose={() => setSheet(null)}>
          <InvestmentAdjustForm token={token} investment={sheet.investment} onDone={() => setSheet(null)} />
        </Sheet>
      ) : null}
      {sheet?.kind === "settings" ? (
        <Sheet title="Ajustes" onClose={() => setSheet(null)}>
          <SettingsPanel
            token={token}
            onLogout={() => logout.mutate()}
            loggingOut={logout.isPending}
          />
        </Sheet>
      ) : null}
    </div>
  );
}

/* ------------------------------ Settings ------------------------------ */

function SettingsPanel({
  token,
  onLogout,
  loggingOut,
}: {
  token: string;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const change = useMutation({
    mutationFn: async () =>
      await api.changePassword({
        token,
        currentPassword: current,
        newPassword: next,
      }),
    onSuccess: () => {
      setDone(true);
      setCurrent("");
      setNext("");
      setError(null);
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Algo deu errado. Tente de novo."),
  });

  return (
    <div className="flex flex-col gap-5">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          setDone(false);
          change.mutate();
        }}
      >
        <p className="font-display text-sm font-bold text-[var(--text)]">Trocar a senha</p>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Senha atual</span>
          <input
            {...FIELDS.changePassword.currentPassword}
            aria-label="Senha atual"
            type="password"
            autoComplete="current-password"
            className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--dim)]">Nova senha</span>
          <input
            {...FIELDS.changePassword.newPassword}
            aria-label="Nova senha"
            type="password"
            autoComplete="new-password"
            className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </label>
        <FormError message={error} />
        {done ? (
          <p className="rounded-xl bg-[var(--teal-soft)] px-3 py-2 text-sm font-medium text-[var(--teal)]">
            Senha trocada com sucesso.
          </p>
        ) : null}
        <button
          type="submit"
          disabled={change.isPending || !current || next.length < 4}
          className="rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-display text-sm font-bold text-[var(--text)] disabled:opacity-50"
        >
          {change.isPending ? "Trocando…" : "Trocar senha"}
        </button>
      </form>
      <div className="border-t border-[var(--border)] pt-4">
        <p className="font-display text-sm font-bold text-[var(--text)]">Código-fonte</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          O código deste app fica no repositório app-de-financas, na sua conta do GitHub.
          Seus dados e sua senha não vão para lá — só o código.
        </p>
        <a
          href="https://github.com/MarcioParanhos/app-de-financas"
          target="_blank"
          rel="noreferrer"
          className="mt-3 block w-full rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-center font-display text-sm font-bold text-[var(--text)]"
        >
          Abrir o repositório no GitHub
        </a>
      </div>
      <div className="border-t border-[var(--border)] pt-4">
        <button
          type="button"
          disabled={loggingOut}
          onClick={onLogout}
          className="w-full rounded-2xl bg-[var(--accent-soft)] px-4 py-3.5 font-display text-sm font-bold text-[var(--accent)] disabled:opacity-50"
        >
          {loggingOut ? "Saindo…" : "Sair do app (bloquear)"}
        </button>
        <p className="mt-2 text-center text-xs text-[var(--dim)]">
          Seus dados ficam salvos; a senha é pedida de novo ao entrar.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------ Totals ------------------------------ */

interface Totals {
  income: number;
  billsTotal: number;
  billsPaid: number;
  fixedTotal: number;
  fixedPaid: number;
  variableTotal: number;
  variablePaid: number;
  outTotal: number;
  outPaid: number;
  investedTotal: number;
  investedDone: number;
  balance: number;
  stillOwed: number;
}

function computeTotals(data: MonthData): Totals {
  const income = data.incomes
    .filter((i) => i.active)
    .reduce((s, i) => s + i.amountCents, 0);
  const bills = data.cards.map((c) => c.bill).filter((b) => b != null);
  const billsTotal = bills.reduce((s, b) => s + b.amountCents, 0);
  const billsPaid = bills.filter((b) => b.paid).reduce((s, b) => s + b.amountCents, 0);
  const fixedTotal = data.fixedExpenses.reduce((s, e) => s + e.amountCents, 0);
  const fixedPaid = data.fixedExpenses.filter((e) => e.paid).reduce((s, e) => s + e.amountCents, 0);
  const variableTotal = data.variableExpenses.reduce((s, e) => s + e.amountCents, 0);
  const variablePaid = data.variableExpenses.filter((e) => e.paid).reduce((s, e) => s + e.amountCents, 0);
  const outTotal = billsTotal + fixedTotal + variableTotal;
  const outPaid = billsPaid + fixedPaid + variablePaid;
  const investedTotal = data.investments.reduce(
    (s, i) => s + (i.aporteCents ?? 0),
    0,
  );
  const investedDone = data.investments
    .filter((i) => i.contributed)
    .reduce((s, i) => s + (i.aporteCents ?? 0), 0);
  return {
    income,
    billsTotal,
    billsPaid,
    fixedTotal,
    fixedPaid,
    variableTotal,
    variablePaid,
    outTotal,
    outPaid,
    investedTotal,
    investedDone,
    balance: income - outTotal - investedTotal,
    stillOwed: outTotal - outPaid,
  };
}

/* ------------------------------ Balance tab ------------------------------ */

function BalanceTab({
  data,
  month,
  onGoContas,
  onAddIncome,
  onAddCard,
  onAddExpense,
  onAddInvestment,
}: {
  data: MonthData;
  month: string;
  onGoContas: () => void;
  onAddIncome: () => void;
  onAddCard: () => void;
  onAddExpense: (kind: "fixo" | "variavel") => void;
  onAddInvestment: () => void;
}) {
  const t = useMemo(() => computeTotals(data), [data]);
  const isEmpty =
    data.incomes.length === 0 &&
    data.cards.length === 0 &&
    data.fixedExpenses.length === 0 &&
    data.variableExpenses.length === 0 &&
    data.installments.length === 0 &&
    data.goals.length === 0 &&
    data.investments.length === 0;

  const paidPct = t.outTotal > 0 ? Math.round((t.outPaid / t.outTotal) * 100) : 0;
  const positive = t.balance >= 0;
  // The Entra / Sai / Você guarda boxes share one font size, driven by the
  // longest of the three values, so none of them spills out of its box.
  const chipSize = fitMoney(
    Math.max(t.income, t.outTotal, t.investedTotal),
    "chip",
  );

  const upcoming = useMemo(() => {
    const items: { key: string; label: string; detail: string; cents: number; dueDay: number | null; status: DueStatus | null }[] = [];
    const dim = daysInMonth(month);
    for (const c of data.cards) {
      if (c.bill && !c.bill.paid && c.bill.amountCents > 0) {
        items.push({
          key: `card-${c.id}`,
          label: `Fatura ${c.bank}`,
          detail: c.name,
          cents: c.bill.amountCents,
          dueDay: c.dueDay,
          status: dueStatus(month, c.dueDay, false),
        });
      }
    }
    for (const e of [...data.fixedExpenses, ...data.variableExpenses]) {
      if (!e.paid) {
        items.push({
          key: `exp-${e.id}`,
          label: e.name,
          detail: e.category,
          cents: e.amountCents,
          dueDay: e.dueDay,
          status: dueStatus(month, e.dueDay, false),
        });
      }
    }
    items.sort((a, b) => (a.dueDay ?? dim + 1) - (b.dueDay ?? dim + 1));
    return items;
  }, [data, month]);

  const alerts = upcoming.filter(
    (u) => u.status === "overdue" || u.status === "today" || u.status === "soon",
  );

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of [...data.fixedExpenses, ...data.variableExpenses]) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amountCents);
    }
    return [...map.entries()]
      .map(([category, cents]) => ({ category, cents }))
      .sort((a, b) => b.cents - a.cents)
      .slice(0, 6);
  }, [data]);
  const maxCategory = byCategory[0]?.cents ?? 1;

  if (isEmpty) {
    return (
      <section className="rounded-3xl bg-[var(--surface)] p-6">
        <h2 className="font-display text-xl font-extrabold">Vamos montar seu mês</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
          Cadastre nesta ordem e o balanço aparece aqui: quanto entra, quanto
          sai e quanto sobra.
        </p>
        <ol className="mt-5 flex flex-col gap-3">
          <li>
            <button type="button" onClick={onAddIncome} className="flex w-full items-center gap-3 rounded-2xl bg-[var(--teal-soft)] px-4 py-3.5 text-left">
              <span className="font-display text-lg font-extrabold text-[var(--teal)]">1</span>
              <span className="text-sm font-semibold text-[var(--text)]">Adicionar salário e renda extra</span>
            </button>
          </li>
          <li>
            <button type="button" onClick={onAddCard} className="flex w-full items-center gap-3 rounded-2xl bg-[var(--accent-soft)] px-4 py-3.5 text-left">
              <span className="font-display text-lg font-extrabold text-[var(--accent)]">2</span>
              <span className="text-sm font-semibold text-[var(--text)]">Cadastrar seus cartões (BB, Itaú…)</span>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onAddExpense("fixo")} className="flex w-full items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3.5 text-left">
              <span className="font-display text-lg font-extrabold text-[var(--dim)]">3</span>
              <span className="text-sm font-semibold text-[var(--text)]">Lançar gastos fixos e variáveis</span>
            </button>
          </li>
          <li>
            <button type="button" onClick={onAddInvestment} className="flex w-full items-center gap-3 rounded-2xl bg-[var(--teal-soft)] px-4 py-3.5 text-left">
              <span className="font-display text-lg font-extrabold text-[var(--teal)]">4</span>
              <span className="text-sm font-semibold text-[var(--text)]">Cadastrar investimentos (caixinha, cofrinho…)</span>
            </button>
          </li>
        </ol>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Due-date alerts */}
      {alerts.length > 0 ? (
        <section
          aria-label="Alertas de vencimento"
          className={`rounded-3xl p-5 ${
            alerts.some((a) => a.status === "overdue")
              ? "bg-red-500/10"
              : "bg-[var(--accent-soft)]"
          }`}
        >
          <h2
            className={`font-display text-base font-bold ${
              alerts.some((a) => a.status === "overdue")
                ? "text-[var(--danger)]"
                : "text-[var(--accent)]"
            }`}
          >
            {alerts.some((a) => a.status === "overdue")
              ? "Tem conta atrasada ou vencendo"
              : "Contas vencendo — fique de olho"}
          </h2>
          <ul className="mt-3 flex flex-col divide-y divide-[var(--border)]">
            {alerts.slice(0, 4).map((a) => (
              <li key={a.key} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{a.label}</p>
                  <p
                    className={`text-xs font-semibold ${
                      a.status === "overdue"
                        ? "text-[var(--danger)]"
                        : a.status === "today"
                          ? "text-[var(--accent)]"
                          : "text-[var(--dim)]"
                    }`}
                  >
                    {a.dueDay != null && a.status
                      ? dueStatusLabel(a.status, a.dueDay)
                      : a.detail}
                  </p>
                </div>
                <p className={`shrink-0 font-display font-bold whitespace-nowrap ${fitMoney(a.cents, "side")}`}>{fmt(a.cents)}</p>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onGoContas}
            className="mt-2 text-sm font-semibold text-[var(--accent)]"
          >
            Ir para as contas
          </button>
        </section>
      ) : null}

      {/* Hero: sobra do mês */}
      <section className="rounded-3xl bg-[var(--surface)] p-6">
        <p className="text-sm font-medium text-[var(--dim)]">
          {positive ? "Sobra prevista no mês" : "Falta para fechar o mês"}
        </p>
        <p
          className={`mt-1 font-display font-extrabold tracking-tight whitespace-nowrap ${fitMoney(t.balance, "hero")} ${
            positive ? "text-[var(--teal)]" : "text-[var(--danger)]"
          }`}
        >
          {fmt(Math.abs(t.balance))}
        </p>
        <div
          className={`mt-4 grid gap-2 ${
            t.investedTotal > 0 ? "grid-cols-3" : "grid-cols-2"
          }`}
        >
          <div className="min-w-0 overflow-hidden rounded-2xl bg-[var(--surface-2)] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[var(--dim)]">Entra</p>
            <p className={`mt-0.5 font-display font-bold whitespace-nowrap ${chipSize}`}>
              {fmt(t.income)}
            </p>
          </div>
          <div className="min-w-0 overflow-hidden rounded-2xl bg-[var(--surface-2)] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[var(--dim)]">Sai</p>
            <p className={`mt-0.5 font-display font-bold whitespace-nowrap ${chipSize}`}>
              {fmt(t.outTotal)}
            </p>
          </div>
          {t.investedTotal > 0 ? (
            <div className="min-w-0 overflow-hidden rounded-2xl bg-[var(--surface-2)] px-3 py-2.5">
              <p className="text-[11px] font-medium text-[var(--dim)]">Você guarda</p>
              <p className={`mt-0.5 font-display font-bold whitespace-nowrap text-[var(--teal)] ${chipSize}`}>
                {fmt(t.investedTotal)}
              </p>
            </div>
          ) : null}
        </div>
        {t.income > 0 ? (
          <p className="mt-2.5 text-xs text-[var(--dim)]">
            Contas e aportes usam{" "}
            {Math.round(((t.outTotal + t.investedTotal) / t.income) * 100)}% da
            sua renda.
          </p>
        ) : null}

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-semibold">
            <span className="whitespace-nowrap text-[var(--teal)]">Pago: {fmt(t.outPaid)}</span>
            <span className="whitespace-nowrap text-[var(--accent)]">Falta pagar: {fmt(t.stillOwed)}</span>
          </div>
          <div
            className="mt-2 h-3.5 overflow-hidden rounded-full bg-[var(--accent-soft)]"
            role="progressbar"
            aria-valuenow={paidPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Percentual das contas do mês já pagas"
          >
            <div
              className="h-full rounded-full bg-[var(--teal)] transition-all"
              style={{ width: `${paidPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[var(--dim)]">
            {t.outTotal === 0
              ? "Nenhuma conta lançada neste mês ainda."
              : paidPct === 100
                ? "Tudo pago. Mês fechado!"
                : `${paidPct}% das contas do mês já foram pagas.`}
          </p>
        </div>

        {data.investments.length > 0 ? (
          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-semibold">
              <span className="whitespace-nowrap text-[var(--teal)]">
                Investido: {fmt(t.investedDone)}
              </span>
              <span className="whitespace-nowrap text-[var(--dim)]">
                meta do mês: {fmt(t.investedTotal)}
              </span>
            </div>
            <div
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--teal-soft)]"
              role="progressbar"
              aria-valuenow={
                t.investedTotal > 0
                  ? Math.round((t.investedDone / t.investedTotal) * 100)
                  : 0
              }
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Percentual do aporte do mês já guardado"
            >
              <div
                className="h-full rounded-full bg-[var(--teal)] transition-all"
                style={{
                  width: `${
                    t.investedTotal > 0
                      ? Math.round((t.investedDone / t.investedTotal) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-xs text-[var(--dim)]">
              {t.investedTotal === 0
                ? "Sem aporte previsto neste mês."
                : t.investedDone >= t.investedTotal
                  ? "Aporte do mês feito!"
                  : `Faltam ${fmt(t.investedTotal - t.investedDone)} para completar o aporte.`}
            </p>
          </div>
        ) : null}
      </section>

      {/* Breakdown */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <BreakdownCard label="Faturas" cents={t.billsTotal} paid={t.billsPaid} />
        <BreakdownCard label="Fixos" cents={t.fixedTotal} paid={t.fixedPaid} />
        <BreakdownCard label="Variáveis" cents={t.variableTotal} paid={t.variablePaid} />
        <BreakdownCard
          label="Investido"
          cents={t.investedTotal}
          paid={t.investedDone}
          emptyLabel="sem aporte"
          doneLabel="tudo guardado"
          paidWord="guardado"
        />
      </section>

      {/* Upcoming */}
      {upcoming.length > 0 ? (
        <section className="rounded-3xl bg-[var(--surface)] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold">Próximos vencimentos</h2>
            <button type="button" onClick={onGoContas} className="text-sm font-semibold text-[var(--accent)]">
              Ver contas
            </button>
          </div>
          <ul className="flex flex-col divide-y divide-[var(--border)]">
            {upcoming.slice(0, 5).map((u) => (
              <li key={u.key} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{u.label}</p>
                  <p
                    className={`text-xs ${
                      u.status === "overdue"
                        ? "font-bold text-[var(--danger)]"
                        : u.status === "today" || u.status === "soon"
                          ? "font-semibold text-[var(--accent)]"
                          : "text-[var(--dim)]"
                    }`}
                  >
                    {u.dueDay != null && u.status
                      ? dueStatusLabel(u.status, u.dueDay)
                      : u.dueDay != null
                        ? `vence dia ${u.dueDay}`
                        : u.detail}
                  </p>
                </div>
                <p className={`shrink-0 font-display font-bold whitespace-nowrap ${fitMoney(u.cents, "side")}`}>{fmt(u.cents)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Categories */}
      {byCategory.length > 0 ? (
        <section className="rounded-3xl bg-[var(--surface)] p-5">
          <h2 className="mb-4 font-display text-base font-bold">Para onde vai o dinheiro</h2>
          <ul className="flex flex-col gap-3.5">
            {byCategory.map((c) => (
              <li key={c.category}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium">{c.category}</span>
                  <span className={`shrink-0 font-display font-bold whitespace-nowrap ${fitMoney(c.cents, "side")}`}>{fmt(c.cents)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${Math.max(4, Math.round((c.cents / maxCategory) * 100))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--dim)]">
            Soma dos gastos fixos e variáveis do mês, por categoria.
          </p>
        </section>
      ) : null}
    </div>
  );
}

function BreakdownCard({
  label,
  cents,
  paid,
  emptyLabel = "nada lançado",
  doneLabel = "tudo pago",
  paidWord = "pago",
}: {
  label: string;
  cents: number;
  paid: number;
  emptyLabel?: string;
  doneLabel?: string;
  paidWord?: string;
}) {
  return (
    <div className="min-w-0 rounded-3xl bg-[var(--surface)] px-3 py-4">
      <p className="text-xs font-semibold tracking-wide text-[var(--dim)] uppercase">{label}</p>
      <p className={`mt-1 font-display font-extrabold whitespace-nowrap ${fitMoney(cents, "mini")}`}>{fmt(cents)}</p>
      <p className="mt-0.5 text-[11px] leading-snug text-[var(--dim)]">
        {cents === 0 ? emptyLabel : paid >= cents ? doneLabel : `${fmt(paid)} ${paidWord}`}
      </p>
    </div>
  );
}

/* ------------------------------- Bills tab ------------------------------- */

function PaidToggle({
  paid,
  label,
  onToggle,
  pending,
}: {
  paid: boolean;
  label: string;
  onToggle: () => void;
  pending: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={paid}
      aria-label={label}
      disabled={pending}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`flex h-11 shrink-0 items-center gap-2 rounded-full px-3.5 font-display text-xs font-bold transition-colors disabled:opacity-50 ${
        paid
          ? "bg-[var(--teal)] text-[#04211d]"
          : "bg-[var(--surface-2)] text-[var(--dim)]"
      }`}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {paid ? <path d="M20 6 9 17l-5-5" /> : <circle cx="12" cy="12" r="1" fill="currentColor" />}
      </svg>
      {paid ? "Pago" : "Pagar"}
    </button>
  );
}

function BillsTab({
  token,
  data,
  month,
  openSheet,
}: {
  token: string;
  data: MonthData;
  month: string;
  openSheet: (s: SheetState) => void;
}) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["month"] });
    void queryClient.invalidateQueries({ queryKey: ["widget-month"] });
  };

  const toggleBill = useMutation({
    mutationFn: async (v: { cardId: number; paid: boolean }) =>
      await api.setBillPaid({ token, cardId: v.cardId, month, paid: v.paid }),
    onSuccess: invalidate,
  });
  const toggleExpense = useMutation({
    mutationFn: async (v: { expenseId: number; paid: boolean }) =>
      await api.setExpensePaid({ token, expenseId: v.expenseId, month, paid: v.paid }),
    onSuccess: invalidate,
  });

  const cardsWithBill = data.cards.filter((c) => c.bill != null);
  const cardsNoBill = data.cards.filter((c) => c.bill == null);

  return (
    <div className="flex flex-col gap-6">
      {/* Faturas */}
      <section>
        <SectionHeader title="Faturas dos cartões" />
        {data.cards.length === 0 ? (
          <EmptyNote text="Nenhum cartão cadastrado ainda. Cadastre na aba Cartões para lançar as faturas aqui." />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {cardsWithBill.map((c) => (
              <li key={c.id}>
                <div className="flex items-center gap-3 rounded-3xl bg-[var(--surface)] p-4">
                  <span
                    className="h-10 w-10 shrink-0 rounded-xl"
                    style={{ background: `linear-gradient(135deg, ${cardColor(c.color).from}, ${cardColor(c.color).to})` }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => openSheet({ kind: "bill", card: c })}
                    aria-label={`Editar fatura de ${c.bank} ${c.name}`}
                  >
                    <p className="truncate text-sm font-semibold">{c.bank} · {c.name}</p>
                    {(() => {
                      const st = dueStatus(month, c.dueDay, c.bill!.paid);
                      return st === "overdue" || st === "today" || st === "soon" ? (
                        <p className={`text-xs font-bold ${st === "overdue" ? "text-[var(--danger)]" : "text-[var(--accent)]"}`}>
                          {dueStatusLabel(st, c.dueDay)} · toque para corrigir o valor
                        </p>
                      ) : (
                        <p className="text-xs text-[var(--dim)]">vence dia {c.dueDay} · toque para corrigir o valor</p>
                      );
                    })()}
                    {c.installmentCents > 0 ? (
                      <p className="text-xs text-[var(--dim)]">
                        inclui {fmt(c.installmentCents)} de parcelamentos
                      </p>
                    ) : null}
                    <p className={`mt-0.5 font-display font-extrabold whitespace-nowrap ${fitMoney(c.bill!.amountCents, "row")}`}>{fmt(c.bill!.amountCents)}</p>
                  </button>
                  <PaidToggle
                    paid={c.bill!.paid}
                    label={`Marcar fatura de ${c.bank} como ${c.bill!.paid ? "não paga" : "paga"}`}
                    pending={toggleBill.isPending}
                    onToggle={() => toggleBill.mutate({ cardId: c.id, paid: !c.bill!.paid })}
                  />
                </div>
              </li>
            ))}
            {cardsNoBill.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => openSheet({ kind: "bill", card: c })}
                  className="flex w-full items-center gap-3 rounded-3xl border-2 border-dashed border-[var(--border)] bg-transparent p-4 text-left"
                >
                  <span
                    className="h-10 w-10 shrink-0 rounded-xl opacity-60"
                    style={{ background: `linear-gradient(135deg, ${cardColor(c.color).from}, ${cardColor(c.color).to})` }}
                    aria-hidden="true"
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{c.bank} · {c.name}</span>
                    <span className="block text-xs text-[var(--accent)]">Informar o valor da fatura deste mês</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Fixos */}
      <section>
        <SectionHeader
          title="Gastos fixos"
          actionLabel="Adicionar gasto fixo"
          onAction={() => openSheet({ kind: "expense", expenseKind: "fixo" })}
        />
        {data.fixedExpenses.length === 0 ? (
          <EmptyNote text="Aluguel, internet, academia… gastos que se repetem todo mês entram aqui uma vez só." />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {data.fixedExpenses.map((e) => (
              <ExpenseRowItem
                key={e.id}
                expense={e}
                month={month}
                pending={toggleExpense.isPending}
                onToggle={() => toggleExpense.mutate({ expenseId: e.id, paid: !e.paid })}
                onEdit={() => openSheet({ kind: "expense", expenseKind: "fixo", expense: e })}
              />
            ))}
          </ul>
        )}
      </section>

      {/* Variáveis */}
      <section>
        <SectionHeader
          title="Gastos variáveis"
          actionLabel="Adicionar gasto variável"
          onAction={() => openSheet({ kind: "expense", expenseKind: "variavel" })}
        />
        {data.variableExpenses.length === 0 ? (
          <EmptyNote text="Mercado, farmácia, um presente… gastos deste mês que não se repetem automaticamente." />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {data.variableExpenses.map((e) => (
              <ExpenseRowItem
                key={e.id}
                expense={e}
                month={month}
                pending={toggleExpense.isPending}
                onToggle={() => toggleExpense.mutate({ expenseId: e.id, paid: !e.paid })}
                onEdit={() => openSheet({ kind: "expense", expenseKind: "variavel", expense: e })}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ExpenseRowItem({
  expense,
  month,
  pending,
  onToggle,
  onEdit,
}: {
  expense: ExpenseRow;
  month: string;
  pending: boolean;
  onToggle: () => void;
  onEdit: () => void;
}) {
  const st = dueStatus(month, expense.dueDay, expense.paid);
  const alerting = st === "overdue" || st === "today" || st === "soon";
  return (
    <li>
      <div className="flex items-center gap-3 rounded-3xl bg-[var(--surface)] p-4">
        <button
          type="button"
          className="min-w-0 flex-1 text-left"
          onClick={onEdit}
          aria-label={`Editar ${expense.name}`}
        >
          <p className={`truncate text-sm font-semibold ${expense.paid ? "text-[var(--dim)] line-through decoration-[var(--teal)]" : ""}`}>
            {expense.name}
          </p>
          <p className="text-xs text-[var(--dim)]">
            {expense.category}
            {expense.dueDay != null && !alerting ? ` · dia ${expense.dueDay}` : ""}
          </p>
          {alerting && expense.dueDay != null && st ? (
            <p className={`text-xs font-bold ${st === "overdue" ? "text-[var(--danger)]" : "text-[var(--accent)]"}`}>
              {dueStatusLabel(st, expense.dueDay)}
            </p>
          ) : null}
          <p className={`mt-0.5 font-display font-extrabold whitespace-nowrap ${fitMoney(expense.amountCents, "row")}`}>{fmt(expense.amountCents)}</p>
        </button>
        <PaidToggle
          paid={expense.paid}
          label={`Marcar ${expense.name} como ${expense.paid ? "não pago" : "pago"}`}
          pending={pending}
          onToggle={onToggle}
        />
      </div>
    </li>
  );
}

function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          aria-label={actionLabel}
          className="flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 font-display text-sm font-bold text-[var(--on-accent)]"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Novo
        </button>
      ) : null}
    </div>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <p className="rounded-3xl border-2 border-dashed border-[var(--border)] px-4 py-5 text-sm leading-relaxed text-[var(--dim)]">
      {text}
    </p>
  );
}

/* ------------------------------- Cards tab ------------------------------- */

function CardsTab({
  data,
  month,
  openSheet,
}: {
  data: MonthData;
  month: string;
  openSheet: (s: SheetState) => void;
}) {
  const cardName = (id: number) => {
    const c = data.cards.find((x) => x.id === id);
    return c ? `${c.bank} · ${c.name}` : "Cartão";
  };
  return (
    <div className="flex flex-col gap-6">
      <div>
      <SectionHeader
        title="Meus cartões"
        actionLabel="Adicionar cartão"
        onAction={() => openSheet({ kind: "card" })}
      />
      {data.cards.length === 0 ? (
        <EmptyNote text="Cadastre seus cartões — Banco do Brasil, Itaú, Nubank, o que você usar — com limite e dia de vencimento. A fatura de cada mês você informa na aba Contas." />
      ) : (
        <ul className="flex flex-col gap-4">
          {data.cards.map((c) => {
            const col = cardColor(c.color);
            const usedPct =
              c.limitCents && c.bill
                ? Math.min(100, Math.round((c.bill.amountCents / c.limitCents) * 100))
                : null;
            return (
              <li key={c.id}>
                <div
                  className="rounded-3xl p-5 text-white shadow-lg"
                  style={{ background: `linear-gradient(130deg, ${col.from}, ${col.to})` }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-display text-lg font-extrabold">{c.bank}</p>
                      <p className="text-sm text-white/80">{c.name}</p>
                    </div>
                    <span
                      className="h-8 w-11 rounded-md opacity-90"
                      style={{ background: `linear-gradient(135deg, ${col.chip}, #ffffff55)` }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-6 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-white/75">Fatura deste mês</p>
                      <p className={`font-display font-extrabold whitespace-nowrap ${c.bill ? fitMoney(c.bill.amountCents, "cardBill") : "text-2xl"}`}>
                        {c.bill ? fmt(c.bill.amountCents) : "não informada"}
                      </p>
                      {c.bill?.paid ? (
                        <p className="mt-0.5 text-xs font-bold text-white">✓ paga</p>
                      ) : null}
                      {c.installmentCents > 0 ? (
                        <p className="mt-0.5 text-xs text-white/85">
                          inclui {fmt(c.installmentCents)} de parcelamentos
                        </p>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-right text-xs text-white/85">
                      <p>vence dia {c.dueDay}</p>
                      {c.closingDay != null ? <p>fecha dia {c.closingDay}</p> : null}
                      {c.limitCents != null ? <p className="whitespace-nowrap">limite {fmt(c.limitCents)}</p> : null}
                    </div>
                  </div>
                  {usedPct != null ? (
                    <div className="mt-4">
                      <div className="h-2 overflow-hidden rounded-full bg-black/30">
                        <div className="h-full rounded-full bg-white" style={{ width: `${usedPct}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-white/85">
                        A fatura usa {usedPct}% do limite
                      </p>
                    </div>
                  ) : null}
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openSheet({ kind: "bill", card: c })}
                    className="flex-1 rounded-2xl bg-[var(--surface)] px-4 py-3 text-sm font-semibold"
                  >
                    {c.bill ? "Corrigir fatura" : "Informar fatura"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openSheet({ kind: "card", card: c })}
                    className="flex-1 rounded-2xl bg-[var(--surface)] px-4 py-3 text-sm font-semibold"
                  >
                    Editar cartão
                  </button>
                  <button
                    type="button"
                    onClick={() => openSheet({ kind: "installment", cardId: c.id })}
                    className="flex-1 rounded-2xl bg-[var(--surface)] px-4 py-3 text-sm font-semibold"
                  >
                    Parcelar compra
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </div>

      {/* Parcelamentos */}
      <section>
        <SectionHeader
          title="Compras parceladas"
          actionLabel="Adicionar parcelamento"
          onAction={
            data.cards.length > 0
              ? () => openSheet({ kind: "installment" })
              : undefined
          }
        />
        {data.installments.length === 0 ? (
          <EmptyNote text="Comprou algo em parcelas? Cadastre aqui uma vez: o app divide o valor e joga cada parcela na fatura do cartão, mês a mês, sem você precisar lançar de novo." />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {data.installments.map((inst) => {
              const elapsed = monthDiff(inst.startMonth, month);
              const doneCount = Math.min(Math.max(elapsed, 0), inst.count);
              const finished = elapsed >= inst.count;
              const notStarted = elapsed < 0;
              const pct = Math.round((doneCount / inst.count) * 100);
              return (
                <li key={inst.id}>
                  <button
                    type="button"
                    onClick={() => openSheet({ kind: "installment", installment: inst })}
                    aria-label={`Editar parcelamento ${inst.name}`}
                    className="w-full rounded-3xl bg-[var(--surface)] p-4 text-left"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-semibold">{inst.name}</p>
                      <p className="shrink-0 font-display text-sm font-bold whitespace-nowrap">
                        {fmt(inst.totalCents)}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--dim)]">
                      {cardName(inst.cardId)} · {inst.count}x
                      {inst.parcelIndex != null && inst.parcelCents != null
                        ? ` · parcela ${inst.parcelIndex} de ${inst.count} neste mês: ${fmt(inst.parcelCents)}`
                        : finished
                          ? " · parcelamento encerrado"
                          : notStarted
                            ? ` · começa em ${monthLabel(inst.startMonth)}`
                            : ""}
                    </p>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                      <div
                        className="h-full rounded-full bg-[var(--teal)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-[var(--dim)]">
                      {doneCount} de {inst.count} parcelas já caíram na fatura
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ------------------------------- Goals tab ------------------------------- */

function GoalsTab({
  data,
  openSheet,
}: {
  data: MonthData;
  openSheet: (s: SheetState) => void;
}) {
  const totalSaved = data.goals.reduce((s, g) => s + g.savedCents, 0);
  const totalTarget = data.goals.reduce((s, g) => s + g.targetCents, 0);
  const current = currentMonthKey();

  return (
    <div>
      <SectionHeader
        title="Metas de economia"
        actionLabel="Adicionar meta"
        onAction={() => openSheet({ kind: "goal" })}
      />
      {data.goals.length === 0 ? (
        <EmptyNote text="Crie uma meta — viagem, reserva de emergência, um carro — com valor e prazo. O app mostra quanto falta e quanto guardar por mês para chegar lá." />
      ) : (
        <>
          <section className="mb-5 rounded-3xl bg-[var(--surface)] p-5">
            <p className="text-sm text-[var(--dim)]">Guardado em todas as metas</p>
            <p className={`mt-1 font-display font-extrabold whitespace-nowrap text-[var(--teal)] ${fitMoney(totalSaved, "big")}`}>
              {fmt(totalSaved)}
            </p>
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              de {fmt(totalTarget)} em objetivos
            </p>
          </section>
          <ul className="flex flex-col gap-4">
            {data.goals.map((g) => {
              const pct =
                g.targetCents > 0
                  ? Math.min(100, Math.round((g.savedCents / g.targetCents) * 100))
                  : 0;
              const missing = Math.max(0, g.targetCents - g.savedCents);
              const monthsLeft = g.deadlineMonth
                ? monthDiff(current, g.deadlineMonth) + 1
                : null;
              const perMonth =
                monthsLeft != null && monthsLeft > 0 && missing > 0
                  ? Math.ceil(missing / monthsLeft)
                  : null;
              const done = missing === 0;
              return (
                <li key={g.id} className="rounded-3xl bg-[var(--surface)] p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="min-w-0 flex-1 truncate font-display text-base font-bold">{g.name}</p>
                    <p
                      className={`font-display font-extrabold whitespace-nowrap ${
                        fmt(g.savedCents).length + fmt(g.targetCents).length <= 22
                          ? "text-base"
                          : fmt(g.savedCents).length + fmt(g.targetCents).length <= 27
                            ? "text-sm"
                            : "text-xs"
                      }`}
                    >
                      {fmt(g.savedCents)}
                      <span className="font-semibold text-[var(--dim)]">
                        {" "}de {fmt(g.targetCents)}
                      </span>
                    </p>
                  </div>
                  <div
                    className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--surface-2)]"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progresso da meta ${g.name}`}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--teal)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-[var(--dim)]">
                    {done ? (
                      <span className="font-bold text-[var(--teal)]">Meta alcançada!</span>
                    ) : (
                      <>
                        Faltam <strong className="text-[var(--text)]">{fmt(missing)}</strong> ({pct}%)
                        {g.deadlineMonth
                          ? monthsLeft != null && monthsLeft > 0
                            ? ` · até ${monthLabel(g.deadlineMonth)}`
                            : ` · o prazo (${monthLabel(g.deadlineMonth)}) já passou`
                          : ""}
                        {perMonth != null
                          ? ` · guarde ${fmt(perMonth)} por mês para chegar lá`
                          : ""}
                      </>
                    )}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openSheet({ kind: "goalDeposit", goal: g })}
                      className="flex-1 rounded-2xl bg-[var(--teal)] px-4 py-3 font-display text-sm font-bold text-[#04211d]"
                    >
                      Guardar / retirar
                    </button>
                    <button
                      type="button"
                      onClick={() => openSheet({ kind: "goal", goal: g })}
                      className="flex-1 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold"
                    >
                      Editar meta
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

/* ---------------------------- Investments tab ---------------------------- */

function InvestmentsTab({
  token,
  data,
  month,
  openSheet,
}: {
  token: string;
  data: MonthData;
  month: string;
  openSheet: (s: SheetState) => void;
}) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["month"] });
    void queryClient.invalidateQueries({ queryKey: ["widget-month"] });
  };

  const toggleContributed = useMutation({
    mutationFn: async (v: { investmentId: number; contributed: boolean }) =>
      await api.setInvestmentContributed({
        token,
        investmentId: v.investmentId,
        month,
        contributed: v.contributed,
      }),
    onSuccess: invalidate,
  });

  const totalBalance = data.investments.reduce((s, i) => s + i.balanceCents, 0);
  const planned = data.investments.reduce((s, i) => s + (i.aporteCents ?? 0), 0);
  const done = data.investments
    .filter((i) => i.contributed)
    .reduce((s, i) => s + (i.aporteCents ?? 0), 0);

  return (
    <div>
      <SectionHeader
        title="Meus investimentos"
        actionLabel="Adicionar investimento"
        onAction={() => openSheet({ kind: "investment" })}
      />
      {data.investments.length === 0 ? (
        <EmptyNote text="Caixinha do Nubank, cofrinho do BB, Tesouro Direto, CDB… cadastre onde você guarda dinheiro, quanto já tem lá e quanto guarda por mês. O aporte mensal entra na conta do balanço, e aqui você marca quando guardar." />
      ) : (
        <>
          <section className="mb-5 rounded-3xl bg-[var(--surface)] p-5">
            <p className="text-sm text-[var(--dim)]">Total investido</p>
            <p className={`mt-1 font-display font-extrabold whitespace-nowrap text-[var(--teal)] ${fitMoney(totalBalance, "big")}`}>
              {fmt(totalBalance)}
            </p>
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              {planned > 0
                ? `Previsto no mês: ${fmt(planned)} · guardado: ${fmt(done)}`
                : "Nenhum aporte mensal cadastrado."}
            </p>
          </section>
          <ul className="flex flex-col gap-4">
            {data.investments.map((inv) => (
              <li key={inv.id} className="rounded-3xl bg-[var(--surface)] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold">{inv.name}</p>
                    <p className="text-xs text-[var(--dim)]">{inv.bank}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-[var(--dim)]">saldo</p>
                    <p className={`font-display font-extrabold whitespace-nowrap text-[var(--teal)] ${fitMoney(inv.balanceCents, "row")}`}>
                      {fmt(inv.balanceCents)}
                    </p>
                  </div>
                </div>
                {inv.monthlyCents != null ? (
                  <p className="mt-2 text-sm whitespace-nowrap text-[var(--dim)]">
                    Aporte:{" "}
                    <strong className="text-[var(--text)]">{fmt(inv.monthlyCents)}/mês</strong>
                    {inv.startMonth
                      ? ` · desde ${monthShortLabel(inv.startMonth)}`
                      : ""}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-[var(--dim)]">
                    Sem aporte mensal — você lança os aportes quando fizer.
                  </p>
                )}
                {inv.aporteCents != null ? (
                  <button
                    type="button"
                    disabled={toggleContributed.isPending}
                    aria-pressed={inv.contributed}
                    aria-label={`Marcar aporte de ${inv.name} em ${monthLabel(month)} como ${inv.contributed ? "não guardado" : "guardado"}`}
                    onClick={() =>
                      toggleContributed.mutate({
                        investmentId: inv.id,
                        contributed: !inv.contributed,
                      })
                    }
                    className={`mt-3 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 font-display text-sm font-bold whitespace-nowrap transition-colors disabled:opacity-50 ${
                      inv.contributed
                        ? "bg-[var(--teal)] text-[#04211d]"
                        : "bg-[var(--surface-2)] text-[var(--dim)]"
                    }`}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                      {inv.contributed ? (
                        <path d="M20 6 9 17l-5-5" />
                      ) : (
                        <circle cx="12" cy="12" r="1" fill="currentColor" />
                      )}
                    </svg>
                    {inv.contributed
                      ? `Aporte de ${monthShortLabel(month)} guardado`
                      : `Guardar aporte de ${monthShortLabel(month)}`}
                  </button>
                ) : inv.monthlyCents != null ? (
                  <p className="mt-3 text-xs text-[var(--dim)]">
                    O aporte começa em {inv.startMonth ? monthLabel(inv.startMonth) : "outro mês"} —
                    neste mês não há aporte previsto.
                  </p>
                ) : null}
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openSheet({ kind: "investmentAdjust", investment: inv })}
                    className="flex-1 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold"
                  >
                    Aporte / resgate
                  </button>
                  <button
                    type="button"
                    onClick={() => openSheet({ kind: "investment", investment: inv })}
                    className="flex-1 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold"
                  >
                    Editar
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-[var(--dim)]">
            O saldo é o que você informa — ele não se conecta ao banco. Use
            "Aporte / resgate" quando guardar ou tirar dinheiro fora do aporte
            mensal, e confira o saldo de vez em quando para incluir os
            rendimentos.
          </p>
        </>
      )}
    </div>
  );
}

/* ------------------------------ Incomes tab ------------------------------ */

function IncomesTab({
  data,
  openSheet,
}: {
  data: MonthData;
  openSheet: (s: SheetState) => void;
}) {
  const active = data.incomes.filter((i) => i.active);
  const total = active.reduce((s, i) => s + i.amountCents, 0);
  const salary = active.filter((i) => i.kind === "salario").reduce((s, i) => s + i.amountCents, 0);
  const extra = total - salary;

  return (
    <div>
      <SectionHeader
        title="O que entra no mês"
        actionLabel="Adicionar receita"
        onAction={() => openSheet({ kind: "income" })}
      />
      <section className="mb-5 rounded-3xl bg-[var(--surface)] p-5">
        <p className="text-sm text-[var(--dim)]">Total de receitas ativas</p>
        <p className={`mt-1 font-display font-extrabold whitespace-nowrap text-[var(--teal)] ${fitMoney(total, "big")}`}>{fmt(total)}</p>
        <p className="mt-1.5 text-sm text-[var(--dim)]">
          Salário {fmt(salary)} · renda extra {fmt(extra)}
        </p>
      </section>
      {data.incomes.length === 0 ? (
        <EmptyNote text="Adicione seu salário e qualquer renda extra — freelas, vendas, comissões. É a base do balanço do mês." />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {data.incomes.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => openSheet({ kind: "income", income: i })}
                aria-label={`Editar ${i.label}`}
                className="flex w-full items-center gap-3 rounded-3xl bg-[var(--surface)] p-4 text-left"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold ${
                    i.kind === "salario"
                      ? "bg-[var(--teal-soft)] text-[var(--teal)]"
                      : "bg-[var(--accent-soft)] text-[var(--accent)]"
                  }`}
                  aria-hidden="true"
                >
                  {i.kind === "salario" ? "S" : "+"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm font-semibold ${i.active ? "" : "text-[var(--dim)] line-through"}`}>
                    {i.label}
                  </span>
                  <span className="block text-xs text-[var(--dim)]">
                    {i.kind === "salario" ? "Salário" : "Renda extra"}
                    {i.day != null ? ` · cai dia ${i.day}` : ""}
                    {i.active ? "" : " · pausada"}
                  </span>
                </span>
                <span className={`shrink-0 font-display font-extrabold whitespace-nowrap ${fitMoney(i.amountCents, "rowBase")}`}>{fmt(i.amountCents)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs leading-relaxed text-[var(--dim)]">
        Toque numa receita para editar o valor ou pausá-la — receita pausada
        não entra no balanço, mas continua salva para quando voltar.
      </p>
    </div>
  );
}
