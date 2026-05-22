-- CreateTable
CREATE TABLE "PremiumWallet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "premiumGameCredits" INTEGER NOT NULL DEFAULT 0,
    "totalPurchasedCredits" INTEGER NOT NULL DEFAULT 0,
    "totalConsumedCredits" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PremiumWallet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PremiumWallet_userId_key" ON "PremiumWallet"("userId");

-- CreateIndex
CREATE INDEX "PremiumWallet_premiumGameCredits_idx" ON "PremiumWallet"("premiumGameCredits");

-- AddForeignKey
ALTER TABLE "PremiumWallet" ADD CONSTRAINT "PremiumWallet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
