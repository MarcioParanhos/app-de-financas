-- Registro das somas feitas pelo botão Adicionar valor em gastos variáveis.
CREATE TABLE "ExpenseAddition" (
    "id" TEXT NOT NULL,
    "expenseId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExpenseAddition_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ExpenseAddition_expenseId_createdAt_idx" ON "ExpenseAddition"("expenseId", "createdAt");
ALTER TABLE "ExpenseAddition" ADD CONSTRAINT "ExpenseAddition_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense"("id") ON DELETE CASCADE ON UPDATE CASCADE;
