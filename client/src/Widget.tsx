// Widget: the month's balance at a glance — sobra do mês as the big
// number, how much is still unpaid as the caption, and the next unpaid
// bills as rows at medium/large sizes. Without a session it invites the
// user to open the app and log in.

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { widgetId } from "./spaceTarget";
import { Glance, WidgetFrame, type ListItem } from "./widget-kit";
import { currentMonthKey, fmt, loadToken, monthShortLabel } from "./lib";

export function Widget() {
  const token = loadToken();
  const month = currentMonthKey();

  const data = useQuery({
    queryKey: ["widget-month", month],
    queryFn: () => api.getMonth({ token: token ?? "", month }),
    enabled: token !== null,
  });

  let content: React.ReactNode;
  if (!token) {
    content = (
      <Glance
        label="Finanças"
        value="Entre"
        caption="Abra o app"
      />
    );
  } else if (data.isPending || !data.data) {
    content = (
      <Glance label={`Sobra de ${monthShortLabel(month)}`} value="…" caption="Carregando…" />
    );
  } else {
    const d = data.data;
    const income = d.incomes
      .filter((i) => i.active)
      .reduce((s, i) => s + i.amountCents, 0);
    const bills = d.cards.map((c) => c.bill).filter((b) => b != null);
    const out =
      bills.reduce((s, b) => s + b.amountCents, 0) +
      d.fixedExpenses.reduce((s, e) => s + e.amountCents, 0) +
      d.variableExpenses.reduce((s, e) => s + e.amountCents, 0);
    const paid =
      bills.filter((b) => b.paid).reduce((s, b) => s + b.amountCents, 0) +
      d.fixedExpenses.filter((e) => e.paid).reduce((s, e) => s + e.amountCents, 0) +
      d.variableExpenses.filter((e) => e.paid).reduce((s, e) => s + e.amountCents, 0);
    const invested = d.investments.reduce(
      (s, i) => s + (i.aporteCents ?? 0),
      0,
    );
    const balance = income - out - invested;
    const owed = out - paid;

    const rows: ListItem[] = [];
    for (const c of d.cards) {
      if (c.bill && !c.bill.paid && c.bill.amountCents > 0) {
        rows.push({
          id: `card-${c.id}`,
          title: `Fatura ${c.bank} · dia ${c.dueDay}`,
          detail: fmt(c.bill.amountCents),
        });
      }
    }
    for (const e of [...d.fixedExpenses, ...d.variableExpenses]) {
      if (!e.paid) {
        rows.push({
          id: `exp-${e.id}`,
          title: e.dueDay != null ? `${e.name} · dia ${e.dueDay}` : e.name,
          detail: fmt(e.amountCents),
        });
      }
    }

    content = (
      <Glance
        label={balance >= 0 ? `Sobra de ${monthShortLabel(month)}` : `Falta em ${monthShortLabel(month)}`}
        value={Math.abs(balance) / 100}
        format={{ style: "currency", currency: "BRL" }}
        tone={balance >= 0 ? "ok" : "alert"}
        level={owed === 0 && out > 0 ? "Tudo pago" : undefined}
        caption={
          out === 0
            ? "Nenhuma conta lançada neste mês."
            : owed > 0
              ? `Falta pagar ${fmt(owed)} de ${fmt(out)} em contas`
              : "Todas as contas do mês estão pagas"
        }
        rows={rows.slice(0, 4)}
      />
    );
  }

  return (
    <WidgetFrame>
      <div data-widget={widgetId ?? "default"} style={{ display: "contents" }}>
        {content}
      </div>
    </WidgetFrame>
  );
}
