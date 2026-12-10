import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

// Quem é administrador do MyFinzy:
//  1. e-mail listado na variável de ambiente ADMIN_EMAILS
//     (separados por vírgula, ex.: ADMIN_EMAILS=voce@email.com), ou
//  2. flag isAdmin = true no banco (para o futuro, sem mexer em env).
// Nenhum e-mail de admin fica escrito no código.
export function adminEmails(): string[] {
  const list = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);
  const single = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (single && !list.includes(single)) list.push(single);
  return list;
}

export function isAdminUser(user: { email?: string | null; isAdmin?: boolean | null } | null | undefined): boolean {
  if (!user) return false;
  if (user.isAdmin) return true;
  return !!user.email && adminEmails().includes(user.email.toLowerCase());
}

// Usuário logado SOMENTE se for admin; null caso contrário.
// Toda leitura/ação da área admin passa por aqui, no servidor.
export async function requireAdmin() {
  const id = currentUserId();
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, isAdmin: true },
  });
  return isAdminUser(user) ? user : null;
}
