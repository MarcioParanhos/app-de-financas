-- Integração com o app de mercado: código criptografado + origem do gasto
ALTER TABLE "Expense" ADD COLUMN "source" TEXT;
CREATE UNIQUE INDEX "Expense_userId_source_month_key" ON "Expense"("userId", "source", "month");
CREATE TABLE "MarketIntegration" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenEncrypted" TEXT NOT NULL,
    "listName" TEXT NOT NULL DEFAULT '',
    "lastTotal" DOUBLE PRECISION,
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MarketIntegration_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MarketIntegration_userId_key" ON "MarketIntegration"("userId");
ALTER TABLE "MarketIntegration" ADD CONSTRAINT "MarketIntegration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Card da integração é opcional/dispensável por conta
ALTER TABLE "User" ADD COLUMN "marketCardDismissed" BOOLEAN NOT NULL DEFAULT false;
