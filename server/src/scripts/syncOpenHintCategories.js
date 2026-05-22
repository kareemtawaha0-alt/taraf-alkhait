require('dotenv').config();

const { prisma } = require('../db/prisma');

const OPEN_CATEGORIES = [
  {
    id: 'QUICK_THINKING',
    slug: 'quick-thinking',
    imageKey: 'quick-thinking',
    title: 'سرعة البديهة',
    subtitle: 'اذكر عدد معيّن من الإجابات',
    challengeType: 'QUICK_THINKING',
    icon: 'timer-flash-outline',
    badge: 'قائمة',
    accent: '#A7D8FF',
    soft: 'rgba(167,216,255,0.15)',
    pointsMode: 'BOARD',
    fixedPoints: null,
    sortOrder: 1,
    howToPlay: [
      'يظهر سؤال مثل: اذكر 3 دول مطلة على البحر الأحمر.',
      'ممكن إضافة صورة تحت السؤال.',
      'الجواب يحتوي كل الإجابات المقبولة، والمدير يحكم إذا الفريق ذكر العدد المطلوب.'
    ]
  },
  {
    id: 'EMOJI',
    slug: 'emoji',
    imageKey: 'emoji',
    title: 'إيموجي',
    subtitle: 'إيموجي + إيموجي = جواب',
    challengeType: 'EMOJI',
    icon: 'emoticon-happy-outline',
    badge: 'Emoji +',
    accent: '#FFD166',
    soft: 'rgba(255,209,102,0.15)',
    pointsMode: 'BOARD',
    fixedPoints: null,
    sortOrder: 2,
    howToPlay: [
      'تظهر 2 أو 3 إيموجيز كبيرة وواضحة وبينها علامة +.',
      'الفريق يستنتج الكلمة أو العبارة المقصودة.',
      'لا يوجد هنتات.'
    ]
  },
  {
    id: 'CLASSIC_HINT',
    slug: 'classic-hint',
    imageKey: 'classic-hint',
    title: 'هنت',
    subtitle: '٤ هنتات بالتدريج',
    challengeType: 'CLASSIC_HINT',
    icon: 'lightbulb-on-outline',
    badge: '60↓',
    accent: '#FF8A1F',
    soft: 'rgba(255,138,31,0.15)',
    pointsMode: 'CLASSIC_DECREASE',
    fixedPoints: 60,
    sortOrder: 3,
    howToPlay: [
      'فئة واحدة اسمها هنت.',
      'لا تنقسم إلى من أنا وما أنا وسورة وغيرها.',
      'تبدأ الجولة بهنت، ثم يتم كشف الهنتات بالتدريج.',
      'تبدأ من 60 نقطة وتنقص 10 نقاط مع كل هنت جديد.'
    ]
  },
  {
    id: 'ACTING',
    slug: 'acting',
    imageKey: 'acting',
    title: 'تمثيل',
    subtitle: 'QR خاص للاعب الممثل',
    challengeType: 'ACTING',
    icon: 'drama-masks',
    badge: 'QR خاص',
    accent: '#C084FC',
    soft: 'rgba(192,132,252,0.15)',
    pointsMode: 'BOARD',
    fixedPoints: null,
    sortOrder: 4,
    howToPlay: [
      'يظهر QR للاعب الذي سيمثل فقط.',
      'اللاعب يرى الكلمة أو الصورة ويمثلها بدون كلام.',
      'بعد انتهاء المحاولة يتم كشف الإجابة.'
    ]
  },
  {
    id: 'GENERAL_QUESTIONS',
    slug: 'general-questions',
    imageKey: 'general-questions',
    title: 'أسئلة عامة',
    subtitle: 'سؤال وجواب مع صور اختيارية',
    challengeType: 'GENERAL_QUESTIONS',
    icon: 'head-question-outline',
    badge: 'سؤال',
    accent: '#22C55E',
    soft: 'rgba(34,197,94,0.15)',
    pointsMode: 'BOARD',
    fixedPoints: null,
    sortOrder: 5,
    howToPlay: [
      'يظهر سؤال عادي للفريق.',
      'ممكن إضافة صورة تحت السؤال.',
      'بعد كشف الإجابة يظهر الجواب وممكن صورة جواب.'
    ]
  },
  {
    id: 'MEMORY',
    slug: 'memory',
    imageKey: 'memory',
    title: 'تركيز',
    subtitle: '١٥ ثانية حفظ ثم إجابة',
    challengeType: 'MEMORY',
    icon: 'eye-check-outline',
    badge: '15 ثانية',
    accent: '#14B8A6',
    soft: 'rgba(20,184,166,0.15)',
    pointsMode: 'BOARD',
    fixedPoints: null,
    sortOrder: 6,
    howToPlay: [
      'تظهر صورة أو عناصر مرتبة لمدة 15 ثانية.',
      'بعدها تختفي العناصر.',
      'الفريق يحاول ذكر العناصر أو ترتيبها الصحيح.'
    ]
  },
  {
    id: 'GUESS_PLAYER',
    slug: 'guess-player',
    imageKey: 'guess-player',
    title: 'خمن اللاعب',
    subtitle: '2 QR للفريقين',
    challengeType: 'GUESS_PLAYER',
    icon: 'soccer',
    badge: '60 نقطة',
    accent: '#16A34A',
    soft: 'rgba(22,163,74,0.15)',
    pointsMode: 'FIXED',
    fixedPoints: 60,
    sortOrder: 7,
    howToPlay: [
      'كل النقاط في هذه الفئة 60.',
      'بنفس السؤال يوجد QR للفريق الأول وQR للفريق الثاني.',
      'كل فريق يختار لاعبًا يرى اللاعب أو المدرب الخاص بفريقه.',
      'الفريقان يسألان، وأول فريق يعرف الجواب يأخذ النقاط.'
    ]
  },
  {
    id: 'COMMON_CLUB',
    slug: 'common-club',
    imageKey: 'common-club',
    title: 'النادي المشترك',
    subtitle: '3–5 لاعبين ونادي واحد',
    challengeType: 'COMMON_CLUB',
    icon: 'shield-star-outline',
    badge: 'نادي',
    accent: '#2F7CFF',
    soft: 'rgba(47,124,255,0.15)',
    pointsMode: 'BOARD',
    fixedPoints: null,
    sortOrder: 8,
    howToPlay: [
      'تظهر أسماء 3 إلى 5 لاعبين.',
      'السؤال: ما النادي المشترك بينهم؟',
      'الجواب يكون اسم النادي الصحيح.'
    ]
  },
  {
    id: 'WORD_BY_WORD',
    slug: 'word-by-word',
    imageKey: 'word-by-word',
    title: 'كلمة بكلمة',
    subtitle: 'QR واحد مشترك للاعبين',
    challengeType: 'WORD_BY_WORD',
    icon: 'comment-text-multiple-outline',
    badge: '60 نقطة',
    accent: '#F59E0B',
    soft: 'rgba(245,158,11,0.15)',
    pointsMode: 'FIXED',
    fixedPoints: 60,
    sortOrder: 9,
    howToPlay: [
      'كل النقاط في هذه الفئة 60.',
      'يوجد QR واحد مشترك للفريقين.',
      'كل فريق يختار لاعبًا واحدًا يشاهد نفس الكلمة.',
      'اللاعبان العارفان بالكلمة يتناوبان، كل مرة يقول أحدهما كلمة قريبة.',
      'أول فريق يعرف الجواب يأخذ النقاط.'
    ]
  }
];

async function main() {
  const openIds = OPEN_CATEGORIES.map((category) => category.id);

  for (const category of OPEN_CATEGORIES) {
    await prisma.hintCategory.upsert({
      where: { id: category.id },
      update: {
        slug: category.slug,
        title: category.title,
        subtitle: category.subtitle,
        challengeType: category.challengeType,
        icon: category.icon,
        badge: category.badge,
        accent: category.accent,
        soft: category.soft,
        imageKey: category.imageKey,
        howToPlay: category.howToPlay,
        fixedPoints: category.fixedPoints,
        pointsMode: category.pointsMode,
        tier: 'FREE',
        comingSoon: false,
        isActive: true,
        sortOrder: category.sortOrder
      },
      create: {
        id: category.id,
        slug: category.slug,
        title: category.title,
        subtitle: category.subtitle,
        challengeType: category.challengeType,
        icon: category.icon,
        badge: category.badge,
        accent: category.accent,
        soft: category.soft,
        imageKey: category.imageKey,
        howToPlay: category.howToPlay,
        fixedPoints: category.fixedPoints,
        pointsMode: category.pointsMode,
        tier: 'FREE',
        comingSoon: false,
        isActive: true,
        sortOrder: category.sortOrder
      }
    });
  }

  const disabled = await prisma.hintCategory.updateMany({
    where: {
      id: {
        notIn: openIds
      }
    },
    data: {
      isActive: false,
      comingSoon: true
    }
  });

  console.log('[sync-open-categories] done');
  console.log({
    openCategories: openIds.length,
    disabledCategories: disabled.count
  });
}

main()
  .catch((error) => {
    console.error('[sync-open-categories] failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    prisma.$disconnect();
  });
