import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

// Quem é administrador do MyFinzy: somente a conta com a marca
// isAdmin = true no banco. O reconhecimento por e-mail e o
// bootstrap por variáveis de ambiente foram aposentados no pacote
// final de segurança: nenhum e-mail, variável ou cadastro novo
// concede admin. A migração desse pacote gravou a marca na conta
// proprietária uma única vez, para ninguém ficar trancado fora.
export function isAdminUser(
  user: { isAdmin?: boolean | null } | null | undefined,
): boolean {
  return !!user?.isAdmin;
}

// Usuário logado SOMENTE se for admin; null caso contrário.
// Toda leitura/ação da área admin passa por aqui, no servidor.
export async function requireAdmin() {
  const id = await currentUserId();
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, isAdmin: true },
  });
  return isAdminUser(user) ? user : null;
}
