const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { prisma } = require('../db/prisma');
const { safeLoadContentCache, getContentCacheStats } = require('../data/contentCache');
const { HINT_CATEGORY_OPTIONS = [] } = require('@almokhber/shared');

const router = express.Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

const BASE_OPEN_ADMIN_CATEGORIES = [
  {
    id: 'QUICK_THINKING',
    slug: 'quick-thinking',
    title: 'سرعة البديهة',
    challengeType: 'QUICK_THINKING',
    fixedPoints: null,
    pointsMode: 'BOARD',
    tier: 'FREE',
    sortOrder: 1,
    comingSoon: false
  },
  {
    id: 'EMOJI',
    slug: 'emoji',
    title: 'إيموجي',
    challengeType: 'EMOJI',
    fixedPoints: null,
    pointsMode: 'BOARD',
    tier: 'FREE',
    sortOrder: 2,
    comingSoon: false
  },
  {
    id: 'CLASSIC_HINT',
    slug: 'classic-hint',
    title: 'هنت',
    challengeType: 'CLASSIC_HINT',
    fixedPoints: 60,
    pointsMode: 'CLASSIC_DECREASE',
    tier: 'FREE',
    sortOrder: 3,
    comingSoon: false
  },
  {
    id: 'ACTING',
    slug: 'acting',
    title: 'تمثيل',
    challengeType: 'ACTING',
    fixedPoints: null,
    pointsMode: 'BOARD',
    tier: 'FREE',
    sortOrder: 4,
    comingSoon: false
  },
  {
    id: 'GENERAL_QUESTIONS',
    slug: 'general-questions',
    title: 'أسئلة عامة',
    challengeType: 'GENERAL_QUESTIONS',
    fixedPoints: null,
    pointsMode: 'BOARD',
    tier: 'FREE',
    sortOrder: 5,
    comingSoon: false
  },
  {
    id: 'MEMORY',
    slug: 'memory',
    title: 'تركيز',
    challengeType: 'MEMORY',
    fixedPoints: null,
    pointsMode: 'BOARD',
    tier: 'FREE',
    sortOrder: 6,
    comingSoon: false
  },
  {
    id: 'GUESS_PLAYER',
    slug: 'guess-player',
    title: 'خمن اللاعب',
    challengeType: 'GUESS_PLAYER',
    fixedPoints: 60,
    pointsMode: 'FIXED',
    tier: 'FREE',
    sortOrder: 7,
    comingSoon: false
  },
  {
    id: 'COMMON_CLUB',
    slug: 'common-club',
    title: 'النادي المشترك',
    challengeType: 'COMMON_CLUB',
    fixedPoints: null,
    pointsMode: 'BOARD',
    tier: 'FREE',
    sortOrder: 8,
    comingSoon: false
  },
  {
    id: 'WORD_BY_WORD',
    slug: 'word-by-word',
    title: 'كلمة بكلمة',
    challengeType: 'WORD_BY_WORD',
    fixedPoints: 60,
    pointsMode: 'FIXED',
    tier: 'FREE',
    sortOrder: 9,
    comingSoon: false
  }
];

const HIDDEN_ADMIN_CATEGORY_IDS = new Set(['REVERSE']);

function getSharedCategories() {
  return Array.isArray(HINT_CATEGORY_OPTIONS)
    ? HINT_CATEGORY_OPTIONS.filter((category) => category?.id && !HIDDEN_ADMIN_CATEGORY_IDS.has(category.id))
    : [];
}

function getOpenAdminCategory(categoryId) {
  return BASE_OPEN_ADMIN_CATEGORIES.find((category) => category.id === categoryId);
}

function getSharedCategory(categoryId) {
  return getSharedCategories().find((category) => category.id === categoryId);
}

function getCategoryDefinition(categoryId) {
  return getOpenAdminCategory(categoryId) || getSharedCategory(categoryId) || null;
}

function getCategoryChallengeType(category) {
  if (!category) return null;
  return category.challengeType || category.id || category.gameType || null;
}

function getCategoryPointsMode(category) {
  if (category?.pointsMode) return category.pointsMode;
  if (category?.id === 'CLASSIC_HINT') return 'CLASSIC_DECREASE';
  if (category?.id === 'GUESS_PLAYER' || category?.id === 'WORD_BY_WORD') return 'FIXED';
  return 'BOARD';
}

function getCategoryFixedPoints(category) {
  if (category?.fixedPoints !== undefined && category?.fixedPoints !== null) {
    return Number(category.fixedPoints);
  }
  if (category?.id === 'CLASSIC_HINT') return 60;
  if (category?.id === 'GUESS_PLAYER' || category?.id === 'WORD_BY_WORD') return 60;
  return null;
}

function getCategorySortOrder(category, fallback = 999) {
  if (Number.isFinite(Number(category?.sortOrder))) return Number(category.sortOrder);

  const baseIndex = BASE_OPEN_ADMIN_CATEGORIES.findIndex((item) => item.id === category?.id);
  if (baseIndex >= 0) return baseIndex + 1;

  const sharedIndex = getSharedCategories().findIndex((item) => item.id === category?.id);
  if (sharedIndex >= 0) return sharedIndex + 1;

  return fallback;
}

function buildCategoryDbData(category, overrides = {}) {
  return {
    id: category.id,
    slug: category.slug || category.id,
    title: category.title || category.id,
    challengeType: getCategoryChallengeType(category) || category.id,
    fixedPoints: getCategoryFixedPoints(category),
    pointsMode: getCategoryPointsMode(category),
    tier: category.tier || 'FREE',
    comingSoon: Boolean(category.comingSoon),
    isActive: true,
    sortOrder: getCategorySortOrder(category),
    ...overrides
  };
}

function toAdminCategoryPayload(category) {
  return {
    id: category.id,
    title: category.title,
    challengeType: category.challengeType,
    tier: category.tier,
    comingSoon: Boolean(category.comingSoon),
    fixedPoints: category.fixedPoints,
    pointsMode: category.pointsMode
  };
}

function toPublicCategoryPayload(category) {
  return {
    id: category.id,
    slug: category.slug || category.id,
    imageKey: category.imageKey || category.slug || category.id,
    title: category.title || category.id,
    subtitle: category.subtitle || '',
    icon: category.icon || 'cards-outline',
    badge: category.badge || '',
    accent: category.accent || '#FF8A1F',
    soft: category.soft || 'rgba(255,138,31,0.15)',
    gameType: category.gameType || category.challengeType || category.id,
    rules: category.rules || category.howToPlay || [],
    challengeType: category.challengeType || category.id,
    tier: category.tier || 'FREE',
    comingSoon: Boolean(category.comingSoon),
    fixedPoints: category.fixedPoints ?? null,
    pointsMode: category.pointsMode || getCategoryPointsMode(category),
    sortOrder: getCategorySortOrder(category)
  };
}

async function getMergedCategories() {
  const definitions = new Map();

  for (const category of getSharedCategories()) {
    definitions.set(category.id, buildCategoryDbData(category, category));
  }

  for (const category of BASE_OPEN_ADMIN_CATEGORIES) {
    definitions.set(category.id, {
      ...buildCategoryDbData(category),
      ...definitions.get(category.id),
      comingSoon: false
    });
  }

  const ids = [...definitions.keys()];
  const dbCategories = ids.length
    ? await prisma.hintCategory.findMany({
        where: {
          id: { in: ids },
          isActive: true
        },
        select: {
          id: true,
          slug: true,
          title: true,
          challengeType: true,
          fixedPoints: true,
          pointsMode: true,
          tier: true,
          comingSoon: true,
          isActive: true,
          sortOrder: true
        }
      })
    : [];

  for (const dbCategory of dbCategories) {
    const base = definitions.get(dbCategory.id) || {};
    definitions.set(dbCategory.id, {
      ...base,
      ...dbCategory,
      comingSoon: Boolean(dbCategory.comingSoon)
    });
  }

  return [...definitions.values()]
    .filter((category) => category.id && !HIDDEN_ADMIN_CATEGORY_IDS.has(category.id))
    .sort((a, b) => {
      const orderA = getCategorySortOrder(a);
      const orderB = getCategorySortOrder(b);
      if (orderA !== orderB) return orderA - orderB;
      return String(a.title || '').localeCompare(String(b.title || ''), 'ar');
    });
}

async function getCategoryManagerList() {
  const categories = await getMergedCategories();
  return categories.map((category) => ({
    ...category,
    isOpen: Boolean(category.isActive !== false && !category.comingSoon)
  }));
}

function normalizeText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeKey(value) {
  return normalizeText(value).toLowerCase();
}

function getPassword(req) {
  return (
    req.headers['x-admin-password'] ||
    req.body?.adminPassword ||
    req.query?.adminPassword ||
    ''
  );
}

function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) {
    return res.status(500).json({
      ok: false,
      message: 'ADMIN_PASSWORD غير مضبوط في server/.env'
    });
  }

  if (String(getPassword(req)) !== String(ADMIN_PASSWORD)) {
    return res.status(401).json({
      ok: false,
      message: 'كلمة سر الأدمن غير صحيحة.'
    });
  }

  return next();
}

function cleanTier(value) {
  const tier = String(value || 'FREE').trim().toUpperCase();
  return tier === 'PREMIUM' ? 'PREMIUM' : 'FREE';
}

function cleanDifficulty(value) {
  const difficulty = String(value || 'MEDIUM').trim().toUpperCase();

  if (['EASY', 'MEDIUM', 'HARD'].includes(difficulty)) {
    return difficulty;
  }

  return 'MEDIUM';
}

function parseBoolean(value, fallback = true) {
  if (typeof value === 'boolean') return value;

  const clean = String(value ?? '').trim().toLowerCase();

  if (!clean) return fallback;
  if (['true', '1', 'yes', 'y', 'active'].includes(clean)) return true;
  if (['false', '0', 'no', 'n', 'inactive'].includes(clean)) return false;

  return fallback;
}

function splitList(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeText).filter(Boolean);
  }

  const clean = normalizeText(value);
  if (!clean) return [];

  return clean
    .split('|')
    .map((item) => normalizeText(item))
    .filter(Boolean);
}

function validateWordText(value) {
  const text = normalizeText(value);

  if (!text) {
    return { ok: false, message: 'اكتب الكلمة.' };
  }

  if (text.length > 32) {
    return { ok: false, message: 'الكلمة طويلة أكثر من 32 حرف.' };
  }

  const wordCount = text.split(' ').filter(Boolean).length;

  if (wordCount > 4) {
    return { ok: false, message: 'اكتب كلمة أو كيان واضح، وليس عبارة طويلة.' };
  }

  return { ok: true, text };
}

function createErrorForAdmin(message) {
  const error = new Error(message);
  error.publicMessage = message;
  return error;
}

function cleanEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function cleanCreditAmount(value, allowZero = false) {
  const amount = Number(value);

  if (!Number.isInteger(amount) || amount < 0 || amount > 1000) {
    return null;
  }

  if (!allowZero && amount <= 0) {
    return null;
  }

  return amount;
}

function toPremiumUserPayload(user, wallet) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName || '',
    wallet: {
      premiumGameCredits: wallet?.premiumGameCredits || 0,
      totalPurchasedCredits: wallet?.totalPurchasedCredits || 0,
      totalConsumedCredits: wallet?.totalConsumedCredits || 0
    }
  };
}

async function findPremiumUserByEmail(email) {
  const clean = cleanEmail(email);

  if (!clean) {
    throw createErrorForAdmin('اكتب إيميل المستخدم.');
  }

  const user = await prisma.user.findUnique({
    where: { email: clean },
    include: {
      premiumWallet: true
    }
  });

  if (!user) {
    throw createErrorForAdmin('المستخدم غير موجود. لازم يعمل حساب ويدخل مرة واحدة أولاً.');
  }

  const wallet = user.premiumWallet || await prisma.premiumWallet.create({
    data: {
      userId: user.id,
      premiumGameCredits: 0,
      totalPurchasedCredits: 0,
      totalConsumedCredits: 0
    }
  });

  return { user, wallet };
}


async function ensureOpenCategory(categoryId) {
  if (HIDDEN_ADMIN_CATEGORY_IDS.has(categoryId)) return null;

  const meta = getOpenAdminCategory(categoryId);

  if (meta) {
    const existing = await prisma.hintCategory.findUnique({
      where: { id: meta.id }
    });

    if (existing && (!existing.isActive || existing.comingSoon)) {
      return null;
    }

    return prisma.hintCategory.upsert({
      where: { id: meta.id },
      update: {
        slug: meta.slug,
        title: meta.title,
        challengeType: meta.challengeType,
        fixedPoints: meta.fixedPoints,
        pointsMode: meta.pointsMode,
        tier: meta.tier,
        comingSoon: existing?.comingSoon ?? false,
        isActive: existing?.isActive ?? true,
        sortOrder: meta.sortOrder
      },
      create: {
        id: meta.id,
        slug: meta.slug,
        title: meta.title,
        challengeType: meta.challengeType,
        fixedPoints: meta.fixedPoints,
        pointsMode: meta.pointsMode,
        tier: meta.tier,
        comingSoon: false,
        isActive: true,
        sortOrder: meta.sortOrder
      }
    });
  }

  const category = await prisma.hintCategory.findUnique({
    where: { id: categoryId }
  });

  if (!category || !category.isActive || category.comingSoon) {
    return null;
  }

  return category;
}


function makeStableQuestionId(prefix, parts = []) {
  const safePrefix = String(prefix || 'bulk_question')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'bulk_question';
  const raw = parts.map((part) => normalizeKey(part)).join('|');
  const hash = crypto.createHash('sha1').update(raw).digest('hex').slice(0, 14);
  return `${safePrefix}_${hash}`;
}

function cleanBulkLine(value) {
  return normalizeText(value)
    .replace(/^\d+[\).\-\s]+/g, '')
    .replace(/^QR\s*Items\s*:\s*/i, '')
    .replace(/^qr\s*items\s*:\s*/i, '')
    .replace(/^الجواب\s*:\s*/i, '')
    .replace(/^السؤال\s*:\s*/i, '')
    .trim();
}

function splitBulkLine(line) {
  return cleanBulkLine(line)
    .split('|')
    .map(normalizeText)
    .filter(Boolean);
}

function getBulkLines(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map(cleanBulkLine)
    .filter(Boolean);
}


function isDrawAndGuessCategory(category = {}) {
  const joined = [
    category.id,
    category.slug,
    category.title,
    category.challengeType,
    category.gameType
  ]
    .map((value) => String(value || '').trim().toUpperCase())
    .filter(Boolean)
    .join(' ');

  return (
    joined.includes('DRAW') ||
    joined.includes('DRAW_GUESS') ||
    joined.includes('DRAW_AND_GUESS') ||
    joined.includes('DRAWING') ||
    joined.includes('PICTIONARY') ||
    joined.includes('ارسم') ||
    joined.includes('رسم')
  );
}


function isMissingLineupCategory(category = {}) {
  const joined = [
    category.id,
    category.slug,
    category.title,
    category.challengeType,
    category.gameType
  ]
    .map((value) => String(value || '').trim().toUpperCase())
    .filter(Boolean)
    .join(' ');

  return (
    joined.includes('MISSING_LINEUP') ||
    joined.includes('MISSING-LINEUP') ||
    joined.includes('LINEUP') ||
    joined.includes('التشكيلة') ||
    joined.includes('تشكيلة')
  );
}

function getCommonClubPlayersCount(difficulty) {
  const clean = cleanDifficulty(difficulty);
  if (clean === 'HARD') return 4;
  if (clean === 'MEDIUM') return 3;
  return 2;
}

function createBulkQuestionData({ category, line, lineNumber, tier, difficulty, defaultQuestion, fixedPoints }) {
  const parts = splitBulkLine(line);
  const categoryId = category.id;
  const challengeType = category.challengeType || category.id;
  const baseFixedPoints = Number.isFinite(fixedPoints) ? fixedPoints : category.fixedPoints;

  const base = {
    categoryId,
    challengeType,
    question: normalizeText(defaultQuestion) || null,
    prompt: null,
    text: null,
    title: null,
    questionImageUrl: null,
    answer: null,
    answerImageUrl: null,
    hints: [],
    promptItems: [],
    qrItems: [],
    privateText: null,
    fixedPoints: baseFixedPoints,
    difficulty,
    tier,
    isActive: true
  };

  function fail(example) {
    throw createErrorForAdmin(`السطر ${lineNumber}: الصيغة غير صحيحة. ${example}`);
  }

  if (challengeType === 'GUESS_PLAYER' || categoryId === 'GUESS_PLAYER') {
    if (parts.length < 2) fail('اكتب: لاعب الفريق الأول | لاعب الفريق الثاني');
    const teamOne = parts[0];
    const teamTwo = parts[1];
    return {
      idPrefix: 'guess_player',
      idParts: [categoryId, tier, difficulty, teamOne, teamTwo],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'اسألوا بعض لحتى حدا فيكم يخمن أول',
        answer: `الفريق الأول: ${teamOne} | الفريق الثاني: ${teamTwo}`,
        qrItems: [teamOne, teamTwo],
        fixedPoints: 60
      }
    };
  }

  if (challengeType === 'COMMON_CLUB' || categoryId === 'COMMON_CLUB') {
    const expectedPlayers = getCommonClubPlayersCount(difficulty);
    if (parts.length < expectedPlayers + 1) {
      fail(`اكتب: ${Array(expectedPlayers).fill(0).map((_, i) => `لاعب ${i + 1}`).join(' | ')} | النادي`);
    }
    const players = parts.slice(0, expectedPlayers);
    const answer = parts.slice(expectedPlayers).join(' | ');
    return {
      idPrefix: 'common_club',
      idParts: [categoryId, tier, difficulty, ...players, answer],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'ما النادي المشترك بين هؤلاء اللاعبين؟',
        answer,
        promptItems: players
      }
    };
  }


  if (isMissingLineupCategory(category)) {
    if (parts.length < 14) {
      fail('اكتب: وصف التشكيلة | الخطة | 11 خانة للتشكيلة وفيها ؟ مكان اللاعب الناقص | الجواب | رابط صورة الجواب اختياري');
    }

    const context = parts[0];
    const formation = parts[1];
    const lineupSlots = parts.slice(2, 13);
    const answer = parts[13];
    const answerImageUrl = parts[14] || null;

    if (lineupSlots.length !== 11) {
      fail('لازم يكون بعد الوصف والخطة 11 خانة بالضبط للتشكيلة، واحدة منها تكون ؟.');
    }

    if (!lineupSlots.some((item) => item === '?' || item === '؟')) {
      fail('لازم تحط ؟ في مكان اللاعب الناقص داخل الـ 11 خانة.');
    }

    return {
      idPrefix: 'missing_lineup',
      idParts: [categoryId, tier, difficulty, context, formation, ...lineupSlots, answer],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'من اللاعب الناقص في التشكيلة؟',
        answer,
        promptItems: [context, formation, ...lineupSlots],
        answerImageUrl
      }
    };
  }

  if (challengeType === 'GENERAL_QUESTIONS' || categoryId === 'GENERAL_QUESTIONS') {
    if (parts.length < 2) fail('اكتب: السؤال | الجواب | رابط صورة السؤال اختياري | رابط صورة الجواب اختياري');
    return {
      idPrefix: 'general_question',
      idParts: [categoryId, tier, difficulty, parts[0], parts[1]],
      data: {
        ...base,
        question: parts[0],
        answer: parts[1],
        questionImageUrl: parts[2] || null,
        answerImageUrl: parts[3] || null
      }
    };
  }

  if (
    challengeType === 'CLASSIC_HINT' ||
    categoryId === 'CLASSIC_HINT' ||
    challengeType === 'FOOTBALL_HINT' ||
    categoryId === 'FOOTBALL_HINT' ||
    challengeType === 'CLASSIC_HINT_FOOTBALL' ||
    categoryId === 'CLASSIC_HINT_FOOTBALL' ||
    challengeType === 'classic_hint_football' ||
    categoryId === 'classic_hint_football'
  ) {
    if (parts.length < 2) fail('اكتب: الجواب | هنت 1 | هنت 2 | هنت 3 | هنت 4');
    const answer = parts[0];
    const hints = parts.slice(1, 7);
    const isFootballHint =
      challengeType === 'FOOTBALL_HINT' ||
      categoryId === 'FOOTBALL_HINT' ||
      challengeType === 'CLASSIC_HINT_FOOTBALL' ||
      categoryId === 'CLASSIC_HINT_FOOTBALL' ||
      challengeType === 'classic_hint_football' ||
      categoryId === 'classic_hint_football';

    return {
      idPrefix: isFootballHint ? 'football_hint' : 'classic_hint',
      idParts: [categoryId, tier, difficulty, answer, ...hints],
      data: {
        ...base,
        question: null,
        answer,
        hints,
        fixedPoints: 60
      }
    };
  }

  if (challengeType === 'EMOJI' || categoryId === 'EMOJI') {
    if (parts.length < 2) fail('اكتب: إيموجي 1 | إيموجي 2 | الجواب');
    const answer = parts[parts.length - 1];
    const promptItems = parts.slice(0, -1);
    return {
      idPrefix: 'emoji',
      idParts: [categoryId, tier, difficulty, ...promptItems, answer],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'اعرف الجواب من الإيموجيز',
        answer,
        promptItems
      }
    };
  }

  if (challengeType === 'QUICK_THINKING' || categoryId === 'QUICK_THINKING') {
    if (parts.length < 2) fail('اكتب: السؤال | إجابة 1 | إجابة 2 | إجابة 3');
    const question = parts[0];
    const answers = parts.slice(1);
    return {
      idPrefix: 'quick_thinking',
      idParts: [categoryId, tier, difficulty, question, ...answers],
      data: {
        ...base,
        question,
        answer: answers.join(' | '),
        promptItems: answers
      }
    };
  }

  if (challengeType === 'ACTING' || categoryId === 'ACTING') {
    if (parts.length < 1) fail('اكتب: الكلمة أو العبارة | الجواب اختياري');
    const privateText = parts[0];
    const answer = parts[1] || privateText;
    return {
      idPrefix: 'acting',
      idParts: [categoryId, tier, difficulty, privateText, answer],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'مثّل الكلمة بدون كلام',
        answer,
        privateText
      }
    };
  }

  if (isDrawAndGuessCategory(category)) {
    if (parts.length < 1) fail('اكتب: الكلمة أو العبارة المراد رسمها');
    const privateText = parts[0];
    const answer = parts[1] || privateText;
    return {
      idPrefix: 'draw_and_guess',
      idParts: [categoryId, tier, difficulty, privateText, answer],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'اختاروا واحد من الفريق يشوف الكلمه ويرسمها',
        answer,
        privateText,
        fixedPoints: 60
      }
    };
  }

  if (challengeType === 'MEMORY' || categoryId === 'MEMORY') {
    if (parts.length < 2) fail('اكتب: عنصر 1 | عنصر 2 | عنصر 3 | الجواب');
    const answer = parts[parts.length - 1];
    const promptItems = parts.slice(0, -1);
    return {
      idPrefix: 'memory',
      idParts: [categoryId, tier, difficulty, ...promptItems, answer],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'احفظ العناصر بالترتيب',
        answer,
        promptItems
      }
    };
  }

  if (challengeType === 'WORD_BY_WORD' || categoryId === 'WORD_BY_WORD') {
    if (parts.length < 1) fail('اكتب: الكلمة');
    const privateText = parts[0];
    const answer = parts[1] || privateText;
    return {
      idPrefix: 'word_by_word',
      idParts: [categoryId, tier, difficulty, privateText, answer],
      data: {
        ...base,
        question: normalizeText(defaultQuestion) || 'لاعب من كل فريق يشوف نفس الكلمة',
        answer,
        privateText,
        fixedPoints: 60
      }
    };
  }

  // أي فئة مستقبلية مفتوحة: صيغة عامة مرنة.
  if (parts.length < 2) fail('اكتب: السؤال أو النص | الجواب');
  return {
    idPrefix: 'bulk_question',
    idParts: [categoryId, tier, difficulty, ...parts],
    data: {
      ...base,
      question: normalizeText(defaultQuestion) || parts[0],
      answer: parts[parts.length - 1],
      promptItems: parts.length > 2 ? parts.slice(1, -1) : []
    }
  };
}

router.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'admin', 'index.html'));
});

router.post('/api/login', requireAdmin, (_req, res) => {
  res.json({
    ok: true,
    message: 'تم الدخول.'
  });
});

router.get('/api/stats', requireAdmin, async (_req, res) => {
  const [wordPacks, words, hintCategories, hintQuestions] = await Promise.all([
    prisma.wordPack.count(),
    prisma.word.count(),
    prisma.hintCategory.count(),
    prisma.hintQuestion.count()
  ]);

  res.json({
    ok: true,
    db: {
      wordPacks,
      words,
      hintCategories,
      hintQuestions
    },
    cache: getContentCacheStats()
  });
});

router.get('/api/options', requireAdmin, async (_req, res) => {
  const [wordPacks, categories] = await Promise.all([
    prisma.wordPack.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      select: {
        id: true,
        title: true,
        shortTitle: true,
        tier: true
      }
    }),
    getCategoryManagerList()
  ]);

  const hintCategories = categories
    .filter((category) => category.isOpen)
    .map(toAdminCategoryPayload);

  res.json({
    ok: true,
    wordPacks,
    hintCategories
  });
});

router.get('/api/categories', requireAdmin, async (_req, res) => {
  const categories = await getCategoryManagerList();

  res.json({
    ok: true,
    categories: categories.map((category) => ({
      id: category.id,
      slug: category.slug,
      title: category.title,
      challengeType: category.challengeType || category.id,
      fixedPoints: category.fixedPoints ?? null,
      pointsMode: category.pointsMode || getCategoryPointsMode(category),
      tier: category.tier || 'FREE',
      comingSoon: Boolean(category.comingSoon),
      isActive: category.isActive !== false,
      isOpen: Boolean(category.isOpen),
      sortOrder: getCategorySortOrder(category)
    }))
  });
});

router.get('/api/public-categories', async (_req, res) => {
  const categories = await getCategoryManagerList();

  res.json({
    ok: true,
    categories: categories
      .filter((category) => category.isActive !== false)
      .map(toPublicCategoryPayload)
  });
});

router.patch('/api/categories/:id', requireAdmin, async (req, res) => {
  const id = normalizeText(req.params.id);

  if (!id || HIDDEN_ADMIN_CATEGORY_IDS.has(id)) {
    return res.status(400).json({
      ok: false,
      message: 'هذه الفئة غير قابلة للتعديل.'
    });
  }

  const definition = getCategoryDefinition(id);

  if (!definition) {
    return res.status(404).json({
      ok: false,
      message: 'الفئة غير موجودة في ملف الفئات.'
    });
  }

  const existing = await prisma.hintCategory.findUnique({ where: { id } });
  const comingSoon = parseBoolean(
    req.body.comingSoon,
    existing?.comingSoon ?? Boolean(definition.comingSoon)
  );

  const base = buildCategoryDbData(definition, {
    comingSoon,
    isActive: parseBoolean(req.body.isActive, existing?.isActive ?? true)
  });

  const category = await prisma.hintCategory.upsert({
    where: { id },
    update: {
      slug: base.slug,
      title: base.title,
      challengeType: existing?.challengeType || base.challengeType,
      fixedPoints: existing?.fixedPoints ?? base.fixedPoints,
      pointsMode: existing?.pointsMode || base.pointsMode,
      tier: existing?.tier || base.tier,
      comingSoon: base.comingSoon,
      isActive: base.isActive,
      sortOrder: base.sortOrder
    },
    create: base
  });

  const stats = await safeLoadContentCache();

  res.json({
    ok: true,
    message: category.comingSoon ? 'تم إرجاع الفئة إلى قريباً.' : 'تم فتح الفئة.',
    category,
    cache: stats
  });
});

router.get('/api/words', requireAdmin, async (req, res) => {
  const packId = normalizeText(req.query.packId);
  const where = packId ? { packId } : {};

  const words = await prisma.word.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }],
    take: 100,
    include: {
      pack: {
        select: {
          id: true,
          title: true
        }
      }
    }
  });

  res.json({ ok: true, words });
});

router.post('/api/words', requireAdmin, async (req, res) => {
  const packId = normalizeText(req.body.packId);
  const validation = validateWordText(req.body.text);

  if (!packId) {
    return res.status(400).json({ ok: false, message: 'اختار باقة الكلمات.' });
  }

  if (!validation.ok) {
    return res.status(400).json({ ok: false, message: validation.message });
  }

  const pack = await prisma.wordPack.findUnique({ where: { id: packId } });

  if (!pack) {
    return res.status(404).json({ ok: false, message: 'باقة الكلمات غير موجودة.' });
  }

  const text = validation.text;
  const normalizedText = normalizeKey(text);

  const word = await prisma.word.upsert({
    where: {
      packId_normalizedText: {
        packId,
        normalizedText
      }
    },
    update: {
      text,
      difficulty: cleanDifficulty(req.body.difficulty),
      tier: cleanTier(req.body.tier),
      isActive: parseBoolean(req.body.isActive, true)
    },
    create: {
      packId,
      text,
      normalizedText,
      difficulty: cleanDifficulty(req.body.difficulty),
      tier: cleanTier(req.body.tier),
      isActive: parseBoolean(req.body.isActive, true)
    }
  });

  res.json({
    ok: true,
    message: 'تم حفظ الكلمة.',
    word
  });
});


router.post('/api/words/bulk', requireAdmin, async (req, res) => {
  const packId = normalizeText(req.body.packId);
  const tier = cleanTier(req.body.tier);
  const difficulty = cleanDifficulty(req.body.difficulty);
  const isActive = parseBoolean(req.body.isActive, true);
  const linesText = String(req.body.linesText || req.body.wordsText || req.body.text || '');

  if (!packId) {
    return res.status(400).json({ ok: false, message: 'اختار باقة الكلمات.' });
  }

  const pack = await prisma.wordPack.findUnique({ where: { id: packId } });

  if (!pack) {
    return res.status(404).json({ ok: false, message: 'باقة الكلمات غير موجودة.' });
  }

  const rawLines = linesText
    .split(/\r?\n/)
    .map((line) => normalizeText(String(line || '').replace(/^[-*•\s\d.)،]+/, '')))
    .filter(Boolean);

  if (!rawLines.length) {
    return res.status(400).json({ ok: false, message: 'الصق الكلمات، كل كلمة بسطر.' });
  }

  const seen = new Set();
  const uniqueLines = [];
  const skipped = [];

  for (const line of rawLines) {
    const validation = validateWordText(line);

    if (!validation.ok) {
      skipped.push({ text: line, reason: validation.message });
      continue;
    }

    const normalizedText = normalizeKey(validation.text);

    if (seen.has(normalizedText)) {
      skipped.push({ text: validation.text, reason: 'مكررة داخل نفس الدفعة.' });
      continue;
    }

    seen.add(normalizedText);
    uniqueLines.push({
      text: validation.text,
      normalizedText
    });
  }

  let created = 0;
  let updated = 0;

  for (const item of uniqueLines) {
    const existing = await prisma.word.findUnique({
      where: {
        packId_normalizedText: {
          packId,
          normalizedText: item.normalizedText
        }
      },
      select: { id: true }
    });

    await prisma.word.upsert({
      where: {
        packId_normalizedText: {
          packId,
          normalizedText: item.normalizedText
        }
      },
      update: {
        text: item.text,
        difficulty,
        tier,
        isActive
      },
      create: {
        packId,
        text: item.text,
        normalizedText: item.normalizedText,
        difficulty,
        tier,
        isActive
      }
    });

    if (existing) {
      updated += 1;
    } else {
      created += 1;
    }
  }

  const cache = await safeLoadContentCache();

  res.json({
    ok: true,
    message: `تمت معالجة ${uniqueLines.length} كلمة: جديد ${created}، تحديث ${updated}، متجاوز ${skipped.length}.`,
    summary: {
      totalLines: rawLines.length,
      valid: uniqueLines.length,
      created,
      updated,
      skipped: skipped.length
    },
    skipped,
    cache
  });
});


router.patch('/api/words/:id', requireAdmin, async (req, res) => {
  const id = normalizeText(req.params.id);
  const current = await prisma.word.findUnique({ where: { id } });

  if (!current) {
    return res.status(404).json({ ok: false, message: 'الكلمة غير موجودة.' });
  }

  const word = await prisma.word.update({
    where: { id },
    data: {
      isActive: parseBoolean(req.body.isActive, current.isActive),
      tier: req.body.tier ? cleanTier(req.body.tier) : current.tier,
      difficulty: req.body.difficulty ? cleanDifficulty(req.body.difficulty) : current.difficulty
    }
  });

  res.json({
    ok: true,
    message: 'تم تحديث الكلمة.',
    word
  });
});


router.get('/api/hint-question-summary', requireAdmin, async (req, res) => {
  const categoryId = normalizeText(req.query.categoryId);
  const where = { isActive: true };

  if (categoryId) {
    where.categoryId = categoryId;
  }

  const rows = await prisma.hintQuestion.groupBy({
    by: ['tier', 'difficulty'],
    where,
    _count: { _all: true }
  });

  const summary = {
    total: 0,
    tiers: {
      FREE: { total: 0, difficulties: { EASY: 0, MEDIUM: 0, HARD: 0 } },
      PREMIUM: { total: 0, difficulties: { EASY: 0, MEDIUM: 0, HARD: 0 } }
    }
  };

  for (const row of rows) {
    const tier = cleanTier(row.tier);
    const difficulty = cleanDifficulty(row.difficulty);
    const count = Number(row._count?._all || 0);

    summary.total += count;
    summary.tiers[tier].total += count;
    summary.tiers[tier].difficulties[difficulty] += count;
  }

  res.json({
    ok: true,
    categoryId: categoryId || null,
    summary
  });
});


router.get('/api/hint-questions', requireAdmin, async (req, res) => {
  const categoryId = normalizeText(req.query.categoryId);
  const tier = req.query.tier ? cleanTier(req.query.tier) : '';
  const difficulty = req.query.difficulty ? cleanDifficulty(req.query.difficulty) : '';
  const activeFilter = String(req.query.active || 'all').trim().toLowerCase();

  const where = {};

  if (categoryId) where.categoryId = categoryId;
  if (tier) where.tier = tier;
  if (difficulty) where.difficulty = difficulty;
  if (activeFilter === 'true') where.isActive = true;
  if (activeFilter === 'false') where.isActive = false;

  const questions = await prisma.hintQuestion.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }],
    include: {
      category: {
        select: {
          id: true,
          title: true,
          challengeType: true
        }
      }
    }
  });

  res.json({
    ok: true,
    count: questions.length,
    questions
  });
});

router.post('/api/hint-questions', requireAdmin, async (req, res) => {
  const categoryId = normalizeText(req.body.categoryId);
  const answer = normalizeText(req.body.answer);

  if (!categoryId) {
    return res.status(400).json({ ok: false, message: 'اختار فئة هنت.' });
  }

  if (!answer) {
    return res.status(400).json({ ok: false, message: 'اكتب الجواب.' });
  }

  const category = await ensureOpenCategory(categoryId);

  if (!category) {
    return res.status(404).json({ ok: false, message: 'هذه الفئة غير مفتوحة في الأدمن حاليًا.' });
  }

  const id = normalizeText(req.body.id) || `${categoryId.toLowerCase()}_${Date.now()}`;
  const hints = [
    req.body.hint1,
    req.body.hint2,
    req.body.hint3,
    req.body.hint4,
    req.body.hint5,
    req.body.hint6
  ]
    .map((hint) => normalizeText(hint))
    .filter(Boolean);

  const fixedPoints =
    req.body.fixedPoints === '' ||
    req.body.fixedPoints === null ||
    req.body.fixedPoints === undefined
      ? null
      : Number(req.body.fixedPoints);

  const data = {
    categoryId,
    challengeType: normalizeText(req.body.challengeType) || category.challengeType,
    question: normalizeText(req.body.question) || null,
    prompt: normalizeText(req.body.prompt) || null,
    text: normalizeText(req.body.text) || null,
    title: normalizeText(req.body.title) || null,
    questionImageUrl: normalizeText(req.body.questionImageUrl) || null,
    answer,
    answerImageUrl: normalizeText(req.body.answerImageUrl) || null,
    hints,
    promptItems: splitList(req.body.promptItems),
    qrItems: splitList(req.body.qrItems),
    privateText: normalizeText(req.body.privateText) || null,
    fixedPoints: Number.isFinite(fixedPoints) ? fixedPoints : category.fixedPoints,
    difficulty: cleanDifficulty(req.body.difficulty),
    tier: cleanTier(req.body.tier),
    isActive: parseBoolean(req.body.isActive, true)
  };

  const question = await prisma.hintQuestion.upsert({
    where: { id },
    update: data,
    create: {
      id,
      ...data
    }
  });

  res.json({
    ok: true,
    message: 'تم حفظ سؤال هنت.',
    question
  });
});



router.post('/api/hint-questions/bulk', requireAdmin, async (req, res) => {
  const categoryId = normalizeText(req.body.categoryId);
  const tier = cleanTier(req.body.tier);
  const difficulty = cleanDifficulty(req.body.difficulty);
  const defaultQuestion = normalizeText(req.body.question);
  const lines = getBulkLines(req.body.linesText);

  const fixedPoints =
    req.body.fixedPoints === '' ||
    req.body.fixedPoints === null ||
    req.body.fixedPoints === undefined
      ? null
      : Number(req.body.fixedPoints);

  if (!categoryId) {
    return res.status(400).json({ ok: false, message: 'اختار الفئة.' });
  }

  if (!lines.length) {
    return res.status(400).json({ ok: false, message: 'الصق سطر واحد على الأقل.' });
  }

  const category = await ensureOpenCategory(categoryId);

  if (!category) {
    return res.status(404).json({ ok: false, message: 'هذه الفئة غير مفتوحة حالياً.' });
  }

  const saved = [];

  for (let index = 0; index < lines.length; index += 1) {
    const parsed = createBulkQuestionData({
      category,
      line: lines[index],
      lineNumber: index + 1,
      tier,
      difficulty,
      defaultQuestion,
      fixedPoints: Number.isFinite(fixedPoints) ? fixedPoints : null
    });

    const id = makeStableQuestionId(parsed.idPrefix, parsed.idParts);

    const question = await prisma.hintQuestion.upsert({
      where: { id },
      update: parsed.data,
      create: {
        id,
        ...parsed.data
      }
    });

    saved.push({
      id: question.id,
      answer: question.answer,
      question: question.question,
      categoryId: question.categoryId,
      difficulty: question.difficulty,
      tier: question.tier
    });
  }

  const stats = await safeLoadContentCache();

  res.json({
    ok: true,
    message: `تم حفظ ${saved.length} سؤال في فئة ${category.title || category.id}.`,
    count: saved.length,
    saved,
    cache: stats
  });
});

router.delete('/api/hint-questions/:id', requireAdmin, async (req, res) => {
  const id = normalizeText(req.params.id);
  const current = await prisma.hintQuestion.findUnique({ where: { id } });

  if (!current) {
    return res.status(404).json({ ok: false, message: 'السؤال غير موجود.' });
  }

  await prisma.hintQuestion.delete({ where: { id } });
  const stats = await safeLoadContentCache();

  res.json({
    ok: true,
    message: 'تم حذف السؤال وتحديث الكاش.',
    cache: stats
  });
});


router.patch('/api/hint-questions/:id', requireAdmin, async (req, res) => {
  const id = normalizeText(req.params.id);
  const current = await prisma.hintQuestion.findUnique({ where: { id } });

  if (!current) {
    return res.status(404).json({ ok: false, message: 'السؤال غير موجود.' });
  }

  const data = {};

  if ('isActive' in req.body) data.isActive = parseBoolean(req.body.isActive, current.isActive);
  if ('tier' in req.body) data.tier = cleanTier(req.body.tier);
  if ('difficulty' in req.body) data.difficulty = cleanDifficulty(req.body.difficulty);
  if ('question' in req.body) data.question = normalizeText(req.body.question) || null;
  if ('answer' in req.body) data.answer = normalizeText(req.body.answer) || current.answer;
  if ('questionImageUrl' in req.body) data.questionImageUrl = normalizeText(req.body.questionImageUrl) || null;
  if ('answerImageUrl' in req.body) data.answerImageUrl = normalizeText(req.body.answerImageUrl) || null;

  const question = await prisma.hintQuestion.update({
    where: { id },
    data
  });

  res.json({
    ok: true,
    message: 'تم تحديث السؤال.',
    question
  });
});

router.get('/api/premium-user', requireAdmin, async (req, res) => {
  try {
    const { user, wallet } = await findPremiumUserByEmail(req.query.email);

    res.json({
      ok: true,
      user: toPremiumUserPayload(user, wallet)
    });
  } catch (error) {
    res.status(400).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر تحميل رصيد المستخدم.'
    });
  }
});

router.post('/api/premium-user/add-credits', requireAdmin, async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const amount = cleanCreditAmount(req.body.credits);

    if (!amount) {
      return res.status(400).json({
        ok: false,
        message: 'عدد الألعاب غير صحيح. استخدم رقم من 1 إلى 1000.'
      });
    }

    const { user } = await findPremiumUserByEmail(email);

    const wallet = await prisma.premiumWallet.update({
      where: { userId: user.id },
      data: {
        premiumGameCredits: { increment: amount },
        totalPurchasedCredits: { increment: amount }
      }
    });

    res.json({
      ok: true,
      message: `تم شحن ${amount} لعبة Premium للمستخدم ${user.email}.`,
      user: toPremiumUserPayload(user, wallet)
    });
  } catch (error) {
    res.status(400).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر شحن الرصيد.'
    });
  }
});

router.post('/api/premium-user/set-credits', requireAdmin, async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const amount = cleanCreditAmount(req.body.credits, true);

    if (amount === null) {
      return res.status(400).json({
        ok: false,
        message: 'الرصيد غير صحيح. استخدم رقم من 0 إلى 1000.'
      });
    }

    const { user } = await findPremiumUserByEmail(email);

    const wallet = await prisma.premiumWallet.update({
      where: { userId: user.id },
      data: {
        premiumGameCredits: amount
      }
    });

    res.json({
      ok: true,
      message: `تم ضبط رصيد ${user.email} إلى ${amount} لعبة Premium.`,
      user: toPremiumUserPayload(user, wallet)
    });
  } catch (error) {
    res.status(400).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر ضبط الرصيد.'
    });
  }
});


router.post('/api/refresh-cache', requireAdmin, async (_req, res) => {
  const stats = await safeLoadContentCache();

  res.json({
    ok: true,
    message: 'تم تحديث كاش المحتوى.',
    stats
  });
});
router.get('/api/premium-stock', requireAdmin, async (_req, res) => {
  try {
    const categories = await getMergedCategories();

    const premiumQuestionRows = await prisma.hintQuestion.groupBy({
      by: ['categoryId'],
      where: {
        tier: 'PREMIUM',
        isActive: true
      },
      _count: {
        _all: true
      }
    });

    const usedRows = await prisma.usedPremiumQuestion.groupBy({
      by: ['categoryId', 'userId'],
      _count: {
        _all: true
      }
    });

    const totalPremiumByCategory = new Map();

    for (const row of premiumQuestionRows) {
      totalPremiumByCategory.set(row.categoryId, Number(row._count?._all || 0));
    }

    const maxUsedByCategory = new Map();

    for (const row of usedRows) {
      const categoryId = row.categoryId;
      const usedCount = Number(row._count?._all || 0);

      if (!categoryId) continue;

      const currentMax = Number(maxUsedByCategory.get(categoryId) || 0);

      if (usedCount > currentMax) {
        maxUsedByCategory.set(categoryId, usedCount);
      }
    }

    function getStockStatus(remaining, total) {
      if (total <= 0) {
        return {
          label: 'لا يوجد Premium',
          level: 'empty'
        };
      }

      if (remaining <= 0) {
        return {
          label: 'بدأ التكرار',
          level: 'danger'
        };
      }

      if (remaining < 20) {
        return {
          label: 'لازم تضيف أسئلة',
          level: 'warning'
        };
      }

      if (remaining <= 50) {
        return {
          label: 'قريب يخلص',
          level: 'medium'
        };
      }

      return {
        label: 'ممتاز',
        level: 'good'
      };
    }

    const rows = categories.map((category) => {
      const totalPremium = Number(totalPremiumByCategory.get(category.id) || 0);
      const maxUsedByOneUser = Number(maxUsedByCategory.get(category.id) || 0);
      const safeRemaining = Math.max(totalPremium - maxUsedByOneUser, 0);
      const status = getStockStatus(safeRemaining, totalPremium);

      return {
        categoryId: category.id,
        title: category.title || category.id,
        totalPremium,
        maxUsedByOneUser,
        safeRemaining,
        status
      };
    });

    rows.sort((a, b) => {
      if (a.totalPremium === 0 && b.totalPremium > 0) return 1;
      if (b.totalPremium === 0 && a.totalPremium > 0) return -1;
      return a.safeRemaining - b.safeRemaining;
    });

    res.json({
      ok: true,
      rows
    });
  } catch (error) {
    console.error('[admin premium-stock]', error);
    res.status(500).json({
      ok: false,
      message: 'تعذر تحميل حالة مخزون Premium.'
    });
  }
});
module.exports = router;
