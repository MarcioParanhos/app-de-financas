import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isOwnerAdminEmail } from "@/lib/owner-admin";

// Liberação da conta proprietária + bootstrap opcional por ambiente,
// SEM senha no código e sem e-mail em texto puro (ver owner-admin.ts).
//
// Conta proprietária: ao abrir o app / tentar entrar, se já existir
// uma conta cujo e-mail corresponda ao hash guardado, ela é promovida
// a admin e Premium sem vencimento. A senha dela NUNCA é alterada e
// nenhuma configuração na Vercel é necessária para isso.
//
// Alternativa por variáveis de ambiente (servidor):
//   ADMIN_EMAIL            e-mail do administrador
//   ADMIN_INITIAL_PASSWORD senha inicial (só usada se a conta ainda
//                          não existir; mínimo 8 caracteres)
// Nesse caminho, se a conta não existir ela é criada como admin com a
// senha inicial (guardada só como hash bcrypt); se já existir, é
// apenas promovida a admin, sem alterar a senha atual. Depois do
// primeiro acesso, apague ADMIN_INITIAL_PASSWORD da Vercel
// (mantenha ADMIN_EMAIL).

const g = globalThis as unknown as {
  adminBootstrapDoneFor?: string;
  ownerAdminDone?: boolean;
  ownerAdminLastCheckAt?: number;
};

async function ensureOwnerAdmin(): Promise<void> {
  if (g.ownerAdminDone) return;
  // Se a conta ainda não existir, não varre a tabela a cada requisição.
  const nowMs = Date.now();
  if (g.ownerAdminLastCheckAt && nowMs - g.ownerAdminLastCheckAt < 60_000) return;
  g.ownerAdminLastCheckAt = nowMs;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      isAdmin: true,
      plan: true,
      premiumSince: true,
      premiumUntil: true,
    },
  });
  const owner = users.find(
    (user: { email: string }) => isOwnerAdminEmail(user.email),
  );
  if (!owner) return;

  if (!owner.isAdmin || owner.plan !== "premium" || owner.premiumUntil !== null) {
    const now = new Date();
    await prisma.user.update({
      where: { id: owner.id },
      data: {
        isAdmin: true,
        plan: "premium",
        premiumSince: owner.premiumSince ?? now,
        premiumUntil: null,
        premiumSource: "manual",
        premiumGrantedBy: "proprietário do app",
        premiumGrantedAt: now,
      },
    });
  }
  g.ownerAdminDone = true;
}

async function ensureEnvAdminBootstrap(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!email || !email.includes("@")) return;
  if (g.adminBootstrapDoneFor === email) return;
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, isAdmin: true },
  });
  if (existing) {
    if (!existing.isAdmin) {
      await prisma.user.update({ where: { id: existing.id }, data: { isAdmin: true } });
    }
  } else {
    const password = process.env.ADMIN_INITIAL_PASSWORD || "";
    if (password.length < 8) return; // sem senha inicial forte, não cria
    await prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 10),
        isAdmin: true,
        plan: "premium",
        premiumSince: new Date(),
        premiumUntil: null,
        premiumSource: "manual",
        premiumGrantedBy: "bootstrap (ADMIN_EMAIL)",
        premiumGrantedAt: new Date(),
      },
    }).catch(() => { /* corrida entre requisições: conta já criada */ });
  }
  g.adminBootstrapDoneFor = email;
}

export async function ensureAdminBootstrap(): Promise<void> {
  // Banco indisponível/migration pendente não quebra login nem status;
  // tenta de novo na próxima requisição. Um caminho falhar não impede
  // o outro de rodar.
  try {
    await ensureOwnerAdmin();
  } catch {
    g.ownerAdminLastCheckAt = undefined;
  }
  try {
    await ensureEnvAdminBootstrap();
  } catch {
    // idem: tenta de novo na próxima requisição
  }
}
