-- Botão Pix do Premium: a tentativa de pagamento guarda a forma
-- escolhida. RECURRENT é cartão ou boleto que renova sozinho.
-- PIX é pagamento único que libera o período, sem débito automático.
ALTER TABLE "BillingAttempt" ADD COLUMN "method" TEXT NOT NULL DEFAULT 'RECURRENT';
