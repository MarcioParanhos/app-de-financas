-- Aceite dos Termos de Uso e da Política de Privacidade no cadastro (LGPD).
ALTER TABLE "User" ADD COLUMN "termsAcceptedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "termsVersion" TEXT;
