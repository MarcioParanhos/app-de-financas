import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { DROPDOWN_LISTS, dropdownList } from "@/lib/dropdowns";

export const dynamic = "force-dynamic";

type Any = any;

// CRUD das listas suspensas, somente admin, checado no servidor.
// Proteção de valores em uso: o lançamento guarda o rótulo como
// texto, então renomear atualiza os lançamentos na mesma transação
// e excluir opção usada é bloqueado com mensagem clara. Nesse caso
// o caminho é desativar: some dos selects e nada é apagado.

const cleanLabel = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, 60) : "");
const norm = (v: string) => v.toLocaleLowerCase("pt-BR");

// Quantos lançamentos usam o rótulo. Hoje só categorias de gastos
// têm uso contável; lista nova entra aqui junto do registro.
async function usageCount(listKey: string, label: string) {
  if (listKey === "expenseCategories") return prisma.expense.count({ where: { category: label } });
  return 0;
}

async function present() {
  const lists = [];
  for (const list of DROPDOWN_LISTS) {
    const rows = await prisma.dropdownOption.findMany({
      where: { listKey: list.key },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    const options = [];
    for (const row of rows) options.push({ ...row, usage: await usageCount(list.key, row.label) });
    lists.push({ key: list.key, title: list.title, description: list.description, options });
  }
  return lists;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  return NextResponse.json({ lists: await present() });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const { action, listKey, id, direction } = body || {};
  const label = cleanLabel(body?.label);
  if (!dropdownList(String(listKey || ""))) {
    return NextResponse.json({ error: "Lista não encontrada" }, { status: 400 });
  }

  const siblings = () => prisma.dropdownOption.findMany({
    where: { listKey },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const duplicate = async (exceptId?: string) => {
    const rows = await siblings();
    return rows.some((r: Any) => r.id !== exceptId && norm(r.label) === norm(label));
  };

  if (action === "create") {
    if (!label) return NextResponse.json({ error: "Informe o nome da opção." }, { status: 400 });
    if (await duplicate()) return NextResponse.json({ error: `Já existe uma opção chamada ${label} nesta lista.` }, { status: 409 });
    const rows = await siblings();
    await prisma.dropdownOption.create({
      data: { listKey, label, sortOrder: (rows.at(-1)?.sortOrder ?? 0) + 1 },
    });
  } else if (action === "rename") {
    const row = await prisma.dropdownOption.findUnique({ where: { id: String(id || "") } });
    if (!row || row.listKey !== listKey) return NextResponse.json({ error: "Opção não encontrada" }, { status: 404 });
    if (!label) return NextResponse.json({ error: "Informe o nome da opção." }, { status: 400 });
    if (await duplicate(row.id)) return NextResponse.json({ error: `Já existe uma opção chamada ${label} nesta lista.` }, { status: 409 });
    await prisma.$transaction(async (tx: Any) => {
      await tx.dropdownOption.update({ where: { id: row.id }, data: { label } });
      // Lançamentos guardam o rótulo: acompanham o novo nome.
      if (listKey === "expenseCategories" && row.label !== label) {
        await tx.expense.updateMany({ where: { category: row.label }, data: { category: label } });
      }
    });
  } else if (action === "toggle") {
    const row = await prisma.dropdownOption.findUnique({ where: { id: String(id || "") } });
    if (!row || row.listKey !== listKey) return NextResponse.json({ error: "Opção não encontrada" }, { status: 404 });
    if (row.active) {
      const activeCount = await prisma.dropdownOption.count({ where: { listKey, active: true } });
      if (activeCount <= 1) {
        return NextResponse.json({ error: "Esta é a única opção ativa da lista. Ative outra antes de desativar esta." }, { status: 409 });
      }
    }
    await prisma.dropdownOption.update({ where: { id: row.id }, data: { active: !row.active } });
  } else if (action === "delete") {
    const row = await prisma.dropdownOption.findUnique({ where: { id: String(id || "") } });
    if (!row || row.listKey !== listKey) return NextResponse.json({ error: "Opção não encontrada" }, { status: 404 });
    const usage = await usageCount(listKey, row.label);
    if (usage > 0) {
      return NextResponse.json({
        error: `${row.label} está em uso em ${usage} ${usage === 1 ? "lançamento" : "lançamentos"} e não pode ser excluída. Desative a opção para ela sair dos selects sem apagar nada.`,
      }, { status: 409 });
    }
    if (row.active) {
      const activeCount = await prisma.dropdownOption.count({ where: { listKey, active: true } });
      if (activeCount <= 1) {
        return NextResponse.json({ error: "Esta é a única opção ativa da lista. Ative outra antes de excluir esta." }, { status: 409 });
      }
    }
    await prisma.dropdownOption.delete({ where: { id: row.id } });
  } else if (action === "move") {
    const rows = await siblings();
    const index = rows.findIndex((r: Any) => r.id === id);
    const target = direction === "up" ? index - 1 : direction === "down" ? index + 1 : -1;
    if (index < 0 || target < 0 || target >= rows.length) {
      return NextResponse.json({ error: "Não dá para mover esta opção para aí." }, { status: 400 });
    }
    const reordered = [...rows];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    await prisma.$transaction(reordered.map((r: Any, i: number) =>
      prisma.dropdownOption.update({ where: { id: r.id }, data: { sortOrder: i + 1 } })));
  } else {
    return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
  }

  return NextResponse.json({ lists: await present() });
}
