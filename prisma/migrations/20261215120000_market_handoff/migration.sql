-- Passagem curta de uso único para abrir o app de mercado já
-- logado a partir do MyFinzy. Só o hash SHA-256 do token é
-- guardado, com validade de minutos.
CREATE TABLE "MarketHandoffToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MarketHandoffToken_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MarketHandoffToken_tokenHash_key" ON "MarketHandoffToken"("tokenHash");
CREATE INDEX "MarketHandoffToken_userId_createdAt_idx" ON "MarketHandoffToken"("userId", "createdAt");
ALTER TABLE "MarketHandoffToken" ADD CONSTRAINT "MarketHandoffToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
