// Shared helpers: money formatting, month math, categories, card colors.

export const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function fmt(cents: number): string {
  return brl.format(cents / 100);
}

type FitVariant = "hero" | "big" | "cardBill" | "row" | "rowBase" | "side" | "mini" | "chip";

/**
 * Font-size class for a money value that steps down as the formatted
 * text grows, so a large amount stays inside its card or row instead of
 * spilling past the screen edge. Each variant starts at the size that
 * spot normally uses and shrinks from there.
 */
export function fitMoney(cents: number, variant: FitVariant = "row"): string {
  const len = fmt(Math.abs(cents)).length;
  switch (variant) {
    case "hero":
      return len <= 11
        ? "text-5xl"
        : len <= 13
          ? "text-4xl"
          : len <= 15
            ? "text-3xl"
            : len <= 17
              ? "text-2xl"
              : "text-xl";
    case "big":
      return len <= 12
        ? "text-4xl"
        : len <= 14
          ? "text-3xl"
          : len <= 17
            ? "text-2xl"
            : "text-xl";
    case "cardBill":
      return len <= 11
        ? "text-2xl"
        : len <= 13
          ? "text-xl"
          : len <= 16
            ? "text-lg"
            : "text-base";
    case "row":
      return len <= 12 ? "text-lg" : len <= 15 ? "text-base" : "text-sm";
    case "rowBase":
      return len <= 13 ? "text-base" : len <= 16 ? "text-sm" : "text-xs";
    case "side":
      return len <= 13 ? "text-sm" : len <= 16 ? "text-xs" : "text-[11px]";
    case "mini":
      return len <= 9
        ? "text-base"
        : len <= 11
          ? "text-[13px]"
          : len <= 13
            ? "text-[11px]"
            : "text-[10px]";
    case "chip":
      // The Entra / Sai / Você guarda boxes in the balance hero are only
      // about a third of the card wide, so sizes step down sooner.
      return len <= 9
        ? "text-sm"
        : len <= 11
          ? "text-xs"
          : len <= 13
            ? "text-[11px]"
            : "text-[10px]";
  }
}

/** "2026-12" for a Date (local time). */
export function monthKeyOf(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function currentMonthKey(): string {
  return monthKeyOf(new Date());
}

export function shiftMonth(key: string, delta: number): string {
  const [y = 1970, m = 1] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monthKeyOf(d);
}

const MONTH_NAMES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function monthLabel(key: string): string {
  const [y = 1970, m = 1] = key.split("-").map(Number);
  const name = MONTH_NAMES[m - 1] ?? "";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${y}`;
}

export function monthShortLabel(key: string): string {
  const [y = 1970, m = 1] = key.split("-").map(Number);
  const name = MONTH_NAMES[m - 1] ?? "";
  return `${name.slice(0, 3)}/${String(y).slice(2)}`;
}

/** Days in the month of a 'YYYY-MM' key. */
export function daysInMonth(key: string): number {
  const [y = 1970, m = 1] = key.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

/** Whole months from month key a to month key b; negative when b < a. */
export function monthDiff(a: string, b: string): number {
  const [ay = 1970, am = 1] = a.split("-").map(Number);
  const [by = 1970, bm = 1] = b.split("-").map(Number);
  return (by - ay) * 12 + (bm - am);
}

export type DueStatus = "overdue" | "today" | "soon" | "upcoming";

/**
 * Due-date alert status for an unpaid item in the month being viewed,
 * relative to today. Null when the item has no due day or the month is
 * neither the current nor a past month (a past month's unpaid items are
 * all overdue).
 */
export function dueStatus(
  month: string,
  dueDay: number | null,
  paid: boolean,
): DueStatus | null {
  if (paid || dueDay == null) return null;
  const current = currentMonthKey();
  if (month < current) return "overdue";
  if (month > current) return null;
  const today = new Date().getDate();
  if (dueDay < today) return "overdue";
  if (dueDay === today) return "today";
  if (dueDay - today <= 3) return "soon";
  return "upcoming";
}

export function dueStatusLabel(status: DueStatus, dueDay: number): string {
  switch (status) {
    case "overdue":
      return `venceu dia ${dueDay} — atrasada`;
    case "today":
      return "vence hoje";
    case "soon":
      return `vence dia ${dueDay} — falta pouco`;
    case "upcoming":
      return `vence dia ${dueDay}`;
  }
}

export const CATEGORIES = [
  "Moradia",
  "Alimentação",
  "Transporte",
  "Saúde",
  "Lazer",
  "Assinaturas",
  "Educação",
  "Compras",
  "Contas da casa",
  "Outros",
] as const;

export interface CardColor {
  key: string;
  label: string;
  from: string;
  to: string;
  chip: string;
}

export const CARD_COLORS: CardColor[] = [
  { key: "laranja", label: "Laranja", from: "#f97316", to: "#c2410c", chip: "#fdba74" },
  { key: "amarelo", label: "Amarelo BB", from: "#facc15", to: "#ca8a04", chip: "#fef08a" },
  { key: "azul", label: "Azul", from: "#2563eb", to: "#1e3a8a", chip: "#93c5fd" },
  { key: "roxo", label: "Roxo", from: "#7c3aed", to: "#4c1d95", chip: "#c4b5fd" },
  { key: "verde", label: "Verde", from: "#059669", to: "#064e3b", chip: "#6ee7b7" },
  { key: "grafite", label: "Grafite", from: "#3f4652", to: "#17191d", chip: "#9aa0ab" },
  { key: "vinho", label: "Vinho", from: "#be123c", to: "#881337", chip: "#fda4af" },
];

export function cardColor(key: string): CardColor {
  return CARD_COLORS.find((c) => c.key === key) ?? CARD_COLORS[5]!;
}

export const TOKEN_KEY = "financas.session.token";

export function loadToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage unavailable; session lasts for this view only
  }
}
