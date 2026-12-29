import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import { errorResponse, userError } from "@/lib/errors";
import { requireOwnedSpaceSlot } from "@/lib/plan-server";
import { parseMoneyInput } from "@/lib/money-input";
import {
  checkLimit,
  clearLimit,
  clientIp,
  hitLimit,
  rateLimitHeaders,
  rateLimitMessage,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Espaços compartilhados (casal, família, amigos).
// Área separada das finanças pessoais: nada aqui lê ou grava contas,
// cartões, receitas ou o Balanço. Toda ação confere se o usuário é
// membro do espaço antes de ler ou alterar qualquer dado dele.

// Limites básicos de entrada: valores numa faixa sã e textos com
// tamanho máximo (a interface já envia valores bem menores).
const num = (v: any) => { const n = parseMoneyInput(v); return n === null ? 0 : Math.min(999_999_999, Math.max(0, n)); };
const str = (v: any, max = 120) => String(v ?? "").trim().slice(0, max);
const STATUSES = ["pesquisando", "decidido", "pago"];
const status = (v: any) => (STATUSES.includes(str(v)) ? str(v) : "pesquisando");
// Data "YYYY-MM-DD" do formulário -> Date (meio-dia UTC p/ não virar o dia).
const dateOrNull = (v: any) => {
  const m = str(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
  return Number.isNaN(d.getTime()) ? null : d;
};

// Valor que vale para o item: orçamento escolhido, senão o pretendido.
const itemValue = (item: any) => {
  const chosen = item.quotes?.find((q: any) => q.chosen);
  return chosen ? chosen.amount : item.targetAmount;
};
// Pagamento parcial: ao quitar vira "pago"; se deixar de quitar
// (pagamento excluído / orçamento maior), volta ao status anterior.
async function syncItemPaid(itemId: string) {
  const item = await prisma.spaceItem.findUnique({
    where: { id: itemId },
    include: { quotes: true, payments: true },
  });
  if (!item) return;
  const paid = item.payments.reduce((sum: number, p: any) => sum + p.amount, 0);
  const value = itemValue(item);
  const settled = value > 0 && paid >= value - 0.005;
  if (settled && item.status !== "pago") {
    await prisma.spaceItem.update({ where: { id: itemId }, data: { status: "pago" } });
  } else if (!settled && item.status === "pago" && item.payments.length > 0) {
    await prisma.spaceItem.update({
      where: { id: itemId },
      data: { status: item.quotes.some((q: any) => q.chosen) ? "decidido" : "pesquisando" },
    });
  }
}

function newInviteCode() {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const pick = (pool: string, n: number) =>
    Array.from(crypto.randomBytes(n), (b) => pool[b % pool.length]).join("");
  return `${pick(letters, 4)}-${pick("23456789", 4)}`;
}

const spaceInclude = {
  members: {
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { joinedAt: "asc" as const },
  },
  items: {
    include: {
      quotes: { orderBy: { amount: "asc" as const } },
      payments: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" as const },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
  tasks: {
    include: { assignee: { select: { id: true, name: true, email: true } } },
    orderBy: [{ done: "asc" as const }, { createdAt: "asc" as const }],
  },
  contributions: {
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" as const },
  },
};

// Só devolve o espaço se o usuário for membro dele. O código de convite
// só vai para o dono (é ele quem convida / revoga).
async function memberSpace(userId: string, spaceId: string) {
  const space = await prisma.sharedSpace.findFirst({
    where: { id: spaceId, members: { some: { userId } } },
    include: spaceInclude,
  });
  if (!space) throw userError("Espaço não encontrado");
  return space;
}

function serialize(space: any, userId: string) {
  const isOwner = space.ownerId === userId;
  return {
    id: space.id,
    name: space.name,
    ownerId: space.ownerId,
    isOwner,
    inviteCode: isOwner ? space.inviteCode : null,
    targetDate: space.targetDate,
    createdAt: space.createdAt,
    members: space.members.map((m: any) => ({
      id: m.id,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      isOwner: m.userId === space.ownerId,
      isMe: m.userId === userId,
    })),
    items: space.items.map((i: any) => ({
      ...i,
      payments: i.payments.map((p: any) => ({
        id: p.id,
        userId: p.userId,
        name: p.user.name,
        email: p.user.email,
        isMe: p.userId === userId,
        amount: p.amount,
        note: p.note,
        createdAt: p.createdAt,
      })),
    })),
    tasks: space.tasks.map((t: any) => ({
      id: t.id,
      title: t.title,
      assigneeId: t.assigneeId,
      assigneeName: t.assignee?.name || null,
      assigneeEmail: t.assignee?.email || null,
      assigneeIsMe: t.assigneeId === userId,
      dueDate: t.dueDate,
      done: t.done,
      createdAt: t.createdAt,
    })),
    contributions: space.contributions.map((c: any) => ({
      id: c.id,
      userId: c.userId,
      name: c.user.name,
      email: c.user.email,
      isMe: c.userId === userId,
      amount: c.amount,
      note: c.note,
      createdAt: c.createdAt,
    })),
  };
}

async function listSpaces(userId: string) {
  const spaces = await prisma.sharedSpace.findMany({
    where: { members: { some: { userId } } },
    include: spaceInclude,
    orderBy: { createdAt: "asc" },
  });
  return spaces.map((s: any) => serialize(s, userId));
}

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  return NextResponse.json({ spaces: await listSpaces(userId) });
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { action, data = {} } = await req.json().catch(() => ({}));
  try {
    switch (action) {
      case "createSpace": {
        const name = str(data.name);
        if (!name) throw userError("Dê um nome ao espaço");
        // Free cria 1 espaço; Premium, ilimitados. Entrar por
        // convite (joinSpace) nunca é cobrado.
        await requireOwnedSpaceSlot(userId);
        await prisma.sharedSpace.create({
          data: {
            name,
            ownerId: userId,
            inviteCode: newInviteCode(),
            targetDate: dateOrNull(data.targetDate),
            members: { create: { userId } },
          },
        });
        break;
      }
      case "joinSpace": {
        const code = str(data.code, 32).toUpperCase();
        if (!code) throw userError("Informe o código de convite");
        // Limite de tentativas erradas do código (força bruta do
        // convite), por usuário e por IP. Entrar certo limpa o do usuário.
        const userKey = `join-space:${userId}`;
        const ipKey = `join-space-ip:${clientIp(req)}`;
        const retryAfter = Math.max(checkLimit(userKey, 10), checkLimit(ipKey, 20));
        if (retryAfter > 0) {
          return NextResponse.json(
            { error: rateLimitMessage(retryAfter) },
            { status: 429, headers: rateLimitHeaders(retryAfter) }
          );
        }
        const space = await prisma.sharedSpace.findUnique({ where: { inviteCode: code } });
        if (!space) {
          hitLimit(userKey, 15 * 60 * 1000);
          hitLimit(ipKey, 15 * 60 * 1000);
          throw userError("Código não encontrado. Confira e tente de novo.");
        }
        clearLimit(userKey);
        await prisma.spaceMember.upsert({
          where: { spaceId_userId: { spaceId: space.id, userId } },
          create: { spaceId: space.id, userId },
          update: {},
        });
        break;
      }
      case "renameSpace": {
        const space = await memberSpace(userId, str(data.spaceId));
        if (space.ownerId !== userId) throw userError("Só o dono pode renomear o espaço");
        const name = str(data.name);
        if (!name) throw userError("Dê um nome ao espaço");
        await prisma.sharedSpace.update({ where: { id: space.id }, data: { name } });
        break;
      }
      case "regenerateCode": {
        const space = await memberSpace(userId, str(data.spaceId));
        if (space.ownerId !== userId) throw userError("Só o dono pode gerar um novo código");
        await prisma.sharedSpace.update({ where: { id: space.id }, data: { inviteCode: newInviteCode() } });
        break;
      }
      case "revokeCode": {
        const space = await memberSpace(userId, str(data.spaceId));
        if (space.ownerId !== userId) throw userError("Só o dono pode revogar o código");
        await prisma.sharedSpace.update({ where: { id: space.id }, data: { inviteCode: null } });
        break;
      }
      case "removeMember": {
        const space = await memberSpace(userId, str(data.spaceId));
        if (space.ownerId !== userId) throw userError("Só o dono pode remover participantes");
        if (str(data.userId) === space.ownerId) throw userError("O dono não pode ser removido");
        await prisma.spaceMember.deleteMany({ where: { spaceId: space.id, userId: str(data.userId) } });
        await prisma.spaceTask.updateMany({
          where: { spaceId: space.id, assigneeId: str(data.userId) },
          data: { assigneeId: null },
        });
        break;
      }
      case "leaveSpace": {
        const space = await memberSpace(userId, str(data.spaceId));
        if (space.ownerId === userId) throw userError("Você é o dono: exclua o espaço ou remova os participantes");
        await prisma.spaceMember.deleteMany({ where: { spaceId: space.id, userId } });
        await prisma.spaceTask.updateMany({
          where: { spaceId: space.id, assigneeId: userId },
          data: { assigneeId: null },
        });
        break;
      }
      case "deleteSpace": {
        const space = await memberSpace(userId, str(data.spaceId));
        if (space.ownerId !== userId) throw userError("Só o dono pode excluir o espaço");
        await prisma.sharedSpace.delete({ where: { id: space.id } });
        break;
      }
      case "createItem": {
        const space = await memberSpace(userId, str(data.spaceId));
        const name = str(data.name);
        if (!name) throw userError("Dê um nome ao item");
        await prisma.spaceItem.create({
          data: { spaceId: space.id, name, targetAmount: num(data.targetAmount), status: status(data.status) },
        });
        break;
      }
      case "updateItem": {
        const item = await prisma.spaceItem.findFirst({
          where: { id: str(data.id), space: { members: { some: { userId } } } },
        });
        if (!item) throw userError("Item não encontrado");
        const name = str(data.name);
        if (!name) throw userError("Dê um nome ao item");
        await prisma.spaceItem.update({
          where: { id: item.id },
          data: { name, targetAmount: num(data.targetAmount), status: status(data.status) },
        });
        await syncItemPaid(item.id);
        break;
      }
      case "deleteItem": {
        const item = await prisma.spaceItem.findFirst({
          where: { id: str(data.id), space: { members: { some: { userId } } } },
        });
        if (!item) throw userError("Item não encontrado");
        await prisma.spaceItem.delete({ where: { id: item.id } });
        break;
      }
      case "createQuote": {
        const item = await prisma.spaceItem.findFirst({
          where: { id: str(data.itemId), space: { members: { some: { userId } } } },
        });
        if (!item) throw userError("Item não encontrado");
        const supplier = str(data.supplier);
        if (!supplier) throw userError("Informe o fornecedor");
        if (!num(data.amount)) throw userError("Informe o valor do orçamento");
        await prisma.spaceQuote.create({
          data: { itemId: item.id, supplier, amount: num(data.amount) },
        });
        break;
      }
      case "chooseQuote": {
        const quote = await prisma.spaceQuote.findFirst({
          where: { id: str(data.id), item: { space: { members: { some: { userId } } } } },
        });
        if (!quote) throw userError("Orçamento não encontrado");
        // Um escolhido por item; tocar de novo no escolhido desmarca.
        await prisma.$transaction([
          prisma.spaceQuote.updateMany({ where: { itemId: quote.itemId }, data: { chosen: false } }),
          ...(quote.chosen
            ? []
            : [prisma.spaceQuote.update({ where: { id: quote.id }, data: { chosen: true } })]),
        ]);
        await syncItemPaid(quote.itemId);
        break;
      }
      case "deleteQuote": {
        const quote = await prisma.spaceQuote.findFirst({
          where: { id: str(data.id), item: { space: { members: { some: { userId } } } } },
        });
        if (!quote) throw userError("Orçamento não encontrado");
        await prisma.spaceQuote.delete({ where: { id: quote.id } });
        break;
      }
      case "createContribution": {
        const space = await memberSpace(userId, str(data.spaceId));
        if (!num(data.amount)) throw userError("Informe quanto você guardou");
        await prisma.spaceContribution.create({
          data: { spaceId: space.id, userId, amount: num(data.amount), note: str(data.note, 500) },
        });
        break;
      }
      case "deleteContribution": {
        const contribution = await prisma.spaceContribution.findFirst({
          where: { id: str(data.id), space: { members: { some: { userId } } } },
          include: { space: { select: { ownerId: true } } },
        });
        if (!contribution) throw userError("Aporte não encontrado");
        if (contribution.userId !== userId && contribution.space.ownerId !== userId) {
          throw userError("Só quem guardou (ou o dono) pode excluir este aporte");
        }
        await prisma.spaceContribution.delete({ where: { id: contribution.id } });
        break;
      }
      case "setTargetDate": {
        const space = await memberSpace(userId, str(data.spaceId));
        await prisma.sharedSpace.update({
          where: { id: space.id },
          data: { targetDate: dateOrNull(data.targetDate) },
        });
        break;
      }
      case "createTask":
      case "updateTask": {
        const space = await memberSpace(userId, str(data.spaceId));
        const title = str(data.title, 160);
        if (!title) throw userError("Dê um nome à tarefa");
        const assigneeId = str(data.assigneeId) || null;
        if (assigneeId && !space.members.some((m: any) => m.userId === assigneeId)) {
          throw userError("O responsável precisa participar do espaço");
        }
        const taskData = { title, assigneeId, dueDate: dateOrNull(data.dueDate) };
        if (action === "createTask") {
          await prisma.spaceTask.create({ data: { spaceId: space.id, ...taskData } });
        } else {
          const task = await prisma.spaceTask.findFirst({
            where: { id: str(data.id), spaceId: space.id },
          });
          if (!task) throw userError("Tarefa não encontrada");
          await prisma.spaceTask.update({ where: { id: task.id }, data: taskData });
        }
        break;
      }
      case "toggleTask": {
        const task = await prisma.spaceTask.findFirst({
          where: { id: str(data.id), space: { members: { some: { userId } } } },
        });
        if (!task) throw userError("Tarefa não encontrada");
        await prisma.spaceTask.update({ where: { id: task.id }, data: { done: !task.done } });
        break;
      }
      case "deleteTask": {
        const task = await prisma.spaceTask.findFirst({
          where: { id: str(data.id), space: { members: { some: { userId } } } },
        });
        if (!task) throw userError("Tarefa não encontrada");
        await prisma.spaceTask.delete({ where: { id: task.id } });
        break;
      }
      case "createItemPayment": {
        const item = await prisma.spaceItem.findFirst({
          where: { id: str(data.itemId), space: { members: { some: { userId } } } },
        });
        if (!item) throw userError("Item não encontrado");
        if (!num(data.amount)) throw userError("Informe o valor pago");
        await prisma.spaceItemPayment.create({
          data: { itemId: item.id, userId, amount: num(data.amount), note: str(data.note, 500) },
        });
        await syncItemPaid(item.id);
        break;
      }
      case "deleteItemPayment": {
        const payment = await prisma.spaceItemPayment.findFirst({
          where: { id: str(data.id), item: { space: { members: { some: { userId } } } } },
          include: { item: { include: { space: { select: { ownerId: true } } } } },
        });
        if (!payment) throw userError("Pagamento não encontrado");
        if (payment.userId !== userId && payment.item.space.ownerId !== userId) {
          throw userError("Só quem pagou (ou o dono) pode excluir este pagamento");
        }
        await prisma.spaceItemPayment.delete({ where: { id: payment.id } });
        await syncItemPaid(payment.itemId);
        break;
      }
      default:
        return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
    }
    return NextResponse.json({ spaces: await listSpaces(userId) });
  } catch (e: any) {
    return errorResponse(e);
  }
}
