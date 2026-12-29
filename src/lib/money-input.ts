// Leitura de valor em dinheiro do jeito que a pessoa digita no
// Brasil: "1.500,00", "1500,50", "1.500" e também "1500.50".
// Devolve null quando não dá para entender, para a tela explicar
// dentro da própria janelinha em vez de salvar zero em silêncio.
export function parseMoneyInput(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
  }
  if (typeof value !== "string") return null;
  let text = value.trim().replace(/^R\$\s*/i, "").replace(/\s+/g, "");
  if (!text) return null;
  let sign = 1;
  if (text.startsWith("-")) { sign = -1; text = text.slice(1); }
  else if (text.startsWith("+")) text = text.slice(1);
  if (!text) return null;

  let normalized: string | null = null;
  if (text.includes(",")) {
    // Vírgula é o decimal; ponto só pode ser separador de milhar.
    if (/^\d{1,3}(\.\d{3})*(,\d{1,2})?$/.test(text) || /^\d+(,\d{1,2})?$/.test(text)) {
      normalized = text.replace(/\./g, "").replace(",", ".");
    }
  } else if (text.includes(".")) {
    if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
      // "1.500" é mil e quinhentos, não um e meio.
      normalized = text.replace(/\./g, "");
    } else if (/^\d+\.\d{1,2}$/.test(text)) {
      normalized = text;
    }
  } else if (/^\d+$/.test(text)) {
    normalized = text;
  }
  if (normalized === null) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? sign * (Math.round(parsed * 100) / 100) : null;
}

// Mostra um valor já salvo no formato brasileiro dentro do campo,
// por exemplo 1500.5 vira "1.500,50" ao editar.
export function formatMoneyInput(value: number): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export type MoneyCheck = { value: number | null; error: string };

// Valida um campo de dinheiro e devolve a explicação pronta para a
// janelinha. Campo opcional vazio vale null sem erro.
export function checkMoneyInput(
  raw: unknown,
  options: { label?: string; required?: boolean; allowZero?: boolean; allowNegative?: boolean } = {},
): MoneyCheck {
  const label = options.label || "o valor";
  const empty = raw === null || raw === undefined || (typeof raw === "string" && raw.trim() === "");
  if (empty) {
    return options.required
      ? { value: null, error: `Informe ${label}. Exemplo: 1.500,00.` }
      : { value: null, error: "" };
  }
  const value = parseMoneyInput(raw);
  if (value === null) {
    return { value: null, error: `Não entendi ${label}. Digite assim: 1.500,00.` };
  }
  if (value < 0 && !options.allowNegative) {
    return { value: null, error: `O valor de ${label.replace(/^o |^a /, "")} não pode ser negativo.` };
  }
  if (value === 0 && !options.allowZero) {
    return { value: null, error: `Informe ${label} maior que zero. Exemplo: 1.500,00.` };
  }
  return { value, error: "" };
}
