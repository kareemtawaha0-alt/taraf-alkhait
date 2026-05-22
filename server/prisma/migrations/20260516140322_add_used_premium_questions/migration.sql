-- CreateTable
CREATE TABLE "UsedPremiumQuestion" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "gameId" TEXT,
    "lobbyCode" TEXT,
    "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsedPremiumQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UsedPremiumQuestion_userId_categoryId_usedAt_idx" ON "UsedPremiumQuestion"("userId", "categoryId", "usedAt");

-- CreateIndex
CREATE INDEX "UsedPremiumQuestion_questionId_idx" ON "UsedPremiumQuestion"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "UsedPremiumQuestion_userId_questionId_key" ON "UsedPremiumQuestion"("userId", "questionId");
