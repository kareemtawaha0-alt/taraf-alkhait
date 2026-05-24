const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const { prisma } = require('../db/prisma');

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  '';

const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  '';


const PREMIUM_TEST_PACKAGES = {
  premium_1: {
    productId: 'premium_1',
    credits: 1,
    title: 'لعبة Premium واحدة',
    priceLabel: '2 دينار'
  },
  premium_3: {
    productId: 'premium_3',
    credits: 3,
    title: '3 ألعاب Premium',
    priceLabel: '6 دنانير'
  },
  premium_10: {
    productId: 'premium_10',
    credits: 10,
    title: '10 ألعاب Premium',
    priceLabel: '20 دينار'
  }
};

function getPremiumTestPackage(productId) {
  const clean = String(productId || '').trim();
  return PREMIUM_TEST_PACKAGES[clean] || null;
}

function makeTestTransactionId(userId, productId) {
  return `test_${String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '')}_${String(productId || 'pack')}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}


const supabase =
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      })
    : null;

function createPublicError(message) {
  const error = new Error(message);
  error.publicMessage = message;
  return error;
}

function normalizeText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeWordKey(value) {
  return normalizeText(value).toLowerCase();
}

function makeUsedWordId() {
  return `used_word_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
}

async function ensureUsedPremiumWordTable(db = prisma) {
  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "UsedPremiumWord" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "packId" TEXT NOT NULL,
      "normalizedText" TEXT NOT NULL,
      "text" TEXT NOT NULL,
      "gameId" TEXT,
      "lobbyCode" TEXT,
      "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "UsedPremiumWord_userId_packId_normalizedText_key"
    ON "UsedPremiumWord" ("userId", "packId", "normalizedText")
  `);

  await db.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "UsedPremiumWord_userId_packId_usedAt_idx"
    ON "UsedPremiumWord" ("userId", "packId", "usedAt")
  `);

  await db.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "UsedPremiumWord_packId_normalizedText_idx"
    ON "UsedPremiumWord" ("packId", "normalizedText")
  `);
}

function getDisplayName(authUser) {
  return (
    authUser?.user_metadata?.displayName ||
    authUser?.user_metadata?.fullName ||
    authUser?.user_metadata?.name ||
    authUser?.email?.split('@')?.[0] ||
    ''
  );
}

async function getAuthUserFromToken(token) {
  if (!supabase) {
    throw createPublicError('إعدادات Supabase غير موجودة في server/.env');
  }

  const cleanToken = String(token || '').trim();

  if (!cleanToken) {
    throw createPublicError('سجل دخول لاستخدام Premium.');
  }

  const { data, error } = await supabase.auth.getUser(cleanToken);

  if (error || !data?.user) {
    throw createPublicError('جلسة تسجيل الدخول غير صالحة. سجل دخول مرة ثانية.');
  }

  return data.user;
}

async function ensureUserAndWallet(authUser) {
  const userId = String(authUser.id);
  const email = authUser.email ? String(authUser.email).toLowerCase() : null;
  const displayName = getDisplayName(authUser);

  const user = await prisma.user.upsert({
    where: { id: userId },
    update: {
      email,
      displayName
    },
    create: {
      id: userId,
      email,
      displayName
    }
  });

  const wallet = await prisma.premiumWallet.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      premiumGameCredits: 0,
      totalPurchasedCredits: 0,
      totalConsumedCredits: 0
    }
  });

  return { user, wallet };
}

async function getPremiumWalletFromToken(token) {
  const authUser = await getAuthUserFromToken(token);
  return ensureUserAndWallet(authUser);
}

async function consumePremiumGameCredit(token) {
  const authUser = await getAuthUserFromToken(token);
  const userId = String(authUser.id);
  const email = authUser.email ? String(authUser.email).toLowerCase() : null;
  const displayName = getDisplayName(authUser);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { id: userId },
      update: {
        email,
        displayName
      },
      create: {
        id: userId,
        email,
        displayName
      }
    });

    const wallet = await tx.premiumWallet.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        premiumGameCredits: 0,
        totalPurchasedCredits: 0,
        totalConsumedCredits: 0
      }
    });

    if (wallet.premiumGameCredits <= 0) {
      throw createPublicError('رصيد Premium صفر. اشحن ألعاب Premium أولاً.');
    }

    const updatedWallet = await tx.premiumWallet.update({
      where: { userId },
      data: {
        premiumGameCredits: { decrement: 1 },
        totalConsumedCredits: { increment: 1 }
      }
    });

    return {
      user,
      wallet: updatedWallet
    };
  });
}

async function getUsedPremiumQuestionIds(userId) {
  const cleanUserId = String(userId || '').trim();

  if (!cleanUserId) {
    return [];
  }

  const rows = await prisma.usedPremiumQuestion.findMany({
    where: { userId: cleanUserId },
    select: { questionId: true }
  });

  return rows
    .map((row) => row.questionId)
    .filter(Boolean);
}

async function markPremiumQuestionUsed({
  userId,
  questionId,
  categoryId,
  gameId,
  lobbyCode
}) {
  const cleanUserId = String(userId || '').trim();
  const cleanQuestionId = String(questionId || '').trim();
  const cleanCategoryId = String(categoryId || '').trim();

  if (!cleanUserId || !cleanQuestionId || !cleanCategoryId) {
    return null;
  }

  return prisma.usedPremiumQuestion.upsert({
    where: {
      userId_questionId: {
        userId: cleanUserId,
        questionId: cleanQuestionId
      }
    },
    update: {
      categoryId: cleanCategoryId,
      gameId: gameId ? String(gameId) : undefined,
      lobbyCode: lobbyCode ? String(lobbyCode) : undefined,
      usedAt: new Date()
    },
    create: {
      userId: cleanUserId,
      questionId: cleanQuestionId,
      categoryId: cleanCategoryId,
      gameId: gameId ? String(gameId) : null,
      lobbyCode: lobbyCode ? String(lobbyCode) : null
    }
  });
}


async function getUsedPremiumWordKeys(userId, packId) {
  const cleanUserId = String(userId || '').trim();
  const cleanPackId = String(packId || '').trim();

  if (!cleanUserId || !cleanPackId) {
    return [];
  }

  await ensureUsedPremiumWordTable();

  const rows = await prisma.$queryRaw`
    SELECT "normalizedText"
    FROM "UsedPremiumWord"
    WHERE "userId" = ${cleanUserId}
      AND "packId" = ${cleanPackId}
  `;

  return rows
    .map((row) => row.normalizedText)
    .filter(Boolean);
}

async function markPremiumWordsUsed({
  userId,
  packId,
  words,
  gameId,
  lobbyCode
}, db = prisma) {
  const cleanUserId = String(userId || '').trim();
  const cleanPackId = String(packId || '').trim();
  const cleanWords = Array.isArray(words)
    ? words
        .map((word) => normalizeText(typeof word === 'string' ? word : word?.text))
        .filter(Boolean)
    : [];

  if (!cleanUserId || !cleanPackId || !cleanWords.length) {
    return { count: 0 };
  }

  await ensureUsedPremiumWordTable(db);

  const seen = new Set();
  let count = 0;

  for (const text of cleanWords) {
    const normalizedText = normalizeWordKey(text);
    if (!normalizedText || seen.has(normalizedText)) continue;

    seen.add(normalizedText);

    await db.$executeRaw`
      INSERT INTO "UsedPremiumWord"
        ("id", "userId", "packId", "normalizedText", "text", "gameId", "lobbyCode", "usedAt")
      VALUES
        (${makeUsedWordId()}, ${cleanUserId}, ${cleanPackId}, ${normalizedText}, ${text}, ${gameId ? String(gameId) : null}, ${lobbyCode ? String(lobbyCode) : null}, NOW())
      ON CONFLICT ("userId", "packId", "normalizedText")
      DO UPDATE SET
        "text" = EXCLUDED."text",
        "gameId" = EXCLUDED."gameId",
        "lobbyCode" = EXCLUDED."lobbyCode",
        "usedAt" = NOW()
    `;

    count += 1;
  }

  return { count };
}

async function consumePremiumGameCreditAndMarkWords(token, {
  packId,
  words,
  gameId,
  lobbyCode
} = {}) {
  const authUser = await getAuthUserFromToken(token);
  const userId = String(authUser.id);
  const email = authUser.email ? String(authUser.email).toLowerCase() : null;
  const displayName = getDisplayName(authUser);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { id: userId },
      update: {
        email,
        displayName
      },
      create: {
        id: userId,
        email,
        displayName
      }
    });

    const wallet = await tx.premiumWallet.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        premiumGameCredits: 0,
        totalPurchasedCredits: 0,
        totalConsumedCredits: 0
      }
    });

    if (wallet.premiumGameCredits <= 0) {
      throw createPublicError('رصيد Premium صفر. اشحن ألعاب Premium أولاً.');
    }

    await markPremiumWordsUsed({
      userId,
      packId,
      words,
      gameId,
      lobbyCode
    }, tx);

    const updatedWallet = await tx.premiumWallet.update({
      where: { userId },
      data: {
        premiumGameCredits: { decrement: 1 },
        totalConsumedCredits: { increment: 1 }
      }
    });

    return {
      user,
      wallet: updatedWallet
    };
  });
}


async function purchaseTestPremiumPackage(token, productId) {
  const pack = getPremiumTestPackage(productId);

  if (!pack) {
    throw createPublicError('باقة Premium غير صحيحة.');
  }

  const authUser = await getAuthUserFromToken(token);
  const userId = String(authUser.id);
  const email = authUser.email ? String(authUser.email).toLowerCase() : null;
  const displayName = getDisplayName(authUser);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { id: userId },
      update: {
        email,
        displayName
      },
      create: {
        id: userId,
        email,
        displayName
      }
    });

    await tx.premiumWallet.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        premiumGameCredits: 0,
        totalPurchasedCredits: 0,
        totalConsumedCredits: 0
      }
    });

    const transactionId = makeTestTransactionId(userId, pack.productId);

    const purchase = await tx.purchase.create({
      data: {
        userId,
        platform: 'TEST',
        productId: pack.productId,
        transactionId,
        status: 'PAID_TEST',
        rawPayload: {
          mode: 'TEST',
          title: pack.title,
          credits: pack.credits,
          priceLabel: pack.priceLabel
        }
      }
    });

    const wallet = await tx.premiumWallet.update({
      where: { userId },
      data: {
        premiumGameCredits: { increment: pack.credits },
        totalPurchasedCredits: { increment: pack.credits }
      }
    });

    return {
      user,
      wallet,
      purchase,
      pack
    };
  });
}


module.exports = {
  getAuthUserFromToken,
  ensureUserAndWallet,
  getPremiumWalletFromToken,
  consumePremiumGameCredit,
  getUsedPremiumQuestionIds,
  markPremiumQuestionUsed,
  getUsedPremiumWordKeys,
  markPremiumWordsUsed,
  consumePremiumGameCreditAndMarkWords,
  purchaseTestPremiumPackage
};
