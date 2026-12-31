-- Gastos por emoção: marcação opcional de como a compra aconteceu
-- no gasto variável e na compra parcelada. Valores fechados
-- validados no servidor: "necessidade", "impulso", "ansioso",
-- "recompensa" ou "planejada". Null = a pessoa não marcou.
-- Coluna nova e anulável: nenhum lançamento existente muda, nada
-- precisa de preenchimento retroativo e voltar atrás é só remover
-- a coluna. A marcação não entra na nota da Saúde financeira.
ALTER TABLE "Expense" ADD COLUMN "emotion" TEXT;
ALTER TABLE "Installment" ADD COLUMN "emotion" TEXT;
