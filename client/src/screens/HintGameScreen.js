import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  GAME_STATUS,
  GAME_TYPES,
  HINT_CATEGORIES,
  HINT_CATEGORY_OPTIONS as SHARED_HINT_CATEGORY_OPTIONS,
  HINT_CHALLENGES as SHARED_HINT_CHALLENGES,
  HINT_PHASES,
  HINT_POINTS,
  TEAMS
} from '@almokhber/shared';
import HintScoreboard from '../components/hint/HintScoreboard';
import BrandLogo3D from '../components/BrandLogo3D';
import HintCategoryBoard from '../components/hint/HintCategoryBoard';
import LobbyBackdrop from '../components/LobbyBackdrop';
import { COLORS } from '../theme/colors';

const TOP_BAR_LOGO = require('../assets/branding/taraf-logo-navy.png');


function resolveImageUri(source) {
  if (!source) return null;

  if (typeof source === 'string') {
    return source;
  }

  if (typeof source === 'object' && typeof source.uri === 'string') {
    return source.uri;
  }

  try {
    const resolved = Image.resolveAssetSource?.(source);
    return resolved?.uri || null;
  } catch (error) {
    return null;
  }
}

function remoteImageSource(uri) {
  const cleanUri = String(uri || '').trim();

  if (!cleanUri) return null;

  return {
    uri: cleanUri,
    cache: 'force-cache'
  };
}

function preloadImageSource(source) {
  const uri = resolveImageUri(source);

  if (!uri) return Promise.resolve(false);

  if (Image.prefetch) {
    return Image.prefetch(uri).catch(() => false);
  }

  return Promise.resolve(false);
}

function preloadImageBatch(sources = [], options = {}) {
  const concurrency = Math.max(2, Number(options.concurrency || 10));
  const uniqueSources = [];
  const seen = new Set();
  let cancelled = false;

  sources.filter(Boolean).forEach((source) => {
    const uri = resolveImageUri(source);
    if (!uri || seen.has(uri)) return;

    seen.add(uri);
    uniqueSources.push(uri);
  });

  const run = async () => {
    let index = 0;

    async function worker() {
      while (!cancelled && index < uniqueSources.length) {
        const uri = uniqueSources[index];
        index += 1;
        await preloadImageSource(uri);
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(concurrency, uniqueSources.length) }, () => worker())
    );
  };

  if (uniqueSources.length) {
    run();
  }

  return () => {
    cancelled = true;
  };
}



const NAVY = '#102A63';
const WHITE = '#FFFFFF';
const ORANGE_LIGHT = '#FF8A1F';

const SERVER_URL = String(
  process.env.EXPO_PUBLIC_SERVER_URL ||
  (typeof window !== 'undefined' ? window.location.origin.replace(':8081', ':4000') : 'http://localhost:4000')
).replace(/\/$/, '');

const DEFAULT_PUBLIC_APP_URL = String(
  process.env.EXPO_PUBLIC_APP_URL ||
  process.env.EXPO_PUBLIC_WEB_URL ||
  ''
).replace(/\/$/, '');

function getHintQrImageUrl(game, item) {
  if (!game?.lobbyCode || !item?.id) return '';

  return `${SERVER_URL}/hint-qr/${encodeURIComponent(game.lobbyCode)}/${encodeURIComponent(item.id)}.png`;
}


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
  WORD_BY_WORD: 'WORD_BY_WORD'
};

const HINT_POWER_UPS = {
  DOUBLE: 'DOUBLE',
  PIT: 'PIT',
  FRIEND: 'FRIEND',
  STEAL: 'STEAL'
};

const HINT_POWER_UP_LIMIT = 3;

function getPowerUpLabel(type) {
  if (type === HINT_POWER_UPS.DOUBLE) return 'تدبيل النقاط';
  if (type === HINT_POWER_UPS.PIT) return 'حفرة';
  if (type === HINT_POWER_UPS.FRIEND) return 'مساعدة صديق';
  if (type === HINT_POWER_UPS.STEAL) return 'سرقة الدور';
  return '';
}

function getPowerUpIcon(type) {
  if (type === HINT_POWER_UPS.DOUBLE) return '×2';
  if (type === HINT_POWER_UPS.PIT) return '↑↓';
  if (type === HINT_POWER_UPS.FRIEND) return '🤝';
  if (type === HINT_POWER_UPS.STEAL) return '🪝';
  return '؟';
}

function getPowerUpAccent(type) {
  if (type === HINT_POWER_UPS.DOUBLE) return '#FFD166';
  if (type === HINT_POWER_UPS.PIT) return '#22C55E';
  if (type === HINT_POWER_UPS.FRIEND) return '#38BDF8';
  if (type === HINT_POWER_UPS.STEAL) return '#C084FC';
  return '#FF8A1F';
}

function getPowerUpMaterialIcon(type) {
  if (type === HINT_POWER_UPS.FRIEND) return 'account-heart-outline';
  if (type === HINT_POWER_UPS.STEAL) return 'swap-horizontal-bold';
  return null;
}

function getTeamPowerUpState(powerUps, team) {
  const state = powerUps?.[team] || {};
  const used = state.used || {};

  return {
    used: {
      [HINT_POWER_UPS.DOUBLE]: used[HINT_POWER_UPS.DOUBLE] === true,
      [HINT_POWER_UPS.PIT]: used[HINT_POWER_UPS.PIT] === true,
      [HINT_POWER_UPS.FRIEND]: used[HINT_POWER_UPS.FRIEND] === true,
      [HINT_POWER_UPS.STEAL]: used[HINT_POWER_UPS.STEAL] === true
    },
    usedCount: Number(state.usedCount || 0)
  };
}

function isFriendPowerUpLocked(powerUps, team) {
  const state = getTeamPowerUpState(powerUps, team);
  return !state.used[HINT_POWER_UPS.FRIEND] && state.usedCount >= HINT_POWER_UP_LIMIT;
}





const CATEGORY_OPTIONS =
  Array.isArray(SHARED_HINT_CATEGORY_OPTIONS) && SHARED_HINT_CATEGORY_OPTIONS.length > 0
    ? SHARED_HINT_CATEGORY_OPTIONS
    : DEFAULT_CATEGORY_OPTIONS;


const MEMORY_PREVIEW_SECONDS = 15;
const CLASSIC_HINT_START_POINTS = 60;
const CLASSIC_HINT_STEP_POINTS = 10;
const CLASSIC_HINT_MIN_POINTS = 20;

const DS = {
  background: '#F26A00',
  backgroundDeep: '#D95700',
  panel: '#102A63',
  panelSoft: '#183977',
  border: 'rgba(255,255,255,0.18)',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.72)',
  gold: '#FF8A1F',
  goldDark: '#D95700',
  red: COLORS.red || '#D93A3A',
  redDark: COLORS.redDark || '#8E1E31',
  blue: COLORS.blue || '#2E6BFF',
  blueDark: COLORS.blueDark || '#123B91',
  line: COLORS.blackLine || '#111827'
};



const DEFAULT_CATEGORY_OPTIONS = [
  {
    id: HINT_CHALLENGES.QUICK_THINKING,
    title: 'سرعة البديهة',
    subtitle: 'جاوبوا قبل الوقت',
    icon: 'timer-flash-outline',
    visual: '⚡',
    badge: '20/30/40',
    accent: '#A7D8FF',
    soft: 'rgba(167,216,255,0.15)'
  },
  {
    id: HINT_CHALLENGES.EMOJI,
    title: 'إيموجي',
    subtitle: 'رموز تكشف الجواب',
    icon: 'emoticon-happy-outline',
    visual: '😀',
    badge: 'إيموجيات',
    accent: '#FFD166',
    soft: 'rgba(255,209,102,0.15)'
  },
  {
    id: HINT_CHALLENGES.CLASSIC_HINT,
    title: 'هنت',
    subtitle: 'من بنك الهنت القديم',
    icon: 'lightbulb-on-outline',
    visual: '؟',
    badge: '٤ هنتات',
    accent: '#FF8A1F',
    soft: 'rgba(255,138,31,0.15)'
  },
  {
    id: HINT_CHALLENGES.ACTING,
    title: 'تمثيل',
    subtitle: 'الكلمة تظهر بالـ QR',
    icon: 'drama-masks',
    visual: '🎭',
    badge: 'QR خاص',
    accent: '#C084FC',
    soft: 'rgba(192,132,252,0.15)'
  },
  {
    id: HINT_CHALLENGES.GENERAL_QUESTIONS,
    title: 'أسئلة عامة',
    subtitle: 'معلومات متنوعة',
    icon: 'head-question-outline',
    visual: '🧠',
    badge: 'معرفة',
    accent: '#22C55E',
    soft: 'rgba(34,197,94,0.15)'
  },
  {
    id: HINT_CHALLENGES.MEMORY,
    title: 'تركيز',
    subtitle: 'احفظوا الترتيب',
    icon: 'eye-check-outline',
    visual: '👀',
    badge: '15 ثانية',
    accent: '#14B8A6',
    soft: 'rgba(20,184,166,0.15)'
  },
  {
    id: HINT_CHALLENGES.REVERSE,
    title: 'بالعكس',
    subtitle: 'السؤال يروح للخصم',
    icon: 'swap-horizontal-bold',
    visual: '↩',
    badge: 'مرتين',
    accent: '#F43F5E',
    soft: 'rgba(244,63,94,0.15)'
  },
  {
    id: HINT_CHALLENGES.GUESS_PLAYER,
    title: 'خمن اللاعب',
    subtitle: 'تحدي كروي بالـ QR',
    icon: 'soccer',
    visual: '⚽',
    badge: 'QR',
    accent: '#16A34A',
    soft: 'rgba(22,163,74,0.15)'
  },
  {
    id: HINT_CHALLENGES.COMMON_CLUB,
    title: 'النادي المشترك',
    subtitle: 'لاعبين ونادي واحد',
    icon: 'shield-star-outline',
    visual: '★',
    badge: '2-4 لاعبين',
    accent: '#2F7CFF',
    soft: 'rgba(47,124,255,0.15)'
  },
  {
    id: HINT_CHALLENGES.WORD_BY_WORD,
    title: 'كلمة بكلمة',
    subtitle: 'كلمة من كل لاعب',
    icon: 'comment-text-multiple-outline',
    visual: '1',
    badge: '30 نقطة',
    accent: '#F59E0B',
    soft: 'rgba(245,158,11,0.15)'
  }
];

function teamName(game, team) {
  return game?.teamNames?.[team] || (team === TEAMS.RED ? 'الفريق الأحمر' : 'الفريق الأزرق');
}

function otherTeam(team) {
  return team === TEAMS.RED ? TEAMS.BLUE : TEAMS.RED;
}

function qrTeamName(game, item) {
  if (item?.team === TEAMS.RED) return teamName(game, TEAMS.RED);
  if (item?.team === TEAMS.BLUE) return teamName(game, TEAMS.BLUE);
  return item?.label || 'QR';
}

function getCategoryMeta(categoryId) {
  return CATEGORY_OPTIONS.find((option) => option.id === categoryId) || CATEGORY_OPTIONS[0];
}

function isFootballHintCategory(category) {
  return (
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

function getElapsedSeconds(startedAt, now) {
  if (!startedAt) return 0;
  const startedMs = new Date(startedAt).getTime();
  if (!Number.isFinite(startedMs)) return 0;
  return Math.max(0, Math.floor((now - startedMs) / 1000));
}

function getTimedPointsByElapsed(elapsed) {
  // النقاط تأتي من خانة اللوحة المختارة فقط.
  // التايمر يعد تصاعدي ولا يفتح سرقة ولا يغير النقاط.
  return 0;
}

function getClassicHintPoints(hintIndex = 0) {
  return Math.max(
    CLASSIC_HINT_MIN_POINTS,
    CLASSIC_HINT_START_POINTS - (Number(hintIndex || 0) * CLASSIC_HINT_STEP_POINTS)
  );
}


function getFixedChallengePoints(category) {
  if (category === HINT_CHALLENGES.WORD_BY_WORD) return 60;
  if (category === HINT_CHALLENGES.GUESS_PLAYER) return 60;
  if (isFootballHintCategory(category)) return 60;

  return null;
}

function getCountingUpSecond(elapsed) {
  return Math.max(1, Math.floor(elapsed) + 1);
}

function Shine({ style }) {
  return <View pointerEvents="none" style={[styles.shine, style]} />;
}

function Glow({ color = DS.gold, style }) {
  return <View pointerEvents="none" style={[styles.glow, { backgroundColor: color }, style]} />;
}

function Dot({ color = DS.gold, style }) {
  return <View pointerEvents="none" style={[styles.dot, { backgroundColor: color }, style]} />;
}

function TopBarButton({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.topBarButton, pressed && styles.pressed]}>
      <MaterialCommunityIcons name={icon} size={19} color={WHITE} />
      <Text style={styles.topBarButtonText}>{label}</Text>
    </Pressable>
  );
}

function TopGameBar({ lobbyCode, onShare, onHowToPlay, onContact }) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topBarLeftCluster}>
        <View style={styles.roomCodeCard}>
          <Text style={styles.roomCodeLabel}>كود الروم</Text>
          <Text style={styles.roomCodeValue}>{lobbyCode || '------'}</Text>
        </View>

        <TopBarButton icon="share-variant" label="شارك الرابط" onPress={onShare} />
        <TopBarButton icon="help-circle" label="طريقة اللعب" onPress={onHowToPlay} />
        <TopBarButton icon="message-text" label="تواصل معنا" onPress={onContact} />
      </View>

      <View style={styles.topBarLogoShell}>
        <Image source={TOP_BAR_LOGO} style={styles.topBarLogo} resizeMode="contain" fadeDuration={0} />
      </View>
    </View>
  );
}

function PanelLine({ color = 'rgba(255,210,77,0.16)', style }) {
  return <View pointerEvents="none" style={[styles.panelLine, { borderColor: color }, style]} />;
}

function CategoryTile({ option, onPress, disabled }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.categoryTile,
        { borderColor: `${option.accent}55` },
        disabled && styles.displayDisabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <View pointerEvents="none" style={[styles.categoryFill, { backgroundColor: option.soft }]} />
      <Glow color={option.accent} style={styles.categoryGlow} />
      <Shine />
      <View pointerEvents="none" style={[styles.categoryAccent, { backgroundColor: option.accent }]} />
      <Text pointerEvents="none" style={[styles.categoryWatermark, { color: `${option.accent}2E` }]}>
        {option.visual}
      </Text>

      <View style={[styles.categoryIcon, { backgroundColor: option.soft, borderColor: `${option.accent}66` }]}>
        <MaterialCommunityIcons name={option.icon} size={28} color={option.accent} />
      </View>

      <Text numberOfLines={1} style={[styles.categoryTitle, { color: option.accent }]}>
        {option.title}
      </Text>
      <Text numberOfLines={1} style={styles.categorySub}>
        {option.subtitle}
      </Text>

      <View style={[styles.categoryHintBadge, { borderColor: `${option.accent}44` }]}>
        <Text style={[styles.categoryHintBadgeText, { color: option.accent }]}>{option.badge || ''}</Text>
      </View>
    </Pressable>
  );
}

function ScoreCard({ name, score, active, side }) {
  const isRed = side === 'red';
  const teamColor = isRed ? DS.red : DS.blue;
  const teamDark = isRed ? DS.redDark : DS.blueDark;

  return (
    <View
      style={[
        styles.scoreCard,
        {
          backgroundColor: teamColor,
          borderColor: active ? DS.gold : `${teamColor}AA`
        },
        active && styles.scoreCardActive
      ]}
    >
      <View pointerEvents="none" style={[styles.scoreDarkShape, { backgroundColor: teamDark }]} />
      <View pointerEvents="none" style={styles.scorePatternOne} />
      <View pointerEvents="none" style={styles.scorePatternTwo} />
      <Shine style={styles.scoreShine} />

      <View style={styles.scoreTopRow}>
        <View style={styles.scoreIconBadge}>
          <MaterialCommunityIcons
            name={isRed ? 'flag-variant' : 'shield-outline'}
            size={18}
            color="#FFFFFF"
          />
        </View>

        {active && (
          <View style={styles.scoreActiveBadge}>
            <Text style={styles.scoreActiveText}>الدور</Text>
          </View>
        )}
      </View>

      <Text style={styles.scoreNumber}>{score}</Text>
      <Text numberOfLines={1} style={styles.scoreName}>{name}</Text>
    </View>
  );
}

function GoalCard({ boardCompleted = 0, boardTotal = 0 }) {
  const total = Number(boardTotal || 0);
  const completed = Number(boardCompleted || 0);
  const remaining = total > 0 ? Math.max(0, total - completed) : 0;

  return (
    <View style={styles.targetBox}>
      <Glow color="#FFFFFF" style={styles.targetGlow} />
      <MaterialCommunityIcons name="format-list-checks" size={18} color={DS.background} />
      <Text style={styles.targetLabel}>المتبقي</Text>
      <Text style={styles.targetValue}>{total > 0 ? `${remaining}/${total}` : '-'}</Text>
    </View>
  );
}

function HintHero({ game, isDisplayMode, currentTeamName }) {
  return (
    <View style={styles.heroPanel}>
      <Glow color={DS.gold} style={styles.heroGoldGlow} />
      <Glow color={DS.blue} style={styles.heroBlueGlow} />
      <PanelLine style={styles.heroThreadOne} />
      <PanelLine color="rgba(30,136,229,0.18)" style={styles.heroThreadTwo} />
      <Dot style={styles.heroDotOne} />
      <Dot color={DS.blue} style={styles.heroDotTwo} />

      <View style={styles.heroIconWrap}>
        <MaterialCommunityIcons name="lightbulb-on-outline" size={34} color={DS.gold} />
      </View>

      <View style={styles.heroCopy}>
        <Text style={styles.heroEyebrow}>طرف الخيط</Text>
        <Text style={styles.heroTitle}>هنت</Text>
        <Text style={styles.heroSub}>كل هنت يقرّبكم من الجواب</Text>
      </View>

      <View style={styles.heroBottomRow}>
        <View style={styles.turnChip}>
          <View style={[styles.turnChipDot, { backgroundColor: game.currentTurn === TEAMS.RED ? DS.red : DS.blue }]} />
          <Text numberOfLines={1} style={styles.turnChipText}>الدور · {currentTeamName}</Text>
        </View>

        {isDisplayMode && (
          <View style={styles.tvBadge}>
            <MaterialCommunityIcons name="television-play" size={14} color={DS.background} />
            <Text style={styles.tvBadgeText}>شاشة عرض</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function QuestionPill({ icon, text, color = DS.gold }) {
  return (
    <View style={[styles.questionPill, { borderColor: `${color}66` }]}>
      <MaterialCommunityIcons name={icon} size={16} color={color} />
      <Text style={styles.questionPillText}>{text}</Text>
    </View>
  );
}

function isMissingLineupCategoryId(value) {
  const clean = String(value || '').trim().toUpperCase();

  return (
    clean === 'MISSING_LINEUP' ||
    clean === 'MISSING-LINEUP' ||
    clean.includes('MISSING_LINEUP') ||
    clean.includes('MISSING-LINEUP') ||
    clean.includes('LINEUP') ||
    clean.includes('تشكيلة') ||
    clean.includes('التشكيلة')
  );
}

function isPlayerCareerCategoryId(value) {
  const clean = String(value || '').trim().toUpperCase();

  return (
    clean === 'PLAYER_CAREER' ||
    clean === 'PLAYER-CAREER' ||
    clean === 'CAREER_PATH' ||
    clean === 'CAREER' ||
    clean.includes('PLAYER_CAREER') ||
    clean.includes('PLAYER-CAREER') ||
    clean.includes('CAREER') ||
    clean.includes('مسيرة') ||
    clean.includes('المسيرة')
  );
}

function isIslamicTextCategoryId(value) {
  const raw = String(value || '').trim();
  const clean = raw.toUpperCase();

  return (
    clean === 'QURAN' ||
    clean === 'QURAN_KAREEM' ||
    clean === 'HOLY_QURAN' ||
    clean === 'PROPHETS' ||
    clean === 'ANBIYA' ||
    clean === 'SAHABA' ||
    clean === 'COMPANIONS' ||
    clean === 'SEERAH' ||
    clean === 'SIRAH' ||
    clean === 'PROPHET_BIOGRAPHY' ||
    clean === 'ISLAMIC_GENERAL' ||
    clean === 'ISLAMIC' ||
    clean.includes('QURAN') ||
    clean.includes('PROPHET') ||
    clean.includes('SAHABA') ||
    clean.includes('SEERAH') ||
    clean.includes('SIRAH') ||
    raw.includes('قرآن') ||
    raw.includes('قران') ||
    raw.includes('القرآن') ||
    raw.includes('القران') ||
    raw.includes('أنبياء') ||
    raw.includes('انبياء') ||
    raw.includes('الأنبياء') ||
    raw.includes('الانبياء') ||
    raw.includes('صحابة') ||
    raw.includes('الصحابة') ||
    raw.includes('الصحابه') ||
    raw.includes('سيرة') ||
    raw.includes('السيرة') ||
    raw.includes('إسلامي') ||
    raw.includes('اسلامي')
  );
}

function IslamicTextQuestionCard({ title, questionText, accent = DS.gold }) {
  const cleanQuestion = String(questionText || '').trim();

  if (!cleanQuestion) return null;

  return (
    <View style={styles.islamicQuestionWrap}>
      <View pointerEvents="none" style={styles.islamicQuestionGlow} />

      <Text style={[styles.islamicQuestionCategory, { color: accent }]}>
        {title || 'السؤال'}
      </Text>

      <View style={styles.islamicQuestionDivider} />

      <Text style={styles.islamicQuestionText}>
        {cleanQuestion}
      </Text>
    </View>
  );
}

function parseCareerItem(value) {
  const text = String(value || '').trim();
  if (!text) return null;

  if (text.includes('::')) {
    const [club, ...periodParts] = text.split('::');
    return {
      club: String(club || '').trim(),
      period: periodParts.join('::').trim()
    };
  }

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length > 1) {
    return {
      club: lines[0],
      period: lines.slice(1).join(' ')
    };
  }

  const match = text.match(/^(.*?)[\s،,:-]+((?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|الآن|الحاضر|مستمر))$/);

  if (match) {
    return {
      club: match[1].trim(),
      period: match[2].replace(/[–—]/g, '-').trim()
    };
  }

  return {
    club: text,
    period: ''
  };
}

function getLineupRowsByFormation(formation, players = []) {
  const cleanFormation = String(formation || '').trim();
  const rowIndexMap = {
    '4-3-3': [[8, 9, 10], [5, 6, 7], [1, 2, 3, 4], [0]],
    '4-2-3-1': [[10], [7, 8, 9], [5, 6], [1, 2, 3, 4], [0]],
    '3-2-4-1': [[10], [6, 7, 8, 9], [4, 5], [1, 2, 3], [0]],
    '3-4-2-1': [[10], [8, 9], [4, 5, 6, 7], [1, 2, 3], [0]],
    '3-4-1-2': [[9, 10], [8], [4, 5, 6, 7], [1, 2, 3], [0]],
    '4-4-2': [[9, 10], [5, 6, 7, 8], [1, 2, 3, 4], [0]],
    '4-3-1-2': [[9, 10], [8], [5, 6, 7], [1, 2, 3, 4], [0]],
    '4-5-1': [[10], [5, 6, 7, 8, 9], [1, 2, 3, 4], [0]],
    '4-4-1-1': [[10], [9], [5, 6, 7, 8], [1, 2, 3, 4], [0]],
    '4-3-2-1': [[10], [8, 9], [5, 6, 7], [1, 2, 3, 4], [0]]
  };

  const map = rowIndexMap[cleanFormation];

  if (!map) {
    return [players.slice(0, 3), players.slice(3, 7), players.slice(7, 10), players.slice(10, 11)]
      .filter((row) => row.some(Boolean));
  }

  return map
    .map((row) => row.map((index) => players[index]).filter(Boolean))
    .filter((row) => row.length > 0);
}

function MissingLineupBoard({ promptItems = [], accent = DS.gold }) {
  const items = Array.isArray(promptItems)
    ? promptItems.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

  const context = items[0] || '';
  const formation = items[1] || '';
  const players = items.slice(2, 13);
  const rows = getLineupRowsByFormation(formation, players);

  if (!players.length) return null;

  return (
    <View style={styles.missingLineupWrap}>
      {!!context && (
        <View style={styles.missingLineupContextCard}>
          <MaterialCommunityIcons name="trophy-outline" size={16} color={accent} />
          <Text style={styles.missingLineupContextText}>{context}</Text>
        </View>
      )}

      {!!formation && (
        <View style={[styles.missingLineupFormationBadge, { borderColor: `${accent}55` }]}>
          <Text style={[styles.missingLineupFormationText, { color: accent }]}>الخطة · {formation}</Text>
        </View>
      )}

      <View style={styles.missingLineupField}>
        <View pointerEvents="none" style={styles.missingLineupFieldLine} />
        <View pointerEvents="none" style={styles.missingLineupCenterCircle} />

        {rows.map((row, rowIndex) => (
          <View key={`lineup-row-${rowIndex}`} style={styles.missingLineupRow}>
            {row.map((player, playerIndex) => {
              const isMissing = player === '?' || player === '؟';

              return (
                <View
                  key={`${rowIndex}-${playerIndex}-${player}`}
                  style={[
                    styles.missingLineupPlayerChip,
                    isMissing && [styles.missingLineupMissingChip, { borderColor: accent }]
                  ]}
                >
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.missingLineupPlayerText,
                      isMissing && [styles.missingLineupMissingText, { color: accent }]
                    ]}
                  >
                    {player}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}


function PlayerCareerBoard({ promptItems = [], accent = DS.gold }) {
  const careerItems = Array.isArray(promptItems)
    ? promptItems.map(parseCareerItem).filter((item) => item?.club)
    : [];

  if (!careerItems.length) return null;

  return (
    <View style={styles.playerCareerWrap}>
      {careerItems.map((item, index) => (
        <React.Fragment key={`${item.club}-${item.period}-${index}`}>
          <View style={[styles.playerCareerItem, { borderColor: `${accent}55` }]}>
            <Text style={styles.playerCareerClub}>{item.club}</Text>
            {!!item.period && (
              <Text style={[styles.playerCareerPeriod, { color: accent }]}>
                {item.period}
              </Text>
            )}
          </View>

          {index < careerItems.length - 1 && (
            <Text style={[styles.playerCareerArrowText, { color: accent }]}>↓</Text>
          )}
        </React.Fragment>
      ))}
    </View>
  );
}

function CurrentPowerUpNotice({ powerUp, game }) {
  if (!powerUp?.type) return null;

  const label = getPowerUpLabel(powerUp.type);
  const icon = getPowerUpIcon(powerUp.type);
  const owner = teamName(game, powerUp.team);

  return (
    <View style={styles.currentPowerNotice}>
      <View style={styles.currentPowerIcon}>
        <Text style={styles.currentPowerIconText}>{icon}</Text>
      </View>

      <View style={styles.currentPowerTextBlock}>
        <Text style={styles.currentPowerTitle}>وسيلة مفعلة · {label}</Text>
        <Text style={styles.currentPowerSub}>{owner}</Text>
      </View>
    </View>
  );
}

function FriendPowerUpButton({ game, hint, disabled, onPress }) {
  const currentTurn = game.currentTurn;
  const state = getTeamPowerUpState(hint.powerUps, currentTurn);
  const used = state.used[HINT_POWER_UPS.FRIEND] === true;
  const locked = isFriendPowerUpLocked(hint.powerUps, currentTurn);
  const hasCurrentPower = !!hint.currentPowerUp?.type;
  const canUse =
    !disabled &&
    hint.phase === HINT_PHASES.QUESTION_ACTIVE &&
    !used &&
    !locked &&
    !hasCurrentPower;

  return (
    <View style={styles.friendPowerWrap}>
      <Pressable
        disabled={!canUse}
        onPress={onPress}
        style={({ pressed }) => [
          styles.friendPowerButton,
          !canUse && styles.friendPowerButtonDisabled,
          pressed && canUse && styles.pressed
        ]}
      >
        <MaterialCommunityIcons name="handshake-outline" size={19} color={canUse ? '#102A63' : 'rgba(255,255,255,0.55)'} />
        <Text style={[styles.friendPowerButtonText, !canUse && styles.friendPowerButtonTextDisabled]}>
          {used ? 'مساعدة صديق مستخدمة' : locked ? 'مساعدة صديق مغلقة' : hasCurrentPower ? 'وسيلة مفعلة لهذا السؤال' : 'مساعدة صديق'}
        </Text>
      </Pressable>

      <Text style={styles.friendPowerHint}>
        تستخدم أثناء السؤال فقط ولا تغيّر النقاط.
      </Text>
    </View>
  );
}

function QuestionPowerMiniIconContent({ type }) {
  const accent = getPowerUpAccent(type);
  const materialIcon = getPowerUpMaterialIcon(type);

  if (type === HINT_POWER_UPS.DOUBLE) {
    return <Text style={[styles.questionPowerMiniText, { color: accent }]}>×2</Text>;
  }

  if (type === HINT_POWER_UPS.PIT) {
    return (
      <View style={styles.questionPowerPitIcon}>
        <Text style={[styles.questionPowerArrow, { color: '#22C55E' }]}>↑</Text>
        <Text style={[styles.questionPowerArrow, { color: '#EF4444' }]}>↓</Text>
      </View>
    );
  }

  return (
    <MaterialCommunityIcons
      name={materialIcon || 'star-four-points-outline'}
      size={18}
      color={accent}
    />
  );
}

function QuestionPowerMiniButton({ type, onPress, disabled = false, active = false }) {
  const accent = getPowerUpAccent(type);
  const canPress = typeof onPress === 'function' && !disabled;

  return (
    <Pressable
      disabled={!canPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.questionPowerMiniButton,
        { borderColor: `${accent}70`, backgroundColor: `${accent}20` },
        active && [styles.questionPowerMiniActive, { borderColor: accent }],
        !canPress && !active && styles.questionPowerMiniDisabled,
        pressed && canPress && styles.pressed
      ]}
    >
      <QuestionPowerMiniIconContent type={type} />
    </Pressable>
  );
}

function QuestionPowerIcons({ game, hint, disabled, onFriendPress }) {
  const currentTurn = game.currentTurn;
  const activePowerUp = hint.currentPowerUp || null;
  const activeType = activePowerUp?.type || null;
  const state = getTeamPowerUpState(hint.powerUps, currentTurn);
  const friendUsed = state.used[HINT_POWER_UPS.FRIEND] === true;
  const friendLocked = isFriendPowerUpLocked(hint.powerUps, currentTurn);
  const canUseFriend =
    !disabled &&
    hint.phase === HINT_PHASES.QUESTION_ACTIVE &&
    !friendUsed &&
    !friendLocked &&
    !activeType;

  if (!activeType && !canUseFriend) return null;

  return (
    <View pointerEvents="box-none" style={styles.questionPowerIconsWrap}>
      {activeType && (
        <QuestionPowerMiniButton
          type={activeType}
          active
        />
      )}

      {canUseFriend && (
        <QuestionPowerMiniButton
          type={HINT_POWER_UPS.FRIEND}
          onPress={onFriendPress}
        />
      )}
    </View>
  );
}


function BottomActionButton({ title, icon, variant = 'navy', onPress }) {
  const isGhost = variant === 'ghost';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.bottomActionButton,
        isGhost ? styles.bottomActionGhost : styles.bottomActionNavy,
        pressed && styles.pressed
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={19}
        color={isGhost ? NAVY : WHITE}
      />
      <Text style={[
        styles.bottomActionText,
        isGhost && styles.bottomActionTextGhost
      ]}>
        {title}
      </Text>
    </Pressable>
  );
}


function TopBarPopup({ type, inviteData, onClose, onShare, onContact, variant = 'hintSetup' }) {
  if (!type) return null;

  const isShare = type === 'share';
  const isContact = type === 'contact';
  const isHowToPlay = type === 'howToPlay';
  const isGame = variant === 'hintGame';

  const code = inviteData?.lobbyCode || inviteData?.code || '------';
  const link = inviteData?.inviteUrl || inviteData?.link || '';

  const title = isShare
    ? 'مشاركة الدعوة'
    : isContact
      ? 'تواصل معنا'
      : 'طريقة لعب راس براس';

  const subtitle = isShare
    ? 'انسخ الكود أو شارك الرابط مع اللاعبين.'
    : isContact
      ? 'راسلنا بأي مشكلة أو اقتراح على الإيميل.'
      : isGame
        ? 'شرح سريع لطريقة اللعب داخل جولة راس براس.'
        : 'شرح سريع لتجهيز لعبة راس براس قبل البداية.';

  const rules = isGame
    ? [
        'اختاروا سؤالاً من لوحة الفئات حسب الفريق صاحب الدور.',
        'يعرض المدير السؤال أو الهنت حسب نوع الفئة.',
        'بعد محاولة الفريق، اضغطوا كشف الإجابة.',
        'ثبّتوا النقاط للفريق الصحيح أو اختاروا لا أحد.',
        'يمكن إنهاء اللعبة من الزر السفلي وإظهار الفائز حسب النقاط الحالية.'
      ]
    : [
        'اكتبوا اسم اللعبة وأسماء الفريقين.',
        'اختاروا 6 فئات جاهزة فقط للعب.',
        'اختاروا Free أو Premium حسب الرصيد المتاح.',
        'بعد البداية تظهر لوحة الأسئلة حسب الفئات المختارة.',
        'كل فريق يختار خانة من فئاته في دوره.'
      ];

  const handlePrimaryPress = async () => {
    if (isShare) {
      await onShare?.();
      return;
    }

    if (isContact) {
      onContact?.();
      return;
    }

    onClose?.();
  };

  return (
    <View style={styles.topPopupLayer} pointerEvents="auto">
      <Pressable style={styles.topPopupBackdrop} onPress={onClose} />

      <View style={styles.topPopupCard}>
        <View style={styles.topPopupIcon}>
          <MaterialCommunityIcons
            name={isShare ? 'share-variant' : isContact ? 'message-text-outline' : 'help-circle-outline'}
            size={28}
            color={NAVY}
          />
        </View>

        <Text style={styles.topPopupTitle}>{title}</Text>
        <Text style={styles.topPopupSubtitle}>{subtitle}</Text>

        {isShare && (
          <View style={styles.topPopupValueBox}>
            <Text style={styles.topPopupValueLabel}>كود الروم</Text>
            <Text selectable style={styles.topPopupCode}>{code || '------'}</Text>

            {!!link && (
              <>
                <Text style={styles.topPopupValueLabel}>الرابط</Text>
                <Text
                  selectable
                  numberOfLines={2}
                  ellipsizeMode="middle"
                  style={styles.topPopupLink}
                >
                  {link}
                </Text>
                <Text style={styles.topPopupHint}>
                  الرابط طويل، زر مشاركة / نسخ يعطيك الرابط كامل.
                </Text>
              </>
            )}

            {!link && (
              <Text style={styles.topPopupHint}>
                إذا بدك يظهر رابط كامل على التلفون، أضف EXPO_PUBLIC_APP_URL في ملف البيئة.
              </Text>
            )}
          </View>
        )}

        {isContact && (
          <View style={styles.topPopupValueBox}>
            <Text style={styles.topPopupValueLabel}>الإيميل</Text>
            <Text selectable style={styles.topPopupLink}>tarafalkhayt@gmail.com</Text>
          </View>
        )}

        {isHowToPlay && (
          <ScrollView
            style={styles.topPopupRulesScroll}
            contentContainerStyle={styles.topPopupRulesContent}
            showsVerticalScrollIndicator={false}
          >
            {rules.map((line, index) => (
              <View key={`${line}-${index}`} style={styles.topPopupRuleRow}>
                <View style={styles.topPopupRuleNumber}>
                  <Text style={styles.topPopupRuleNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.topPopupRuleText}>{line}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        <View style={styles.topPopupActions}>
          <Pressable
            onPress={handlePrimaryPress}
            style={({ pressed }) => [
              styles.topPopupPrimaryButton,
              pressed && styles.pressed
            ]}
          >
            <Text style={styles.topPopupPrimaryText}>
              {isShare ? 'مشاركة / نسخ' : isContact ? 'فتح الإيميل' : 'تمام'}
            </Text>
          </Pressable>

          {!isHowToPlay && (
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.topPopupGhostButton,
                pressed && styles.pressed
              ]}
            >
              <Text style={styles.topPopupGhostText}>إغلاق</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

function TextInfoModal({
  visible,
  title,
  body,
  note,
  actionLabel,
  onAction,
  onClose
}) {
  if (!visible) return null;

  return (
    <View style={styles.modalBackdrop} pointerEvents="auto">
      <Pressable style={styles.modalBackdropTap} onPress={onClose} />

      <Pressable
        style={styles.modalCard}
        onPress={(event) => event.stopPropagation?.()}
      >
        <Text style={styles.modalTitle}>{title}</Text>

        <Text selectable style={styles.infoSelectableText}>
          {body}
        </Text>

        {!!note && <Text style={styles.infoNote}>{note}</Text>}

        <View style={styles.infoActionsRow}>
          {!!actionLabel && !!onAction && (
            <Pressable style={styles.infoActionButton} onPress={onAction}>
              <Text style={styles.infoActionButtonText}>{actionLabel}</Text>
            </Pressable>
          )}

          <Pressable style={styles.modalButton} onPress={onClose}>
            <Text style={styles.modalButtonText}>تمام</Text>
          </Pressable>
        </View>
      </Pressable>
    </View>
  );
}

function GameInfoModal({ visible, onClose }) {
  if (!visible) return null;

  return (
    <View style={styles.modalBackdrop} pointerEvents="auto">
      <Pressable style={styles.modalBackdropTap} onPress={onClose} />

      <Pressable
        style={styles.modalCard}
        onPress={(event) => event.stopPropagation?.()}
      >
        <Text style={styles.modalTitle}>طريقة اللعب</Text>
        <Text style={styles.modalBody}>
          اختاروا السؤال من لوحة الفئات حسب الفريق صاحب الدور. بعد عرض السؤال، المدير يكشف الإجابة ثم يثبت النقاط للفريق الصحيح أو يختار لا أحد.
        </Text>
        <Pressable style={styles.modalButton} onPress={onClose}>
          <Text style={styles.modalButtonText}>تمام</Text>
        </Pressable>
      </Pressable>
    </View>
  );
}

export default function HintGameScreen({
  game,
  isDisplayMode = false,
  onSelectHintCategory,
  onShowNextHint,
  onRevealHintAnswer,
  onAwardHintPoints,
  onResetHintTimer,
  onEndHintGame,
  onRestartGame,
  onLeave,
  publicAppUrl = ''
}) {
  const hint = game.hint || {};
  const question = hint.currentQuestion;
  const currentTeamName = teamName(game, game.currentTurn);
  const redName = teamName(game, TEAMS.RED);
  const blueName = teamName(game, TEAMS.BLUE);
  const redScore = hint.scores?.[TEAMS.RED] || 0;
  const blueScore = hint.scores?.[TEAMS.BLUE] || 0;
  const currentHintIndex = hint.currentHintIndex || 0;
  const isClassicHint = isClassicHintCategory(hint.currentCategory);
  const isWordByWord = hint.currentCategory === HINT_CHALLENGES.WORD_BY_WORD;
  const isReverse = hint.currentCategory === HINT_CHALLENGES.REVERSE;
  const isMemory = hint.currentCategory === HINT_CHALLENGES.MEMORY;
  const isEmoji = hint.currentCategory === HINT_CHALLENGES.EMOJI;
  const isMissingLineup =
    isMissingLineupCategoryId(hint.currentCategory) ||
    isMissingLineupCategoryId(question?.categoryId) ||
    isMissingLineupCategoryId(question?.challengeType);
  const isPlayerCareer =
    isPlayerCareerCategoryId(hint.currentCategory) ||
    isPlayerCareerCategoryId(question?.categoryId) ||
    isPlayerCareerCategoryId(question?.challengeType);

  const isIslamicText =
    isIslamicTextCategoryId(hint.currentCategory) ||
    isIslamicTextCategoryId(question?.categoryId) ||
    isIslamicTextCategoryId(question?.challengeType);

  const categoryMeta = useMemo(() => {
    return {
      ...getCategoryMeta(hint.currentCategory),
      // إذا الفئة وصلت لشاشة اللعب فهي مفتوحة فعلياً، لا تعاملها كـ قريباً بسبب ميتاداتا قديمة.
      comingSoon: false
    };
  }, [hint.currentCategory]);

  const boardCategoryIds = useMemo(() => {
    const fromBoard = hint.board?.categories?.map((item) => item.categoryId).filter(Boolean) || [];
    const fromSetup = Array.isArray(hint.selectedCategories) ? hint.selectedCategories : [];
    return fromBoard.length ? fromBoard : fromSetup;
  }, [hint.board, hint.selectedCategories]);

  const boardCategories = useMemo(() => {
    if (!boardCategoryIds.length) {
      return CATEGORY_OPTIONS.filter((category) => !category.comingSoon).slice(0, 6);
    }

    const selected = boardCategoryIds
      .map((categoryId) => {
        const meta = getCategoryMeta(categoryId);

        return {
          ...meta,
          id: categoryId,
          // الفئات المختارة في السيت أب لا ترجع قريباً داخل لوحة اللعب حتى لو الميتاداتا القديمة تقول ذلك.
          comingSoon: false
        };
      })
      .filter(Boolean);

    return selected.length ? selected : CATEGORY_OPTIONS.filter((category) => !category.comingSoon).slice(0, 6);
  }, [boardCategoryIds]);

  const boardSelectionPoints = Number(hint.board?.currentSelection?.points || hint.currentQuestion?.boardPoints || 0);
  const fixedChallengePoints = getFixedChallengePoints(hint.currentCategory);

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    setNow(Date.now());
  }, [game.id, hint.phase, question?.id, hint.currentQuestionStartedAt]);

  useEffect(() => {
    if (hint.phase !== HINT_PHASES.QUESTION_ACTIVE) return undefined;

    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [hint.phase, hint.currentQuestionStartedAt]);

  const elapsedSeconds = getElapsedSeconds(hint.currentQuestionStartedAt, now);
  const isMemoryPreview = isMemory && hint.phase === HINT_PHASES.QUESTION_ACTIVE && elapsedSeconds < MEMORY_PREVIEW_SECONDS;
  const memoryPreviewRemaining = Math.max(0, MEMORY_PREVIEW_SECONDS - elapsedSeconds);
  const scoringElapsedSeconds = isMemory
    ? Math.max(0, elapsedSeconds - MEMORY_PREVIEW_SECONDS)
    : elapsedSeconds;
  const timerDisplaySeconds = getCountingUpSecond(scoringElapsedSeconds);
  const timedChallengePoints = getTimedPointsByElapsed(scoringElapsedSeconds);
  const isTimedChallenge = !isReverse && !isWordByWord;
  const canResetTimer = hint.phase === HINT_PHASES.QUESTION_ACTIVE && isTimedChallenge && !isDisplayMode;
  const classicHintPoints = getClassicHintPoints(currentHintIndex);
  const currentPoints = isClassicHint
    ? classicHintPoints
    : fixedChallengePoints !== null
      ? fixedChallengePoints
      : (boardSelectionPoints || timedChallengePoints);
  const activePowerUp = hint.currentPowerUp || null;
  const effectiveCurrentPoints =
    activePowerUp?.type === HINT_POWER_UPS.DOUBLE && activePowerUp?.team === game.currentTurn
      ? currentPoints * 2
      : currentPoints;
  const visibleHints = isClassicHint ? (question?.hints || []) : [];
  const promptItems = question?.promptItems || [];
  const qrItems = question?.qrItems || [];
  const fallbackQuestionText = question?.question || question?.prompt || question?.text || question?.title || '';
  const questionImageUrl = question?.questionImageUrl || '';
  const answerImageUrl = question?.answerImageUrl || '';
  const boardPreloadImageUrls = Array.isArray(hint.preloadImageUrls) ? hint.preloadImageUrls : [];
  const shouldShowQuestionImage = !!questionImageUrl && (!isMemory || isMemoryPreview);
  const emojiItems = isEmoji ? promptItems.filter(Boolean) : [];
  const shouldShowMissingLineupBoard = isMissingLineup && !!promptItems.length;
  const shouldShowPlayerCareerBoard = isPlayerCareer && !!promptItems.length;
  const shouldShowPromptItems =
    !isEmoji &&
    !shouldShowMissingLineupBoard &&
    !shouldShowPlayerCareerBoard &&
    !!promptItems.length &&
    (!isMemory || isMemoryPreview || hint.phase !== HINT_PHASES.QUESTION_ACTIVE);
  const shouldShowQrItems = !!qrItems.length;
  const shouldShowIslamicTextCard =
    isIslamicText &&
    !isClassicHint &&
    !isEmoji &&
    !isMemory &&
    !shouldShowQuestionImage &&
    !shouldShowMissingLineupBoard &&
    !shouldShowPlayerCareerBoard &&
    !shouldShowPromptItems &&
    !shouldShowQrItems &&
    !!fallbackQuestionText;

  const [selectedPoints, setSelectedPoints] = useState(currentPoints);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [reverseOutcome, setReverseOutcome] = useState(null);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [shareInfo, setShareInfo] = useState(null);
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [topPopup, setTopPopup] = useState(null);

  const currentQuestionPreloadUrls = useMemo(() => {
    const qrImageUrls = qrItems
      .map((item) => getHintQrImageUrl(game, item))
      .filter(Boolean);

    return [questionImageUrl, answerImageUrl, ...qrImageUrls].filter(Boolean);
  }, [game?.lobbyCode, question?.id, questionImageUrl, answerImageUrl, qrItems]);

  useEffect(() => {
    return preloadImageBatch([TOP_BAR_LOGO], {
      concurrency: 1
    });
  }, []);

  useEffect(() => {
    if (!boardPreloadImageUrls.length) return undefined;

    return preloadImageBatch(boardPreloadImageUrls, {
      concurrency: 12
    });
  }, [boardPreloadImageUrls.join('|')]);

  useEffect(() => {
    if (!currentQuestionPreloadUrls.length) return undefined;

    return preloadImageBatch(currentQuestionPreloadUrls, {
      concurrency: Math.max(2, currentQuestionPreloadUrls.length)
    });
  }, [currentQuestionPreloadUrls.join('|')]);

  const getInviteData = () => {
    const lobbyCode = String(game?.lobbyCode || '').trim();
    const browserUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? String(window.location.origin).replace(/\/$/, '')
        : '';

    const appUrl = String(publicAppUrl || DEFAULT_PUBLIC_APP_URL || browserUrl || '').replace(/\/$/, '');
    const inviteUrl = appUrl && lobbyCode
      ? `${appUrl}/?code=${encodeURIComponent(lobbyCode)}`
      : '';

    const shareText = inviteUrl
      ? `انضم للعبة طرف الخيط\nكود الروم: ${lobbyCode}\n${inviteUrl}`
      : `انضم للعبة طرف الخيط\nكود الروم: ${lobbyCode || '------'}`;

    return {
      lobbyCode,
      inviteUrl,
      shareText,
      note: inviteUrl
        ? 'انسخ الرابط أو شاركه مباشرة.'
        : 'ملاحظة: الرابط الكامل يحتاج EXPO_PUBLIC_APP_URL أو publicAppUrl. حالياً أظهرنا كود الروم حتى يقدروا يدخلوا منه.'
    };
  };

  const shareInviteNow = async (message) => {
    try {
      await Share.share({ message });
    } catch (error) {
      Alert.alert('رابط الدعوة', message);
    }
  };

  const contactSupport = () => {
    setShowContactInfo(true);
  };

  const openSupportEmail = async () => {
    try {
      await Linking.openURL('mailto:tarafalkhayt@gmail.com?subject=تواصل من لعبة طرف الخيط');
    } catch (error) {
      Alert.alert('تواصل معنا', 'راسلنا على الإيميل:\ntarafalkhayt@gmail.com');
    }
  };

  const shareLobbyLink = () => {
    setShareInfo(getInviteData());
  };

  useEffect(() => {
    setSelectedPoints(effectiveCurrentPoints);
    setSelectedTeam(null);
    setReverseOutcome(null);
  }, [game.id, hint.phase, question?.id, effectiveCurrentPoints]);

  const boardCompleted = Number(hint.board?.completedCount || 0);
  const boardTotal = Number(hint.board?.totalCount || 0);
  const isFinished = game.status === GAME_STATUS.FINISHED;
  const winnerName = game.winner ? teamName(game, game.winner) : 'تعادل';
  const canGoNextHint = isClassicHint && currentHintIndex < 3;
  const canSubmitAward = isReverse
    ? !!reverseOutcome
    : selectedTeam === null || [TEAMS.RED, TEAMS.BLUE].includes(selectedTeam);

  const submitAward = () => {
    if (isReverse) {
      onAwardHintPoints({ reverseOutcome });
      return;
    }

    onAwardHintPoints({
      points: selectedTeam ? effectiveCurrentPoints : 0,
      team: selectedTeam
    });
  };

  return (
    <View style={styles.screen}>
      <LobbyBackdrop />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TopGameBar
          lobbyCode={game?.lobbyCode}
          onShare={() => setTopPopup('share')}
          onHowToPlay={() => setTopPopup('howToPlay')}
          onContact={() => setTopPopup('contact')}
        />

        <View style={styles.brandArea}>
        <View style={styles.hero}>
  <BrandLogo3D size="small" />
</View>

          <View style={styles.modePill}>
            <MaterialCommunityIcons
              name="lightbulb-on-outline"
              size={16}
              color="#102A63"
            />
            <Text style={styles.modePillText}>
              {isDisplayMode ? 'هنت · شاشة عرض' : 'هنت'}
            </Text>
          </View>
        </View>

<HintScoreboard
            redName={redName}
            blueName={blueName}
            redScore={redScore}
            blueScore={blueScore}
            currentTurn={game.currentTurn}
            gameTitle={game?.gameName || 'هنت'}
            boardCompleted={boardCompleted}
            boardTotal={boardTotal}
            redTeamValue={TEAMS.RED}
            blueTeamValue={TEAMS.BLUE}
          />

        {isFinished ? (
          <View style={styles.winPanel}>
            <View style={styles.winTopPill}>
              <MaterialCommunityIcons name="flag-checkered" size={16} color={NAVY} />
              <Text style={styles.winTopPillText}>انتهت اللعبة</Text>
            </View>

            <View style={styles.winCelebrationRow}>
              <MaterialCommunityIcons name="party-popper" size={28} color={ORANGE_LIGHT} />
              <View style={styles.crownBadge}>
                <MaterialCommunityIcons
                  name={game.winner ? 'crown' : 'handshake-outline'}
                  size={30}
                  color={NAVY}
                />
              </View>
              <MaterialCommunityIcons name="party-popper" size={28} color={ORANGE_LIGHT} />
            </View>

            <Text style={styles.winTitle}>{game.winner ? 'الفائز هو' : 'النتيجة النهائية'}</Text>
            <Text style={[
              styles.winName,
              game.winner === TEAMS.RED && styles.winNameRed,
              game.winner === TEAMS.BLUE && styles.winNameBlue
            ]}>
              {winnerName}
            </Text>

            <View style={styles.finalScoreRow}>
              <View style={[
                styles.finalTeamCard,
                game.winner === TEAMS.RED && styles.finalTeamCardWinner
              ]}>
                <View style={[styles.finalTeamIcon, { backgroundColor: DS.red }]}>
                  <MaterialCommunityIcons name="flag-variant" size={18} color={WHITE} />
                </View>
                <Text numberOfLines={1} style={styles.finalTeamName}>{redName}</Text>
                <Text style={styles.finalTeamScore}>{redScore}</Text>
              </View>

              <View style={styles.scoreVsBadge}>
                <Text style={styles.scoreVsText}>VS</Text>
              </View>

              <View style={[
                styles.finalTeamCard,
                game.winner === TEAMS.BLUE && styles.finalTeamCardWinner
              ]}>
                <View style={[styles.finalTeamIcon, { backgroundColor: DS.blue }]}>
                  <MaterialCommunityIcons name="shield-outline" size={18} color={WHITE} />
                </View>
                <Text numberOfLines={1} style={styles.finalTeamName}>{blueName}</Text>
                <Text style={styles.finalTeamScore}>{blueScore}</Text>
              </View>
            </View>

            <View style={styles.winReasonBox}>
              <MaterialCommunityIcons name="information-outline" size={18} color={ORANGE_LIGHT} />
              <Text style={styles.winReason}>{game.reason}</Text>
            </View>

            <View style={styles.finishActions}>
              {!isDisplayMode && (
                <BottomActionButton
                  title="الرجوع للفئات"
                  icon="view-grid-outline"
                  variant="navy"
                  onPress={onRestartGame}
                />
              )}

              <BottomActionButton
                title="الخروج"
                icon="logout"
                variant="ghost"
                onPress={onLeave}
              />
            </View>
          </View>
        ) : hint.phase === HINT_PHASES.CHOOSE_CATEGORY ? (
          <HintCategoryBoard
            categories={boardCategories}
            board={hint.board}
            currentTurn={game.currentTurn}
            teamNames={game.teamNames}
            powerUps={hint.powerUps}
            stealMode={hint.stealMode}
            disabled={isDisplayMode}
            onSelectCategory={onSelectHintCategory}
          />
        ) : (
          <View style={styles.questionSection}>
            <View style={styles.questionTopRow}>
              <QuestionPill icon={categoryMeta.icon} text={categoryMeta.title} color={categoryMeta.accent} />

              {hint.phase === HINT_PHASES.QUESTION_ACTIVE && (
                <QuestionPill
                  icon={isMemoryPreview ? 'timer-sand' : 'timer-outline'}
                  text={isMemoryPreview ? `حفظ ${memoryPreviewRemaining} ثانية` : `${timerDisplaySeconds} ثانية`}
                  color={DS.gold}
                />
              )}

              <QuestionPill
                icon="star-four-points-outline"
                text={isReverse ? 'بالعكس' : `${effectiveCurrentPoints} نقطة`}
                color={DS.gold}
              />
            </View>

            <View style={styles.questionCard}>
              <QuestionPowerIcons
                game={game}
                hint={hint}
                disabled={isDisplayMode}
                onFriendPress={() => onSelectHintCategory?.({
                  action: 'usePowerUp',
                  powerUp: HINT_POWER_UPS.FRIEND
                })}
              />
              <View style={[styles.questionIcon, { borderColor: `${categoryMeta.accent}66`, backgroundColor: categoryMeta.soft }]}>
                <MaterialCommunityIcons name={categoryMeta.icon} size={30} color={categoryMeta.accent} />
              </View>

              {isClassicHint && (
                <Text style={styles.hintCounter}>الهنتات الظاهرة · {visibleHints.length} من 4</Text>
              )}

              {isEmoji && (
                <Text style={styles.emojiQuestionText}>
                  {shouldShowQuestionImage ? 'اعرف الجواب من الصورة' : 'اعرف الكلمة من الإيموجيز'}
                </Text>
              )}

              {isEmoji && shouldShowQuestionImage && (
                <Image
                  source={remoteImageSource(questionImageUrl)}
                  style={styles.questionImage}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              )}

              {isEmoji && !shouldShowQuestionImage && !!emojiItems.length && (
                <View style={styles.emojiExpressionBox}>
                  {emojiItems.map((item, index) => (
                    <React.Fragment key={`${item}-${index}`}>
                      <Text style={styles.emojiSymbolText}>{item}</Text>
                      {index < emojiItems.length - 1 && (
                        <Text style={styles.emojiPlusText}>+</Text>
                      )}
                    </React.Fragment>
                  ))}
                </View>
              )}

              {!isEmoji && !isClassicHint && !shouldShowQrItems && !isMemory && shouldShowMissingLineupBoard && !!fallbackQuestionText && (
                <Text style={styles.challengeQuestionText}>{fallbackQuestionText}</Text>
              )}

              {shouldShowMissingLineupBoard && (
                <MissingLineupBoard promptItems={promptItems} accent={categoryMeta.accent} />
              )}

              {!isEmoji && !isClassicHint && !shouldShowQrItems && !isMemory && shouldShowPlayerCareerBoard && (
                <Text style={styles.challengeQuestionText}>
                  {fallbackQuestionText || 'من هو اللاعب صاحب هذه المسيرة؟'}
                </Text>
              )}

              {shouldShowPlayerCareerBoard && (
                <PlayerCareerBoard promptItems={promptItems} accent={categoryMeta.accent} />
              )}

              {!isEmoji && !isClassicHint && !shouldShowQrItems && !isMemory && shouldShowPromptItems && !!fallbackQuestionText && (
                <Text style={styles.challengeQuestionText}>{fallbackQuestionText}</Text>
              )}

              {shouldShowPromptItems && (
                <View style={styles.promptItemsBox}>
                  {promptItems.map((item, index) => (
                    <View key={`${item}-${index}`} style={styles.promptItemPill}>
                      <Text style={styles.promptItem}>{item}</Text>
                    </View>
                  ))}
                </View>
              )}

              {!isEmoji && !isClassicHint && !shouldShowQrItems && shouldShowPromptItems && shouldShowQuestionImage && (
                <Image
                  source={remoteImageSource(questionImageUrl)}
                  style={styles.questionImage}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              )}

              {isMemory && hint.phase === HINT_PHASES.QUESTION_ACTIVE && (
                <View style={styles.memoryNoticeBox}>
                  <MaterialCommunityIcons
                    name={isMemoryPreview ? 'eye-check-outline' : 'timer-play-outline'}
                    size={22}
                    color={categoryMeta.accent}
                  />
                  <Text style={styles.memoryNoticeText}>
                    {isMemoryPreview
                      ? 'احفظوا العناصر بالترتيب الآن، بعد 15 ثانية بتختفي وبيبدأ العد.'
                      : 'اختفت العناصر، احكوا الترتيب الآن. الوقت شغال تصاعدي وما بوقف إلا عند كشف الإجابة.'}
                  </Text>
                </View>
              )}
              {shouldShowQrItems && !!fallbackQuestionText && (
                <Text style={styles.challengeQuestionText}>{fallbackQuestionText}</Text>
              )}

              {shouldShowQrItems && shouldShowQuestionImage && (
                <Image
                  source={remoteImageSource(questionImageUrl)}
                  style={styles.questionImage}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              )}

              {shouldShowQrItems && (
                <View style={styles.qrItemsBox}>
                  {qrItems.map((item, index) => {
                    const qrImageUrl = getHintQrImageUrl(game, item);

                    return (
                      <View key={item.id || `${item.label}-${index}`} style={styles.qrItemCard}>
                        {!!qrImageUrl && (
                          <Image
                            source={remoteImageSource(qrImageUrl)}
                            style={styles.qrCodeImage}
                            resizeMode="contain"
                            fadeDuration={0}
                          />
                        )}

                        <Text style={styles.qrItemLabel}>{item.label || `QR ${index + 1}`}</Text>
                        <Text style={styles.qrItemHint}>خاص بـ {qrTeamName(game, item)}</Text>
                        <Text style={styles.qrScanInstruction}>امسح الكود وشاهد المعلومة الخاصة على جهازك فقط</Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {shouldShowIslamicTextCard && (
                <IslamicTextQuestionCard
                  title={categoryMeta.title}
                  questionText={fallbackQuestionText}
                  accent={categoryMeta.accent || DS.gold}
                />
              )}

              {!isEmoji && !isClassicHint && !shouldShowPromptItems && !shouldShowPlayerCareerBoard && !shouldShowQrItems && !shouldShowIslamicTextCard && !isMemory && !!fallbackQuestionText && (
                <Text style={styles.challengeQuestionText}>{fallbackQuestionText}</Text>
              )}

              {!isEmoji && !isClassicHint && !shouldShowPromptItems && !shouldShowPlayerCareerBoard && !shouldShowQrItems && shouldShowQuestionImage && (
                <Image
                  source={remoteImageSource(questionImageUrl)}
                  style={styles.questionImage}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              )}

              {isClassicHint && (
                <View style={styles.hintsStack}>
                  {visibleHints.map((hintText, index) => {
                    const points = getClassicHintPoints(index);
                    const isLatest = index === visibleHints.length - 1;

                    return (
                      <View
                        key={`${question?.id}-${index}`}
                        style={[
                          styles.hintLine,
                          isLatest && [
                            styles.hintLineActive,
                            { borderColor: `${categoryMeta.accent}AA`, backgroundColor: categoryMeta.soft }
                          ]
                        ]}
                      >
                        <View style={[styles.hintPointBadge, isLatest && { backgroundColor: categoryMeta.accent, borderColor: categoryMeta.accent }] }>
                          <Text style={[styles.hintPointText, isLatest && styles.hintPointTextActive]}>{points}</Text>
                        </View>

                        <View style={styles.hintBody}>
                          <Text style={styles.hintMiniLabel}>هنت {index + 1}</Text>
                          <Text style={[styles.hintText, isLatest && styles.hintTextActive]}>{hintText}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

            {hint.phase === HINT_PHASES.QUESTION_ACTIVE && isDisplayMode && (
              <Text style={styles.displayNotice}>شاشة عرض فقط · بانتظار المدير يكشف {isClassicHint ? 'الهنت أو الإجابة' : 'الإجابة'}</Text>
            )}

            {hint.phase === HINT_PHASES.QUESTION_ACTIVE && !isDisplayMode && (
              <View style={styles.actionRow}>
                {isClassicHint && (
                  <Pressable
                    disabled={!canGoNextHint}
                    onPress={onShowNextHint}
                    style={({ pressed }) => [
                      styles.actionButton,
                      !canGoNextHint && styles.disabledButton,
                      pressed && canGoNextHint && styles.pressed
                    ]}
                  >
                    <Shine />
                    <MaterialCommunityIcons name="lightbulb-plus-outline" size={22} color="#FFFFFF" />
                    <Text style={styles.actionButtonText}>الهنت التالي</Text>
                  </Pressable>
                )}

                <Pressable
                  disabled={isMemoryPreview}
                  onPress={onRevealHintAnswer}
                  style={({ pressed }) => [
                    styles.revealButton,
                    !isClassicHint && !canResetTimer && styles.revealButtonWide,
                    isMemoryPreview && styles.disabledButton,
                    pressed && !isMemoryPreview && styles.pressed
                  ]}
                >
                  <Shine />
                  <MaterialCommunityIcons name="eye-outline" size={22} color="#102A63" />
                  <Text style={styles.revealButtonText}>{isMemoryPreview ? 'انتظر انتهاء الحفظ' : 'كشف الإجابة'}</Text>
                </Pressable>


                {canResetTimer && (
                  <Pressable
                    onPress={onResetHintTimer}
                    style={({ pressed }) => [
                      styles.resetTimeButton,
                      pressed && styles.pressed
                    ]}
                  >
                    <Shine />
                    <MaterialCommunityIcons name="restart" size={22} color={DS.gold} />
                    <Text style={styles.resetTimeButtonText}>إعادة الوقت</Text>
                  </Pressable>
                )}
              </View>
            )}
            </View>

            {hint.phase === HINT_PHASES.ANSWER_REVEALED && (
              <View style={styles.answerBox}>
                <Glow color={DS.gold} style={styles.answerGlow} />
                <Shine />

                <Text style={styles.answerLabel}>انكشف الجواب</Text>
                <Text style={styles.answerText}>{question?.answer}</Text>

                {!!answerImageUrl && (
                  <Image
                    source={remoteImageSource(answerImageUrl)}
                    style={styles.answerImage}
                    resizeMode="contain"
                    fadeDuration={0}
                  />
                )}

                {isDisplayMode ? (
                  <Text style={styles.displayNotice}>شاشة عرض فقط · بانتظار المدير يعتمد النقاط</Text>
                ) : isReverse ? (
                  <>
                    <Text style={styles.pickLabel}>نتيجة بالعكس</Text>

                    <View style={styles.awardGrid}>
                      <Pressable
                        onPress={() => setReverseOutcome('success')}
                        style={({ pressed }) => [
                          styles.awardButton,
                          reverseOutcome === 'success' && styles.blueAwardSelected,
                          pressed && styles.pressed
                        ]}
                      >
                        <Text style={styles.awardButtonText}>الخصم جاوب صح</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setReverseOutcome('fail')}
                        style={({ pressed }) => [
                          styles.awardButton,
                          reverseOutcome === 'fail' && styles.redAwardSelected,
                          pressed && styles.pressed
                        ]}
                      >
                        <Text style={styles.awardButtonText}>الخصم فشل</Text>
                      </Pressable>
                    </View>

                    <Pressable
                      disabled={!canSubmitAward}
                      onPress={submitAward}
                      style={({ pressed }) => [
                        styles.submitButton,
                        !canSubmitAward && styles.disabledButton,
                        pressed && canSubmitAward && styles.pressed
                      ]}
                    >
                      <Shine />
                      <Text style={styles.submitButtonText}>ثبّت النتيجة وانتقل للدور التالي</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    {isClassicHint && (
                      <View style={styles.autoPointsBox}>
                        <Text style={styles.autoPointsLabel}>نقاط هنت الحالية</Text>
                        <Text style={styles.autoPointsValue}>{effectiveCurrentPoints}</Text>
                      </View>
                    )}

                    {!isClassicHint && (
                      <View style={styles.autoPointsBox}>
                        <Text style={styles.autoPointsLabel}>النقاط</Text>
                        <Text style={styles.autoPointsValue}>{effectiveCurrentPoints}</Text>
                      </View>
                    )}

                    <Text style={styles.pickLabel}>مين أخذ النقاط؟</Text>

                    <View style={styles.awardGrid}>
                      <Pressable
                        onPress={() => setSelectedTeam(null)}
                        style={({ pressed }) => [
                          styles.awardButton,
                          selectedTeam === null && styles.awardButtonSelected,
                          pressed && styles.pressed
                        ]}
                      >
                        <Text style={styles.awardButtonText}>لا أحد</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setSelectedTeam(TEAMS.RED)}
                        style={({ pressed }) => [
                          styles.awardButton,
                          selectedTeam === TEAMS.RED && styles.redAwardSelected,
                          pressed && styles.pressed
                        ]}
                      >
                        <Text numberOfLines={1} style={styles.awardButtonText}>{redName}</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setSelectedTeam(TEAMS.BLUE)}
                        style={({ pressed }) => [
                          styles.awardButton,
                          selectedTeam === TEAMS.BLUE && styles.blueAwardSelected,
                          pressed && styles.pressed
                        ]}
                      >
                        <Text numberOfLines={1} style={styles.awardButtonText}>{blueName}</Text>
                      </Pressable>
                    </View>

                    <Pressable
                      disabled={!canSubmitAward}
                      onPress={submitAward}
                      style={({ pressed }) => [
                        styles.submitButton,
                        !canSubmitAward && styles.disabledButton,
                        pressed && canSubmitAward && styles.pressed
                      ]}
                    >
                      <Shine />
                      <Text style={styles.submitButtonText}>ثبّت النقاط وانتقل للدور التالي</Text>
                    </Pressable>
                  </>
                )}
              </View>
            )}
          </View>
        )}

        {!isFinished && (
          <View style={styles.inlineActions}>
            <View style={styles.bottomRow}>
              {!isDisplayMode && (
                <View style={styles.bottomItem}>
                  <BottomActionButton
                    title="الرجوع للفئات"
                    icon="view-grid-outline"
                    variant="navy"
                    onPress={onRestartGame}
                  />
                </View>
              )}

              {!isDisplayMode && (
                <View style={styles.bottomItem}>
                  <BottomActionButton
                    title="انتهاء اللعبة"
                    icon="flag-checkered"
                    variant="navy"
                    onPress={onEndHintGame}
                  />
                </View>
              )}

              <View style={styles.bottomItem}>
                <BottomActionButton
                  title="الخروج"
                  icon="logout"
                  variant="ghost"
                  onPress={onLeave}
                />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <TopBarPopup
        type={topPopup}
        variant="hintGame"
        inviteData={getInviteData()}
        onShare={() => shareInviteNow(getInviteData().shareText)}
        onContact={openSupportEmail}
        onClose={() => setTopPopup(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F26A00'
  },

  content: {
    flexGrow: 1,
    paddingTop: 10,
    paddingHorizontal: 12,
    paddingBottom: 34,
    gap: 12
  },

  topBar: {
    minHeight: 72,
    width: 'auto',
    marginHorizontal: -18,
    borderRadius: 0,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    backgroundColor: 'rgba(255,106,0,0.98)',
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 9,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#9A3B00',
    shadowOpacity: 0.20,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
    overflow: 'hidden'
  },

  topBarLeftCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    flexWrap: 'wrap'
  },

  roomCodeCard: {
    minWidth: 108,
    minHeight: 46,
    borderRadius: 17,
    backgroundColor: 'rgba(255,245,229,0.92)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },

  roomCodeLabel: {
    color: '#A64A00',
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  roomCodeValue: {
    color: '#F26A00',
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
    letterSpacing: 1.2,
    fontFamily: 'monospace'
  },

  topBarButton: {
    minHeight: 42,
    borderRadius: 15,
    borderWidth: 1.15,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: NAVY,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 11
  },

  topBarButtonText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  topBarLogoShell: {
    width: 108,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },

  topBarLogo: {
    width: 104,
    height: 52
  },


  brandArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 4
  },

  brandTitle: {
    color: '#102A63',
    fontSize: 33,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  brandLine: {
    width: 150,
    height: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.42)',
    marginTop: 6,
    marginBottom: 14
  },

  brandLatin: {
    color: '#102A63',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 5,
    marginBottom: 12
  },

  modePill: {
    minHeight: 32,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.42)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 13,
    shadowColor: '#081735',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },

  modePillText: {
    color: '#102A63',
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  header: {
    minHeight: 42,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  brandBlock: {
    alignItems: 'flex-end',
    gap: 2
  },

  room: {
    color: DS.muted,
    fontSize: 11,
    fontFamily: 'monospace',
    textAlign: 'right'
  },

  glow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 999,
    opacity: 0.14
  },

  shine: {
    position: 'absolute',
    top: 8,
    left: 14,
    right: 14,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.22)'
  },

  dot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 999,
    opacity: 0.82
  },

  panelLine: {
    position: 'absolute',
    width: 120,
    height: 62,
    borderTopWidth: 1.2,
    borderRightWidth: 1.2,
    borderTopRightRadius: 999,
    opacity: 0.9
  },

  heroPanel: {
    minHeight: 132,
    borderRadius: 28,
    borderWidth: 1.3,
    borderColor: 'rgba(255,210,77,0.24)',
    backgroundColor: 'rgba(16,28,44,0.94)',
    position: 'relative',
    padding: 14,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12
  },

  heroGoldGlow: {
    top: -72,
    right: -62,
    opacity: 0.18
  },

  heroBlueGlow: {
    bottom: -82,
    left: -70,
    opacity: 0.10
  },

  heroThreadOne: {
    top: 14,
    left: 66,
    transform: [{ rotate: '-18deg' }]
  },

  heroThreadTwo: {
    bottom: 18,
    right: 86,
    transform: [{ rotate: '160deg' }]
  },

  heroDotOne: {
    top: 27,
    left: 83
  },

  heroDotTwo: {
    bottom: 36,
    right: 107
  },

  heroIconWrap: {
    width: 66,
    height: 66,
    borderRadius: 24,
    borderWidth: 1.3,
    borderColor: 'rgba(255,210,77,0.36)',
    backgroundColor: 'rgba(255,210,77,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  heroCopy: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  heroEyebrow: {
    color: DS.gold,
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl',
    marginBottom: 1
  },

  heroTitle: {
    color: DS.text,
    fontSize: 30,
    fontWeight: '900',
    writingDirection: 'rtl',
    lineHeight: 34
  },

  heroSub: {
    color: DS.muted,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 3
  },

  heroBottomRow: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },

  turnChip: {
    flex: 1,
    minHeight: 28,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
    backgroundColor: 'rgba(3,16,31,0.50)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10
  },

  turnChipDot: {
    width: 8,
    height: 8,
    borderRadius: 999
  },

  turnChipText: {
    color: DS.text,
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  tvBadge: {
    minHeight: 28,
    borderRadius: 999,
    backgroundColor: DS.gold,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9
  },

  tvBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  scoreRow: {
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
    gap: 8
  },

  scoreCard: {
    flex: 1,
    minHeight: 108,
    borderRadius: 28,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 30,
    paddingBottom: 9,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6
  },

  scoreCardActive: {
    transform: [{ scale: 1.015 }]
  },

  scoreDarkShape: {
    position: 'absolute',
    width: 185,
    height: 92,
    right: -72,
    top: -22,
    opacity: 0.33,
    borderRadius: 999,
    transform: [{ rotate: '-24deg' }]
  },

  scorePatternOne: {
    position: 'absolute',
    left: -18,
    bottom: -24,
    width: 90,
    height: 90,
    borderRadius: 999,
    borderWidth: 16,
    borderColor: 'rgba(255,255,255,0.08)'
  },

  scorePatternTwo: {
    position: 'absolute',
    right: 14,
    bottom: 12,
    width: 42,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    transform: [{ rotate: '-20deg' }]
  },

  scoreShine: {
    backgroundColor: 'rgba(255,255,255,0.30)'
  },

  scoreTopRow: {
    position: 'absolute',
    top: 9,
    left: 9,
    right: 9,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center'
  },

  scoreIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.20)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  scoreActiveBadge: {
    borderRadius: 999,
    backgroundColor: DS.gold,
    paddingHorizontal: 9,
    paddingVertical: 3
  },

  scoreActiveText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  scoreNumber: {
    color: '#FFFFFF',
    fontSize: 39,
    fontWeight: '900',
    lineHeight: 43,
    fontFamily: 'monospace',
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5
  },

  scoreName: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center',
    marginTop: 2
  },

  targetBox: {
    width: 82,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#F26A00',
    backgroundColor: '#F26A00',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    gap: 1,
    shadowColor: DS.gold,
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5
  },

  targetGlow: {
    top: -72,
    left: -84,
    opacity: 0.16
  },

  targetLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  targetValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  categoryPanel: {
    flex: 1,
    borderRadius: 30,
    borderWidth: 1.2,
    borderColor: DS.border,
    backgroundColor: 'rgba(16,28,44,0.94)',
    padding: 14,
    gap: 12,
    overflow: 'hidden',
    position: 'relative'
  },

  sectionHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },

  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,210,77,0.20)'
  },

  sectionTitleBox: {
    alignItems: 'center'
  },

  sectionTitle: {
    color: DS.text,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  sectionSub: {
    color: DS.muted,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 2
  },

  categoryGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 9,
    justifyContent: 'space-between'
  },

  categoryTile: {
    width: '48.4%',
    minHeight: 132,
    borderRadius: 24,
    borderWidth: 1.4,
    backgroundColor: 'rgba(6,21,39,0.66)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    overflow: 'hidden',
    position: 'relative'
  },

  categoryFill: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.82
  },

  categoryGlow: {
    top: -82,
    right: -78,
    opacity: 0.18
  },

  categoryAccent: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    height: 4
  },

  categoryWatermark: {
    position: 'absolute',
    left: 8,
    bottom: -14,
    fontSize: 68,
    fontWeight: '900'
  },

  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 18,
    borderWidth: 1.3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },

  categoryTitle: {
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  categorySub: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 10.5,
    fontWeight: '800',
    marginTop: 2,
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  categoryHintBadge: {
    marginTop: 8,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(3,16,31,0.38)',
    paddingHorizontal: 9,
    paddingVertical: 3
  },

  categoryHintBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  questionSection: {
    flex: 1,
    gap: 12
  },

  questionTopRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8
  },

  questionPill: {
    minHeight: 40,
    borderRadius: 999,
    borderWidth: 1.2,
    backgroundColor: '#102A63',
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row-reverse',
    gap: 6,
    shadowColor: '#081735',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },

  questionPillText: {
    color: DS.text,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  questionCard: {
    minHeight: 430,
    borderRadius: 32,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: '#102A63',
    alignItems: 'center',
    justifyContent: 'flex-start',
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#081735',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6
  },

  questionGlow: {
    display: 'none'
  },

  questionThread: {
    display: 'none'
  },

  questionDotOne: {
    display: 'none'
  },

  questionDotTwo: {
    display: 'none'
  },

  questionIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },

  hintCounter: {
    color: DS.muted,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 12,
    writingDirection: 'rtl'
  },
  emojiQuestionText: {
  color: DS.text,
  fontSize: 20,
  fontWeight: '900',
  textAlign: 'center',
  writingDirection: 'rtl',
  lineHeight: 30,
  marginBottom: 14
},

emojiExpressionBox: {
  width: '100%',
  minHeight: 150,
  borderRadius: 30,
  borderWidth: 1.6,
  borderColor: 'rgba(255,210,77,0.34)',
  backgroundColor: 'rgba(255,210,77,0.10)',
  flexDirection: 'row',
  flexWrap: 'nowrap',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 18,
  paddingHorizontal: 18,
  paddingVertical: 22,
  marginBottom: 14
},

emojiSymbolText: {
  color: DS.text,
  fontSize: 64,
  lineHeight: 76,
  fontWeight: '900',
  textAlign: 'center',
  includeFontPadding: false
},

emojiPlusText: {
  color: DS.gold,
  fontSize: 42,
  lineHeight: 54,
  fontWeight: '900',
  textAlign: 'center',
  includeFontPadding: false
},
  questionImage: {
    width: '100%',
    maxWidth: 520,
    height: 230,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.16)',
    marginBottom: 14
  },

  answerImage: {
    width: '100%',
    maxWidth: 520,
    height: 240,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.16)',
    marginTop: 8,
    marginBottom: 8
  },

  missingLineupWrap: {
    width: '100%',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14
  },

  missingLineupContextCard: {
    maxWidth: '100%',
    borderRadius: 18,
    borderWidth: 1.1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8
  },

  missingLineupContextText: {
    color: DS.text,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 20
  },

  missingLineupFormationBadge: {
    borderRadius: 999,
    borderWidth: 1.1,
    backgroundColor: 'rgba(255,210,77,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 10
  },

  missingLineupFormationText: {
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  missingLineupField: {
    width: '100%',
    maxWidth: 620,
    minHeight: 310,
    borderRadius: 28,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(34,197,94,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 16,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative'
  },

  missingLineupFieldLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: '50%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)'
  },

  missingLineupCenterCircle: {
    position: 'absolute',
    top: '42%',
    alignSelf: 'center',
    width: 82,
    height: 82,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)'
  },

  missingLineupRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'nowrap',
    gap: 7,
    zIndex: 2
  },

  missingLineupPlayerChip: {
    minWidth: 64,
    maxWidth: 118,
    minHeight: 42,
    borderRadius: 16,
    borderWidth: 1.15,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: '#102A63',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3
  },

  missingLineupMissingChip: {
    backgroundColor: 'rgba(255,210,77,0.13)',
    borderWidth: 1.8,
    transform: [{ scale: 1.04 }]
  },

  missingLineupPlayerText: {
    color: DS.text,
    fontSize: 11.5,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 16
  },

  missingLineupMissingText: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900'
  },

  playerCareerWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
    marginBottom: 14
  },

  playerCareerItem: {
    width: '100%',
    maxWidth: 420,
    minHeight: 76,
    borderRadius: 22,
    borderWidth: 1.35,
    backgroundColor: 'rgba(255,255,255,0.075)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10
  },

  playerCareerClub: {
    color: DS.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  playerCareerPeriod: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 4,
    writingDirection: 'ltr'
  },

  playerCareerArrowText: {
    width: '100%',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
    textAlign: 'center',
    includeFontPadding: false
  },

  promptItemsBox: {
    width: '100%',
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginBottom: 12
  },

  promptItemPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,210,77,0.25)',
    backgroundColor: 'rgba(255,210,77,0.10)',
    paddingHorizontal: 12,
    paddingVertical: 7
  },

  promptItem: {
    color: DS.gold,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  memoryNoticeBox: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(20,184,166,0.38)',
    backgroundColor: 'rgba(20,184,166,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12
  },

  memoryNoticeText: {
    flex: 1,
    color: DS.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21
  },

  stealNoticeBox: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255,210,77,0.38)',
    backgroundColor: 'rgba(255,210,77,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12
  },

  stealNoticeText: {
    flex: 1,
    color: DS.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21
  },

  qrItemsBox: {
    width: '100%',
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 12
  },

  qrItemCard: {
    width: '47%',
    minHeight: 128,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255,210,77,0.28)',
    backgroundColor: 'rgba(255,210,77,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10
  },

  qrCodeImage: {
    width: 170,
    height: 170,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    marginBottom: 10
  },

  qrScanInstruction: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 9.5,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 15,
    marginTop: 6
  },

  qrFakeBox: {
    width: 62,
    height: 62,
    borderRadius: 18,
    borderWidth: 1.4,
    borderColor: 'rgba(255,210,77,0.36)',
    backgroundColor: 'rgba(3,16,31,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },

  qrItemLabel: {
    color: DS.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  qrItemHint: {
    color: DS.muted,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 3
  },

  islamicQuestionWrap: {
    width: '100%',
    minHeight: 250,
    borderRadius: 30,
    borderWidth: 1.4,
    borderColor: 'rgba(255,138,31,0.36)',
    backgroundColor: 'rgba(255,255,255,0.075)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
    paddingHorizontal: 18,
    marginTop: 6,
    marginBottom: 10,
    overflow: 'hidden'
  },

  islamicQuestionGlow: {
    display: 'none'
  },

  islamicQuestionCategory: {
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 10
  },

  islamicQuestionDivider: {
    width: 82,
    height: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginBottom: 18
  },

  islamicQuestionText: {
    color: DS.text,
    fontSize: 25,
    lineHeight: 39,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    maxWidth: 680
  },

  challengeQuestionText: {
    color: DS.text,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 32
  },

  hintsStack: {
    width: '100%',
    gap: 10
  },

  hintLine: {
    width: '100%',
    minHeight: 66,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.045)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10
  },

  hintLineActive: {
    borderWidth: 1.5
  },

  hintPointBadge: {
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(255,210,77,0.26)',
    backgroundColor: 'rgba(255,210,77,0.12)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  hintPointText: {
    color: DS.gold,
    fontSize: 15,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  hintPointTextActive: {
    color: DS.background
  },

  hintBody: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  hintMiniLabel: {
    color: 'rgba(255,255,255,0.44)',
    fontSize: 9,
    fontWeight: '900',
    writingDirection: 'rtl',
    marginBottom: 2
  },

  hintText: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 25
  },

  hintTextActive: {
    color: DS.text,
    fontSize: 18,
    fontWeight: '900'
  },

  actionRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 10,
    marginTop: 'auto',
    paddingTop: 18,
    alignSelf: 'stretch'
  },

  actionButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 22,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: '#102A63',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    position: 'relative',
    overflow: 'hidden'
  },

revealButton: {
  flex: 1,
  minHeight: 54,
  borderRadius: 22,
  borderWidth: 1.3,
  borderColor: '#A7D8FF',
  backgroundColor: '#A7D8FF',
  flexDirection: 'row-reverse',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  paddingHorizontal: 10,
  position: 'relative',
  overflow: 'hidden'
},

revealButtonWide: {
  flex: 1
},

  actionButtonText: {
    color: DS.text,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  revealButtonText: {
  color: '#102A63',
  fontSize: 14,
  fontWeight: '900',
  writingDirection: 'rtl'
},

  resetTimeButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 22,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: '#102A63',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    position: 'relative',
    overflow: 'hidden'
  },

  resetTimeButtonText: {
    color: DS.text,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  answerBox: {
    borderRadius: 32,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: '#102A63',
    padding: 15,
    gap: 10,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#081735',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5
  },

  answerGlow: {
    top: -88,
    right: -70,
    opacity: 0.15
  },

  answerLabel: {
    color: DS.muted,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  answerText: {
    color: '#FF8A1F',
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  pickLabel: {
    alignSelf: 'flex-end',
    color: DS.text,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl',
    marginTop: 6
  },

  pointsRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 8
  },

  pointsButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.065)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  pointsButtonSelected: {
    borderColor: DS.gold,
    backgroundColor: 'rgba(255,210,77,0.16)'
  },

  pointsButtonText: {
    color: DS.text,
    fontSize: 18,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  pointsButtonTextSelected: {
    color: DS.gold
  },

  awardGrid: {
    width: '100%',
    gap: 8
  },

  awardButton: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.065)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },

  awardButtonSelected: {
    borderColor: DS.gold,
    backgroundColor: 'rgba(255,210,77,0.16)'
  },

  redAwardSelected: {
    borderColor: DS.red,
    backgroundColor: 'rgba(230,57,70,0.24)'
  },

  blueAwardSelected: {
    borderColor: DS.blue,
    backgroundColor: 'rgba(30,136,229,0.24)'
  },

  awardButtonText: {
    color: DS.text,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  submitButton: {
  width: '100%',
  minHeight: 60,
  borderRadius: 22,
  borderWidth: 1.3,
  borderColor: '#A7D8FF',
  backgroundColor: '#A7D8FF',
  alignItems: 'center',
  justifyContent: 'center',
  marginTop: 6,
  position: 'relative',
  overflow: 'hidden'
},

submitButtonText: {
  color: '#102A63',
  fontSize: 15,
  fontWeight: '900',
  writingDirection: 'rtl',
  textAlign: 'center'
},

  autoPointsBox: {
    width: '100%',
    minHeight: 58,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,210,77,0.24)',
    backgroundColor: 'rgba(255,210,77,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },

  autoPointsLabel: {
    color: DS.muted,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  autoPointsValue: {
    color: DS.gold,
    fontSize: 26,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  winPanel: {
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: 'rgba(242,106,0,0.28)',
    backgroundColor: '#FFF7EC',
    padding: 22,
    alignItems: 'center',
    gap: 12,
    position: 'relative',
    overflow: 'hidden',
    minHeight: 430,
    justifyContent: 'center',
    shadowColor: '#B85A00',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 9 },
    elevation: 8
  },

  winGlowOne: {
    display: 'none'
  },

  winGlowTwo: {
    display: 'none'
  },

  winTopPill: {
    minHeight: 34,
    borderRadius: 999,
    backgroundColor: NAVY,
    borderWidth: 1,
    borderColor: 'rgba(16,42,99,0.08)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14
  },

  winTopPillText: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  winCelebrationRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 4
  },

  crownBadge: {
    width: 88,
    height: 88,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: 'rgba(242,106,0,0.18)',
    backgroundColor: '#FFE9B3',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F2A100',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5
  },

  trophyCircle: {
    display: 'none'
  },

  trophyCircleRed: {},

  trophyCircleBlue: {},

  winTitle: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl',
    marginTop: 2
  },

  winName: {
    color: ORANGE_LIGHT,
    fontSize: 36,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 43
  },

  winNameRed: {
    color: DS.red
  },

  winNameBlue: {
    color: DS.blue
  },

  finalScoreRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
    gap: 10,
    marginTop: 4
  },

  finalTeamCard: {
    flex: 1,
    minHeight: 110,
    borderRadius: 24,
    borderWidth: 1.3,
    borderColor: 'rgba(16,42,99,0.10)',
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12
  },

  finalTeamCardWinner: {
    borderColor: 'rgba(242,106,0,0.42)',
    backgroundColor: '#FFF1D6'
  },

  finalTeamIcon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6
  },

  finalTeamName: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    maxWidth: '100%'
  },

  finalTeamScore: {
    color: ORANGE_LIGHT,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
    fontFamily: 'monospace',
    marginTop: 2
  },

  scoreVsBadge: {
    width: 42,
    borderRadius: 999,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    minHeight: 42,
    borderWidth: 2,
    borderColor: 'rgba(16,42,99,0.08)'
  },

  scoreVsText: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900'
  },

  winReasonBox: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(16,42,99,0.10)',
    backgroundColor: '#FFFDF8',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginTop: 2
  },

  winReason: {
    flex: 1,
    color: NAVY,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 20
  },

  finishActions: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 10,
    marginTop: 8
  },

  inlineActions: {
    marginTop: 2,
    marginBottom: 6
  },

  bottomRow: {
    flexDirection: 'row-reverse',
    gap: 10,
    alignItems: 'stretch'
  },

  bottomItem: {
    flex: 1,
    minWidth: 0
  },

  questionPowerIconsWrap: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 18,
    elevation: 18,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7
  },

  questionPowerMiniButton: {
    width: 38,
    height: 38,
    borderRadius: 15,
    borderWidth: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  questionPowerMiniActive: {
    backgroundColor: 'rgba(255,138,31,0.22)',
    transform: [{ scale: 1.04 }]
  },

  questionPowerMiniDisabled: {
    opacity: 0.48
  },

  questionPowerMiniText: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  questionPowerPitIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },

  questionPowerArrow: {
    fontSize: 17,
    lineHeight: 20,
    fontWeight: '900',
    fontFamily: 'monospace',
    marginHorizontal: -1
  },

  currentPowerNotice: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,138,31,0.36)',
    backgroundColor: 'rgba(255,138,31,0.13)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginTop: 8
  },

  currentPowerIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: DS.gold,
    alignItems: 'center',
    justifyContent: 'center'
  },

  currentPowerIconText: {
    color: DS.panel,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center'
  },

  currentPowerTextBlock: {
    flex: 1,
    alignItems: 'flex-end'
  },

  currentPowerTitle: {
    color: DS.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  currentPowerSub: {
    color: DS.muted,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2
  },

  friendPowerWrap: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 5,
    marginTop: 8
  },

  friendPowerButton: {
    minHeight: 44,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  friendPowerButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    shadowOpacity: 0,
    elevation: 0
  },

  friendPowerButtonText: {
    color: DS.panel,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  friendPowerButtonTextDisabled: {
    color: 'rgba(255,255,255,0.58)'
  },

  friendPowerHint: {
    color: DS.muted,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  bottomActionButton: {
    minHeight: 42,
    borderRadius: 16,
    borderWidth: 1.25,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
    shadowColor: '#081735',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },

  bottomActionNavy: {
    backgroundColor: NAVY,
    borderColor: 'rgba(255,255,255,0.18)'
  },

  bottomActionGhost: {
    backgroundColor: 'rgba(255,241,214,0.92)',
    borderColor: 'rgba(16,42,99,0.18)'
  },

  bottomActionText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  bottomActionTextGhost: {
    color: NAVY
  },

  disabledButton: {
    opacity: 0.45
  },

  displayDisabled: {
    opacity: 0.58
  },

  displayNotice: {
    width: '100%',
    color: DS.muted,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 20,
    marginTop: 'auto',
    paddingTop: 18
  },

  pressed: {
    transform: [{ scale: 0.985 }]
  }
,
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
    zIndex: 999,
    elevation: 999
  },

  modalBackdropTap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },

  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    backgroundColor: WHITE,
    padding: 16,
    gap: 12,
    alignItems: 'center',
    elevation: 1000
  },

  modalTitle: {
    color: NAVY,
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  modalBody: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 22,
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  modalButton: {
    minWidth: 140,
    minHeight: 42,
    borderRadius: 16,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    marginTop: 4
  },

  modalButtonText: {
    color: NAVY,
    fontSize: 16,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  infoSelectableText: {
    width: '100%',
    color: '#1F2937',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 24,
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  infoNote: {
    color: 'rgba(31,41,55,0.72)',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 18
  },

  infoActionsRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 9,
    marginTop: 2
  },

  infoActionButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 16,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14
  },

  infoActionButtonText: {
    color: WHITE,
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  topPopupLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: 'rgba(0,0,0,0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14
  },

  topPopupBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },

  topPopupCard: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '84%',
    borderRadius: 24,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: NAVY,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10000
  },

  topPopupIcon: {
    width: 46,
    height: 46,
    borderRadius: 18,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },

  topPopupTitle: {
    color: WHITE,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  topPopupSubtitle: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 20
  },

  topPopupValueBox: {
    width: '100%',
    maxHeight: 168,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.30)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    paddingVertical: 10,
    paddingHorizontal: 11,
    gap: 5,
    alignItems: 'center',
    overflow: 'hidden',
    flexShrink: 1
  },

  topPopupValueLabel: {
    color: ORANGE_LIGHT,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  topPopupCode: {
    color: WHITE,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '900',
    fontFamily: 'monospace',
    letterSpacing: 1,
    textAlign: 'center'
  },

  topPopupLink: {
    width: '100%',
    maxWidth: 330,
    color: WHITE,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'ltr',
    lineHeight: 15,
    flexShrink: 1
  },

  topPopupHint: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 14
  },

  topPopupRulesScroll: {
    width: '100%',
    maxHeight: 230
  },

  topPopupRulesContent: {
    gap: 9,
    paddingBottom: 4
  },

  topPopupRuleRow: {
    width: '100%',
    minHeight: 42,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 9
  },

  topPopupRuleNumber: {
    width: 30,
    height: 30,
    borderRadius: 11,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center'
  },

  topPopupRuleNumberText: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  topPopupRuleText: {
    flex: 1,
    color: WHITE,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 20
  },

  topPopupActions: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 8,
    marginTop: 2,
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
    flexShrink: 0
  },

  topPopupPrimaryButton: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 40,
    borderRadius: 15,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    alignSelf: 'stretch'
  },

  topPopupPrimaryText: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  topPopupGhostButton: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 40,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    alignSelf: 'stretch'
  },

  topPopupGhostText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

});