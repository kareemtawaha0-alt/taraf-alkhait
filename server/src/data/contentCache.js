const { prisma } = require('../db/prisma');
const seedContent = require('./seedContent');

const DEFAULT_WORD_PACK = 'random';

let cache = buildCacheFromSeed(seedContent);
let cacheReady = false;
let lastLoadedAt = null;

function normalizeText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeKey(value) {
  return normalizeText(value).toLowerCase();
}

function cleanWordText(value) {
  const text = normalizeText(value);
  if (!text || text.length > 32) return null;
  return text;
}

function cleanTier(value) {
  const tier = String(value || 'FREE').trim().toUpperCase();
  return tier === 'PREMIUM' ? 'PREMIUM' : 'FREE';
}

function normalizeWordRow(word, fallbackTier = 'FREE') {
  const text = cleanWordText(typeof word === 'string' ? word : word?.text);
  if (!text) return null;

  return {
    text,
    tier: cleanTier(typeof word === 'string' ? fallbackTier : (word?.tier || fallbackTier))
  };
}

function uniqueWords(words) {
  const seen = new Set();
  const out = [];

  for (const word of words || []) {
    const row = normalizeWordRow(word);
    if (!row) continue;

    const key = normalizeKey(row.text);
    if (seen.has(key)) continue;

    seen.add(key);
    out.push(row.text);
  }

  return out;
}

function uniqueWordsByTier(words, fallbackTier = 'FREE') {
  const seenByTier = {
    FREE: new Set(),
    PREMIUM: new Set()
  };

  const out = {
    FREE: [],
    PREMIUM: []
  };

  for (const word of words || []) {
    const row = normalizeWordRow(word, fallbackTier);
    if (!row) continue;

    const key = normalizeKey(row.text);
    if (seenByTier[row.tier].has(key)) continue;

    seenByTier[row.tier].add(key);
    out[row.tier].push(row.text);
  }

  return out;
}

function normalizeQuestion(question) {
  return {
    id: question.id,
    answer: question.answer,
    prompt: question.prompt || null,
    question: question.question || null,
    text: question.text || null,
    title: question.title || null,
    questionImageUrl: question.questionImageUrl || null,
    answerImageUrl: question.answerImageUrl || null,
    promptItems: Array.isArray(question.promptItems) ? question.promptItems : [],
    qrItems: Array.isArray(question.qrItems) ? question.qrItems : [],
    hints: Array.isArray(question.hints) ? question.hints : [],
    privateText: question.privateText || null,
    fixedPoints: question.fixedPoints || null,
    boardPoints: question.fixedPoints || null,
    difficulty: question.difficulty || 'MEDIUM',
    tier: cleanTier(question.tier)
  };
}

function buildCacheFromSeed(seed) {
  const packsMeta = [];
  const wordsByPack = {};
  const wordsByPackByTier = {};
  const wordPacksObject = {};
  const questionsByCategory = {};

  for (const pack of seed.WORD_PACKS || []) {
    const words = uniqueWords(pack.words || []);
    const tieredWords = uniqueWordsByTier(pack.words || [], pack.tier);
    const tieredWords = uniqueWordsByTier(pack.words || [], pack.tier);

    packsMeta.push({
      id: pack.id,
      slug: pack.slug || pack.id,
      label: pack.title,
      shortLabel: pack.shortTitle || pack.title,
      description: pack.description || '',
      icon: pack.icon || 'cards-outline',
      tier: cleanTier(pack.tier)
    });

    wordsByPack[pack.id] = words;
    wordsByPackByTier[pack.id] = tieredWords;
    wordPacksObject[pack.id] = words;
  }

  for (const question of seed.HINT_QUESTIONS || []) {
    if (!questionsByCategory[question.categoryId]) {
      questionsByCategory[question.categoryId] = [];
    }

    questionsByCategory[question.categoryId].push(normalizeQuestion(question));
  }

  return {
    packsMeta,
    wordsByPack,
    wordsByPackByTier,
    wordPacksObject,
    questionsByCategory
  };
}

async function loadContentCache() {
  const [packs, categories] = await Promise.all([
    prisma.wordPack.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        words: {
          where: { isActive: true },
          orderBy: [{ createdAt: 'asc' }]
        }
      }
    }),
    prisma.hintCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        questions: {
          where: { isActive: true },
          orderBy: [{ createdAt: 'asc' }]
        }
      }
    })
  ]);

  const packsMeta = [];
  const wordsByPack = {};
  const wordsByPackByTier = {};
  const wordPacksObject = {};
  const questionsByCategory = {};

  for (const pack of packs) {
    const words = uniqueWords(pack.words || []);

    packsMeta.push({
      id: pack.id,
      slug: pack.slug,
      label: pack.title,
      shortLabel: pack.shortTitle || pack.title,
      description: pack.description || '',
      icon: pack.icon || 'cards-outline',
      imageUrl: pack.imageUrl || null,
      tier: cleanTier(pack.tier)
    });

    wordsByPack[pack.id] = words;
    wordsByPackByTier[pack.id] = tieredWords;
    wordPacksObject[pack.id] = words;
  }

  for (const category of categories) {
    questionsByCategory[category.id] = (category.questions || []).map(normalizeQuestion);
  }

  if (packsMeta.length) {
    cache = {
      packsMeta,
      wordsByPack,
      wordsByPackByTier,
      wordPacksObject,
      questionsByCategory
    };
    cacheReady = true;
    lastLoadedAt = new Date();
  }

  return getContentCacheStats();
}

async function safeLoadContentCache() {
  try {
    return await loadContentCache();
  } catch (error) {
    console.warn('[content-cache] fallback:', error.message);
    return getContentCacheStats();
  }
}

function isValidWordPack(id) {
  return Boolean(cache.wordsByPack[String(id || '').trim()]);
}

function normalizeTierOption(options) {
  if (!options) return null;

  const value = typeof options === 'string'
    ? options
    : options.tier || options.contentTier || null;

  if (!value) return null;

  return cleanTier(value);
}

function getWordsForPack(id = DEFAULT_WORD_PACK, options = null) {
  const safeId = isValidWordPack(id) ? id : DEFAULT_WORD_PACK;
  const tier = normalizeTierOption(options);

  if (!tier) {
    return cache.wordsByPack[safeId] || [];
  }

  return cache.wordsByPackByTier?.[safeId]?.[tier] || [];
}

function getPackMeta(id = DEFAULT_WORD_PACK) {
  return cache.packsMeta.find((pack) => pack.id === id) || cache.packsMeta[0];
}

function getQuestionsForCategory(category) {
  return cache.questionsByCategory[String(category || '').trim()] || [];
}

function getContentCacheStats() {
  return {
    ready: cacheReady,
    lastLoadedAt,
    wordPacks: cache.packsMeta.length,
    words: Object.values(cache.wordsByPack).reduce((sum, words) => sum + words.length, 0),
    wordsByTier: Object.values(cache.wordsByPackByTier || {}).reduce((acc, tierMap) => {
      acc.FREE += Number(tierMap?.FREE?.length || 0);
      acc.PREMIUM += Number(tierMap?.PREMIUM?.length || 0);
      return acc;
    }, { FREE: 0, PREMIUM: 0 }),
    hintQuestionCategories: Object.keys(cache.questionsByCategory).length,
    hintQuestions: Object.values(cache.questionsByCategory).reduce((sum, questions) => sum + questions.length, 0)
  };
}

module.exports = {
  DEFAULT_WORD_PACK,
  WORD_PACKS_META: cache.packsMeta,
  WORD_PACKS: cache.wordPacksObject,
  loadContentCache,
  safeLoadContentCache,
  getContentCacheStats,
  getWordsForPack,
  getPackMeta,
  isValidWordPack,
  getQuestionsForCategory
};
