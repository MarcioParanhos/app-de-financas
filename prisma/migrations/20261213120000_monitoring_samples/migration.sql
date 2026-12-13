-- Medições do monitoramento da Administração (histórico leve,
-- retenção de 14 dias feita pela própria rota).
CREATE TABLE "MonitoringSample" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dbMs" INTEGER NOT NULL,
    "totalMs" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "users" INTEGER NOT NULL,
    "spaces" INTEGER NOT NULL,
    "records" INTEGER NOT NULL,
    CONSTRAINT "MonitoringSample_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MonitoringSample_createdAt_idx" ON "MonitoringSample"("createdAt");
