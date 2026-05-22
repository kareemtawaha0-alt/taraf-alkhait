const { HINT_CHALLENGES } = require('./game');

const HINT_CATEGORY_OPTIONS = [
  {
    id: HINT_CHALLENGES.QUICK_THINKING,
    slug: 'quick-thinking',
    imageKey: 'quick-thinking',
    title: 'سرعة البديهة',
    subtitle: 'اذكر عدد معيّن من الإجابات',
    icon: 'timer-flash-outline',
    badge: 'قائمة',
    accent: '#A7D8FF',
    soft: 'rgba(167,216,255,0.15)',
    gameType: 'quick_list',
    rules: [
      'يظهر سؤال مثل: اذكر 3 دول مطلة على البحر الأحمر.',
      'ممكن إضافة صورة تحت السؤال.',
      'الجواب يكون قائمة بكل الإجابات المقبولة.',
      'المدير يحكم إذا الفريق ذكر العدد المطلوب من الإجابات الصحيحة.'
    ]
  },
  {
    id: HINT_CHALLENGES.EMOJI,
    slug: 'emoji',
    imageKey: 'emoji',
    title: 'إيموجي',
    subtitle: 'إيموجي + إيموجي = جواب',
    icon: 'emoticon-happy-outline',
    badge: 'Emoji +',
    accent: '#FFD166',
    soft: 'rgba(255,209,102,0.15)',
    gameType: 'emoji',
    rules: [
      'تظهر 2 أو 3 إيموجيز كبيرة وواضحة وبينها علامة +.',
      'الفريق يستنتج الكلمة أو العبارة المقصودة.',
      'لا يوجد هنتات في هذه الفئة.',
      'بعد المحاولة يكشف المدير الإجابة.'
    ]
  },
  {
    id: HINT_CHALLENGES.CLASSIC_HINT,
    slug: 'classic-hint',
    imageKey: 'classic-hint',
    title: 'هنت',
    subtitle: '٤ هنتات بالتدريج',
    icon: 'lightbulb-on-outline',
    badge: '60↓',
    accent: '#FF8A1F',
    soft: 'rgba(255,138,31,0.15)',
    gameType: 'classic_hint',
    rules: [
      'هذه فئة هنت واحدة فقط بدون تقسيمات داخلية.',
      'لا يظهر سؤال عادي، يبدأ التحدي بهنت.',
      'يتم كشف التلميحات واحدًا واحدًا.',
      'تبدأ من 60 نقطة وتنقص 10 نقاط مع كل هنت جديد.'
    ]
  },
  {
    id: HINT_CHALLENGES.ACTING,
    slug: 'acting',
    imageKey: 'acting',
    title: 'تمثيل',
    subtitle: 'QR خاص للاعب الممثل',
    icon: 'drama-masks',
    badge: 'QR خاص',
    accent: '#C084FC',
    soft: 'rgba(192,132,252,0.15)',
    gameType: 'private_qr_acting',
    rules: [
      'الشاشة الرئيسية تعرض تعليمات وQR فقط.',
      'الممثل يمسح QR بتلفونه ويشوف الكلمة لحاله.',
      'الفريق يخمن من التمثيل بدون كلام.',
      'بعد المحاولة يكشف المدير الإجابة.'
    ]
  },
  {
    id: HINT_CHALLENGES.GENERAL_QUESTIONS,
    slug: 'general-questions',
    imageKey: 'general-questions',
    title: 'أسئلة عامة',
    subtitle: 'سؤال وجواب مع صور اختيارية',
    icon: 'head-question-outline',
    badge: 'سؤال',
    accent: '#22C55E',
    soft: 'rgba(34,197,94,0.15)',
    gameType: 'general_question',
    rules: [
      'يظهر سؤال عادي للفريق.',
      'ممكن إضافة صورة تحت السؤال.',
      'بعد كشف الإجابة يظهر الجواب وممكن صورة جواب.',
      'لا يوجد هنتات في هذه الفئة.'
    ]
  },
  {
    id: HINT_CHALLENGES.MEMORY,
    slug: 'memory',
    imageKey: 'memory',
    title: 'تركيز',
    subtitle: '١٥ ثانية حفظ ثم إجابة',
    icon: 'eye-check-outline',
    badge: '15 ثانية',
    accent: '#14B8A6',
    soft: 'rgba(20,184,166,0.15)',
    gameType: 'memory',
    rules: [
      'تظهر صورة أو عناصر مرتبة لمدة 15 ثانية.',
      'بعدها تختفي العناصر أو الصورة.',
      'الفريق يحاول ذكر العناصر أو الترتيب الصحيح.',
      'المدير يحكم صحة الإجابة.'
    ]
  },
  {
    id: HINT_CHALLENGES.GUESS_PLAYER,
    slug: 'guess-player',
    imageKey: 'guess-player',
    title: 'خمن اللاعب',
    subtitle: '2 QR للفريقين',
    icon: 'soccer',
    badge: '60 نقطة',
    accent: '#16A34A',
    soft: 'rgba(22,163,74,0.15)',
    gameType: 'two_team_qr',
    rules: [
      'كل النقاط في هذه الفئة 60.',
      'بنفس السؤال يظهر QR للفريق الأول وQR للفريق الثاني.',
      'كل فريق يمسح QR الخاص فيه ويشوف لاعب أو مدرب مختلف.',
      'أول فريق يخمن لاعبه يأخذ النقاط.'
    ]
  },
  {
    id: HINT_CHALLENGES.COMMON_CLUB,
    slug: 'common-club',
    imageKey: 'common-club',
    title: 'النادي المشترك',
    subtitle: '3–5 لاعبين ونادي واحد',
    icon: 'shield-star-outline',
    badge: 'نادي',
    accent: '#2F7CFF',
    soft: 'rgba(47,124,255,0.15)',
    gameType: 'common_club',
    rules: [
      'تظهر أسماء 3 إلى 5 لاعبين.',
      'السؤال يكون عن النادي المشترك بينهم.',
      'ممكن إضافة صورة سؤال أو صورة جواب.',
      'الجواب يكون اسم النادي الصحيح.'
    ]
  },
  {
    id: HINT_CHALLENGES.WORD_BY_WORD,
    slug: 'word-by-word',
    imageKey: 'word-by-word',
    title: 'كلمة بكلمة',
    subtitle: 'QR واحد مشترك للاعبين',
    icon: 'comment-text-multiple-outline',
    badge: '60 نقطة',
    accent: '#F59E0B',
    soft: 'rgba(245,158,11,0.15)',
    gameType: 'shared_qr_word_by_word',
    rules: [
      'كل النقاط في هذه الفئة 60.',
      'يوجد QR واحد مشترك للفريقين.',
      'كل فريق يختار لاعبًا واحدًا يشاهد نفس الكلمة.',
      'اللاعبان العارفان بالكلمة يتناوبان، كل مرة يقول أحدهما كلمة قريبة.',
      'أول فريق يعرف الجواب يأخذ النقاط.'
    ]
  },
  {
    id: 'BLURRED_GENERAL',
    slug: 'blurred-general',
    imageKey: 'blurred-general',
    title: 'صورة مشوشة - عامة',
    subtitle: 'خمن الصورة قبل ما تنكشف',
    icon: 'image-filter-center-focus',
    badge: 'صورة',
    accent: '#A78BFA',
    soft: 'rgba(167,139,250,0.15)',
    gameType: 'blurred_image',
    comingSoon: true,
    rules: [
      'تظهر صورة عامة مشوشة على الشاشة.',
      'يحاول الفريق تخمين الشيء أو المكان أو الشخصية.',
      'عند الكشف تظهر الصورة أوضح أو كاملة.'
    ]
  },
  {
    id: 'BLURRED_PLAYER',
    slug: 'blurred-player',
    imageKey: 'blurred-player',
    title: 'صورة مشوشة - لاعب',
    subtitle: 'خمن لاعب كرة القدم من الصورة',
    icon: 'account-question-outline',
    badge: 'كورة',
    accent: '#38BDF8',
    soft: 'rgba(56,189,248,0.15)',
    gameType: 'blurred_player',
    comingSoon: true,
    rules: [
      'تظهر صورة لاعب كرة قدم مشوشة.',
      'الفريق يحاول يعرف اللاعب من الهيئة أو القميص أو اللقطة.',
      'عند الكشف تظهر الصورة بشكل أوضح.'
    ]
  },
  {
    id: 'SORT_IT',
    slug: 'sort-it',
    imageKey: 'sort-it',
    title: 'رتّبها',
    subtitle: 'رتب العناصر بالترتيب الصحيح',
    icon: 'sort-numeric-ascending',
    badge: 'ترتيب',
    accent: '#8B5CF6',
    soft: 'rgba(139,92,246,0.15)',
    gameType: 'sorting',
    comingSoon: true,
    rules: [
      'تظهر عناصر غير مرتبة.',
      'الفريق يرتبها حسب المطلوب: من الأقدم للأحدث، من الأكبر للأصغر، أو حسب التسلسل الصحيح.',
      'المدير يكشف الترتيب الصحيح بعد الإجابة.'
    ]
  },
  {
    id: 'GUESS_SOUND',
    slug: 'guess-sound',
    imageKey: 'guess-sound',
    title: 'من الصوت',
    subtitle: 'اسمع وخمن',
    icon: 'volume-high',
    badge: 'صوت',
    accent: '#0EA5E9',
    soft: 'rgba(14,165,233,0.15)',
    gameType: 'audio',
    comingSoon: true,
    rules: [
      'يتم تشغيل صوت قصير.',
      'الفريق يحاول معرفة الصوت أو الشخص أو الحدث.',
      'الصوت ممكن يكون عام أو كروي حسب بنك الأسئلة.'
    ]
  },
  {
    id: 'WHATS_MISSING',
    slug: 'whats-missing',
    imageKey: 'whats-missing',
    title: 'وش الناقص؟',
    subtitle: 'اكتشف العنصر المفقود',
    icon: 'puzzle-outline',
    badge: 'ناقص',
    accent: '#A78BFA',
    soft: 'rgba(167,139,250,0.15)',
    gameType: 'missing_item',
    comingSoon: true,
    rules: [
      'تظهر مجموعة عناصر أو صورة فيها شيء ناقص.',
      'الفريق يحدد العنصر المفقود.',
      'ممكن تكون عامة أو كرة قدم.'
    ]
  },
  {
    id: 'FASTEST_BUTTON',
    slug: 'fastest-button',
    imageKey: 'fastest-button',
    title: 'أسرع زر',
    subtitle: 'الأسرع يجاوب',
    icon: 'gesture-tap-button',
    badge: 'سرعة',
    accent: '#EF4444',
    soft: 'rgba(239,68,68,0.15)',
    gameType: 'buzzer',
    comingSoon: true,
    rules: [
      'يظهر سؤال أو تحدي سريع للفريقين.',
      'أول فريق يضغط الزر يحصل على فرصة الإجابة.',
      'إذا أخطأ ممكن تنتقل الفرصة للفريق الثاني.'
    ]
  },
  {
    id: 'SPOT_MISTAKE',
    slug: 'spot-mistake',
    imageKey: 'spot-mistake',
    title: 'وين الخطأ؟',
    subtitle: 'اكتشف الغلطة',
    icon: 'alert-circle-outline',
    badge: 'خطأ',
    accent: '#F97316',
    soft: 'rgba(249,115,22,0.15)',
    gameType: 'spot_mistake',
    comingSoon: true,
    rules: [
      'تظهر صورة أو جملة أو ترتيب فيه خطأ.',
      'الفريق لازم يحدد مكان الخطأ.',
      'الجواب لا يكفي أن يكون عام؛ لازم يوضح الخطأ تحديداً.'
    ]
  },
  {
    id: 'DRAW_AND_GUESS',
    slug: 'draw-and-guess',
    imageKey: 'draw-and-guess',
    title: 'ارسم وخمّن',
    subtitle: 'لاعب يرسم وفريقه يخمن',
    icon: 'draw',
    badge: 'رسم',
    accent: '#C084FC',
    soft: 'rgba(192,132,252,0.15)',
    gameType: 'drawing',
    comingSoon: true,
    rules: [
      'لاعب من الفريق يأخذ كلمة أو موضوع.',
      'يرسم بدون كلام، وفريقه يحاول يخمن.',
      'ينتهي التحدي عند كشف الإجابة أو انتهاء الجولة.'
    ]
  },
  {
    id: 'PLAYER_CAREER',
    slug: 'player-career',
    imageKey: 'player-career',
    title: 'مسيرة لاعب',
    subtitle: 'خمن اللاعب من أنديته',
    icon: 'map-marker-path',
    badge: 'كورة',
    accent: '#16A34A',
    soft: 'rgba(22,163,74,0.15)',
    gameType: 'football_career',
    comingSoon: true,
    rules: [
      'تظهر أندية اللاعب أو محطات مسيرته بالترتيب.',
      'الفريق يخمن اسم اللاعب.',
      'ممكن تظهر المحطات كاملة أو تدريجياً حسب السؤال.'
    ]
  },
  {
    id: 'GUESS_JERSEY',
    slug: 'guess-jersey',
    imageKey: 'guess-jersey',
    title: 'من القميص؟',
    subtitle: 'خمن اللاعب أو النادي من القميص',
    icon: 'tshirt-crew-outline',
    badge: 'قميص',
    accent: '#2563EB',
    soft: 'rgba(37,99,235,0.15)',
    gameType: 'guess_jersey',
    comingSoon: true,
    rules: [
      'تظهر ألوان قميص أو رقم أو شكل عام بدون شعارات رسمية.',
      'الفريق يخمن اللاعب أو النادي حسب صيغة السؤال.',
      'المدير يكشف الإجابة بعد المحاولة.'
    ]
  },
  {
    id: 'CELEBRATION',
    slug: 'celebration',
    imageKey: 'celebration',
    title: 'الاحتفالية',
    subtitle: 'خمن اللاعب من احتفاليته',
    icon: 'party-popper',
    badge: 'كورة',
    accent: '#F97316',
    soft: 'rgba(249,115,22,0.15)',
    gameType: 'football_celebration',
    comingSoon: true,
    rules: [
      'تظهر احتفالية لاعب كرة قدم أو لقطة تعبّر عنها.',
      'الفريق يحاول معرفة اللاعب صاحب الاحتفالية.',
      'يمكن استخدام صورة أو تمثيل أو تلميحات حسب السؤال.'
    ]
  },
  {
    id: 'STADIUM',
    slug: 'stadium',
    imageKey: 'stadium',
    title: 'الملعب',
    subtitle: 'خمن اسم الملعب أو ناديه',
    icon: 'stadium-variant',
    badge: 'ملعب',
    accent: '#0EA5E9',
    soft: 'rgba(14,165,233,0.15)',
    gameType: 'football_stadium',
    comingSoon: true,
    rules: [
      'تظهر صورة أو رسمة ملعب.',
      'الفريق يحدد اسم الملعب أو النادي المرتبط به حسب صيغة السؤال.',
      'يمكن أن تكون الأسئلة عن ملاعب شهيرة أو محلية أو دولية.'
    ]
  },
  {
    id: 'TRANSFER_OR_RUMOR',
    slug: 'transfer-or-rumor',
    imageKey: 'transfer-or-rumor',
    title: 'انتقال ولا إشاعة؟',
    subtitle: 'هل الانتقال حقيقي أم مجرد إشاعة؟',
    icon: 'swap-horizontal-circle-outline',
    badge: 'انتقالات',
    accent: '#FB7185',
    soft: 'rgba(251,113,133,0.15)',
    gameType: 'transfer_or_rumor',
    comingSoon: true,
    rules: [
      'يظهر اسم لاعب مع اسم نادٍ أو خبر انتقال.',
      'الفريق يقرر: انتقال حقيقي أم مجرد إشاعة أو معلومة خاطئة.',
      'المدير يكشف الإجابة بعد الاختيار.'
    ]
  },
  {
    id: 'GUESS_COACH',
    slug: 'guess-coach',
    imageKey: 'guess-coach',
    title: 'من المدرب؟',
    subtitle: 'خمن المدرب من الفريق أو الإنجاز',
    icon: 'whistle-outline',
    badge: 'مدرب',
    accent: '#6366F1',
    soft: 'rgba(99,102,241,0.15)',
    gameType: 'guess_coach',
    comingSoon: true,
    rules: [
      'تظهر تشكيلة أو إنجاز أو فريق أو موسم.',
      'الفريق يحاول معرفة اسم المدرب الصحيح.',
      'يمكن تقديم التحدي بصرياً أو نصياً.'
    ]
  },
  {
    id: 'MISSING_LINEUP',
    slug: 'missing-lineup',
    imageKey: 'missing-lineup',
    title: 'التشكيلة الناقصة',
    subtitle: 'مين اللاعب الناقص في التشكيلة؟',
    icon: 'account-remove-outline',
    badge: 'تشكيلة',
    accent: '#10B981',
    soft: 'rgba(16,185,129,0.15)',
    gameType: 'missing_lineup',
    comingSoon: true,
    rules: [
      'تظهر تشكيلة أو مجموعة لاعبين مع خانة ناقصة.',
      'الفريق يحدد اللاعب الغائب أو الاسم الناقص.',
      'يمكن استخدام تشكيلات تاريخية أو حالية.'
    ]
  },
  {
    id: 'COMMENT_IT',
    slug: 'comment-it',
    imageKey: 'comment-it',
    title: 'علّقها',
    subtitle: 'علّق على اللقطة وفريقك يخمن',
    icon: 'microphone-outline',
    badge: 'QR',
    accent: '#F59E0B',
    soft: 'rgba(245,158,11,0.15)',
    gameType: 'commentary_qr',
    comingSoon: true,
    rules: [
      'يظهر QR للاعب من الفريق ليرى لقطة أو هدفاً أو موقفاً.',
      'هذا اللاعب يعلّق على اللقطة بأسلوب معلق رياضي بدون ذكر الجواب مباشرة.',
      'فريقه يحاول معرفة الحدث أو اللاعب أو اللقطة.'
    ]
  },
  {
    id: 'GUESS_NATIONAL_TEAM',
    slug: 'guess-national-team',
    imageKey: 'guess-national-team',
    title: 'خمن المنتخب',
    subtitle: 'من أي منتخب هؤلاء اللاعبون؟',
    icon: 'flag-outline',
    badge: 'منتخب',
    accent: '#22C55E',
    soft: 'rgba(34,197,94,0.15)',
    gameType: 'guess_national_team',
    comingSoon: true,
    rules: [
      'تظهر أسماء أو صور أو دلائل تخص مجموعة لاعبين.',
      'الفريق يحاول معرفة المنتخب الذي يجمعهم.',
      'يمكن أن يكون التحدي مع تلميحات قليلة أو مباشرة.'
    ]
  },
  {
    id: 'PLAYER_CLUB_TITLE',
    slug: 'player-club-title',
    imageKey: 'player-club-title',
    title: 'لقب اللاعب / النادي',
    subtitle: 'خمن اللقب الصحيح',
    icon: 'star-circle-outline',
    badge: 'ألقاب',
    accent: '#EAB308',
    soft: 'rgba(234,179,8,0.15)',
    gameType: 'player_club_title',
    comingSoon: true,
    rules: [
      'يظهر لقب شهير للاعب أو للنادي.',
      'الفريق يحاول معرفة صاحبه الصحيح.',
      'يمكن أن تكون الألقاب عربية أو عالمية حسب بنك الأسئلة.'
    ]
  },
  {
    id: 'HIDDEN_PLAYER',
    slug: 'hidden-player',
    imageKey: 'hidden-player',
    title: 'اللاعب المخفي',
    subtitle: 'خمن اللاعب من الظل أو التلميحات',
    icon: 'account-question',
    badge: 'كورة',
    accent: '#38BDF8',
    soft: 'rgba(56,189,248,0.15)',
    gameType: 'hidden_player',
    comingSoon: true,
    rules: [
      'تظهر صورة ظل لاعب أو معلومات تدريجية عنه.',
      'الفريق يحاول معرفة اسم اللاعب بأقل تلميحات ممكنة.',
      'يمكن كشف تلميحات إضافية حسب نظام الجولة.'
    ]

  },
  {
    id: 'FOOTBALL_HINT',
    slug: 'football-hint',
    imageKey: 'football-hint',
    title: 'هنت كرة قدم',
    subtitle: 'هنتات عن لاعب كرة قدم',
    icon: 'soccer',
    badge: '60',
    accent: '#16A34A',
    soft: 'rgba(22,163,74,0.15)',
    gameType: 'classic_hint_football',
    comingSoon: true,
    rules: [
      'نفس نظام الهنت، لكن الجواب يكون لاعب كرة قدم.',
      'تبدأ الجولة من 60 نقطة.',
      'كل هنت جديد ينقص 10 نقاط من قيمة السؤال.'
    ]
  },
  {
    id: 'GUESS_PRICE',
    slug: 'guess-price',
    imageKey: 'guess-price',
    title: 'خمن السعر',
    subtitle: 'قدّر سعر المنتج',
    icon: 'tag-outline',
    badge: 'تقدير',
    accent: '#F97316',
    soft: 'rgba(249,115,22,0.15)',
    gameType: 'guess_price',
    comingSoon: true,
    rules: [
      'تظهر صورة منتج أو وصفه.',
      'الفريق يخمن السعر أو يختار الأقرب من الخيارات.',
      'الإجابة الأقرب أو الصحيحة تأخذ النقاط.'
    ]
  },
  {
    id: 'PRODUCT_NAME',
    slug: 'product-name',
    imageKey: 'product-name',
    title: 'اسم المنتج',
    subtitle: 'خمن المنتج من الصورة',
    icon: 'package-variant-closed',
    badge: 'منتج',
    accent: '#0EA5E9',
    soft: 'rgba(14,165,233,0.15)',
    gameType: 'product_name',
    comingSoon: true,
    rules: [
      'تظهر صورة منتج أو جزء منه.',
      'الفريق يحاول معرفة اسم المنتج أو نوعه.',
      'الجواب لازم يكون واضح ومحدد.'
    ]
  },
  {
    id: 'SPOT_DIFFERENCE',
    slug: 'spot-difference',
    imageKey: 'spot-difference',
    title: 'أوجد الاختلاف',
    subtitle: 'اكتشف الفرق بين الصورتين',
    icon: 'image-search-outline',
    badge: 'صورة',
    accent: '#22C55E',
    soft: 'rgba(34,197,94,0.15)',
    gameType: 'spot_difference',
    comingSoon: true,
    rules: [
      'تظهر صورتان متشابهتان.',
      'الفريق يحدد الاختلاف المطلوب.',
      'إذا حدد الاختلاف الصحيح يحصل على النقاط.'
    ]
  },
  {
    id: 'KEEP_IN_MIND',
    slug: 'keep-in-mind',
    imageKey: 'keep-in-mind',
    title: 'خليها بعقلك',
    subtitle: 'احفظ الصورة ثم جاوب',
    icon: 'brain',
    badge: 'ذاكرة',
    accent: '#8B5CF6',
    soft: 'rgba(139,92,246,0.15)',
    gameType: 'keep_in_mind',
    comingSoon: true,
    rules: [
      'تظهر صورة لفترة قصيرة.',
      'بعدها تختفي ويظهر سؤال عن تفاصيل الصورة.',
      'الفريق يجاوب من ذاكرته.'
    ]
  },
  {
    id: 'FROM_SHADOW',
    slug: 'from-shadow',
    imageKey: 'from-shadow',
    title: 'من الظل',
    subtitle: 'خمن الشيء من ظله',
    icon: 'weather-night',
    badge: 'ظل',
    accent: '#64748B',
    soft: 'rgba(100,116,139,0.15)',
    gameType: 'from_shadow',
    comingSoon: true,
    rules: [
      'تظهر صورة ظل لشيء أو شخصية أو منتج أو معلم.',
      'الفريق يحاول معرفة الجواب من شكل الظل.',
      'الفئة لا تعتمد على لاعبين كرة قدم.'
    ]
  },
  {
    id: 'ZOOM_IN',
    slug: 'zoom-in',
    imageKey: 'zoom-in',
    title: 'زوم إن',
    subtitle: 'خمن الصورة المكبرة',
    icon: 'magnify-plus-outline',
    badge: 'زوم',
    accent: '#2563EB',
    soft: 'rgba(37,99,235,0.15)',
    gameType: 'zoom_in',
    comingSoon: true,
    rules: [
      'تظهر لقطة مكبرة جداً من صورة.',
      'الفريق يخمن الشيء الكامل من الجزء المكبر.',
      'الجواب يكون اسم الشيء أو المكان أو المنتج.'
    ]
  },
  {
    id: 'OPEN_IMAGE',
    slug: 'open-image',
    imageKey: 'open-image',
    title: 'افتح الصورة',
    subtitle: 'اكشف أجزاء وخمن',
    icon: 'image-outline',
    badge: 'كشف',
    accent: '#F59E0B',
    soft: 'rgba(245,158,11,0.15)',
    gameType: 'open_image',
    comingSoon: true,
    rules: [
      'الصورة تكون مغطاة بالكامل أو جزئياً.',
      'تنفتح أجزاء من الصورة تدريجياً.',
      'الفريق يحاول التخمين قبل انكشاف الصورة كاملة.'
    ]
  },
  {
    id: 'MISSING_COUNTRY',
    slug: 'missing-country',
    imageKey: 'missing-country',
    title: 'البلد المفقود',
    subtitle: 'خمن الدولة الناقصة',
    icon: 'map-search-outline',
    badge: 'خرائط',
    accent: '#14B8A6',
    soft: 'rgba(20,184,166,0.15)',
    gameType: 'missing_country',
    comingSoon: true,
    rules: [
      'تظهر خريطة فيها دولة مغطاة أو ناقصة.',
      'الفريق يخمن اسم الدولة المفقودة.',
      'الإجابة تكون اسم الدولة الصحيح.'
    ]
  },
  {
    id: 'QURAN',
    slug: 'quran',
    imageKey: 'quran',
    title: 'القرآن الكريم',
    subtitle: 'أسئلة عن السور والآيات',
    icon: 'book-open-page-variant-outline',
    badge: 'ديني',
    accent: '#10B981',
    soft: 'rgba(16,185,129,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة واضحة عن القرآن الكريم.',
      'الجواب يكون سورة أو آية أو معلومة قرآنية محددة.',
      'الفريق يأخذ النقاط عند الإجابة الصحيحة.'
    ]
  }

,
  {
    id: 'PROPHETS',
    slug: 'prophets',
    imageKey: 'prophets',
    title: 'الأنبياء',
    subtitle: 'قصص ومعجزات الأنبياء',
    icon: 'book-open-page-variant',
    badge: 'ديني',
    accent: '#22C55E',
    soft: 'rgba(34,197,94,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن أسماء الأنبياء وقصصهم ومعجزاتهم.',
      'الفريق يجاوب إجابة واضحة ومحددة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'COMPANIONS',
    slug: 'companions',
    imageKey: 'companions',
    title: 'الصحابة',
    subtitle: 'ألقاب ومواقف الصحابة',
    icon: 'account-group',
    badge: 'ديني',
    accent: '#10B981',
    soft: 'rgba(16,185,129,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن الصحابة رضي الله عنهم وألقابهم ومواقفهم.',
      'الفريق يجاوب باسم الصحابي أو المعلومة المطلوبة.',
      'الجواب الصحيح يحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'SEERAH',
    slug: 'seerah',
    imageKey: 'seerah',
    title: 'السيرة النبوية',
    subtitle: 'الهجرة والغزوات وحياة النبي ﷺ',
    icon: 'mosque',
    badge: 'ديني',
    accent: '#F59E0B',
    soft: 'rgba(245,158,11,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن حياة النبي ﷺ والهجرة والغزوات.',
      'الفريق يجاوب إجابة مباشرة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'ISLAMIC_GENERAL',
    slug: 'islamic-general',
    imageKey: 'islamic-general',
    title: 'إسلامي عام',
    subtitle: 'معلومات دينية متنوعة',
    icon: 'star-crescent',
    badge: 'ديني',
    accent: '#0EA5E9',
    soft: 'rgba(14,165,233,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة دينية متنوعة عن الصلاة والصيام والحج والمعلومات العامة.',
      'الفريق يجاوب إجابة واضحة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'FIFA',
    slug: 'fifa',
    imageKey: 'fifa',
    title: 'فيفا',
    subtitle: 'كأس العالم والمنتخبات',
    icon: 'trophy',
    badge: 'كورة',
    accent: '#2563EB',
    soft: 'rgba(37,99,235,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن كأس العالم والمنتخبات والبطولات الدولية.',
      'الفريق يجاوب اسم المنتخب أو السنة أو البطولة حسب السؤال.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'COACHES',
    slug: 'coaches',
    imageKey: 'coaches',
    title: 'مدربين',
    subtitle: 'مدربين أندية ومنتخبات',
    icon: 'account-tie',
    badge: 'كورة',
    accent: '#F97316',
    soft: 'rgba(249,115,22,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن مدربي الأندية والمنتخبات.',
      'الفريق يذكر اسم المدرب الصحيح.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'PLAYER_HAIRSTYLE',
    slug: 'player-hairstyle',
    imageKey: 'player-hairstyle',
    title: 'قصة شعر لاعب',
    subtitle: 'خمن اللاعب من قصة الشعر',
    icon: 'content-cut',
    badge: 'صورة',
    accent: '#8B5CF6',
    soft: 'rgba(139,92,246,0.15)',
    gameType: 'image_quiz',
    comingSoon: true,
    rules: [
      'تظهر صورة أو رسم لقصة شعر لاعب.',
      'الفريق يحاول معرفة اللاعب.',
      'الجواب الصحيح يحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'FOOTBALL_AWARDS',
    slug: 'football-awards',
    imageKey: 'football-awards',
    title: 'جوائز وألقاب كروية',
    subtitle: 'كرات ذهبية وألقاب وبطولات',
    icon: 'medal-outline',
    badge: 'كورة',
    accent: '#EAB308',
    soft: 'rgba(234,179,8,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن الجوائز الكروية والألقاب والبطولات.',
      'الفريق يجاوب اسم اللاعب أو الجائزة أو اللقب المطلوب.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'TRANSFERS',
    slug: 'transfers',
    imageKey: 'transfers',
    title: 'انتقالات',
    subtitle: 'من نادي لنادي',
    icon: 'swap-horizontal-bold',
    badge: 'كورة',
    accent: '#EF4444',
    soft: 'rgba(239,68,68,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن انتقالات اللاعبين بين الأندية.',
      'الفريق يحدد النادي أو اللاعب أو صحة الانتقال حسب السؤال.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'CAPITALS_CITIES',
    slug: 'capitals-cities',
    imageKey: 'capitals-cities',
    title: 'عواصم ومدن',
    subtitle: 'مدن وعواصم ومعالم',
    icon: 'city-variant-outline',
    badge: 'عالم',
    accent: '#06B6D4',
    soft: 'rgba(6,182,212,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن العواصم والمدن المشهورة.',
      'الفريق يجاوب باسم المدينة أو الدولة المطلوبة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  }

,
  {
    id: 'FLAGS',
    slug: 'flags',
    imageKey: 'flags',
    title: 'أعلام',
    subtitle: 'خمن الدولة من العلم',
    icon: 'flag-outline',
    badge: 'عالم',
    accent: '#3B82F6',
    soft: 'rgba(59,130,246,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر صورة علم أو جزء من علم.',
      'الفريق يخمن اسم الدولة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'LANDMARKS',
    slug: 'landmarks',
    imageKey: 'landmarks',
    title: 'معالم مشهورة',
    subtitle: 'معالم ومدن حول العالم',
    icon: 'eiffel-tower',
    badge: 'عالم',
    accent: '#F97316',
    soft: 'rgba(249,115,22,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر صورة معلم مشهور أو سؤال عنه.',
      'الفريق يخمن اسم المعلم أو البلد.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'CURRENCIES',
    slug: 'currencies',
    imageKey: 'currencies',
    title: 'عملات',
    subtitle: 'عملات الدول',
    icon: 'cash-multiple',
    badge: 'عالم',
    accent: '#22C55E',
    soft: 'rgba(34,197,94,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن عملات الدول.',
      'الفريق يجاوب باسم العملة أو الدولة المطلوبة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'BORDERS_NEIGHBORS',
    slug: 'borders-neighbors',
    imageKey: 'borders-neighbors',
    title: 'حدود وجيران',
    subtitle: 'دول متجاورة وحدود',
    icon: 'map-marker-path',
    badge: 'خرائط',
    accent: '#14B8A6',
    soft: 'rgba(20,184,166,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن الدول المجاورة والحدود.',
      'الفريق يحدد الدولة أو الجار الصحيح.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'MOVIES',
    slug: 'movies',
    imageKey: 'movies',
    title: 'أفلام',
    subtitle: 'أفلام وشخصيات سينمائية',
    icon: 'movie-open-outline',
    badge: 'ترفيه',
    accent: '#A855F7',
    soft: 'rgba(168,85,247,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن أفلام مشهورة أو شخصياتها.',
      'الفريق يجاوب اسم الفيلم أو الشخصية المطلوبة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'CARTOON',
    slug: 'cartoon',
    imageKey: 'cartoon',
    title: 'كرتون',
    subtitle: 'شخصيات وبرامج كرتونية',
    icon: 'television-classic',
    badge: 'ترفيه',
    accent: '#06B6D4',
    soft: 'rgba(6,182,212,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن شخصيات كرتونية أو برامج معروفة.',
      'الفريق يجاوب اسم الشخصية أو العمل.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'ANIME',
    slug: 'anime',
    imageKey: 'anime',
    title: 'أنمي',
    subtitle: 'شخصيات وأعمال أنمي',
    icon: 'star-four-points-outline',
    badge: 'ترفيه',
    accent: '#EC4899',
    soft: 'rgba(236,72,153,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن الأنمي والشخصيات والأحداث المشهورة.',
      'الفريق يجاوب اسم الأنمي أو الشخصية.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'KIDS',
    slug: 'kids',
    imageKey: 'kids',
    title: 'أطفال',
    subtitle: 'أسئلة سهلة وخفيفة',
    icon: 'baby-face-outline',
    badge: 'خفيف',
    accent: '#F59E0B',
    soft: 'rgba(245,158,11,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة سهلة مناسبة للعائلة والأطفال.',
      'الفريق يجاوب إجابة مباشرة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
  id: 'STYLE_BEAUTY',
  slug: 'style-beauty',
  title: 'ستايل وجمال',
  subtitle: 'مكياج، موضة، عناية، ستايل',
  challengeType: 'STYLE_BEAUTY',
  gameType: 'STYLE_BEAUTY',
  imageKey: 'style-beauty',
  fixedPoints: null,
  pointsMode: 'BOARD',
  tier: 'FREE',
  sortOrder: 101,
  comingSoon: true,
},
{
  id: 'BRANDS',
  slug: 'brands',
  title: 'براندات',
  subtitle: 'شعارات، شركات، منتجات',
  challengeType: 'BRANDS',
  gameType: 'BRANDS',
  imageKey: 'brands',
  fixedPoints: null,
  pointsMode: 'BOARD',
  tier: 'FREE',
  sortOrder: 102,
  comingSoon: true,
},
{
  id: 'CARS',
  slug: 'cars',
  title: 'سيارات',
  subtitle: 'شركات، موديلات، معلومات سيارات',
  challengeType: 'CARS',
  gameType: 'CARS',
  imageKey: 'cars',
  fixedPoints: null,
  pointsMode: 'BOARD',
  tier: 'FREE',
  sortOrder: 103,
  comingSoon: true,
},
{
  id: 'TECHNOLOGY',
  slug: 'technology',
  title: 'تكنولوجيا',
  subtitle: 'تقنية، تطبيقات، أجهزة، ذكاء اصطناعي',
  challengeType: 'TECHNOLOGY',
  gameType: 'TECHNOLOGY',
  imageKey: 'technology',
  fixedPoints: null,
  pointsMode: 'BOARD',
  tier: 'FREE',
  sortOrder: 104,
  comingSoon: true,
},
{
  id: 'TRENDS',
  slug: 'trends',
  title: 'ترندات',
  subtitle: 'سوشال ميديا، مشاهير، أشياء رائجة',
  challengeType: 'TRENDS',
  gameType: 'TRENDS',
  imageKey: 'trends',
  fixedPoints: null,
  pointsMode: 'BOARD',
  tier: 'FREE',
  sortOrder: 105,
  comingSoon: true,
},
{
  id: 'STOCKS_TRADING',
  slug: 'stocks-trading',
  title: 'أسهم وتداول',
  subtitle: 'أسواق، مصطلحات، شركات، استثمار',
  challengeType: 'STOCKS_TRADING',
  gameType: 'STOCKS_TRADING',
  imageKey: 'stocks-trading',
  fixedPoints: null,
  pointsMode: 'BOARD',
  tier: 'FREE',
  sortOrder: 106,
  comingSoon: true,
},
  {
    id: 'ANIMALS',
    slug: 'animals',
    imageKey: 'animals',
    title: 'حيوانات',
    subtitle: 'عالم الحيوان',
    icon: 'paw',
    badge: 'عام',
    accent: '#84CC16',
    soft: 'rgba(132,204,22,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن الحيوانات وأماكن عيشها وصفاتها.',
      'الفريق يجاوب اسم الحيوان أو المعلومة المطلوبة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  },
  {
    id: 'GENERAL_SPORTS',
    slug: 'general-sports',
    imageKey: 'general-sports',
    title: 'رياضة عامة',
    subtitle: 'رياضات غير كرة القدم',
    icon: 'basketball',
    badge: 'رياضة',
    accent: '#EF4444',
    soft: 'rgba(239,68,68,0.15)',
    gameType: 'quiz',
    comingSoon: true,
    rules: [
      'تظهر أسئلة عن السلة والتنس والسباحة والأولمبياد ورياضات أخرى.',
      'الفريق يجاوب إجابة واضحة.',
      'الإجابة الصحيحة تحصل على نقاط السؤال.'
    ]
  }
];

function getHintCategoryMeta(categoryId) {
  return HINT_CATEGORY_OPTIONS.find((category) => category.id === categoryId) || HINT_CATEGORY_OPTIONS[0];
}

module.exports = {
  HINT_CATEGORY_OPTIONS,
  getHintCategoryMeta
};
