-- Assinatura Premium pelo Asaas: identificadores no usuário,
-- tentativas de checkout, cobranças processadas e eventos de
-- webhook para idempotência. Nenhum CPF ou dado de cartão.
ALTER TABLE "User" ADD COLUMN "asaasCustomerId" TEXT;
ALTER TABLE "User" ADD COLUMN "asaasSubscriptionId" TEXT;
ALTER TABLE "User" ADD COLUMN "asaasSubscriptionCycle" TEXT;
ALTER TABLE "User" ADD COLUMN "asaasSubscriptionStatus" TEXT;

CREATE UNIQUE INDEX "User_asaasCustomerId_key" ON "User"("asaasCustomerId");
CREATE UNIQUE INDEX "User_asaasSubscriptionId_key" ON "User"("asaasSubscriptionId");

CREATE TABLE "BillingAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paymentLinkId" TEXT NOT NULL,
    "checkoutUrl" TEXT NOT NULL,
    "cycle" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "invoiceUrl" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BillingAttempt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BillingPayment" (
    "paymentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "cycle" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "refundedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BillingPayment_pkey" PRIMARY KEY ("paymentId")
);

CREATE TABLE "AsaasWebhookEvent" (
    "id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AsaasWebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BillingAttempt_paymentLinkId_key" ON "BillingAttempt"("paymentLinkId");
CREATE INDEX "BillingAttempt_userId_status_createdAt_idx" ON "BillingAttempt"("userId", "status", "createdAt");
CREATE INDEX "BillingPayment_userId_createdAt_idx" ON "BillingPayment"("userId", "createdAt");

ALTER TABLE "BillingAttempt" ADD CONSTRAINT "BillingAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BillingPayment" ADD CONSTRAINT "BillingPayment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
