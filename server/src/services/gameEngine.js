const {
  GAME_STATUS,
  GAME_TYPES,
  TEAMS,
  PLAYER_ROLES,
  WORD_TYPES,
  GAME_LIMITS,
  HINT_PHASES,
  HINT_CATEGORIES,
  HINT_CHALLENGES: SHARED_HINT_CHALLENGES,
  HINT_POINTS,
  HINT_CATEGORY_OPTIONS,
  HINT_CHALLENGE_POINTS: SHARED_HINT_CHALLENGE_POINTS
} = require('@almokhber/shared');
const { makeId, makeLobbyCode, shuffle, pickUnique } = require('../utils/random');
const {
  DEFAULT_WORD_PACK,
  getWordsForPack,
  isValidWordPack
} = require('../data/wordPacks');
const { getQuestionsForCategory } = require('../data/hintQuestions');

const HINT_CHALLENGES = SHARED_HINT_CHALLENGES || {
  QUICK_THINKING: 'QUICK_THINKING',
  EMOJI: 'EMOJI',
  CLASSIC_HINT: 'CLASSIC_HINT',
  ACTING: 'ACTING',
  GENERAL_QUESTIONS: 'GENERAL_QUESTIONS',
  MEMORY: 'MEMORY',
  REVERSE: 'REVERSE',
  GUESS_PLAYER: 'GUESS_PLAYER',
  COMMON_CLUB: 'COMMON_CLUB',
  WORD_BY_WORD: 'WORD_BY_WORD',
  FOOTBALL_HINT: 'FOOTBALL_HINT',
  CLASSIC_HINT_FOOTBALL: 'CLASSIC_HINT_FOOTBALL'
};

const HINT_CHALLENGE_POINTS = SHARED_HINT_CHALLENGE_POINTS || {
  FIRST_20_SECONDS: 40,
  SECOND_20_SECONDS: 30,
  LAST_20_SECONDS: 20,
  WORD_BY_WORD: 30,
  REVERSE_SUCCESS: 20,
  REVERSE_FAIL_PENALTY: -20,
  REVERSE_PICKER_BONUS_ON_FAIL: 20,
  REVERSE_MAX_USES_PER_TEAM: 2,
  STEAL_AFTER_SECONDS: 60,
  STEAL_WINDOW_SECONDS: 15,
  STEAL_POINTS: 10
};

const HINT_CHALLENGE_SECONDS = 60;
const HINT_MEMORY_PREVIEW_SECONDS = 15;
const HINT_STEAL_AFTER_SECONDS = HINT_CHALLENGE_POINTS.STEAL_AFTER_SECONDS || 60;
const HINT_STEAL_WINDOW_SECONDS = HINT_CHALLENGE_POINTS.STEAL_WINDOW_SECONDS || 15;
const HINT_STEAL_POINTS = HINT_CHALLENGE_POINTS.STEAL_POINTS || 10;
const HINT_BOARD_POINTS = [20, 40, 60];
const CLASSIC_HINT_START_POINTS = 60;
const CLASSIC_HINT_STEP_POINTS = 10;
const CLASSIC_HINT_MIN_POINTS = 20;
const HINT_BOARD_CATEGORY_COUNT = 6;

const HINT_POWER_UPS = {
  DOUBLE: 'DOUBLE',
  PIT: 'PIT',
  FRIEND: 'FRIEND',
  STEAL: 'STEAL'
};

const HINT_POWER_UP_LIMIT = 3;
const PRE_QUESTION_POWER_UPS = [
  HINT_POWER_UPS.DOUBLE,
  HINT_POWER_UPS.PIT,
  HINT_POWER_UPS.STEAL
];


// تثبيت مباشر للوحة كلمة حتى لا تعتمد على نسخة @almokhber/shared القديمة داخل node_modules.
// 7 أعمدة × 5 صفوف = 35 كرت
const CODENAMES_BOARD_LIMITS = {
  GRID_COLUMNS: 7,
  GRID_ROWS: 5,
  GRID_SIZE: 35,
  RED_WORDS: 13,
  BLUE_WORDS: 13,
  NEUTRAL_WORDS: 7,
  ASSASSIN_WORDS: 2
};

const CLASSIC_HINT_CATEGORY_POOL = [
  HINT_CATEGORIES.WHO_AM_I,
  HINT_CATEGORIES.FOOTBALL_PLAYER,
  HINT_CATEGORIES.WHERE_AM_I,
  HINT_CATEGORIES.WHAT_AM_I,
  HINT_CATEGORIES.QURAN_SURAH,
  HINT_CATEGORIES.WHO_SAID_IT,
  HINT_CATEGORIES.FOOTBALL_CLUB,
  HINT_CATEGORIES.MOVIE_SERIES,
  HINT_CATEGORIES.CONNECTION,
  HINT_CATEGORIES.COMPLETE_SERIES
];

const GUESS_PLAYER_QR_POOL = [
  'ليونيل ميسي',
  'كريستيانو رونالدو',
  'نيمار',
  'كيليان مبابي',
  'محمد صلاح',
  'لوكا مودريتش',
  'كريم بنزيما',
  'إرلينغ هالاند',
  'كيفن دي بروين',
  'فينيسيوس جونيور',
  'جود بيلينغهام',
  'روبرت ليفاندوفسكي',
  'زلاتان إبراهيموفيتش',
  'رونالدينيو',
  'زيدان',
  'رونالدو البرازيلي'
];

const HINT_CHALLENGE_QUESTIONS = {
  [HINT_CHALLENGES.QUICK_THINKING]: [
    {
      id: 'quick_1',
      answer: 'أي 5 إجابات صحيحة',
      promptItems: ['اذكروا 5 أشياء موجودة في المطبخ'],
      hints: ['ابدأوا الآن', 'لا تكرروا نفس الإجابة', 'أي إجابة منطقية تنحسب', 'المدير يقرر صحة الإجابات']
    },
    {
      id: 'quick_2',
      answer: 'أي 4 أندية صحيحة',
      promptItems: ['اذكروا 4 أندية فازت بدوري أبطال أوروبا'],
      hints: ['الوقت بدأ', 'الأندية القديمة تنحسب', 'لا تكرروا النادي', 'المدير يقرر صحة الإجابات']
    }
  ],
  [HINT_CHALLENGES.EMOJI]: [
    {
      id: 'emoji_1',
      answer: 'دب قطبي',
      promptItems: ['🧊', '🐻'],
      hints: ['فكروا بالكلمتين مع بعض', 'حيوان', 'له علاقة بالبرد', 'يعيش في المناطق القطبية']
    },
    {
      id: 'emoji_2',
      answer: 'الملك الأسد',
      promptItems: ['👑', '🦁'],
      hints: ['عمل مشهور', 'فيه حيوان', 'فيلم كرتوني', 'العنوان من كلمتين']
    }
  ],
  [HINT_CHALLENGES.ACTING]: [
    {
      id: 'acting_1',
      answer: 'حارس مرمى',
      promptItems: ['امسح QR وشوف كلمة التمثيل'],
      hints: ['بدون كلام', 'مسموح حركة فقط', 'الفريق يخمن', 'المدير يكشف الإجابة']
    },
    {
      id: 'acting_2',
      answer: 'واحد ضيع ضربة جزاء',
      promptItems: ['امسح QR وشوف المشهد'],
      hints: ['بدون كلام', 'مثّل الموقف', 'مسموح تعابير الوجه', 'الفريق يخمن']
    }
  ],
  [HINT_CHALLENGES.GENERAL_QUESTIONS]: [
    {
      id: 'general_1',
      answer: 'نهر النيل',
      promptItems: ['ما أطول نهر في العالم؟'],
      hints: ['جغرافيا', 'يمر في مصر', 'من أشهر أنهار العالم', 'الجواب من كلمتين']
    },
    {
      id: 'general_2',
      answer: 'الذهب',
      promptItems: ['ما العنصر الكيميائي رمزه Au؟'],
      hints: ['عنصر ثمين', 'لونه أصفر', 'يستخدم في الحلي', 'رمزه Au']
    }
  ],
  [HINT_CHALLENGES.MEMORY]: [
    {
      id: 'memory_1',
      answer: 'قلم، مفتاح، كوب، ساعة، كرة',
      promptItems: ['قلم', 'مفتاح', 'كوب', 'ساعة', 'كرة'],
      hints: ['احفظوا الترتيب خلال 15 ثانية', 'بعدها قولوا العناصر بالترتيب', 'أي تبديل يعتبر خطأ', 'المدير يعتمد النتيجة']
    },
    {
      id: 'memory_2',
      answer: 'أحمر، أزرق، أخضر، أصفر، أسود',
      promptItems: ['أحمر', 'أزرق', 'أخضر', 'أصفر', 'أسود'],
      hints: ['احفظوا ترتيب الألوان', 'لديكم 15 ثانية', 'قولوا الترتيب كامل', 'المدير يعتمد النتيجة']
    }
  ],
  [HINT_CHALLENGES.REVERSE]: [
    {
      id: 'reverse_1',
      answer: 'عمّان',
      promptItems: ['ما عاصمة الأردن؟'],
      hints: ['السؤال للخصم', 'إذا جاوبوا يأخذون 20', 'إذا فشلوا ينقصون 20', 'الفريق الذي اختارها يأخذ 20 عند فشل الخصم']
    }
  ],
  [HINT_CHALLENGES.GUESS_PLAYER]: [
    {
      id: 'guess_player_1',
      answer: 'لاعب مختلف لكل فريق داخل QR الفريق',
      promptItems: [],
      hints: ['كل فريق يمسح QR الخاص فيه', 'الأحمر والأزرق يأخذون لاعبين مختلفين', 'لا تقولوا الاسم مباشرة', 'الأسرع يفوز']
    },
    {
      id: 'guess_player_2',
      answer: 'لاعب مختلف لكل فريق داخل QR الفريق',
      promptItems: [],
      hints: ['تحدي فريق ضد فريق', 'كل فريق عنده QR مختلف', 'المعلومات تكون بالكلام', 'الأسرع يفوز']
    }
  ],
  [HINT_CHALLENGES.COMMON_CLUB]: [
    {
      id: 'common_club_1',
      answer: 'باريس سان جيرمان',
      promptItems: ['ميسي', 'نيمار', 'مبابي'],
      hints: ['ابحثوا عن النادي المشترك', 'كلهم لعبوا له', 'نادي فرنسي', 'اسمه من ثلاث كلمات']
    },
    {
      id: 'common_club_2',
      answer: 'ريال مدريد',
      promptItems: ['رونالدو', 'راموس', 'بنزيما', 'مودريتش'],
      hints: ['نادي مشترك', 'إسباني', 'ملكي', 'الأبيض']
    }
  ],
  [HINT_CHALLENGES.WORD_BY_WORD]: [
    {
      id: 'word_by_word_1',
      answer: 'سانتي كازورلا',
      promptItems: ['QR للاعب من كل فريق'],
      hints: ['كل لاعب يقول كلمة واحدة فقط', 'بعد كل كلمة يحق للفريق التخمين', 'نفس اللاعب يظهر للطرفين', 'الفائز يأخذ 30 نقطة']
    },
    {
      id: 'word_by_word_2',
      answer: 'مسعود أوزيل',
      promptItems: ['QR للاعب من كل فريق'],
      hints: ['كلمة بكلمة', 'لا تقولوا الاسم', 'التلميحات بالتناوب', 'الأسرع يفوز']
    }
  ]
};

const games = new Map();
const timers = new Map();

const ROOM_CLEANUP_EMPTY_MS = Number(process.env.ROOM_CLEANUP_EMPTY_MS || 3 * 60 * 60 * 1000);
const ROOM_CLEANUP_FINISHED_MS = Number(process.env.ROOM_CLEANUP_FINISHED_MS || 6 * 60 * 60 * 1000);
const ROOM_CLEANUP_MAX_AGE_MS = Number(process.env.ROOM_CLEANUP_MAX_AGE_MS || 24 * 60 * 60 * 1000);

function toTimeMs(value) {
  const time = new Date(value || 0).getTime();
  return Number.isFinite(time) ? time : 0;
}

function touchGame(game) {
  if (game) {
    game.lastActivityAt = new Date().toISOString();
  }

  return game;
}

function getConnectedRealPlayers(game) {
  if (!game || !Array.isArray(game.players)) return [];

  return game.players.filter((player) => player.isConnected && !isDisplayOnlyPlayer(player));
}

function cleanupOldRooms(options = {}) {
  const now = Date.now();
  const emptyMs = Number(options.emptyMs || ROOM_CLEANUP_EMPTY_MS);
  const finishedMs = Number(options.finishedMs || ROOM_CLEANUP_FINISHED_MS);
  const maxAgeMs = Number(options.maxAgeMs || ROOM_CLEANUP_MAX_AGE_MS);
  const removedRooms = [];

  for (const [lobbyCode, game] of games.entries()) {
    const createdAtMs = toTimeMs(game.createdAt) || now;
    const lastActivityAtMs = toTimeMs(game.lastActivityAt || game.createdAt) || createdAtMs;
    const connectedCount = getConnectedRealPlayers(game).length;

    let reason = '';

    if (connectedCount === 0 && now - lastActivityAtMs >= emptyMs) {
      reason = 'empty';
    } else if (game.status === GAME_STATUS.FINISHED && now - lastActivityAtMs >= finishedMs) {
      reason = 'finished';
    } else if (now - createdAtMs >= maxAgeMs) {
      reason = 'max_age';
    }

    if (!reason) continue;

    stopTimer(lobbyCode);
    games.delete(lobbyCode);
    removedRooms.push({
      lobbyCode,
      reason,
      status: game.status,
      gameType: game.gameType,
      connectedCount,
      ageMinutes: Math.round((now - createdAtMs) / 60000),
      idleMinutes: Math.round((now - lastActivityAtMs) / 60000)
    });
  }

  return {
    checked: games.size + removedRooms.length,
    removed: removedRooms.length,
    active: games.size,
    removedRooms
  };
}


function createError(message) {
  const err = new Error(message);
  err.publicMessage = message;
  return err;
}

function createRejoinCandidatesError(message, candidates = []) {
  const err = createError(message);
  err.rejoinCandidates = candidates;
  return err;
}

function sanitizeNickname(nickname) {
  return String(nickname || '').trim().replace(/\s+/g, ' ').slice(0, 18);
}

function ensureNickname(nickname) {
  const clean = sanitizeNickname(nickname);
  if (clean.length < 2) throw createError('اكتب اسماً من حرفين على الأقل.');
  return clean;
}

function sanitizeTeamName(name, fallback) {
  const clean = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 18);
  return clean.length >= 2 ? clean : fallback;
}

function sanitizeGameName(name, fallback = 'تحدي الهنت') {
  const clean = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  return clean.length >= 2 ? clean : fallback;
}

function generateUniqueLobbyCode() {
  let code = makeLobbyCode();
  while (games.has(code)) code = makeLobbyCode();
  return code;
}

function normalizeGameType(value) {
  return value === GAME_TYPES.HINT ? GAME_TYPES.HINT : GAME_TYPES.CODENAMES;
}

function isDisplayOnlyPayload(payload = {}) {
  return payload.displayOnly === true || payload.isDisplayMode === true;
}

function isDisplayOnlyPlayer(player = {}) {
  return (
    player.displayOnly === true ||
    player.isDisplayMode === true ||
    (
      !player.role &&
      !player.team &&
      String(player.nickname || '').trim() === 'شاشة عرض'
    )
  );
}

function removeDisplayOnlyPlayers(game) {
  if (!game || !Array.isArray(game.players)) return;

  game.players = game.players.filter((player) => !isDisplayOnlyPlayer(player));
}

function otherTeam(team) {
  return team === TEAMS.RED ? TEAMS.BLUE : TEAMS.RED;
}

function createHintPowerUpTeamState() {
  return {
    used: {
      [HINT_POWER_UPS.DOUBLE]: false,
      [HINT_POWER_UPS.PIT]: false,
      [HINT_POWER_UPS.FRIEND]: false,
      [HINT_POWER_UPS.STEAL]: false
    },
    usedCount: 0
  };
}

function createHintPowerUpsState() {
  return {
    [TEAMS.RED]: createHintPowerUpTeamState(),
    [TEAMS.BLUE]: createHintPowerUpTeamState()
  };
}

function normalizeHintPowerUp(value) {
  const clean = String(value || '').trim().toUpperCase();

  if (clean === 'DOUBLE' || clean === 'DOUBLE_POINTS' || clean === 'X2') {
    return HINT_POWER_UPS.DOUBLE;
  }

  if (clean === 'PIT' || clean === 'HOLE' || clean === 'TRAP') {
    return HINT_POWER_UPS.PIT;
  }

  if (clean === 'FRIEND' || clean === 'ASK_FRIEND' || clean === 'HELP_FRIEND') {
    return HINT_POWER_UPS.FRIEND;
  }

  if (clean === 'STEAL' || clean === 'STEAL_TURN' || clean === 'TURN_STEAL') {
    return HINT_POWER_UPS.STEAL;
  }

  return null;
}

function ensureHintPowerUps(game) {
  if (!game.hint) {
    game.hint = createEmptyHintState();
  }

  if (!game.hint.powerUps || typeof game.hint.powerUps !== 'object') {
    game.hint.powerUps = createHintPowerUpsState();
  }

  [TEAMS.RED, TEAMS.BLUE].forEach((team) => {
    if (!game.hint.powerUps[team] || typeof game.hint.powerUps[team] !== 'object') {
      game.hint.powerUps[team] = createHintPowerUpTeamState();
    }

    if (!game.hint.powerUps[team].used || typeof game.hint.powerUps[team].used !== 'object') {
      game.hint.powerUps[team].used = {};
    }

    Object.values(HINT_POWER_UPS).forEach((powerUp) => {
      game.hint.powerUps[team].used[powerUp] = game.hint.powerUps[team].used[powerUp] === true;
    });

    game.hint.powerUps[team].usedCount = Object.values(HINT_POWER_UPS).filter(
      (powerUp) => game.hint.powerUps[team].used[powerUp] === true
    ).length;
  });

  if (!game.hint.currentPowerUp) {
    game.hint.currentPowerUp = null;
  }

  if (!game.hint.stealMode) {
    game.hint.stealMode = null;
  }
}

function getHintPowerUpTeamState(game, team) {
  ensureHintPowerUps(game);
  return game.hint.powerUps[team] || createHintPowerUpTeamState();
}

function isHintPowerUpLocked(game, team, powerUp) {
  const state = getHintPowerUpTeamState(game, team);
  const used = state.used?.[powerUp] === true;
  const usedCount = Number(state.usedCount || 0);

  return !used && usedCount >= HINT_POWER_UP_LIMIT;
}

function consumeHintPowerUp(game, team, powerUp, timing) {
  if (![TEAMS.RED, TEAMS.BLUE].includes(team)) {
    throw createError('الفريق غير صحيح.');
  }

  const normalized = normalizeHintPowerUp(powerUp);

  if (!normalized) {
    throw createError('وسيلة المساعدة غير صحيحة.');
  }

  ensureHintPowerUps(game);

  const state = getHintPowerUpTeamState(game, team);

  if (state.used?.[normalized]) {
    throw createError('هذه الوسيلة مستخدمة بالفعل.');
  }

  if (isHintPowerUpLocked(game, team, normalized)) {
    throw createError('استخدمتم 3 وسائل بالفعل، الوسيلة الرابعة مغلقة.');
  }

  if (timing === 'before_question' && !PRE_QUESTION_POWER_UPS.includes(normalized)) {
    throw createError('هذه الوسيلة تستخدم أثناء السؤال فقط.');
  }

  if (timing === 'during_question' && normalized !== HINT_POWER_UPS.FRIEND) {
    throw createError('هذه الوسيلة لازم تتفعل قبل اختيار السؤال.');
  }

  state.used[normalized] = true;
  state.usedCount = Object.values(HINT_POWER_UPS).filter(
    (item) => state.used[item] === true
  ).length;

  return normalized;
}

function clearCurrentHintQuestionState(game) {
  game.hint.phase = HINT_PHASES.CHOOSE_CATEGORY;
  game.hint.currentCategory = null;
  game.hint.sourceCategory = null;
  game.hint.currentQuestion = null;
  game.hint.currentHintIndex = 0;
  game.hint.currentQuestionStartedAt = null;
  game.hint.answerRevealed = false;
  game.hint.currentPowerUp = null;
}

function moveToHintCategoryChoice(game, nextTurn) {
  game.currentTurn = nextTurn;
  clearCurrentHintQuestionState(game);
}



function isDrawAndGuessCategory(category) {
  const value = String(category || '').trim().toUpperCase();

  return (
    value.includes('DRAW') ||
    value.includes('DRAW_GUESS') ||
    value.includes('DRAW_AND_GUESS') ||
    value.includes('DRAWING') ||
    value.includes('PICTIONARY') ||
    value.includes('ارسم') ||
    value.includes('رسم')
  );
}

function isFootballHintCategory(category) {
  return (
    category === HINT_CHALLENGES.FOOTBALL_HINT ||
    category === HINT_CHALLENGES.CLASSIC_HINT_FOOTBALL ||
    category === 'FOOTBALL_HINT' ||
    category === 'CLASSIC_HINT_FOOTBALL' ||
    category === 'classic_hint_football'
  );
}

function isClassicHintCategory(category) {
  return (
    category === HINT_CHALLENGES.CLASSIC_HINT ||
    isFootballHintCategory(category) ||
    Object.values(HINT_CATEGORIES).includes(category)
  );
}

function getRawElapsedSeconds(startedAt) {
  if (!startedAt) return 0;
  const startedMs = new Date(startedAt).getTime();
  if (!Number.isFinite(startedMs)) return 0;
  return Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
}

function getElapsedChallengeSeconds(category, startedAt) {
  const rawElapsed = getRawElapsedSeconds(startedAt);

  if (category === HINT_CHALLENGES.MEMORY) {
    return Math.max(0, rawElapsed - HINT_MEMORY_PREVIEW_SECONDS);
  }

  return rawElapsed;
}

function getTimedChallengePoints(category, startedAt) {
  // النقاط الآن تأتي من خانة اللوحة المختارة.
  // التايمر فقط يعد تصاعدي ولا يحدد النقاط ولا يفتح سرقة.
  return 0;
}

function getClassicHintPoints(hintIndex = 0) {
  return Math.max(
    CLASSIC_HINT_MIN_POINTS,
    CLASSIC_HINT_START_POINTS - (Number(hintIndex || 0) * CLASSIC_HINT_STEP_POINTS)
  );
}

function isStealChallengeCategory(category) {
  return (
    !isClassicHintCategory(category) &&
    category !== HINT_CHALLENGES.REVERSE &&
    category !== HINT_CHALLENGES.WORD_BY_WORD
  );
}

function addHintScore(game, team, points) {
  if (!team || ![TEAMS.RED, TEAMS.BLUE].includes(team)) return;
  game.hint.scores[team] = (game.hint.scores[team] || 0) + Number(points || 0);
}

function isHintBoardComplete(game) {
  const board = game.hint?.board;

  if (!board) return false;

  const totalCount = Number(board.totalCount || 0);
  const completedCount = Number(board.completedCount || 0);

  return totalCount > 0 && completedCount >= totalCount;
}

function getFinalHintResult(game) {
  const redScore = Number(game.hint?.scores?.[TEAMS.RED] || 0);
  const blueScore = Number(game.hint?.scores?.[TEAMS.BLUE] || 0);
  const redName = game.teamNames?.[TEAMS.RED] || 'الفريق الأول';
  const blueName = game.teamNames?.[TEAMS.BLUE] || 'الفريق الثاني';

  if (redScore > blueScore) {
    return {
      winner: TEAMS.RED,
      reason: `انتهت الأسئلة، ${redName} الأعلى نقاطاً: ${redScore} مقابل ${blueScore}.`
    };
  }

  if (blueScore > redScore) {
    return {
      winner: TEAMS.BLUE,
      reason: `انتهت الأسئلة، ${blueName} الأعلى نقاطاً: ${blueScore} مقابل ${redScore}.`
    };
  }

  return {
    winner: null,
    reason: `انتهت الأسئلة بتعادل الفريقين: ${redScore} - ${blueScore}.`
  };
}

function getPlayableHintCategoryIds() {
  const fromOptions = Array.isArray(HINT_CATEGORY_OPTIONS)
    ? HINT_CATEGORY_OPTIONS
        .filter((category) => !category.comingSoon)
        .map((category) => category.id)
        .filter(Boolean)
    : [];

  const fallback = Object.values(HINT_CHALLENGES);
  return fromOptions.length ? fromOptions : fallback;
}

function sanitizeSelectedHintCategories(input) {
  const picked = [];

  for (const categoryId of Array.isArray(input) ? input : []) {
    const cleanId = String(categoryId || '').trim();

    if (!cleanId || cleanId === HINT_CHALLENGES.REVERSE) {
      continue;
    }

    if (!picked.includes(cleanId)) {
      picked.push(cleanId);
    }

    if (picked.length >= HINT_BOARD_CATEGORY_COUNT) break;
  }

  if (picked.length !== HINT_BOARD_CATEGORY_COUNT) {
    throw createError('اختار 6 فئات بالضبط قبل بدء اللعبة.');
  }

  return picked;
}

function createHintBoard(selectedCategories) {
  return {
    points: [...HINT_BOARD_POINTS],
    categories: selectedCategories.map((categoryId) => ({
      categoryId,
      slots: [TEAMS.RED, TEAMS.BLUE].flatMap((team) =>
        HINT_BOARD_POINTS.map((points) => ({
          team,
          points,
          status: 'available',
          questionId: null,
          result: null
        }))
      )
    })),
    currentSelection: null,
    completedCount: 0,
    totalCount: selectedCategories.length * HINT_BOARD_POINTS.length * 2
  };
}

function findHintBoardCategory(game, categoryId) {
  return game.hint?.board?.categories?.find((item) => item.categoryId === categoryId) || null;
}

function findHintBoardSlot(game, categoryId, team, points) {
  const boardCategory = findHintBoardCategory(game, categoryId);

  if (!boardCategory) return null;

  return (boardCategory.slots || []).find(
    (slot) => slot.team === team && Number(slot.points) === Number(points)
  ) || null;
}

function finalizeActiveHintBoardSlot(game, result = {}) {
  const selection = game.hint?.board?.currentSelection;

  if (!selection) return;

  const slot = findHintBoardSlot(game, selection.category, selection.team, selection.points);

  if (slot && slot.status === 'active') {
    slot.status = 'played';
    slot.questionId = game.hint.currentQuestion?.id || null;
    slot.result = {
      ...result,
      playedAt: new Date().toISOString()
    };
    game.hint.board.completedCount = (game.hint.board.categories || []).reduce((count, category) => {
      return count + (category.slots || []).filter((item) => item.status === 'played').length;
    }, 0);
  }

  game.hint.board.currentSelection = null;
}

function createUsedHintIds() {
  return [
    ...Object.values(HINT_CATEGORIES),
    ...Object.values(HINT_CHALLENGES)
  ].reduce((acc, category) => {
    acc[category] = [];
    return acc;
  }, {});
}

function createEmptyHintState() {
  return {
    phase: HINT_PHASES.SETUP,
    winningMode: 'highest_score_after_questions',
    contentTier: 'FREE',
    premiumHostUserId: null,
    premiumUsedQuestionIds: [],
    scores: {
      [TEAMS.RED]: 0,
      [TEAMS.BLUE]: 0
    },
    currentCategory: null,
    sourceCategory: null,
    currentQuestion: null,
    currentHintIndex: 0,
    currentQuestionStartedAt: null,
    challengeSeconds: HINT_CHALLENGE_SECONDS,
    memoryPreviewSeconds: HINT_MEMORY_PREVIEW_SECONDS,
    answerRevealed: false,
    usedQuestionIds: createUsedHintIds(),
    usedAnswerKeys: {},
    reverseUses: {
      [TEAMS.RED]: 0,
      [TEAMS.BLUE]: 0
    },
    powerUps: createHintPowerUpsState(),
    currentPowerUp: null,
    stealMode: null,
    selectedCategories: [],
    preloadImageUrls: [],
    preparedQuestions: {},
    board: null,
    lastAward: null
  };
}

function createGame(gameType = GAME_TYPES.CODENAMES) {
  const lobbyCode = generateUniqueLobbyCode();

  const game = {
    id: makeId('game_'),
    lobbyCode,
    gameType: normalizeGameType(gameType),
    gameName: normalizeGameType(gameType) === GAME_TYPES.HINT ? 'تحدي الهنت' : 'كلمة',
    hostClientId: null,
    status: GAME_STATUS.WAITING,
    currentTurn: TEAMS.RED,
    timer: GAME_LIMITS.TURN_SECONDS,
    remainingTime: GAME_LIMITS.TURN_SECONDS,
    clue: null,
    selectorClientId: null,
    clueGuessesRemaining: 0,
    wordPack: DEFAULT_WORD_PACK,
    contentTier: 'FREE',
    premiumHostUserId: null,
    teamNames: {
      [TEAMS.RED]: 'الفريق الأول',
      [TEAMS.BLUE]: 'الفريق الثاني'
    },
    hint: createEmptyHintState(),
    restartVotes: [],
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    players: [],
    gameWords: [],
    winner: null,
    reason: null
  };

  games.set(lobbyCode, game);
  return game;
}

function getGame(lobbyCode) {
  const code = String(lobbyCode || '').trim().toUpperCase();
  const game = games.get(code);

  if (!game) throw createError('الغرفة غير موجودة. تأكد من الكود.');

  touchGame(game);
  removeDisplayOnlyPlayers(game);

  if (!Array.isArray(game.restartVotes)) {
    game.restartVotes = [];
  }

  if (!game.gameType) {
    game.gameType = GAME_TYPES.CODENAMES;
  }

  if (!game.gameName) {
    game.gameName = game.gameType === GAME_TYPES.HINT ? 'تحدي الهنت' : 'كلمة';
  }

  if (!game.contentTier) {
    game.contentTier = 'FREE';
  }

  if (!game.teamNames) {
    game.teamNames = {
      [TEAMS.RED]: 'الفريق الأول',
      [TEAMS.BLUE]: 'الفريق الثاني'
    };
  }

  if (!game.hint) {
    game.hint = createEmptyHintState();
  }

  if (!game.hint.usedQuestionIds) {
    game.hint.usedQuestionIds = createUsedHintIds();
  }

  if (!game.hint.usedAnswerKeys || typeof game.hint.usedAnswerKeys !== 'object') {
    game.hint.usedAnswerKeys = {};
  }

  if (!game.hint.reverseUses) {
    game.hint.reverseUses = {
      [TEAMS.RED]: 0,
      [TEAMS.BLUE]: 0
    };
  }

  ensureHintPowerUps(game);

  if (!game.hint.challengeSeconds) {
    game.hint.challengeSeconds = HINT_CHALLENGE_SECONDS;
  }

  if (!game.hint.memoryPreviewSeconds) {
    game.hint.memoryPreviewSeconds = HINT_MEMORY_PREVIEW_SECONDS;
  }

  if (!Array.isArray(game.hint.selectedCategories)) {
    game.hint.selectedCategories = [];
  }

  if (!Array.isArray(game.hint.premiumUsedQuestionIds)) {
    game.hint.premiumUsedQuestionIds = [];
  }

  return game;
}

function assertGameType(game, gameType) {
  if (game.gameType !== gameType) {
    throw createError(gameType === GAME_TYPES.HINT ? 'هذه الغرفة ليست لعبة هنت.' : 'هذه الغرفة ليست لعبة كودنيمز.');
  }
}

function findPlayer(game, clientId) {
  return game.players.find((player) => player.clientId === clientId);
}

function assertPlayerInRoom(game, clientId) {
  const player = findPlayer(game, clientId);
  if (!player) throw createError('أنت لست داخل الغرفة.');
  if (!player.isConnected) throw createError('أنت غير متصل داخل الغرفة.');
  return player;
}

function assertHost(game, clientId) {
  assertPlayerInRoom(game, clientId);
  if (game.hostClientId !== clientId) {
    throw createError('صاحب الغرفة فقط يقدر يعمل هذا الإجراء.');
  }
}

function getConnectedPlayers(game) {
  return game.players.filter((player) => player.isConnected);
}

function getConnectedRestartVotes(game) {
  const connectedIds = new Set(getConnectedPlayers(game).map((player) => player.clientId));
  return (game.restartVotes || []).filter((clientId) => connectedIds.has(clientId));
}

function getServerTeamLabel(game, team) {
  const customName = String(game?.teamNames?.[team] || '').trim();

  if (customName) return customName;
  if (team === TEAMS.RED) return 'الفريق الأول';
  if (team === TEAMS.BLUE) return 'الفريق الثاني';

  return 'الفريق';
}

function getServerRoleLabel(role) {
  if (role === PLAYER_ROLES.SPYMASTER) return 'ليدر';
  if (role === PLAYER_ROLES.AGENT) return 'لاعب';
  return 'لاعب';
}

function getDisconnectedRejoinCandidates(game) {
  if (!game || !Array.isArray(game.players)) return [];

  return game.players
    .filter((player) => !player.isConnected && player.team && player.role)
    .map((player) => {
      const teamName = getServerTeamLabel(game, player.team);
      const roleLabel = getServerRoleLabel(player.role);
      const nickname = String(player.nickname || '').trim() || 'لاعب سابق';

      return {
        id: player.id,
        clientId: player.clientId,
        nickname,
        team: player.team,
        teamName,
        role: player.role,
        roleLabel,
        label: `${nickname} · ${roleLabel} ${teamName}`
      };
    });
}

function restoreDisconnectedPlayer(game, player, nextClientId, socketId) {
  if (!player) return null;

  const previousClientId = player.clientId;

  player.clientId = nextClientId;
  player.socketId = socketId;
  player.isConnected = true;

  if (game.hostClientId === previousClientId) {
    game.hostClientId = nextClientId;
  }

  if (game.selectorClientId === previousClientId) {
    game.selectorClientId = nextClientId;
  }

  if (Array.isArray(game.restartVotes)) {
    game.restartVotes = game.restartVotes.map((voteClientId) =>
      voteClientId === previousClientId ? nextClientId : voteClientId
    );
  }

  return player;
}

function getCodenamesPauseState(game) {
  if (
    !game ||
    game.gameType !== GAME_TYPES.CODENAMES ||
    game.status !== GAME_STATUS.PLAYING
  ) {
    return {
      active: false,
      reason: null,
      team: null,
      role: null,
      playerName: null,
      message: ''
    };
  }

  for (const team of [TEAMS.RED, TEAMS.BLUE]) {
    const teamName = getServerTeamLabel(game, team);
    const spymaster = game.players.find(
      (player) => player.team === team && player.role === PLAYER_ROLES.SPYMASTER
    );

    if (spymaster && !spymaster.isConnected) {
      return {
        active: true,
        reason: 'SPYMASTER_DISCONNECTED',
        team,
        role: PLAYER_ROLES.SPYMASTER,
        playerName: spymaster.nickname || '',
        message: `بانتظار عودة ليدر ${teamName}`
      };
    }

    const agents = game.players.filter(
      (player) => player.team === team && player.role === PLAYER_ROLES.AGENT
    );

    const connectedAgents = agents.filter((player) => player.isConnected);

    if (agents.length > 0 && connectedAgents.length === 0) {
      return {
        active: true,
        reason: 'NO_CONNECTED_AGENT',
        team,
        role: PLAYER_ROLES.AGENT,
        playerName: agents[0]?.nickname || '',
        message: `بانتظار عودة لاعب من ${teamName}`
      };
    }
  }

  return {
    active: false,
    reason: null,
    team: null,
    role: null,
    playerName: null,
    message: ''
  };
}

function ensureCodenamesNotPaused(game) {
  const pauseState = getCodenamesPauseState(game);

  if (pauseState.active) {
    throw createError(pauseState.message || 'اللعبة متوقفة مؤقتاً بانتظار عودة لاعب.');
  }
}

function publicHintQuestion(game) {
  const hint = game.hint || createEmptyHintState();
  const question = hint.currentQuestion;

  if (!question) return null;

  const isClassic = isClassicHintCategory(hint.currentCategory);
  const visibleHints = isClassic ? question.hints.slice(0, hint.currentHintIndex + 1) : [];

  return {
    id: question.id,
    answer: hint.answerRevealed ? question.answer : null,
    prompt: question.prompt || null,
    question: question.question || null,
    text: question.text || null,
    title: question.title || null,
    promptItems: question.promptItems || [],
    qrItems: (question.qrItems || []).map((item) => ({
      id: item.id,
      team: item.team || null,
      label: item.label || 'QR',
      type: item.type || hint.currentCategory
    })),
    questionImageUrl: question.questionImageUrl || null,
    answerImageUrl: hint.answerRevealed ? (question.answerImageUrl || null) : null,
    hints: visibleHints
  };
}

function publicState(game) {
  return {
    id: game.id,
    lobbyCode: game.lobbyCode,
    gameType: game.gameType || GAME_TYPES.CODENAMES,
    gameName: game.gameName || (game.gameType === GAME_TYPES.HINT ? 'تحدي الهنت' : 'كلمة'),
    hostClientId: game.hostClientId,
    status: game.status,
    currentTurn: game.currentTurn,
    timer: game.timer,
    remainingTime: game.remainingTime,
    selectorClientId: game.selectorClientId,
    clue: game.clue,
    clueGuessesRemaining: game.clueGuessesRemaining,
    wordPack: game.wordPack || DEFAULT_WORD_PACK,
    contentTier: game.contentTier || 'FREE',
    codenamesPause: getCodenamesPauseState(game),
    disconnectedRejoinCandidates: getDisconnectedRejoinCandidates(game),
    teamNames: game.teamNames || {
      [TEAMS.RED]: 'الفريق الأول',
      [TEAMS.BLUE]: 'الفريق الثاني'
    },
    hint: (() => {
      const hintState = game.hint || createEmptyHintState();
      const { preparedQuestions, ...publicHint } = hintState;

      return {
        ...publicHint,
        currentQuestion: publicHintQuestion(game)
      };
    })(),
    restartVotes: getConnectedRestartVotes(game),
    players: game.players.map((player) => ({
      id: player.id,
      clientId: player.clientId,
      nickname: player.nickname,
      role: player.role,
      team: player.team,
      isConnected: player.isConnected
    })),
    gameWords: game.gameWords.map((word) => ({
      id: word.id,
      text: word.text,
      type: word.type,
      isRevealed: word.isRevealed,
      position: word.position
    })),
    winner: game.winner,
    reason: game.reason
  };
}

function addOrRestorePlayer(game, payload, socketId) {
  if (isDisplayOnlyPayload(payload)) {
    removeDisplayOnlyPlayers(game);
    return null;
  }

  const nickname = ensureNickname(payload.nickname);
  const clientId = String(payload.clientId || '').trim();

  if (!clientId) throw createError('تعذر تحديد جلسة اللاعب. أعد فتح التطبيق.');

  const existingByClient = findPlayer(game, clientId);

  if (existingByClient) {
    existingByClient.nickname = nickname;
    existingByClient.socketId = socketId;
    existingByClient.isConnected = true;
    return existingByClient;
  }

  if (game.status !== GAME_STATUS.WAITING) {
    const requestedPlayerId = String(payload.rejoinPlayerId || '').trim();
    const requestedClientId = String(payload.rejoinClientId || '').trim();

    if (requestedPlayerId || requestedClientId) {
      const requestedPlayer = game.players.find(
        (player) =>
          !player.isConnected &&
          player.team &&
          player.role &&
          (
            (requestedPlayerId && String(player.id || '') === requestedPlayerId) ||
            (requestedClientId && String(player.clientId || '') === requestedClientId)
          )
      );

      if (requestedPlayer) {
        return restoreDisconnectedPlayer(game, requestedPlayer, clientId, socketId);
      }
    }

    const disconnectedByNickname = game.players.find(
      (player) =>
        !player.isConnected &&
        String(player.nickname || '').trim().toLowerCase() === nickname.toLowerCase() &&
        player.team &&
        player.role
    );

    if (disconnectedByNickname) {
      return restoreDisconnectedPlayer(game, disconnectedByNickname, clientId, socketId);
    }

    const rejoinCandidates = getDisconnectedRejoinCandidates(game);

    if (rejoinCandidates.length > 0) {
      throw createRejoinCandidatesError(
        'اللعبة بدأت بالفعل. إذا كنت لاعباً سابقاً، اختر اسمك القديم للرجوع.',
        rejoinCandidates
      );
    }

    throw createError('اللعبة بدأت بالفعل. لا يمكن الانضمام الآن إلا للرجوع مكان لاعب خرج.');
  }

  const duplicate = game.players.some(
    (player) => player.nickname.toLowerCase() === nickname.toLowerCase()
  );

  if (duplicate) throw createError('هذا الاسم مستخدم داخل الغرفة. اختر اسماً آخر.');

  if (game.players.length >= GAME_LIMITS.MAX_PLAYERS) {
    throw createError('الغرفة ممتلئة. الحد الأعلى 10 لاعبين.');
  }

  const player = {
    id: makeId('player_'),
    clientId,
    nickname,
    role: null,
    team: null,
    socketId,
    isConnected: true,
    joinedAt: new Date().toISOString()
  };

  game.players.push(player);
  return player;
}

function createRoom(payload, socketId) {
  const game = createGame(payload.gameType);
  const hostPlayer = addOrRestorePlayer(game, payload, socketId);

  if (!hostPlayer) {
    throw createError('شاشة العرض لا يمكنها إنشاء غرفة.');
  }

  game.hostClientId = hostPlayer.clientId;
  touchGame(game);

  return game;
}

function joinRoom(payload, socketId) {
  const game = getGame(payload.lobbyCode);

  if (isDisplayOnlyPayload(payload)) {
    removeDisplayOnlyPlayers(game);
    return game;
  }

  addOrRestorePlayer(game, payload, socketId);
  return game;
}

function joinDisplay(payload) {
  const game = getGame(payload.lobbyCode);
  removeDisplayOnlyPlayers(game);
  return game;
}

function reconnectPlayer(payload, socketId) {
  const game = getGame(payload.lobbyCode);

  if (isDisplayOnlyPayload(payload)) {
    removeDisplayOnlyPlayers(game);
    return game;
  }

  const player = findPlayer(game, payload.clientId);

  if (!player) throw createError('لم نجد جلستك داخل هذه الغرفة. ادخل من جديد.');

  player.socketId = socketId;
  player.isConnected = true;

  return game;
}

function hasSpymaster(game, team, excludeClientId = null) {
  return game.players.some(
    (player) =>
      player.team === team &&
      player.role === PLAYER_ROLES.SPYMASTER &&
      player.clientId !== excludeClientId
  );
}

function chooseRole(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.WAITING) {
    throw createError('لا يمكن تغيير الدور بعد بداية اللعبة.');
  }

  const player = findPlayer(game, payload.clientId);

  if (!player) throw createError('اللاعب غير موجود داخل الغرفة.');

  const role = payload.role;
  const team = payload.team;

  if (![PLAYER_ROLES.SPYMASTER, PLAYER_ROLES.AGENT].includes(role)) {
    throw createError('الدور غير صحيح.');
  }

  if (![TEAMS.RED, TEAMS.BLUE].includes(team)) {
    throw createError('الفريق غير صحيح. اختر الأحمر أو الأزرق.');
  }

  if (role === PLAYER_ROLES.SPYMASTER && hasSpymaster(game, team, player.clientId)) {
    throw createError('هذا الفريق لديه ليدر بالفعل. اختر لاعب أو اختر الفريق الآخر.');
  }

  player.role = role;
  player.team = team;
  game.restartVotes = [];

  return game;
}

function renameTeam(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.WAITING) {
    throw createError('يمكن تغيير اسم الفريق قبل بداية اللعبة فقط.');
  }

  const player = assertPlayerInRoom(game, payload.clientId);
  const team = payload.team;

  if (![TEAMS.RED, TEAMS.BLUE].includes(team)) {
    throw createError('الفريق غير صحيح.');
  }

  if (player.team !== team || player.role !== PLAYER_ROLES.SPYMASTER) {
    throw createError('ليدر نفس الفريق فقط يقدر يغير اسم فريقه.');
  }

  game.teamNames[team] = sanitizeTeamName(payload.name, team === TEAMS.RED ? 'الفريق الأول' : 'الفريق الثاني');
  game.restartVotes = [];

  return game;
}

function normalizeWordKey(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function pickPremiumWordsWithFallback(wordsSource, usedWordKeys = []) {
  const usedSet = new Set(
    (Array.isArray(usedWordKeys) ? usedWordKeys : [])
      .map(normalizeWordKey)
      .filter(Boolean)
  );

  const freshWords = wordsSource.filter((word) => !usedSet.has(normalizeWordKey(word)));
  const selectedFresh = pickUnique(
    freshWords,
    Math.min(freshWords.length, CODENAMES_BOARD_LIMITS.GRID_SIZE)
  );

  if (selectedFresh.length >= CODENAMES_BOARD_LIMITS.GRID_SIZE) {
    return selectedFresh;
  }

  const selectedSet = new Set(selectedFresh.map(normalizeWordKey));
  const fallbackWords = wordsSource.filter((word) => !selectedSet.has(normalizeWordKey(word)));
  const selectedFallback = pickUnique(
    fallbackWords,
    CODENAMES_BOARD_LIMITS.GRID_SIZE - selectedFresh.length
  );

  return [...selectedFresh, ...selectedFallback];
}

function buildBoard(wordPack = DEFAULT_WORD_PACK, contentTier = 'FREE', options = {}) {
  const tier = normalizeContentTier(contentTier);
  const wordsSource = getWordsForPack(wordPack, { tier });

  if (wordsSource.length < CODENAMES_BOARD_LIMITS.GRID_SIZE) {
    throw createError(
      tier === 'PREMIUM'
        ? `عدد كلمات Premium غير كافٍ في هذه الباقة. نحتاج ${CODENAMES_BOARD_LIMITS.GRID_SIZE} كلمة Premium على الأقل.`
        : `عدد كلمات Free غير كافٍ في هذه الباقة. نحتاج ${CODENAMES_BOARD_LIMITS.GRID_SIZE} كلمة Free على الأقل.`
    );
  }

  const selectedWords = tier === 'PREMIUM'
    ? pickPremiumWordsWithFallback(wordsSource, options.premiumUsedWordKeys || [])
    : pickUnique(wordsSource, CODENAMES_BOARD_LIMITS.GRID_SIZE);

  if (selectedWords.length < CODENAMES_BOARD_LIMITS.GRID_SIZE) {
    throw createError(`عدد الكلمات غير كافٍ. نحتاج ${CODENAMES_BOARD_LIMITS.GRID_SIZE} كلمة على الأقل.`);
  }

  const types = shuffle([
    ...Array(CODENAMES_BOARD_LIMITS.RED_WORDS).fill(WORD_TYPES.RED),
    ...Array(CODENAMES_BOARD_LIMITS.BLUE_WORDS).fill(WORD_TYPES.BLUE),
    ...Array(CODENAMES_BOARD_LIMITS.NEUTRAL_WORDS).fill(WORD_TYPES.NEUTRAL),
    ...Array(CODENAMES_BOARD_LIMITS.ASSASSIN_WORDS).fill(WORD_TYPES.ASSASSIN)
  ]);

  if (types.length !== CODENAMES_BOARD_LIMITS.GRID_SIZE) {
    throw createError('إعدادات اللوحة غير صحيحة. تأكد أن مجموع الأنواع يساوي حجم الشبكة.');
  }

  return selectedWords.map((text, index) => ({
    id: makeId('word_'),
    text,
    type: types[index],
    isRevealed: false,
    position: index
  }));
}

function canStart(game) {
  removeDisplayOnlyPlayers(game);

  if (game.players.length < GAME_LIMITS.MIN_PLAYERS) {
    return 'نحتاج 4 لاعبين على الأقل: ليدر ولاعب لكل فريق.';
  }

  if (game.players.some((player) => !player.role || !player.team)) {
    return 'كل لاعب يجب أن يختار فريقه ودوره أولاً.';
  }

  const hasRedSpymaster = game.players.some(
    (player) => player.team === TEAMS.RED && player.role === PLAYER_ROLES.SPYMASTER
  );
  const hasRedAgent = game.players.some(
    (player) => player.team === TEAMS.RED && player.role === PLAYER_ROLES.AGENT
  );
  const hasBlueSpymaster = game.players.some(
    (player) => player.team === TEAMS.BLUE && player.role === PLAYER_ROLES.SPYMASTER
  );
  const hasBlueAgent = game.players.some(
    (player) => player.team === TEAMS.BLUE && player.role === PLAYER_ROLES.AGENT
  );

  if (!hasRedSpymaster) return 'الفريق الأول يحتاج ليدر.';
  if (!hasRedAgent) return 'الفريق الأول يحتاج لاعب يختار المربعات.';
  if (!hasBlueSpymaster) return 'الفريق الثاني يحتاج ليدر.';
  if (!hasBlueAgent) return 'الفريق الثاني يحتاج لاعب يختار المربعات.';

  return null;
}

function selectWordPack(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.WAITING) {
    throw createError('يمكن اختيار الباقة قبل بداية اللعبة فقط.');
  }

  if (game.hostClientId !== payload.clientId) {
    throw createError('صاحب الغرفة فقط يقدر يختار الباقة.');
  }

  const wordPack = String(payload.wordPack || '').trim();

  if (!isValidWordPack(wordPack)) {
    throw createError('باقة الكلمات غير موجودة.');
  }

  game.wordPack = wordPack;
  game.restartVotes = [];

  return game;
}

function startGame(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.WAITING) {
    throw createError('اللعبة بدأت بالفعل.');
  }

  if (!findPlayer(game, payload.clientId)) {
    throw createError('أنت لست داخل الغرفة.');
  }

  if (game.hostClientId !== payload.clientId) {
    throw createError('صاحب الغرفة فقط يمكنه بدء اللعبة.');
  }

  const reason = canStart(game);
  if (reason) throw createError(reason);

  const contentTier = normalizeContentTier(payload.contentTier);

  game.id = makeId('game_');
  game.status = GAME_STATUS.PLAYING;
  game.currentTurn = TEAMS.RED;
  game.remainingTime = game.timer;
  game.clue = null;
  game.selectorClientId = null;
  game.clueGuessesRemaining = 0;
  game.restartVotes = [];
  game.contentTier = contentTier;
  game.premiumHostUserId = contentTier === 'PREMIUM' ? String(payload.premiumHostUserId || '') || null : null;
  game.gameWords = buildBoard(game.wordPack || DEFAULT_WORD_PACK, contentTier, {
    premiumUsedWordKeys: payload.premiumUsedWordKeys || []
  });
  game.winner = null;
  game.reason = null;

  return game;
}

function resetGame(game) {
  stopTimer(game.lobbyCode);

  if (game.gameType === GAME_TYPES.HINT) {
    game.id = makeId('game_');
    game.status = GAME_STATUS.WAITING;
    game.currentTurn = TEAMS.RED;
    game.hint = createEmptyHintState();
    game.restartVotes = [];
    game.winner = null;
    game.reason = null;
    return game;
  }

  const connectedPlayers = getConnectedPlayers(game);

  game.players = connectedPlayers.map((player) => ({
    ...player,
    role: null,
    team: null
  }));

  if (!game.players.some((player) => player.clientId === game.hostClientId)) {
    game.hostClientId = game.players[0]?.clientId || null;
  }

  game.id = makeId('game_');
  game.status = GAME_STATUS.WAITING;
  game.currentTurn = TEAMS.RED;
  game.remainingTime = game.timer;
  game.clue = null;
  game.selectorClientId = null;
  game.clueGuessesRemaining = 0;
  game.restartVotes = [];
  game.gameWords = [];
  game.contentTier = 'FREE';
  game.premiumHostUserId = null;
  game.winner = null;
  game.reason = null;

  return game;
}

function restartGame(payload) {
  const game = getGame(payload.lobbyCode);
  assertPlayerInRoom(game, payload.clientId);

  if (game.status === GAME_STATUS.WAITING) {
    return game;
  }

  if (!Array.isArray(game.restartVotes)) {
    game.restartVotes = [];
  }

  if (!game.restartVotes.includes(payload.clientId)) {
    game.restartVotes.push(payload.clientId);
  }

  const connectedPlayers = getConnectedPlayers(game);
  const votes = getConnectedRestartVotes(game);

  if (connectedPlayers.length <= 1 || votes.length >= connectedPlayers.length) {
    return resetGame(game);
  }

  return game;
}

function countRemainingByType(game, type) {
  return game.gameWords.filter((word) => word.type === type && !word.isRevealed).length;
}

function finishGame(game, winner, reason) {
  stopTimer(game.lobbyCode);
  game.status = GAME_STATUS.FINISHED;
  game.winner = winner;
  game.reason = reason;
  game.hint.phase = game.gameType === GAME_TYPES.HINT ? HINT_PHASES.FINISHED : game.hint.phase;
}

function switchTurn(game) {
  game.currentTurn = otherTeam(game.currentTurn);
  game.clue = null;
  game.selectorClientId = null;
  game.clueGuessesRemaining = 0;
  game.remainingTime = game.timer;
}

function sendClue(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.PLAYING) {
    throw createError('اللعبة ليست قيد اللعب.');
  }

  ensureCodenamesNotPaused(game);

  const player = assertPlayerInRoom(game, payload.clientId);

  if (player.team !== game.currentTurn || player.role !== PLAYER_ROLES.SPYMASTER) {
    throw createError('الليدر في الفريق صاحب الدور فقط يقدر يرسل التلميح.');
  }

  if (game.clue) {
    throw createError('تم إرسال التلميح لهذا الدور.');
  }

  const raw = String(payload.clue || '').trim();
  const match = raw.match(/^(.*?)(?::|\s)?(\d+)$/);
  const clueWord = match ? match[1].trim() : '';
  const count = match ? Number(match[2]) : Number(raw);

  if (!Number.isInteger(count) || count < 1 || count > 9) {
    throw createError('اكتب رقم محاولات صحيح من 1 إلى 9.');
  }

  game.clue = {
    word: clueWord,
    count,
    sentBy: player.clientId,
    createdAt: new Date().toISOString()
  };
  game.clueGuessesRemaining = count;
  game.remainingTime = game.timer;

  return game;
}

function selectCard(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.PLAYING) {
    throw createError('اللعبة ليست قيد اللعب.');
  }

  ensureCodenamesNotPaused(game);

  const player = assertPlayerInRoom(game, payload.clientId);

  if (player.team !== game.currentTurn || player.role !== PLAYER_ROLES.AGENT) {
    throw createError('لاعب الفريق صاحب الدور فقط يقدر يختار بطاقة.');
  }

  if (!game.clue) {
    throw createError('انتظر الليدر يرسل التلميح أولاً.');
  }

  const word = game.gameWords.find((item) => item.id === payload.wordId);

  if (!word) throw createError('البطاقة غير موجودة.');
  if (word.isRevealed) throw createError('هذه البطاقة مكشوفة بالفعل.');

  word.isRevealed = true;

  if (word.type === WORD_TYPES.ASSASSIN) {
    finishGame(game, otherTeam(game.currentTurn), 'تم اختيار القاتل.');
    return game;
  }

  if (countRemainingByType(game, WORD_TYPES.RED) === 0) {
    finishGame(game, TEAMS.RED, 'الفريق الأول كشف كل كلماته.');
    return game;
  }

  if (countRemainingByType(game, WORD_TYPES.BLUE) === 0) {
    finishGame(game, TEAMS.BLUE, 'الفريق الثاني كشف كل كلماته.');
    return game;
  }

  game.clueGuessesRemaining = Math.max(0, game.clueGuessesRemaining - 1);

  if (word.type !== game.currentTurn || game.clueGuessesRemaining <= 0) {
    switchTurn(game);
  }

  return game;
}

function endTurn(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.PLAYING) {
    throw createError('اللعبة ليست قيد اللعب.');
  }

  ensureCodenamesNotPaused(game);

  const player = assertPlayerInRoom(game, payload.clientId);

  if (player.team !== game.currentTurn) {
    throw createError('ليس دور فريقك الآن.');
  }

  if (!game.clue) {
    throw createError('لا يوجد دور نشط لإنهائه.');
  }

  switchTurn(game);
  return game;
}

function normalizeImageUrl(value) {
  return String(value || '').trim();
}

function getQuestionPreloadImageUrls(question = {}) {
  return [
    question.questionImageUrl,
    question.answerImageUrl
  ]
    .map(normalizeImageUrl)
    .filter(Boolean);
}

function uniqueLimited(values = [], limit = 500) {
  const result = [];
  const seen = new Set();

  values.forEach((value) => {
    const clean = normalizeImageUrl(value);
    if (!clean || seen.has(clean)) return;

    seen.add(clean);
    result.push(clean);
  });

  return result.slice(0, limit);
}

function getPreparedQuestionKey(category, team, points) {
  return [category, team, Number(points || 0)].map((value) => String(value || '').trim()).join('|');
}

function collectPreparedHintPreloadImageUrls(game) {
  const preparedQuestions = game?.hint?.preparedQuestions || {};
  const urls = [];

  Object.values(preparedQuestions).forEach((entry) => {
    urls.push(...getQuestionPreloadImageUrls(entry?.question));
  });

  return uniqueLimited(urls, 260);
}

function primeHintPreparedQuestions(game) {
  if (!game?.hint?.board?.categories?.length) return;

  game.hint.preparedQuestions = {};

  (game.hint.board.categories || []).forEach((boardCategory) => {
    const category = boardCategory.categoryId;

    (boardCategory.slots || []).forEach((slot) => {
      const key = getPreparedQuestionKey(category, slot.team, slot.points);

      try {
        const result = chooseHintQuestion(game, category, slot.points);
        const preparedQuestion = result.question;

        preparedQuestion.boardPoints = slot.points;
        preparedQuestion.boardTeam = slot.team;

        slot.preparedQuestionId = preparedQuestion.id || null;
        slot.preparedErrorMessage = null;

        game.hint.preparedQuestions[key] = {
          sourceCategory: result.sourceCategory,
          question: preparedQuestion
        };
      } catch (error) {
        slot.preparedQuestionId = null;
        slot.preparedErrorMessage = error?.message || 'تعذر تجهيز السؤال.';
      }
    });
  });
}

function getPreparedHintQuestion(game, category, team, points) {
  const key = getPreparedQuestionKey(category, team, points);
  const entry = game?.hint?.preparedQuestions?.[key];

  if (!entry?.question) return null;

  return {
    sourceCategory: entry.sourceCategory || category,
    question: cloneHintQuestion(entry.question)
  };
}

function startHintGame(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  const gameName = sanitizeGameName(payload.gameName, 'تحدي الهنت');
  const redName = sanitizeTeamName(payload.redTeamName, 'الفريق الأحمر');
  const blueName = sanitizeTeamName(payload.blueTeamName, 'الفريق الأزرق');
  const selectedCategories = sanitizeSelectedHintCategories(payload.selectedCategories);
  const contentTier = normalizeContentTier(payload.contentTier);

  game.id = makeId('hint_');
  game.gameName = gameName;
  game.status = GAME_STATUS.PLAYING;
  game.currentTurn = TEAMS.RED;
  game.teamNames = {
    [TEAMS.RED]: redName,
    [TEAMS.BLUE]: blueName
  };
  game.hint = createEmptyHintState();
  game.hint.contentTier = contentTier;
  game.hint.premiumHostUserId = contentTier === 'PREMIUM' ? String(payload.premiumHostUserId || '') || null : null;
  game.hint.premiumUsedQuestionIds = contentTier === 'PREMIUM' && Array.isArray(payload.premiumUsedQuestionIds)
    ? payload.premiumUsedQuestionIds.map((id) => String(id || '').trim()).filter(Boolean)
    : [];
  game.hint.selectedCategories = selectedCategories;
  game.hint.board = createHintBoard(selectedCategories);
  primeHintPreparedQuestions(game);
  game.hint.preloadImageUrls = collectPreparedHintPreloadImageUrls(game);
  game.hint.phase = HINT_PHASES.CHOOSE_CATEGORY;
  game.restartVotes = [];
  game.winner = null;
  game.reason = null;

  return game;
}

function getChallengeQuestions(category) {
  const dbQuestions = getQuestionsForCategory(category);

  if (dbQuestions.length) {
    return dbQuestions;
  }

  return HINT_CHALLENGE_QUESTIONS[category] || [];
}

function getDifficultyForBoardPoints(points) {
  const numericPoints = Number(points || 0);

  if (numericPoints === 20) return 'EASY';
  if (numericPoints === 40) return 'MEDIUM';
  if (numericPoints === 60) return 'HARD';

  return null;
}

function normalizeDifficulty(value) {
  const difficulty = String(value || '').trim().toUpperCase();

  if (['EASY', 'MEDIUM', 'HARD'].includes(difficulty)) {
    return difficulty;
  }

  return 'MEDIUM';
}

function normalizeContentTier(value) {
  const tier = String(value || 'FREE').trim().toUpperCase();
  return tier === 'PREMIUM' ? 'PREMIUM' : 'FREE';
}

const QUESTION_POOL_CACHE = new WeakMap();

function getQuestionPoolInfo(questions = []) {
  const list = Array.isArray(questions) ? questions : [];
  const cached = QUESTION_POOL_CACHE.get(list);

  if (cached && cached.length === list.length) {
    return cached;
  }

  const byTier = {
    FREE: [],
    PREMIUM: []
  };

  const byTierDifficulty = {
    FREE_EASY: [],
    FREE_MEDIUM: [],
    FREE_HARD: [],
    PREMIUM_EASY: [],
    PREMIUM_MEDIUM: [],
    PREMIUM_HARD: []
  };

  list.forEach((question) => {
    const tier = normalizeContentTier(question?.tier);
    const difficulty = normalizeDifficulty(question?.difficulty);

    byTier[tier].push(question);

    const key = `${tier}_${difficulty}`;
    if (!byTierDifficulty[key]) {
      byTierDifficulty[key] = [];
    }

    byTierDifficulty[key].push(question);
  });

  const info = {
    length: list.length,
    byTier,
    byTierDifficulty
  };

  QUESTION_POOL_CACHE.set(list, info);
  return info;
}

function normalizeHintAnswerKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[ًٌٍَُِّْـ]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
}

function shouldAvoidRepeatedAnswerInMatch(category) {
  return category === HINT_CHALLENGES.COMMON_CLUB;
}

function chooseClassicHintQuestion(game, selectedPoints = null) {
  const directClassicQuestions = getQuestionsForCategory(HINT_CHALLENGES.CLASSIC_HINT);

  if (directClassicQuestions.length > 0) {
    return {
      question: chooseQuestionFromList(
        game,
        HINT_CHALLENGES.CLASSIC_HINT,
        directClassicQuestions,
        selectedPoints
      ),
      sourceCategory: HINT_CHALLENGES.CLASSIC_HINT
    };
  }

  const availableCategories = CLASSIC_HINT_CATEGORY_POOL.filter(
    (category) => getQuestionsForCategory(category).length > 0
  );

  if (!availableCategories.length) {
    throw createError('لا يوجد أسئلة هنت كلاسيكية حالياً.');
  }

  const [sourceCategory] = pickUnique(availableCategories, 1);

  return {
    question: chooseQuestionFromList(
      game,
      sourceCategory,
      getQuestionsForCategory(sourceCategory),
      selectedPoints
    ),
    sourceCategory
  };
}

function cloneHintQuestion(question) {
  return {
    ...question,
    promptItems: Array.isArray(question.promptItems) ? [...question.promptItems] : [],
    qrItems: Array.isArray(question.qrItems) ? [...question.qrItems] : [],
    hints: Array.isArray(question.hints) ? [...question.hints] : []
  };
}

function makeHintQrItem({ idPrefix, team = null, label = 'QR', value = '', type }) {
  return {
    id: `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    team,
    label,
    value: String(value || '').trim(),
    type
  };
}

function getQrValueText(item) {
  if (typeof item === 'string') return item;
  return item?.value || item?.text || item?.answer || item?.label || '';
}

function buildActingQrItems(question) {
  const value = String(
    question.privateText ||
    question.answer ||
    question.text ||
    question.prompt ||
    ''
  ).trim();

  if (!value) return [];

  return [
    makeHintQrItem({
      idPrefix: 'acting_qr',
      team: null,
      label: 'QR الممثل',
      value,
      type: HINT_CHALLENGES.ACTING
    })
  ];
}


function buildDrawAndGuessQrItems(question) {
  const value = String(
    question.privateText ||
    question.answer ||
    question.text ||
    question.prompt ||
    ''
  ).trim();

  if (!value) return [];

  return [
    makeHintQrItem({
      idPrefix: 'draw_guess_qr',
      team: null,
      label: 'QR الرسام',
      value,
      type: 'DRAW_AND_GUESS'
    })
  ];
}

function buildGuessPlayerTeamQrItems(question = {}) {
  const fromQuestion = Array.isArray(question.qrItems)
    ? question.qrItems
        .map(getQrValueText)
        .map((item) => String(item || '').trim())
        .filter(Boolean)
    : [];

  const [redPlayer, bluePlayer] = fromQuestion.length >= 2
    ? [fromQuestion[0], fromQuestion[1]]
    : pickUnique(GUESS_PLAYER_QR_POOL, 2);

  return [
    makeHintQrItem({
      idPrefix: `guess_player_qr_${TEAMS.RED}`,
      team: TEAMS.RED,
      label: 'QR الفريق الأول',
      value: redPlayer,
      type: HINT_CHALLENGES.GUESS_PLAYER
    }),
    makeHintQrItem({
      idPrefix: `guess_player_qr_${TEAMS.BLUE}`,
      team: TEAMS.BLUE,
      label: 'QR الفريق الثاني',
      value: bluePlayer,
      type: HINT_CHALLENGES.GUESS_PLAYER
    })
  ];
}

function buildWordByWordQrItems(question) {
  const value = String(
    question.privateText ||
    question.answer ||
    question.text ||
    question.prompt ||
    ''
  ).trim();

  if (!value) return [];

  return [
    makeHintQrItem({
      idPrefix: 'word_by_word_qr',
      team: null,
      label: 'QR مشترك',
      value,
      type: HINT_CHALLENGES.WORD_BY_WORD
    })
  ];
}

function prepareHintChallengeQuestion(category, question) {
  const nextQuestion = cloneHintQuestion(question);

  if (category === HINT_CHALLENGES.ACTING) {
    const qrItems = buildActingQrItems(nextQuestion);

    nextQuestion.qrItems = qrItems;
    nextQuestion.promptItems = [];
    nextQuestion.question = nextQuestion.question || 'مثّل بدون كلام';
  }

  if (isDrawAndGuessCategory(category)) {
    const qrItems = buildDrawAndGuessQrItems(nextQuestion);

    nextQuestion.qrItems = qrItems;
    nextQuestion.promptItems = [];
    nextQuestion.question = nextQuestion.question || 'اختاروا واحد من الفريق يشوف الكلمه ويرسمها';

    if (!nextQuestion.answer && qrItems[0]?.value) {
      nextQuestion.answer = qrItems[0].value;
    }

    nextQuestion.fixedPoints = Number(nextQuestion.fixedPoints || 60);
  }

  if (category === HINT_CHALLENGES.GUESS_PLAYER) {
    const qrItems = buildGuessPlayerTeamQrItems(nextQuestion);

    nextQuestion.qrItems = qrItems;
    nextQuestion.promptItems = [];
    nextQuestion.question = nextQuestion.question || 'كل فريق يمسح QR الخاص فيه ويسأل حتى يعرف اللاعب';
    nextQuestion.answer = qrItems
      .map((item) => `${item.team === TEAMS.RED ? 'الفريق الأول' : 'الفريق الثاني'}: ${item.value}`)
      .join(' / ');
  }

  if (category === HINT_CHALLENGES.WORD_BY_WORD) {
    const qrItems = buildWordByWordQrItems(nextQuestion);

    nextQuestion.qrItems = qrItems;
    nextQuestion.promptItems = [];
    nextQuestion.question = nextQuestion.question || 'لاعب من كل فريق يمسح نفس QR ويعطي كلمة واحدة بالدور';

    if (!nextQuestion.answer && qrItems[0]?.value) {
      nextQuestion.answer = qrItems[0].value;
    }
  }

  return nextQuestion;
}

function chooseQuestionFromList(game, category, questions, selectedPoints = null) {
  if (!questions.length) {
    throw createError('لا يوجد أسئلة لهذا النوع حالياً.');
  }

  const targetTier = normalizeContentTier(game.hint?.contentTier);
  const targetDifficulty = getDifficultyForBoardPoints(selectedPoints);
  const questionPoolInfo = getQuestionPoolInfo(questions);
  const tierQuestions = questionPoolInfo.byTier[targetTier] || [];

  if (!tierQuestions.length) {
    if (targetTier === 'PREMIUM') {
      throw createError('لا يوجد أسئلة Premium لهذه الفئة حالياً. أضف أسئلة Premium من الأدمن.');
    }

    throw createError('لا يوجد أسئلة مجانية لهذه الفئة حالياً.');
  }

  const usedKey = `${category}_${targetTier}`;
  const answerUsedKey = `${category}_${targetTier}`;
  const avoidRepeatedAnswer = shouldAvoidRepeatedAnswerInMatch(category);

  if (!game.hint.usedQuestionIds[usedKey]) {
    game.hint.usedQuestionIds[usedKey] = [];
  }

  if (!game.hint.usedAnswerKeys || typeof game.hint.usedAnswerKeys !== 'object') {
    game.hint.usedAnswerKeys = {};
  }

  if (avoidRepeatedAnswer && !Array.isArray(game.hint.usedAnswerKeys[answerUsedKey])) {
    game.hint.usedAnswerKeys[answerUsedKey] = [];
  }

  if (!Array.isArray(game.hint.premiumUsedQuestionIds)) {
    game.hint.premiumUsedQuestionIds = [];
  }

  const sessionUsedIds = new Set(game.hint.usedQuestionIds[usedKey]);
  const persistentPremiumUsedIds = targetTier === 'PREMIUM'
    ? new Set(game.hint.premiumUsedQuestionIds.map((id) => String(id || '').trim()).filter(Boolean))
    : new Set();
  const usedAnswerKeys = avoidRepeatedAnswer
    ? new Set(game.hint.usedAnswerKeys[answerUsedKey])
    : new Set();

  const byDifficulty = (list) => {
    if (!targetDifficulty) return list;

    if (list === tierQuestions) {
      return questionPoolInfo.byTierDifficulty[`${targetTier}_${targetDifficulty}`] || [];
    }

    return list.filter((question) => normalizeDifficulty(question.difficulty) === targetDifficulty);
  };

  const notUsedThisGame = (question) => !sessionUsedIds.has(question.id);
  const notUsedBeforeByPremiumUser = (question) => targetTier !== 'PREMIUM' || !persistentPremiumUsedIds.has(question.id);
  const notUsedAnswerThisGame = (question) => {
    if (!avoidRepeatedAnswer) return true;

    const answerKey = normalizeHintAnswerKey(question.answer);
    return !answerKey || !usedAnswerKeys.has(answerKey);
  };
  const preferUnusedAnswerThisGame = (list) => {
    if (!avoidRepeatedAnswer) return list;

    const filtered = list.filter(notUsedAnswerThisGame);
    return filtered.length ? filtered : list;
  };

  // الأولوية في Premium:
  // 1) سؤال من نفس الصعوبة
  // 2) لم يظهر في هذه اللعبة
  // 3) لم يظهر لهذا الحساب في ألعاب Premium السابقة
  let available = tierQuestions.filter((question) => notUsedThisGame(question) && notUsedBeforeByPremiumUser(question));
  let availableWithDifficulty = byDifficulty(available);

  if (availableWithDifficulty.length) {
    available = availableWithDifficulty;
  } else if (targetDifficulty) {
    const allWithDifficulty = byDifficulty(tierQuestions);

    if (allWithDifficulty.length) {
      // إذا كل أسئلة هذه الصعوبة ظهرت لهذا الحساب قبل، نسمح بإعادة Premium قديم
      // لكن بعد استنفاد الجديد فقط، ونحاول عدم التكرار داخل نفس اللعبة.
      const oldButNotThisGame = allWithDifficulty.filter(notUsedThisGame);

      if (oldButNotThisGame.length) {
        available = oldButNotThisGame;
      } else {
        // كل أسئلة هذه الصعوبة ظهرت داخل هذه اللعبة أيضاً؛ نعيد تدوير نفس الصعوبة.
        game.hint.usedQuestionIds[usedKey] = game.hint.usedQuestionIds[usedKey].filter(
          (usedId) => !allWithDifficulty.some((question) => question.id === usedId)
        );
        available = allWithDifficulty;
      }
    } else if (!available.length) {
      // لا يوجد أسئلة بهذا المستوى، نرجع لنفس الـ tier ونحاول الجديد أولاً.
      available = tierQuestions.filter((question) => notUsedThisGame(question) && notUsedBeforeByPremiumUser(question));

      if (!available.length) {
        available = tierQuestions.filter(notUsedThisGame);
      }

      if (!available.length) {
        game.hint.usedQuestionIds[usedKey] = [];
        available = tierQuestions;
      }
    }
  } else if (!available.length) {
    // لا يوجد جديد في هذه الفئة لهذا المستخدم، نعيد Premium قديم بعد الاستنفاد.
    available = tierQuestions.filter(notUsedThisGame);

    if (!available.length) {
      game.hint.usedQuestionIds[usedKey] = [];
      available = tierQuestions;
    }
  }

  if (!available.length) {
    game.hint.usedQuestionIds[usedKey] = [];
    available = tierQuestions;
  }

  available = preferUnusedAnswerThisGame(available);

  const [question] = pickUnique(available, 1);

  game.hint.usedQuestionIds[usedKey].push(question.id);

  if (avoidRepeatedAnswer) {
    const answerKey = normalizeHintAnswerKey(question.answer);

    if (answerKey && !game.hint.usedAnswerKeys[answerUsedKey].includes(answerKey)) {
      game.hint.usedAnswerKeys[answerUsedKey].push(answerKey);
    }
  }

  return cloneHintQuestion(question);
}

function chooseHintQuestion(game, category, selectedPoints = null) {
  if (category === HINT_CHALLENGES.CLASSIC_HINT) {
    return chooseClassicHintQuestion(game, selectedPoints);
  }

  if (isFootballHintCategory(category)) {
    return {
      question: chooseQuestionFromList(
        game,
        category,
        getQuestionsForCategory(category),
        selectedPoints
      ),
      sourceCategory: category
    };
  }

  if (Object.values(HINT_CATEGORIES).includes(category)) {
    return {
      question: chooseQuestionFromList(
        game,
        category,
        getQuestionsForCategory(category),
        selectedPoints
      ),
      sourceCategory: category
    };
  }

  if (Object.values(HINT_CHALLENGES).includes(category)) {
    const question = chooseQuestionFromList(
      game,
      category,
      getChallengeQuestions(category),
      selectedPoints
    );

    return {
      question: prepareHintChallengeQuestion(category, question),
      sourceCategory: category
    };
  }

  const customQuestions = getQuestionsForCategory(category);

  if (customQuestions.length) {
    const question = chooseQuestionFromList(
      game,
      category,
      customQuestions,
      selectedPoints
    );

    return {
      question: prepareHintChallengeQuestion(category, question),
      sourceCategory: category
    };
  }


  throw createError('نوع السؤال غير صحيح.');
}

function selectHintCategory(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  if (game.status !== GAME_STATUS.PLAYING) {
    throw createError('لعبة هنت ليست قيد اللعب.');
  }

  if (game.hint.phase !== HINT_PHASES.CHOOSE_CATEGORY) {
    throw createError('لا يمكن اختيار نوع السؤال الآن.');
  }

  const category = payload.category;
  const selectedPoints = Number(payload.points || 0);
  const slotTeam = payload.slotTeam || game.currentTurn;
  const validCategory =
    Object.values(HINT_CATEGORIES).includes(category) ||
    Object.values(HINT_CHALLENGES).includes(category) ||
    isFootballHintCategory(category) ||
    (game.hint.selectedCategories || []).includes(category) ||
    getQuestionsForCategory(category).length > 0;

  if (!validCategory) {
    throw createError('نوع السؤال غير صحيح.');
  }

  ensureHintPowerUps(game);

  const stealMode = game.hint.stealMode || null;
  const isStealPick =
    stealMode?.stealingTeam === game.currentTurn &&
    stealMode?.targetTeam &&
    stealMode.targetTeam !== game.currentTurn;

  const allowedSlotTeam = isStealPick ? stealMode.targetTeam : game.currentTurn;

  if (slotTeam !== allowedSlotTeam) {
    throw createError(isStealPick ? 'اختر خانة من جهة الخصم لسرقة الدور.' : 'اختَر خانة الفريق صاحب الدور فقط.');
  }

  const requestedPowerUp = normalizeHintPowerUp(payload.powerUp);

  if (isStealPick && requestedPowerUp) {
    throw createError('لا يمكن استخدام وسيلة مساعدة على سؤال سرقة الدور.');
  }

  if (!HINT_BOARD_POINTS.includes(selectedPoints)) {
    throw createError('قيمة السؤال غير صحيحة.');
  }

  const boardSlot = findHintBoardSlot(game, category, slotTeam, selectedPoints);

  if (!boardSlot) {
    throw createError('هذه الخانة غير موجودة في لوحة اللعبة.');
  }

  if (boardSlot.status !== 'available') {
    throw createError('هذه الخانة تم لعبها بالفعل.');
  }

  if (!isStealPick && requestedPowerUp) {
    consumeHintPowerUp(game, game.currentTurn, requestedPowerUp, 'before_question');
  }

  if (category === HINT_CHALLENGES.REVERSE) {
    const currentUses = game.hint.reverseUses[game.currentTurn] || 0;

    if (currentUses >= HINT_CHALLENGE_POINTS.REVERSE_MAX_USES_PER_TEAM) {
      throw createError('هذا الفريق استخدم بالعكس مرتين بالفعل.');
    }

    game.hint.reverseUses[game.currentTurn] = currentUses + 1;
  }

  const preparedResult = getPreparedHintQuestion(game, category, slotTeam, selectedPoints);
  const { question, sourceCategory } = preparedResult || chooseHintQuestion(game, category, selectedPoints);

  boardSlot.status = 'active';
  boardSlot.questionId = question.id || null;
  game.hint.board.currentSelection = {
    category,
    team: slotTeam,
    points: selectedPoints,
    powerUp: requestedPowerUp || null,
    stolenBy: isStealPick ? game.currentTurn : null,
    startedAt: new Date().toISOString()
  };
  question.boardPoints = selectedPoints;
  question.boardTeam = slotTeam;
  game.hint.preloadImageUrls = uniqueLimited([
    ...(Array.isArray(game.hint.preloadImageUrls) ? game.hint.preloadImageUrls : []),
    ...getQuestionPreloadImageUrls(question)
  ], 300);

  game.hint.phase = HINT_PHASES.QUESTION_ACTIVE;
  game.hint.currentPowerUp = requestedPowerUp
    ? {
        type: requestedPowerUp,
        team: game.currentTurn,
        activatedAt: new Date().toISOString()
      }
    : null;
  game.hint.currentCategory = category;
  game.hint.sourceCategory = sourceCategory;
  game.hint.currentQuestion = question;
  game.hint.currentHintIndex = 0;
  game.hint.currentQuestionStartedAt = new Date().toISOString();
  game.hint.challengeSeconds = HINT_CHALLENGE_SECONDS;
  game.hint.memoryPreviewSeconds = HINT_MEMORY_PREVIEW_SECONDS;
  game.hint.answerRevealed = false;
  game.hint.lastAward = null;

  return game;
}

function showNextHint(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  if (game.status !== GAME_STATUS.PLAYING || game.hint.phase !== HINT_PHASES.QUESTION_ACTIVE) {
    throw createError('لا يوجد سؤال نشط الآن.');
  }

  if (!game.hint.currentQuestion) {
    throw createError('لا يوجد سؤال نشط الآن.');
  }

  if (!isClassicHintCategory(game.hint.currentCategory)) {
    throw createError('الهنتات متاحة فقط في فئات الهنت.');
  }

  const maxIndex = Math.min(3, game.hint.currentQuestion.hints.length - 1);
  game.hint.currentHintIndex = Math.min(maxIndex, game.hint.currentHintIndex + 1);

  return game;
}

function resetHintTimer(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  if (game.status !== GAME_STATUS.PLAYING || game.hint.phase !== HINT_PHASES.QUESTION_ACTIVE) {
    throw createError('لا يمكن إعادة الوقت الآن.');
  }

  game.hint.currentQuestionStartedAt = new Date().toISOString();
  game.hint.answerRevealed = false;

  return game;
}


function useHintPowerUp(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  if (game.status !== GAME_STATUS.PLAYING || game.hint.phase !== HINT_PHASES.QUESTION_ACTIVE) {
    throw createError('مساعدة صديق تستخدم أثناء السؤال فقط.');
  }

  ensureHintPowerUps(game);

  if (game.hint.currentPowerUp) {
    throw createError('لا يمكن استخدام أكثر من وسيلة على نفس السؤال.');
  }

  const powerUp = consumeHintPowerUp(game, game.currentTurn, payload.powerUp, 'during_question');

  game.hint.currentPowerUp = {
    type: powerUp,
    team: game.currentTurn,
    activatedAt: new Date().toISOString()
  };

  return game;
}

function revealHintAnswer(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  if (game.status !== GAME_STATUS.PLAYING || game.hint.phase !== HINT_PHASES.QUESTION_ACTIVE) {
    throw createError('لا يمكن كشف الإجابة الآن.');
  }

  if (game.hint.currentCategory === HINT_CHALLENGES.MEMORY) {
    const rawElapsed = getRawElapsedSeconds(game.hint.currentQuestionStartedAt);

    if (rawElapsed < HINT_MEMORY_PREVIEW_SECONDS) {
      throw createError('انتظر انتهاء 15 ثانية الحفظ قبل كشف الإجابة.');
    }
  }

  game.hint.phase = HINT_PHASES.ANSWER_REVEALED;
  game.hint.answerRevealed = true;

  return game;
}

function nextHintTurn(game) {
  finalizeActiveHintBoardSlot(game, { awardedTeam: null, points: 0 });
  game.hint.stealMode = null;
  moveToHintCategoryChoice(game, otherTeam(game.currentTurn));
}

function awardHintPoints(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  if (game.status !== GAME_STATUS.PLAYING || game.hint.phase !== HINT_PHASES.ANSWER_REVEALED) {
    throw createError('اكشف الإجابة أولاً ثم اختر النقاط.');
  }

  ensureHintPowerUps(game);

  const category = game.hint.currentCategory;
  const questionId = game.hint.currentQuestion?.id || null;
  const elapsedSeconds = getElapsedChallengeSeconds(category, game.hint.currentQuestionStartedAt);
  const boardSelection = game.hint.board?.currentSelection || null;
  const boardPoints = Number(boardSelection?.points || game.hint.currentQuestion?.boardPoints || 0);
  const activePowerUp = game.hint.currentPowerUp || null;
  const stealModeAtAward = game.hint.stealMode || null;
  const awards = [];
  let shouldOpenStealPick = false;

  if (category === HINT_CHALLENGES.REVERSE) {
    const pickingTeam = game.currentTurn;
    const answeringTeam = otherTeam(pickingTeam);
    const outcome = payload.reverseOutcome;

    if (outcome === 'success') {
      addHintScore(game, answeringTeam, HINT_CHALLENGE_POINTS.REVERSE_SUCCESS);
      awards.push({ team: answeringTeam, points: HINT_CHALLENGE_POINTS.REVERSE_SUCCESS });
    } else if (outcome === 'fail') {
      addHintScore(game, answeringTeam, HINT_CHALLENGE_POINTS.REVERSE_FAIL_PENALTY);
      addHintScore(game, pickingTeam, HINT_CHALLENGE_POINTS.REVERSE_PICKER_BONUS_ON_FAIL);
      awards.push(
        { team: answeringTeam, points: HINT_CHALLENGE_POINTS.REVERSE_FAIL_PENALTY },
        { team: pickingTeam, points: HINT_CHALLENGE_POINTS.REVERSE_PICKER_BONUS_ON_FAIL }
      );
    } else {
      throw createError('اختر نتيجة بالعكس: الخصم جاوب أو الخصم فشل.');
    }
  } else {
    const awardedTeam = payload.team || null;

    if (awardedTeam !== null && ![TEAMS.RED, TEAMS.BLUE].includes(awardedTeam)) {
      throw createError('الفريق غير صحيح.');
    }

    let points = 0;
    let basePoints = 0;

    if (awardedTeam) {
      if (isClassicHintCategory(category)) {
        basePoints = getClassicHintPoints(game.hint.currentHintIndex);
      } else if (category === HINT_CHALLENGES.WORD_BY_WORD) {
        basePoints = HINT_CHALLENGE_POINTS.WORD_BY_WORD;
      } else if (isDrawAndGuessCategory(category)) {
        basePoints = Number(game.hint.currentQuestion?.fixedPoints || 60);
      } else if (boardPoints) {
        basePoints = boardPoints;
      } else {
        basePoints = getTimedChallengePoints(category, game.hint.currentQuestionStartedAt);
      }

      points = basePoints;

      const powerUpMatchesTeam = activePowerUp?.team === awardedTeam;

      if (powerUpMatchesTeam && activePowerUp?.type === HINT_POWER_UPS.DOUBLE) {
        points = basePoints * 2;
      }

      if (points > 0) {
        addHintScore(game, awardedTeam, points);
        awards.push({ team: awardedTeam, points, powerUp: activePowerUp?.type || null });
      }

      if (powerUpMatchesTeam && activePowerUp?.type === HINT_POWER_UPS.PIT && basePoints > 0) {
        const opponent = otherTeam(awardedTeam);
        addHintScore(game, opponent, -basePoints);
        awards.push({ team: opponent, points: -basePoints, powerUp: HINT_POWER_UPS.PIT });
      }

      if (powerUpMatchesTeam && activePowerUp?.type === HINT_POWER_UPS.STEAL) {
        shouldOpenStealPick = true;
      }
    }

    if (!awardedTeam) {
      awards.push({ team: null, points: 0, powerUp: activePowerUp?.type || null });
    }
  }

  game.hint.lastAward = {
    awards,
    category,
    questionId,
    elapsedSeconds,
    boardPoints,
    powerUp: activePowerUp,
    stealMode: stealModeAtAward,
    createdAt: new Date().toISOString()
  };

  finalizeActiveHintBoardSlot(game, {
    awards,
    elapsedSeconds,
    boardPoints,
    powerUp: activePowerUp,
    stealMode: stealModeAtAward
  });

  if (isHintBoardComplete(game)) {
    const finalResult = getFinalHintResult(game);
    finishGame(game, finalResult.winner, finalResult.reason);
    return game;
  }

  if (stealModeAtAward?.stealingTeam && stealModeAtAward?.targetTeam) {
    game.hint.stealMode = null;
    moveToHintCategoryChoice(game, stealModeAtAward.targetTeam);
    return game;
  }

  if (shouldOpenStealPick && activePowerUp?.team) {
    const targetTeam = otherTeam(activePowerUp.team);

    game.hint.stealMode = {
      stealingTeam: activePowerUp.team,
      targetTeam,
      createdAt: new Date().toISOString()
    };

    moveToHintCategoryChoice(game, activePowerUp.team);
    return game;
  }

  game.hint.stealMode = null;
  moveToHintCategoryChoice(game, otherTeam(game.currentTurn));
  return game;
}


function finishHintGameNow(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.HINT);
  assertHost(game, payload.clientId);

  if (game.status !== GAME_STATUS.PLAYING) {
    throw createError('اللعبة ليست قيد اللعب الآن.');
  }

  // إذا كان في سؤال نشط بدون تثبيت نقاط، نقفل خانته بدون نقاط قبل إنهاء اللعبة.
  finalizeActiveHintBoardSlot(game, {
    awards: [],
    endedManually: true,
    points: 0
  });

  const finalResult = getFinalHintResult(game);
  finishGame(game, finalResult.winner, finalResult.reason.replace('انتهت الأسئلة', 'تم إنهاء اللعبة'));

  return game;
}

function markDisconnected(socketId) {
  let changedGame = null;

  for (const game of games.values()) {
    const player = game.players.find((p) => p.socketId === socketId);

    if (player) {
      player.isConnected = false;
      touchGame(game);

      if (game.selectorClientId === player.clientId) {
        game.selectorClientId = null;
      }

      if (Array.isArray(game.restartVotes)) {
        game.restartVotes = game.restartVotes.filter((clientId) => clientId !== player.clientId);
      }

      changedGame = game;
      break;
    }
  }

  return changedGame;
}

function leaveRoom(payload) {
  const game = getGame(payload.lobbyCode);
  const index = game.players.findIndex((player) => player.clientId === payload.clientId);

  if (index === -1) return game;

  const leavingPlayer = game.players[index];

  if (game.selectorClientId === leavingPlayer.clientId) {
    game.selectorClientId = null;
  }

  if (Array.isArray(game.restartVotes)) {
    game.restartVotes = game.restartVotes.filter((clientId) => clientId !== leavingPlayer.clientId);
  }

  if (game.status === GAME_STATUS.WAITING) {
    game.players.splice(index, 1);
  } else {
    game.players[index].isConnected = false;
  }

  if (game.hostClientId === leavingPlayer.clientId) {
    const nextHost = game.players.find((player) => player.isConnected);
    game.hostClientId = nextHost?.clientId || game.players[0]?.clientId || null;
  }

  if (game.players.length === 0 || !game.players.some((player) => player.isConnected)) {
    stopTimer(game.lobbyCode);
    games.delete(game.lobbyCode);
  }

  return game;
}

function startTimer(lobbyCode, emitState) {
  stopTimer(lobbyCode);

  const interval = setInterval(() => {
    const game = games.get(lobbyCode);

    if (!game || game.status !== GAME_STATUS.PLAYING || game.gameType !== GAME_TYPES.CODENAMES) {
      clearInterval(interval);
      timers.delete(lobbyCode);
      return;
    }

    if (getCodenamesPauseState(game).active) {
      emitState(game);
      return;
    }

    if (!game.clue) {
      game.remainingTime = game.timer;
      return;
    }

    game.remainingTime = Math.max(0, game.remainingTime - 1);

    if (game.remainingTime <= 0) {
      switchTurn(game);
    }

    emitState(game);
  }, 1000);

  timers.set(lobbyCode, interval);
}

function stopTimer(lobbyCode) {
  const interval = timers.get(lobbyCode);
  if (interval) clearInterval(interval);
  timers.delete(lobbyCode);
}

function claimSelector(payload) {
  const game = getGame(payload.lobbyCode);
  assertGameType(game, GAME_TYPES.CODENAMES);

  if (game.status !== GAME_STATUS.PLAYING) {
    throw createError('اللعبة لم تبدأ بعد.');
  }

  ensureCodenamesNotPaused(game);

  const player = findPlayer(game, payload.clientId);

  if (!player) {
    throw createError('أنت لست داخل الغرفة.');
  }

  if (player.team !== game.currentTurn) {
    throw createError('ليس دور فريقك الآن.');
  }

  if (player.role !== PLAYER_ROLES.AGENT) {
    throw createError('ماسك الاختيار لازم يكون من اللاعبين، وليس الليدر.');
  }

  if (game.selectorClientId) {
    const selector = findPlayer(game, game.selectorClientId);

    if (selector && selector.isConnected) {
      throw createError(`ماسك الاختيار الحالي هو ${selector.nickname}.`);
    }
  }

  game.selectorClientId = player.clientId;
  return game;
}

function getPrivateHintQrItem(lobbyCode, qrId) {
  const code = String(lobbyCode || '').trim().toUpperCase();
  const safeQrId = String(qrId || '').trim();

  const game = games.get(code);

  if (!game || game.gameType !== GAME_TYPES.HINT) {
    return null;
  }

  const question = game.hint?.currentQuestion;

  if (!question || !Array.isArray(question.qrItems)) {
    return null;
  }

  const item = question.qrItems.find((qrItem) => String(qrItem.id) === safeQrId);

  if (!item || !item.value) {
    return null;
  }

  return {
    lobbyCode: code,
    qrId: safeQrId,
    label: item.label || 'QR',
    team: item.team || null,
    type: item.type || game.hint.currentCategory,
    value: item.value,
    category: game.hint.currentCategory,
    questionId: question.id
  };
}

module.exports = {
  games,
  publicState,
  createRoom,
  selectWordPack,
  renameTeam,
  joinRoom,
  joinDisplay,
  reconnectPlayer,
  chooseRole,
  startGame,
  restartGame,
  sendClue,
  selectCard,
  endTurn,
  claimSelector,
  startHintGame,
  selectHintCategory,
  showNextHint,
  resetHintTimer,
  revealHintAnswer,
  useHintPowerUp,
  awardHintPoints,
  finishHintGameNow,
  leaveRoom,
  markDisconnected,
  cleanupOldRooms,
  touchGame,
  startTimer,
  stopTimer,
  getPrivateHintQrItem
};
