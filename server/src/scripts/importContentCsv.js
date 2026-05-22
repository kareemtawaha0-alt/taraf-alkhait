require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { prisma } = require('../db/prisma');

const ROOT = path.resolve(__dirname, '..', '..');
const IMPORT_DIR = path.join(ROOT, 'import');

const WORDS_FILE = process.env.WORDS_CSV || path.join(IMPORT_DIR, 'words.csv');
const HINT_QUESTIONS_FILE = process.env.HINT_QUESTIONS_CSV || path.join(IMPORT_DIR, 'hint_questions.csv');

const VALID_TIERS = new Set(['FREE', 'PREMIUM']);
const VALID_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);

function normalizeText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeKey(value) {
  return normalizeText(value).toLowerCase();
}

function parseBoolean(value, fallback = true) {
  const clean = String(value ?? '').trim().toLowerCase();

  if (!clean) return fallback;
  if (['true', '1', 'yes', 'y', 'active'].includes(clean)) return true;
  if (['false', '0', 'no', 'n', 'inactive'].includes(clean)) return false;

  return fallback;
}

function cleanTier(value) {
  const tier = String(value || 'FREE').trim().toUpperCase();
  return VALID_TIERS.has(tier) ? tier : 'FREE';
}

function cleanDifficulty(value) {
  const difficulty = String(value || 'MEDIUM').trim().toUpperCase();
  return VALID_DIFFICULTIES.has(difficulty) ? difficulty : 'MEDIUM';
}

function splitList(value) {
  const clean = normalizeText(value);

  if (!clean) return [];

  // اكتب العناصر مفصولة بـ | داخل CSV
  return clean
    .split('|')
    .map((item) => normalizeText(item))
    .filter(Boolean);
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
      continue;
    }

    current += char;
  }

  result.push(current);
  return result.map((value) => value.trim());
}

function parseCsv(text) {
  const lines = String(text || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith('#'));

  if (!lines.length) return [];

  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  const rows = [];

  for (const line of lines.slice(1)) {
    const values = parseCsvLine(line);
    const row = {};

    headers.forEach((header, index) => {
      row[header] = values[index] ?? '';
    });

    rows.push(row);
  }

  return rows;
}

function readCsvIfExists(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`[import] skipped missing file: ${filePath}`);
    return [];
  }

  return parseCsv(fs.readFileSync(filePath, 'utf8'));
}

function validateWordText(text) {
  const clean = normalizeText(text);

  if (!clean) {
    return { ok: false, reason: 'كلمة فارغة' };
  }

  if (clean.length > 32) {
    return { ok: false, reason: 'الكلمة طويلة أكثر من 32 حرف' };
  }

  // نسمح بكيانات واضحة من كلمتين مثل "ريال مدريد" و"محمد صلاح".
  // الممنوع عندنا هو التوليد العشوائي، وهذا السكربت لا يولد كلمات نهائياً.
  const wordCount = clean.split(' ').filter(Boolean).length;

  if (wordCount > 4) {
    return { ok: false, reason: 'النص طويل كعبارة وليس كلمة/كيان واضح' };
  }

  return { ok: true, text: clean };
}

async function importWords() {
  const rows = readCsvIfExists(WORDS_FILE);
  let createdOrUpdated = 0;
  let skipped = 0;

  for (const [index, row] of rows.entries()) {
    const packId = normalizeText(row.packId);
    const validation = validateWordText(row.text);
    const lineNumber = index + 2;

    if (!packId || !validation.ok) {
      skipped += 1;
      console.warn(`[words] skipped line ${lineNumber}: ${validation.reason || 'packId مفقود'}`);
      continue;
    }

    const pack = await prisma.wordPack.findUnique({ where: { id: packId } });

    if (!pack) {
      skipped += 1;
      console.warn(`[words] skipped line ${lineNumber}: packId غير موجود (${packId})`);
      continue;
    }

    const text = validation.text;
    const normalizedText = normalizeKey(text);

    await prisma.word.upsert({
      where: {
        packId_normalizedText: {
          packId,
          normalizedText
        }
      },
      update: {
        text,
        difficulty: cleanDifficulty(row.difficulty),
        tier: cleanTier(row.tier),
        isActive: parseBoolean(row.isActive, true)
      },
      create: {
        packId,
        text,
        normalizedText,
        difficulty: cleanDifficulty(row.difficulty),
        tier: cleanTier(row.tier),
        isActive: parseBoolean(row.isActive, true)
      }
    });

    createdOrUpdated += 1;
  }

  return { rows: rows.length, createdOrUpdated, skipped };
}

async function importHintQuestions() {
  const rows = readCsvIfExists(HINT_QUESTIONS_FILE);
  let createdOrUpdated = 0;
  let skipped = 0;

  for (const [index, row] of rows.entries()) {
    const lineNumber = index + 2;
    const id = normalizeText(row.id);
    const categoryId = normalizeText(row.categoryId);
    const answer = normalizeText(row.answer);

    if (!id || !categoryId || !answer) {
      skipped += 1;
      console.warn(`[hint] skipped line ${lineNumber}: id/categoryId/answer مطلوبين`);
      continue;
    }

    const category = await prisma.hintCategory.findUnique({ where: { id: categoryId } });

    if (!category) {
      skipped += 1;
      console.warn(`[hint] skipped line ${lineNumber}: categoryId غير موجود (${categoryId})`);
      continue;
    }

    const hints = [
      row.hint1,
      row.hint2,
      row.hint3,
      row.hint4,
      row.hint5,
      row.hint6
    ]
      .map((hint) => normalizeText(hint))
      .filter(Boolean);

    const promptItems = splitList(row.promptItems);
    const qrItems = splitList(row.qrItems);
    const fixedPoints = row.fixedPoints ? Number(row.fixedPoints) : null;

    await prisma.hintQuestion.upsert({
      where: { id },
      update: {
        categoryId,
        challengeType: normalizeText(row.challengeType) || category.challengeType,
        question: normalizeText(row.question) || null,
        prompt: normalizeText(row.prompt) || null,
        text: normalizeText(row.text) || null,
        title: normalizeText(row.title) || null,
        questionImageUrl: normalizeText(row.questionImageUrl) || null,
        answer,
        answerImageUrl: normalizeText(row.answerImageUrl) || null,
        hints,
        promptItems,
        qrItems,
        privateText: normalizeText(row.privateText) || null,
        fixedPoints: Number.isFinite(fixedPoints) ? fixedPoints : null,
        difficulty: cleanDifficulty(row.difficulty),
        tier: cleanTier(row.tier),
        isActive: parseBoolean(row.isActive, true)
      },
      create: {
        id,
        categoryId,
        challengeType: normalizeText(row.challengeType) || category.challengeType,
        question: normalizeText(row.question) || null,
        prompt: normalizeText(row.prompt) || null,
        text: normalizeText(row.text) || null,
        title: normalizeText(row.title) || null,
        questionImageUrl: normalizeText(row.questionImageUrl) || null,
        answer,
        answerImageUrl: normalizeText(row.answerImageUrl) || null,
        hints,
        promptItems,
        qrItems,
        privateText: normalizeText(row.privateText) || null,
        fixedPoints: Number.isFinite(fixedPoints) ? fixedPoints : null,
        difficulty: cleanDifficulty(row.difficulty),
        tier: cleanTier(row.tier),
        isActive: parseBoolean(row.isActive, true)
      }
    });

    createdOrUpdated += 1;
  }

  return { rows: rows.length, createdOrUpdated, skipped };
}

async function main() {
  console.log('[import] starting...');
  console.log('[import] words file:', WORDS_FILE);
  console.log('[import] hint questions file:', HINT_QUESTIONS_FILE);

  const [wordsResult, hintResult] = await Promise.all([
    importWords(),
    importHintQuestions()
  ]);

  console.log('[import] done');
  console.log({ words: wordsResult, hintQuestions: hintResult });

  console.log('');
  console.log('الخطوة التالية:');
  console.log('1) أعد تشغيل السيرفر حتى يعيد تحميل content cache.');
  console.log('2) شغل: npm run content:test');
}

main()
  .catch((error) => {
    console.error('[import] failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
