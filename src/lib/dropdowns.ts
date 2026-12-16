import { prisma } from "@/lib/prisma";

// Listas suspensas editáveis pela Administração. Hoje o app tem uma
// única lista suspensa de verdade: a categoria do gasto (fixo e
// variável), que era fixa no código. As outras opções fixas da tela
// são botões de escolha ligados à lógica (tipo do gasto, repete todo
// mês, status do item de Espaço, duração do Premium manual e cores
// do cartão) e não entram aqui, porque editar esses valores
// quebraria regras do app. O registro abaixo é o ponto de extensão:
// uma lista nova entra aqui, ganha grupo na aba e passa a ser lida
// do banco pelos selects.
export const DROPDOWN_LISTS = [
  {
    key: "expenseCategories",
    title: "Categorias de gastos",
    description: "Opções do campo Categoria ao criar ou editar conta fixa e gasto variável.",
    defaults: ["Contas da casa", "Mercado", "Transporte", "Saúde", "Lazer", "Educação", "Assinaturas", "Outros"],
  },
] as const;

export type DropdownListKey = (typeof DROPDOWN_LISTS)[number]["key"];

export const dropdownList = (key: string) => DROPDOWN_LISTS.find((l) => l.key === key) || null;

// Opções ativas de uma lista, na ordem definida pelo admin. Se a
// tabela estiver vazia (banco ainda sem a migração de seed, por
// exemplo), cai para os padrões do código, para o select nunca
// ficar sem opção.
export async function activeDropdownLabels(key: DropdownListKey): Promise<string[]> {
  const list = dropdownList(key);
  if (!list) return [];
  const rows = await prisma.dropdownOption.findMany({
    where: { listKey: key, active: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { label: true },
  }).catch(() => []);
  return rows.length ? rows.map((r: { label: string }) => r.label) : [...list.defaults];
}
