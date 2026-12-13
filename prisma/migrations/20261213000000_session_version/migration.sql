-- Revogação de sessão: versão da sessão do usuário, conferida a cada
-- requisição contra o valor guardado no cookie assinado. Trocar ou
-- redefinir a senha (ou trocar o e-mail) incrementa a versão e os
-- cookies antigos deixam de valer.
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
