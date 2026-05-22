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
  purchaseTestPremiumPackage
};
