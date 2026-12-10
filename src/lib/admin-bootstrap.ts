import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

// Bootstrap seguro do administrador padrão — SEM senha no código.
//
// Configure no servidor (Vercel → Settings → Environment Variables):
//   ADMIN_EMAIL            e-mail do administrador
//   ADMIN_INITIAL_PASSWORD senha inicial (só usada se a conta ainda
//                          não existir; mínimo 8 caracteres)
//
// Na primeira execução (abrir o app / tentar entrar):
//  - se a conta do ADMIN_EMAIL não existir, ela é criada como admin
//    com a senha inicial (guardada só como hash bcrypt);
//  - se já existir, ela é apenas promovida a admin — a senha atual
//    NUNCA é alterada por este bootstrap.
// Depois do primeiro acesso, apague ADMIN_INITIAL_PASSWORD da Vercel
// (mantenha ADMIN_EMAIL). Troque a senha em Configurações se quiser.

const g = globalThis as unknown as { adminBootstrapDoneFor?: string };

export async function ensureAdminBootstrap(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!email || !email.includes("@")) return;
  if (g.adminBootstrapDoneFor === email) return;
  try {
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
  } catch {
    // Banco indisponível/migration pendente: não quebra login nem status;
    // tenta de novo na próxima requisição.
  }
}
