-- CreateEnum
CREATE TYPE "ContentTier" AS ENUM ('FREE', 'PREMIUM');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- CreateTable
CREATE TABLE "WordPack" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "shortTitle" TEXT,
    "description" TEXT,
    "icon" TEXT,
    "imageUrl" TEXT,
    "tier" "ContentTier" NOT NULL DEFAULT 'FREE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WordPack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Word" (
    "id" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "normalizedText" TEXT NOT NULL,
    "difficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM',
    "tier" "ContentTier" NOT NULL DEFAULT 'FREE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Word_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HintCategory" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "challengeType" TEXT NOT NULL,
    "icon" TEXT,
    "badge" TEXT,
    "accent" TEXT,
    "soft" TEXT,
    "imageKey" TEXT,
    "imageUrl" TEXT,
    "howToPlay" JSONB,
    "fixedPoints" INTEGER,
    "pointsMode" TEXT NOT NULL DEFAULT 'BOARD',
    "tier" "ContentTier" NOT NULL DEFAULT 'FREE',
    "comingSoon" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HintCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HintQuestion" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "challengeType" TEXT NOT NULL,
    "question" TEXT,
    "prompt" TEXT,
    "text" TEXT,
    "title" TEXT,
    "questionImageUrl" TEXT,
    "answer" TEXT NOT NULL,
    "answerImageUrl" TEXT,
    "hints" JSONB,
    "promptItems" JSONB,
    "qrItems" JSONB,
    "privateText" TEXT,
    "fixedPoints" INTEGER,
    "difficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM',
    "tier" "ContentTier" NOT NULL DEFAULT 'FREE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HintQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentPack" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "tier" "ContentTier" NOT NULL DEFAULT 'PREMIUM',
    "priceKey" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentPack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "displayName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Entitlement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contentPackId" TEXT,
    "type" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Entitlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "platform" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "transactionId" TEXT,
    "status" TEXT NOT NULL,
    "rawPayload" JSONB,
    "purchasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "lobbyCode" TEXT,
    "gameType" TEXT NOT NULL,
    "gameName" TEXT,
    "winner" TEXT,
    "redScore" INTEGER,
    "blueScore" INTEGER,
    "durationSec" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WordPack_slug_key" ON "WordPack"("slug");

-- CreateIndex
CREATE INDEX "WordPack_isActive_tier_sortOrder_idx" ON "WordPack"("isActive", "tier", "sortOrder");

-- CreateIndex
CREATE INDEX "Word_packId_isActive_tier_idx" ON "Word"("packId", "isActive", "tier");

-- CreateIndex
CREATE UNIQUE INDEX "Word_packId_normalizedText_key" ON "Word"("packId", "normalizedText");

-- CreateIndex
CREATE UNIQUE INDEX "HintCategory_slug_key" ON "HintCategory"("slug");

-- CreateIndex
CREATE INDEX "HintCategory_isActive_tier_comingSoon_sortOrder_idx" ON "HintCategory"("isActive", "tier", "comingSoon", "sortOrder");

-- CreateIndex
CREATE INDEX "HintQuestion_categoryId_isActive_tier_idx" ON "HintQuestion"("categoryId", "isActive", "tier");

-- CreateIndex
CREATE INDEX "HintQuestion_challengeType_isActive_tier_idx" ON "HintQuestion"("challengeType", "isActive", "tier");

-- CreateIndex
CREATE UNIQUE INDEX "ContentPack_slug_key" ON "ContentPack"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Entitlement_userId_isActive_expiresAt_idx" ON "Entitlement"("userId", "isActive", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_transactionId_key" ON "Purchase"("transactionId");

-- CreateIndex
CREATE INDEX "Purchase_platform_productId_status_idx" ON "Purchase"("platform", "productId", "status");

-- CreateIndex
CREATE INDEX "GameResult_gameType_createdAt_idx" ON "GameResult"("gameType", "createdAt");

-- AddForeignKey
ALTER TABLE "Word" ADD CONSTRAINT "Word_packId_fkey" FOREIGN KEY ("packId") REFERENCES "WordPack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HintQuestion" ADD CONSTRAINT "HintQuestion_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "HintCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_contentPackId_fkey" FOREIGN KEY ("contentPackId") REFERENCES "ContentPack"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameResult" ADD CONSTRAINT "GameResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
