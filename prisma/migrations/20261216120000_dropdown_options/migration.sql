-- Listas suspensas editáveis pela Administração.
CREATE TABLE "DropdownOption" (
    "id" TEXT NOT NULL,
    "listKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DropdownOption_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DropdownOption_listKey_label_key" ON "DropdownOption"("listKey", "label");
CREATE INDEX "DropdownOption_listKey_active_sortOrder_idx" ON "DropdownOption"("listKey", "active", "sortOrder");

-- Categorias de gastos que antes viviam fixas no código, na mesma ordem.
INSERT INTO "DropdownOption" ("id", "listKey", "label", "sortOrder", "active", "updatedAt") VALUES
    ('dropdown-expense-1', 'expenseCategories', 'Contas da casa', 1, true, CURRENT_TIMESTAMP),
    ('dropdown-expense-2', 'expenseCategories', 'Mercado', 2, true, CURRENT_TIMESTAMP),
    ('dropdown-expense-3', 'expenseCategories', 'Transporte', 3, true, CURRENT_TIMESTAMP),
    ('dropdown-expense-4', 'expenseCategories', 'Saúde', 4, true, CURRENT_TIMESTAMP),
    ('dropdown-expense-5', 'expenseCategories', 'Lazer', 5, true, CURRENT_TIMESTAMP),
    ('dropdown-expense-6', 'expenseCategories', 'Educação', 6, true, CURRENT_TIMESTAMP),
    ('dropdown-expense-7', 'expenseCategories', 'Assinaturas', 7, true, CURRENT_TIMESTAMP),
    ('dropdown-expense-8', 'expenseCategories', 'Outros', 8, true, CURRENT_TIMESTAMP)
ON CONFLICT ("listKey", "label") DO NOTHING;
