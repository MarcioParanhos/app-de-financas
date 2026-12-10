-- Espaços compartilhados (casal, família, amigos): área separada das
-- finanças pessoais, sem interferir no Balanço.
CREATE TABLE "SharedSpace" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "inviteCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SharedSpace_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SharedSpace_inviteCode_key" ON "SharedSpace"("inviteCode");
ALTER TABLE "SharedSpace" ADD CONSTRAINT "SharedSpace_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SpaceMember" (
    "id" TEXT NOT NULL,
    "spaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpaceMember_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SpaceMember_spaceId_userId_key" ON "SpaceMember"("spaceId", "userId");
CREATE INDEX "SpaceMember_userId_idx" ON "SpaceMember"("userId");
ALTER TABLE "SpaceMember" ADD CONSTRAINT "SpaceMember_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES "SharedSpace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SpaceMember" ADD CONSTRAINT "SpaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SpaceItem" (
    "id" TEXT NOT NULL,
    "spaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'pesquisando',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpaceItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SpaceItem_spaceId_idx" ON "SpaceItem"("spaceId");
ALTER TABLE "SpaceItem" ADD CONSTRAINT "SpaceItem_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES "SharedSpace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SpaceQuote" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "supplier" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "chosen" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpaceQuote_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SpaceQuote_itemId_idx" ON "SpaceQuote"("itemId");
ALTER TABLE "SpaceQuote" ADD CONSTRAINT "SpaceQuote_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "SpaceItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SpaceContribution" (
    "id" TEXT NOT NULL,
    "spaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpaceContribution_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SpaceContribution_spaceId_createdAt_idx" ON "SpaceContribution"("spaceId", "createdAt");
ALTER TABLE "SpaceContribution" ADD CONSTRAINT "SpaceContribution_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES "SharedSpace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SpaceContribution" ADD CONSTRAINT "SpaceContribution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Data alvo, tarefas com responsável/prazo e pagamentos parciais por item
-- (dobrado nesta migration: espaços ainda não foram publicados).
ALTER TABLE "SharedSpace" ADD COLUMN "targetDate" TIMESTAMP(3);

CREATE TABLE "SpaceItemPayment" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpaceItemPayment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SpaceItemPayment_itemId_createdAt_idx" ON "SpaceItemPayment"("itemId", "createdAt");
ALTER TABLE "SpaceItemPayment" ADD CONSTRAINT "SpaceItemPayment_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "SpaceItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SpaceItemPayment" ADD CONSTRAINT "SpaceItemPayment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SpaceTask" (
    "id" TEXT NOT NULL,
    "spaceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "assigneeId" TEXT,
    "dueDate" TIMESTAMP(3),
    "done" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpaceTask_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SpaceTask_spaceId_done_createdAt_idx" ON "SpaceTask"("spaceId", "done", "createdAt");
ALTER TABLE "SpaceTask" ADD CONSTRAINT "SpaceTask_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES "SharedSpace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SpaceTask" ADD CONSTRAINT "SpaceTask_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
