-- Administração e plano (Free/Premium): base para a monetização futura.
-- premiumUntil NULL com plan = 'premium' significa sem vencimento.
-- premiumSource: 'manual' | 'payment' | 'trial'.
ALTER TABLE "User" ADD COLUMN "isAdmin" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'free';
ALTER TABLE "User" ADD COLUMN "premiumSince" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "premiumUntil" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "premiumSource" TEXT;
ALTER TABLE "User" ADD COLUMN "premiumGrantedBy" TEXT;
ALTER TABLE "User" ADD COLUMN "premiumGrantedAt" TIMESTAMP(3);
