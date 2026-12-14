-- Pacote final de segurança: confirmação de e-mail e admin só pela
-- marca isAdmin no banco.

-- Confirmação de e-mail na conta e troca aguardando confirmação.
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "pendingEmail" TEXT;

-- Contas que já existiam antes deste recurso entram como
-- confirmadas: ninguém é trancado de surpresa por uma regra nova.
-- Só contas criadas a partir daqui nascem sem confirmação.
UPDATE "User" SET "emailVerifiedAt" = "createdAt" WHERE "emailVerifiedAt" IS NULL;

-- Tokens de confirmação (só o hash é guardado).
CREATE TABLE "EmailVerificationToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailVerificationToken_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EmailVerificationToken_tokenHash_key" ON "EmailVerificationToken"("tokenHash");
CREATE INDEX "EmailVerificationToken_userId_createdAt_idx" ON "EmailVerificationToken"("userId", "createdAt");
ALTER TABLE "EmailVerificationToken" ADD CONSTRAINT "EmailVerificationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Garantia de transição do admin: o reconhecimento da conta
-- proprietária por e-mail está sendo aposentado no código, valendo
-- só isAdmin. O bootstrap antigo já gravava isAdmin = true nessa
-- conta ao abrir o app ou entrar, mas esta migração grava a marca
-- de novo, uma única vez, casando o hash SHA-256 do e-mail
-- normalizado que o código antigo usava. Depois dela, nenhum
-- caminho por e-mail concede admin: quem tem a marca mantém,
-- quem não tem não ganha.
UPDATE "User"
SET "isAdmin" = true
WHERE encode(sha256(convert_to(lower(trim("email")), 'UTF8')), 'hex')
      = 'c2104bef4712325b23fb9e6592f9831026f4c25046ce9c744f9341e46d5ec1db';
