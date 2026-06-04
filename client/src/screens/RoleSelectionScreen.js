import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppButton from '../components/AppButton';
import BrandLogo3D from '../components/BrandLogo3D';
import LobbyBackdrop from '../components/LobbyBackdrop';
import { COLORS } from '../theme/colors';
import { shareInviteLink } from '../utils/inviteLink';

const ORANGE = '#F26A00';
const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';
const TOP_BAR_LOGO = require('../assets/branding/taraf-logo-navy.png');


function resolveImageUri(source) {
  try {
    const resolved = Image.resolveAssetSource?.(source);
    return resolved?.uri || null;
  } catch (error) {
    return null;
  }
}

function preloadImageSource(source) {
  const uri = resolveImageUri(source);

  if (!uri || !Image.prefetch) return Promise.resolve(false);

  return Image.prefetch(uri).catch(() => false);
}

function preloadImageBatch(sources = [], options = {}) {
  const immediate = Number(options.immediate || 10);
  const delay = Number(options.delay || 35);
  const uniqueSources = [];
  const seen = new Set();
  const timers = [];

  sources.filter(Boolean).forEach((source) => {
    const uri = resolveImageUri(source);
    if (!uri || seen.has(uri)) return;

    seen.add(uri);
    uniqueSources.push(source);
  });

  const run = () => {
    uniqueSources.slice(0, immediate).forEach(preloadImageSource);

    uniqueSources.slice(immediate).forEach((source, index) => {
      const timer = setTimeout(() => {
        preloadImageSource(source);
      }, delay * (index + 1));

      timers.push(timer);
    });
  };

  let frameOrTimer = null;

  if (typeof requestAnimationFrame === 'function') {
    frameOrTimer = requestAnimationFrame(run);
  } else {
    frameOrTimer = setTimeout(run, 0);
    timers.push(frameOrTimer);
  }

  return () => {
    if (typeof cancelAnimationFrame === 'function' && frameOrTimer !== null) {
      cancelAnimationFrame(frameOrTimer);
    }

    timers.forEach(clearTimeout);
  };
}



const TEAMS = {
  RED: 'RED',
  BLUE: 'BLUE'
};

const ROLES = {
  SPYMASTER: 'SPYMASTER',
  AGENT: 'AGENT'
};

const WORD_PACKS = [
  {
    id: 'random',
    title: 'عشوائي',
    subtitle: 'خلطة',
    icon: 'dice-multiple',
    emoji: '🎲',
    tone: 'gold'
  },
  {
    id: 'football_hard',
    title: 'كرة قدم',
    subtitle: 'قريباً',
    icon: 'soccer',
    emoji: '⚽',
    tone: 'green',
    comingSoon: true
  },
  {
    id: 'entertainment_hard',
    title: 'فن ومسلسلات',
    subtitle: 'قريباً',
    icon: 'movie-open-outline',
    emoji: '🎬',
    tone: 'purple',
    comingSoon: true
  },
  {
    id: 'english',
    title: 'English',
    subtitle: 'Words',
    icon: 'alphabet-latin',
    emoji: '🔤',
    tone: 'blue'
  }
];

const WORD_PACK_IMAGES = {
  random: require('../assets/word-packs/random.webp'),
  football_hard: require('../assets/word-packs/football-hard.webp'),
  entertainment_hard: require('../assets/word-packs/entertainment-hard.webp'),
  english: require('../assets/word-packs/english.webp')
};

const PREMIUM_PACKAGES = [
  {
    id: 'premium_1',
    credits: 1,
    title: 'لعبة Premium واحدة',
    priceLabel: '2 دينار',
    subtitle: 'مناسبة لتجربة سريعة'
  },
  {
    id: 'premium_3',
    credits: 3,
    title: '3 ألعاب Premium',
    priceLabel: '5 دنانير',
    subtitle: 'أوفر من شراء لعبة واحدة'
  },
  {
    id: 'premium_10',
    credits: 10,
    title: '10 ألعاب Premium',
    priceLabel: '15 دينار',
    subtitle: 'أفضل قيمة للجلسات الطويلة'
  }
];


function defaultTeamLabel(team) {
  if (team === TEAMS.RED) return 'الفريق الأول';
  if (team === TEAMS.BLUE) return 'الفريق الثاني';
  return 'بدون فريق';
}

function isSystemTeamName(team, name) {
  const clean = String(name || '').trim().replace(/\s+/g, ' ');

  if (!clean) return true;
  if (team === TEAMS.RED && ['الفريق الأحمر', 'الفريق الاحمر', 'الأحمر', 'الاحمر'].includes(clean)) return true;
  if (team === TEAMS.BLUE && ['الفريق الأزرق', 'الفريق الازرق', 'الأزرق', 'الازرق'].includes(clean)) return true;

  return false;
}

function cleanCustomTeamName(team, teamNames) {
  const value = String(teamNames?.[team] || '').trim().replace(/\s+/g, ' ');

  if (isSystemTeamName(team, value)) return '';

  return value;
}

function teamLabel(team, teamNames) {
  const customName = cleanCustomTeamName(team, teamNames);

  if (customName) return customName;

  return defaultTeamLabel(team);
}

function fullTeamLabel(team, teamNames) {
  const customName = cleanCustomTeamName(team, teamNames);

  if (customName) return customName;

  return defaultTeamLabel(team);
}

function roleLabel(role) {
  if (role === ROLES.SPYMASTER) return 'ليدر';
  if (role === ROLES.AGENT) return 'لاعب';
  return 'بدون دور';
}

function getAuthDisplayName(user) {
  return (
    user?.user_metadata?.displayName ||
    user?.user_metadata?.fullName ||
    user?.user_metadata?.name ||
    user?.email?.split('@')?.[0] ||
    ''
  );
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


function buildInviteContent(lobbyCode) {
  const cleanCode = String(lobbyCode || '').trim();
  const configuredUrl = String(process.env.EXPO_PUBLIC_APP_URL || '').replace(/\/$/, '');
  const webUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin.replace(/\/$/, '')
      : '';

  const baseUrl = configuredUrl || webUrl;
  const inviteUrl = baseUrl && cleanCode ? `${baseUrl}/?code=${encodeURIComponent(cleanCode)}` : '';

  const shareText = inviteUrl
    ? `انضم للعبة طرف الخيط\nكود الروم: ${cleanCode}\n${inviteUrl}`
    : `انضم للعبة طرف الخيط\nكود الروم: ${cleanCode || '------'}`;

  return {
    code: cleanCode || '------',
    link: inviteUrl,
    shareText
  };
}

function TopBarPopup({ type, lobbyCode, onClose, onShare, onContact }) {
  if (!type) return null;

  const invite = buildInviteContent(lobbyCode);
  const isShare = type === 'share';
  const isContact = type === 'contact';
  const isHowToPlay = type === 'howToPlay';

  const title = isShare
    ? 'مشاركة الدعوة'
    : isContact
      ? 'تواصل معنا'
      : 'طريقة لعب كود نيمز';

  const subtitle = isShare
    ? 'انسخ الكود أو شارك الرابط مع اللاعبين.'
    : isContact
      ? 'راسلنا بأي مشكلة أو اقتراح على الإيميل.'
      : 'شرح سريع بنفس نظام البوب أب الجديد.';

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
        <Pressable
          onPress={onClose}
          style={({ pressed }) => [styles.topPopupCloseX, pressed && styles.pressed]}
          hitSlop={10}
        >
          <MaterialCommunityIcons name="close" size={18} color={WHITE} />
        </Pressable>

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
            <Text
              selectable
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.72}
              style={styles.topPopupCode}
            >
              {invite.code}
            </Text>

            {!!invite.link && (
              <>
                <Text style={styles.topPopupValueLabel}>الرابط</Text>
                <Text
                  selectable
                  numberOfLines={2}
                  ellipsizeMode="middle"
                  style={styles.topPopupLink}
                >
                  {invite.link}
                </Text>
                <Text style={styles.topPopupHint}>
                  الرابط طويل، زر مشاركة / نسخ يعطيك الرابط كامل.
                </Text>
              </>
            )}

            {!invite.link && (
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
            {[
              'قسّموا اللاعبين إلى فريقين: فريق أول وفريق ثاني.',
              'كل فريق يحتاج ليدر ولاعب واحد على الأقل قبل البداية.',
              'الليدر يعطي تلميح مع رقم المحاولات.',
              'لاعبو الفريق يختارون البطاقات حسب التلميح.',
              'إذا اختار الفريق بطاقة محايدة، ينتهي دوره وينتقل الدور للفريق الثاني.',
              'إذا تم اختيار بطاقة القاتل، الفريق يخسر الجولة فوراً.'
            ].map((line, index) => (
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

function getPackToneStyle(tone, selected) {
  if (tone === 'green') {
    return selected ? styles.packGreenSelected : styles.packGreen;
  }

  if (tone === 'purple') {
    return selected ? styles.packPurpleSelected : styles.packPurple;
  }

  if (tone === 'blue') {
    return selected ? styles.packBlueSelected : styles.packBlue;
  }

  return selected ? styles.packGoldSelected : styles.packGold;
}

function TeamTexture({ team }) {
  const isRed = team === TEAMS.RED;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.textureGlow, isRed ? styles.redTextureGlow : styles.blueTextureGlow]} />
      <View style={[styles.textureBandOne, isRed ? styles.redTextureBand : styles.blueTextureBand]} />
      <View style={[styles.textureBandTwo, isRed ? styles.redTextureBandSoft : styles.blueTextureBandSoft]} />
      <View style={[styles.textureCircle, isRed ? styles.redTextureCircle : styles.blueTextureCircle]} />
      <View style={styles.textureTopLight} />
    </View>
  );
}

function PackButton({ pack, selected, disabled, onPress, tall = false }) {
  const imageSource = WORD_PACK_IMAGES[pack.id];
  const isComingSoon = !!pack?.comingSoon;
  const isDisabled = disabled || isComingSoon;

  return (
    <Pressable
      disabled={isDisabled}
      onPress={isComingSoon ? undefined : onPress}
      style={({ pressed }) => [
        styles.packCard,
        tall && styles.packCardWebPhonePortrait,
        selected && !isComingSoon && styles.packCardSelected,
        isDisabled && styles.disabledPack,
        pressed && !isDisabled && styles.pressed
      ]}
    >
      <Image
        source={imageSource}
        style={[styles.packCardImage, tall && styles.packCardImageWebPhonePortrait]}
        resizeMode="cover"
        fadeDuration={0}
      />

      {isComingSoon && (
        <>
          <View pointerEvents="none" style={styles.packComingSoonShade} />
          <View pointerEvents="none" style={styles.packComingSoonBadge}>
            <Text style={styles.packComingSoonText}>قريباً</Text>
          </View>
        </>
      )}

      {selected && !isComingSoon && (
        <View style={styles.packSelectedMark}>
          <MaterialCommunityIcons
            name="check-bold"
            size={10}
            color={NAVY}
          />
        </View>
      )}
    </Pressable>
  );
}

function TierChoiceButton({ title, subtitle, icon, selected, disabled, onPress }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tierChoiceButton,
        selected && styles.tierChoiceButtonSelected,
        disabled && styles.disabledPack,
        pressed && !disabled && styles.pressed
      ]}
    >
      <View style={[styles.tierChoiceIcon, selected && styles.tierChoiceIconSelected]}>
        <MaterialCommunityIcons
          name={icon}
          size={18}
          color={selected ? NAVY : ORANGE_LIGHT}
        />
      </View>

      <View style={styles.tierChoiceTextBlock}>
        <Text style={[styles.tierChoiceTitle, selected && styles.tierChoiceTitleSelected]}>
          {title}
        </Text>
        <Text style={styles.tierChoiceSubtitle}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

function AuthModal({ visible, onClose, onSignIn, onSignUp, onGoogleSignIn, onResetPassword, isAuthConfigured, afterSuccess }) {
  const [mode, setMode] = useState('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      setAuthError('');
      setAuthNotice('');
      setPassword('');
      setLoading(false);
      return;
    }

    setMode('signin');
  }, [visible]);

  const submit = async () => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '').trim();
    const cleanName = String(displayName || '').trim();

    if (!isAuthConfigured) {
      setAuthError('إعدادات تسجيل الدخول غير مفعلة حالياً.');
      return;
    }

    if (!cleanEmail || !cleanPassword) {
      setAuthError('اكتب الإيميل وكلمة السر.');
      return;
    }

    if (cleanPassword.length < 6) {
      setAuthError('كلمة السر لازم تكون 6 أحرف على الأقل.');
      return;
    }

    if (mode === 'signup' && cleanName.length < 2) {
      setAuthError('اكتب اسمك.');
      return;
    }

    setLoading(true);
    setAuthError('');
    setAuthNotice('');

    try {
      if (mode === 'signup') {
        await onSignUp?.({
          displayName: cleanName,
          email: cleanEmail,
          password: cleanPassword
        });
      } else {
        await onSignIn?.({
          email: cleanEmail,
          password: cleanPassword
        });
      }

      await afterSuccess?.();
      onClose?.();
    } catch (error) {
      setAuthError(error?.message || 'تعذر تسجيل الدخول.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!isAuthConfigured || !onResetPassword) {
      setAuthError('استرجاع كلمة السر غير مفعّل حالياً.');
      setAuthNotice('');
      return;
    }

    if (!cleanEmail) {
      setAuthError('اكتب الإيميل أولاً ثم اضغط نسيت كلمة السر.');
      setAuthNotice('');
      return;
    }

    setLoading(true);
    setAuthError('');
    setAuthNotice('');

    try {
      await onResetPassword?.({ email: cleanEmail });
      setAuthNotice('إذا كان الإيميل مسجل، أرسلنا لك رابط إعادة تعيين كلمة السر.');
    } catch (error) {
      setAuthError(error?.message || 'تعذر إرسال رابط إعادة تعيين كلمة السر.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isAuthConfigured || !onGoogleSignIn) {
      setAuthError('تسجيل الدخول باستخدام Google غير مفعّل حالياً.');
      setAuthNotice('');
      return;
    }

    setLoading(true);
    setAuthError('');
    setAuthNotice('');

    try {
      await onGoogleSignIn?.();
    } catch (error) {
      setAuthError(error?.message || 'تعذر تسجيل الدخول باستخدام Google.');
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <View style={styles.authModalLayer} pointerEvents="auto">
      <Pressable style={styles.authModalBackdrop} onPress={onClose} />

      <View style={styles.authModalCard}>
        <Text style={styles.authModalTitle}>
          {mode === 'signup' ? 'إنشاء حساب Premium' : 'تسجيل الدخول'}
        </Text>

        <Text style={styles.authModalSubtitle}>
          سجّل دخولك حتى تستخدم Premium من نفس الرصيد في كود نيمز و راس براس.
        </Text>

        <Text style={styles.authModalHint}>
          استخدم بريدًا حقيقيًا تستطيع فتحه، لأنه ضروري لاسترجاع كلمة السر ورصيد Premium.
        </Text>

        <Pressable
          onPress={handleGoogleSignIn}
          disabled={loading || !isAuthConfigured || !onGoogleSignIn}
          style={({ pressed }) => [
            styles.authModalPrimaryButton,
            (loading || !isAuthConfigured || !onGoogleSignIn) && styles.disabled,
            pressed && !loading && styles.pressed
          ]}
        >
          <Text style={styles.authModalPrimaryText}>
            {loading ? 'جاري فتح Google...' : 'الدخول باستخدام Google'}
          </Text>
        </Pressable>

        {mode === 'signup' && (
          <>
            <Text style={styles.authModalLabel}>اسمك</Text>
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="مثال: كريم"
              placeholderTextColor="rgba(255,255,255,0.42)"
              style={styles.authModalInput}
              textAlign="right"
              maxLength={24}
            />
          </>
        )}

        <Text style={styles.authModalLabel}>الإيميل</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="name@email.com"
          placeholderTextColor="rgba(255,255,255,0.42)"
          style={styles.authModalInput}
          textAlign="right"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.authModalLabel}>كلمة السر</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="6 أحرف على الأقل"
          placeholderTextColor="rgba(255,255,255,0.42)"
          style={styles.authModalInput}
          textAlign="right"
          autoCapitalize="none"
          secureTextEntry
        />

        {!!authNotice && <Text style={styles.authModalNotice}>{authNotice}</Text>}
        {!!authError && <Text style={styles.authModalError}>{authError}</Text>}

        <Pressable
          onPress={submit}
          disabled={loading}
          style={({ pressed }) => [
            styles.authModalPrimaryButton,
            loading && styles.disabled,
            pressed && !loading && styles.pressed
          ]}
        >
          <Text style={styles.authModalPrimaryText}>
            {loading ? 'جاري المعالجة...' : mode === 'signup' ? 'إنشاء حساب' : 'دخول'}
          </Text>
        </Pressable>

        {mode === 'signin' && (
          <Pressable
            onPress={handleForgotPassword}
            disabled={loading}
            style={({ pressed }) => [styles.authModalSwitchButton, pressed && !loading && styles.pressed]}
          >
            <Text style={styles.authModalSwitchText}>
              نسيت كلمة السر؟
            </Text>
          </Pressable>
        )}

        <Pressable
          onPress={() => {
            setAuthError('');
            setAuthNotice('');
            setMode(mode === 'signup' ? 'signin' : 'signup');
          }}
          disabled={loading}
          style={({ pressed }) => [styles.authModalSwitchButton, pressed && !loading && styles.pressed]}
        >
          <Text style={styles.authModalSwitchText}>
            {mode === 'signup' ? 'عندي حساب بالفعل' : 'إنشاء حساب جديد'}
          </Text>
        </Pressable>

        <Pressable
          onPress={onClose}
          disabled={loading}
          style={({ pressed }) => [styles.authModalCloseButton, pressed && !loading && styles.pressed]}
        >
          <Text style={styles.authModalCloseText}>إغلاق</Text>
        </Pressable>
      </View>
    </View>
  );
}


function PremiumStoreModal({
  visible,
  onClose,
  authUser,
  premiumWallet,
  walletLoading,
  onRefreshPremiumWallet,
  onPurchasePackage,
  onRequireLogin,
  afterPurchase
}) {
  const credits = Number(premiumWallet?.premiumGameCredits || 0);
  const [purchasingPackageId, setPurchasingPackageId] = useState(null);
  const [discountCode, setDiscountCode] = useState('');

  const choosePackage = async (pack) => {
    if (!authUser) {
      onClose?.();
      onRequireLogin?.();
      return;
    }

    if (!onPurchasePackage) {
      Alert.alert(
        'شحن Premium',
        `اخترت: ${pack.title}\nالسعر المتوقع: ${pack.priceLabel}\n\nالدفع الحقيقي غير مربوط حالياً. حالياً اشحن نفس الحساب من لوحة الأدمن.\nبعد ربط الدفع لاحقاً، هذه الباقة ستضيف ${pack.credits} ألعاب Premium تلقائياً.`
      );
      return;
    }

    const cleanDiscountCode = String(discountCode || '').trim().toUpperCase();

    setPurchasingPackageId(pack.id);

    try {
      await onPurchasePackage(pack.id, cleanDiscountCode ? { discountCode: cleanDiscountCode } : undefined);

      Alert.alert(
        'تابع الدفع',
        'فتحنا لك صفحة الدفع الآمن. بعد إتمام الدفع، ارجع للموقع وسيظهر رصيد Premium في حسابك. إذا لم يظهر فورًا اضغط تحديث الرصيد.'
      );

      onClose?.();
    } catch (error) {
      Alert.alert('تعذر الشحن', error?.message || 'حدث خطأ أثناء شحن Premium.');
    } finally {
      setPurchasingPackageId(null);
    }
  };

  if (!visible) return null;

  return (
    <View style={styles.premiumStoreLayer} pointerEvents="auto">
      <Pressable style={styles.premiumStoreBackdrop} onPress={onClose} />

      <View style={styles.premiumStoreCard}>
        <ScrollView
          style={styles.premiumStoreScroll}
          contentContainerStyle={styles.premiumStoreScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.premiumStoreIcon}>
            <MaterialCommunityIcons name="crown-outline" size={26} color={NAVY} />
          </View>

          <Text style={styles.premiumStoreTitle}>شحن ألعاب Premium</Text>
          <Text style={styles.premiumStoreSubtitle}>
            اشحن رصيدك من نفس المكان. كل لعبة Premium تخصم رصيد واحد عند البداية.
          </Text>

          <View style={styles.currentCreditsPill}>
            <MaterialCommunityIcons name="ticket-confirmation-outline" size={16} color={ORANGE_LIGHT} />
            <Text style={styles.currentCreditsText}>
              رصيدك الحالي: {walletLoading ? '...' : credits} ألعاب Premium
            </Text>
          </View>

          <View style={styles.premiumDiscountBlock}>
            <Text style={styles.premiumDiscountLabel}>كود الخصم - اختياري</Text>
            <TextInput
              value={discountCode}
              onChangeText={(text) => setDiscountCode(String(text || '').toUpperCase().replace(/\s+/g, ''))}
              placeholder="مثال: LAUNCH20"
              placeholderTextColor="rgba(255,255,255,0.42)"
              style={styles.premiumDiscountInput}
              textAlign="right"
              autoCapitalize="characters"
              maxLength={32}
            />
            <Text style={styles.premiumDiscountHint}>
              إذا كان الكود صحيحًا، سيُطبّق الخصم تلقائيًا في صفحة الدفع.
            </Text>
          </View>

          <View style={styles.premiumPackagesList}>
            {PREMIUM_PACKAGES.map((pack) => (
              <Pressable
                key={pack.id}
                disabled={!!purchasingPackageId}
                onPress={() => choosePackage(pack)}
                style={({ pressed }) => [
                  styles.premiumPackageCard,
                  !!purchasingPackageId && styles.disabled,
                  pressed && !purchasingPackageId && styles.pressed
                ]}
              >
                <View style={styles.packagePriceBadge}>
                  <Text style={styles.packagePriceText}>
                    {purchasingPackageId === pack.id ? 'جاري...' : pack.priceLabel}
                  </Text>
                </View>

                <View style={styles.packageTextBlock}>
                  <Text style={styles.packageTitle}>{pack.title}</Text>
                  <Text style={styles.packageSubtitle}>{pack.subtitle}</Text>
                </View>

                <MaterialCommunityIcons name="chevron-left" size={22} color="rgba(255,255,255,0.72)" />
              </Pressable>
            ))}
          </View>

          <Text style={styles.premiumStoreNote}>
            الدفع الحقيقي غير مربوط حالياً. حالياً اشحن الرصيد من لوحة الأدمن، ولا يوجد شحن تجريبي مجاني.
          </Text>

          <View style={styles.premiumStoreActions}>
            <Pressable
              onPress={onRefreshPremiumWallet}
              style={({ pressed }) => [styles.premiumStoreGhostButton, pressed && styles.pressed]}
            >
              <Text style={styles.premiumStoreGhostText}>تحديث الرصيد</Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.premiumStoreCloseButton, pressed && styles.pressed]}
            >
              <Text style={styles.premiumStoreCloseText}>إغلاق</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

function AccountMiniCard({ authUser, premiumCredits, walletLoading, onRefreshPremiumWallet }) {
  const displayName = getAuthDisplayName(authUser);

  return (
    <View style={styles.accountMiniCard}>
      <View style={styles.accountAvatar}>
        <MaterialCommunityIcons
          name={authUser ? 'account-check-outline' : 'account-outline'}
          size={20}
          color={authUser ? NAVY : ORANGE_LIGHT}
        />
      </View>

      <View style={styles.accountMiniTextBlock}>
        <Text style={styles.accountMiniTitle}>
          {authUser ? `الحساب: ${displayName || 'مستخدم'}` : 'غير مسجل دخول'}
        </Text>
        <Text style={styles.accountMiniSubtitle}>
          {authUser
            ? walletLoading
              ? 'جاري تحديث رصيد Premium...'
              : `رصيد Premium: ${Number(premiumCredits || 0)}`
            : 'سجل دخول حتى تستخدم Premium.'}
        </Text>
      </View>

      {authUser && (
        <Pressable
          onPress={onRefreshPremiumWallet}
          disabled={walletLoading}
          style={({ pressed }) => [styles.accountRefreshButton, pressed && styles.pressed]}
        >
          <Text style={styles.accountRefreshText}>{walletLoading ? '...' : 'تحديث'}</Text>
        </Pressable>
      )}
    </View>
  );
}


function RoleButton({ team, title, icon, selected, disabled, onPress }) {
  const isRed = team === TEAMS.RED;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.roleButton,
        isRed ? styles.redRoleButton : styles.blueRoleButton,
        selected && (isRed ? styles.redRoleButtonSelected : styles.blueRoleButtonSelected),
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={20}
        color="#FFFFFF"
      />

      <Text style={styles.roleButtonText}>
        {title}
      </Text>
    </Pressable>
  );
}

function PlayerRow({ player, teamNames }) {
  return (
    <View style={styles.playerRow}>
      <View style={styles.playerAvatar}>
        <Text style={styles.playerAvatarText}>
          {String(player.nickname || '?').slice(0, 1)}
        </Text>
      </View>

      <View style={styles.playerInfo}>
        <Text numberOfLines={1} style={styles.playerName}>
          {player.nickname}
        </Text>

        <Text numberOfLines={1} style={styles.playerRole}>
          {roleLabel(player.role)} · {teamLabel(player.team, teamNames)}
        </Text>
      </View>
    </View>
  );
}

function TeamNameEditor({ team, value, canEdit, onRenameTeam }) {
  const [draft, setDraft] = useState(value || '');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setDraft(value || '');
    }
  }, [team, value, isEditing]);

  useEffect(() => {
    if (!canEdit || !isEditing || typeof onRenameTeam !== 'function') return undefined;

    const cleanDraft = String(draft || '').trim().replace(/\s+/g, ' ');
    const cleanValue = String(value || '').trim().replace(/\s+/g, ' ');

    // لا نرسل قيمة فاضية للسيرفر أثناء المسح، حتى لا يرجع الاسم الافتراضي فوق كتابة اللاعب.
    if (cleanDraft.length < 2 || cleanDraft === cleanValue) return undefined;

    const timeout = setTimeout(() => {
      onRenameTeam(team, cleanDraft);
    }, 450);

    return () => clearTimeout(timeout);
  }, [canEdit, draft, isEditing, onRenameTeam, team, value]);

  const finishEditing = () => {
    const cleanDraft = String(draft || '').trim().replace(/\s+/g, ' ');
    const cleanValue = String(value || '').trim().replace(/\s+/g, ' ');

    setIsEditing(false);

    if (cleanDraft.length >= 2 && cleanDraft !== cleanValue && typeof onRenameTeam === 'function') {
      onRenameTeam(team, cleanDraft);
      return;
    }

    if (cleanDraft.length < 2) {
      setDraft(value || '');
    }
  };

  if (!canEdit) return null;

  return (
    <View style={styles.teamNameEditor}>
      <Text style={styles.teamNameHint}>اسم الفريق</Text>
      <TextInput
        value={draft}
        onFocus={() => setIsEditing(true)}
        onBlur={finishEditing}
        onChangeText={setDraft}
        placeholder="اكتبوا اسم الفريق"
        placeholderTextColor="rgba(255,255,255,0.48)"
        maxLength={18}
        style={styles.teamNameInput}
        textAlign="right"
        autoCorrect={false}
        autoCapitalize="none"
        selectTextOnFocus
      />
    </View>
  );
}

function RequirementItem({ done, text }) {
  return (
    <View style={styles.requirementItem}>
      <View style={[styles.requirementIcon, done ? styles.requirementDone : styles.requirementMissing]}>
        <MaterialCommunityIcons
          name={done ? 'check' : 'minus'}
          size={14}
          color={done ? '#031428' : 'rgba(255,255,255,0.72)'}
        />
      </View>

      <Text numberOfLines={2} style={[styles.requirementText, done && styles.requirementTextDone]}>
        {text}
      </Text>
    </View>
  );
}

function TeamBox({
  team,
  players,
  teamNames,
  currentPlayer,
  spymasterTaken,
  isDisplayMode = false,
  onChooseRole,
  onRenameTeam
}) {
  const isRed = team === TEAMS.RED;
  const isCurrentTeam = currentPlayer?.team === team;

  const selectedLeader =
    currentPlayer?.team === team && currentPlayer?.role === ROLES.SPYMASTER;

  const selectedAgent =
    currentPlayer?.team === team && currentPlayer?.role === ROLES.AGENT;

  const teamNameValue = cleanCustomTeamName(team, teamNames);
  const displayTeamName = fullTeamLabel(team, teamNames);
  const canEditTeamName = !isDisplayMode && selectedLeader;

  return (
    <View style={[styles.teamBox, isRed ? styles.redTeamBox : styles.blueTeamBox]}>
      <View style={styles.teamContent}>
        <View style={styles.teamHeader}>
          <View style={[styles.teamIcon, isRed ? styles.redIcon : styles.blueIcon]}>
            <MaterialCommunityIcons
              name={isRed ? 'flag-variant' : 'shield-outline'}
              size={24}
              color="#FFFFFF"
            />
          </View>

          <View style={styles.teamTitleBlock}>
            <Text numberOfLines={1} style={styles.teamTitle}>{displayTeamName}</Text>
            <Text style={styles.teamSub}>{defaultTeamLabel(team)} · {players.length} لاعب</Text>
          </View>
        </View>

        <View style={styles.roleButtonsGrid}>
          <RoleButton
            team={team}
            title="ليدر"
            icon="crown-outline"
            selected={selectedLeader}
            disabled={isDisplayMode || (spymasterTaken && !selectedLeader)}
            onPress={() => onChooseRole(ROLES.SPYMASTER, team)}
          />

          <RoleButton
            team={team}
            title="لاعب"
            icon="gesture-tap-button"
            selected={selectedAgent}
            disabled={isDisplayMode}
            onPress={() => onChooseRole(ROLES.AGENT, team)}
          />
        </View>

        <TeamNameEditor
          team={team}
          value={teamNameValue}
          canEdit={canEditTeamName}
          onRenameTeam={onRenameTeam}
        />

        {spymasterTaken && !selectedLeader && (
          <Text style={styles.teamWarning}>الليدر محجوز</Text>
        )}

        <View style={styles.playersList}>
          {players.length ? (
            players.map((player) => (
              <PlayerRow key={player.clientId} player={player} teamNames={teamNames} />
            ))
          ) : (
            <Text style={styles.emptyTeamText}>لا يوجد لاعبين بعد</Text>
          )}
        </View>

        {isCurrentTeam && (
          <View style={styles.myTeamBadge}>
            <MaterialCommunityIcons name="check" size={14} color="#031428" />
            <Text style={styles.myTeamText}>اختيارك الحالي</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export default function RoleSelectionScreen({
  game,
  currentPlayer,
  isDisplayMode = false,
  authUser = null,
  premiumWallet = null,
  walletLoading = false,
  isAuthConfigured = false,
  onAuthSignIn,
  onAuthSignUp,
  onAuthGoogleSignIn,
  onAuthResetPassword,
  onPremiumPurchasePackage,
  onRefreshPremiumWallet,
  onChooseRole,
  onRenameTeam,
  onSelectWordPack,
  onStartGame,
  onLeave
}) {
  const { width, height } = useWindowDimensions();
  const isWebPhonePortrait = Platform.OS === 'web' && width <= 560 && height >= width;

  const isHost = !isDisplayMode && currentPlayer?.clientId === game.hostClientId;
  const selectedWordPack = game.wordPack || 'random';
  const teamNames = game.teamNames || {};
  const [contentTier, setContentTier] = useState(game.contentTier || 'FREE');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPremiumStore, setShowPremiumStore] = useState(false);
  const [topPopup, setTopPopup] = useState(() => (isDisplayMode ? null : 'howToPlay'));

  useEffect(() => {
    if (game.contentTier) {
      setContentTier(game.contentTier);
    }
  }, [game.contentTier]);

  const premiumCredits = Number(premiumWallet?.premiumGameCredits || 0);
  const accountName = getAuthDisplayName(authUser);
  const wantsPremium = contentTier === 'PREMIUM';
  const premiumUnavailableReason = !isAuthConfigured
    ? 'إعدادات Supabase غير مفعلة في الواجهة.'
    : !authUser
      ? 'سجل دخول أولاً لاستخدام Premium.'
      : walletLoading
        ? 'جاري تحميل رصيد Premium.'
        : premiumCredits <= 0
          ? 'رصيدك صفر ألعاب Premium. اشحن رصيدك أولاً.'
          : '';

  useEffect(() => {
    return preloadImageBatch([TOP_BAR_LOGO, ...Object.values(WORD_PACK_IMAGES)], {
      immediate: 8,
      delay: 30
    });
  }, []);

  const redPlayers = game.players.filter((player) => player.team === TEAMS.RED);
  const bluePlayers = game.players.filter((player) => player.team === TEAMS.BLUE);
  const waitingPlayers = game.players.filter((player) => !player.team || !player.role);

  const redSpymasterTaken = game.players.some(
    (player) =>
      player.team === TEAMS.RED &&
      player.role === ROLES.SPYMASTER &&
      player.clientId !== currentPlayer?.clientId
  );

  const blueSpymasterTaken = game.players.some(
    (player) =>
      player.team === TEAMS.BLUE &&
      player.role === ROLES.SPYMASTER &&
      player.clientId !== currentPlayer?.clientId
  );

  const readyCount = game.players.filter((player) => player.team && player.role).length;

  const requirements = useMemo(() => {
    const hasRedLeader = game.players.some(
      (player) => player.team === TEAMS.RED && player.role === ROLES.SPYMASTER
    );

    const hasRedAgent = game.players.some(
      (player) => player.team === TEAMS.RED && player.role === ROLES.AGENT
    );

    const hasBlueLeader = game.players.some(
      (player) => player.team === TEAMS.BLUE && player.role === ROLES.SPYMASTER
    );

    const hasBlueAgent = game.players.some(
      (player) => player.team === TEAMS.BLUE && player.role === ROLES.AGENT
    );

    return {
      enoughPlayers: game.players.length >= 4,
      hasRedLeader,
      hasRedAgent,
      hasBlueLeader,
      hasBlueAgent,
      hasRedName: cleanCustomTeamName(TEAMS.RED, teamNames).length > 0,
      hasBlueName: cleanCustomTeamName(TEAMS.BLUE, teamNames).length > 0
    };
  }, [game.players, teamNames]);

  const canStartBase =
    isHost &&
    requirements.enoughPlayers &&
    requirements.hasRedLeader &&
    requirements.hasRedAgent &&
    requirements.hasBlueLeader &&
    requirements.hasBlueAgent &&
    requirements.hasRedName &&
    requirements.hasBlueName;

  const canStart = canStartBase && (!wantsPremium || !premiumUnavailableReason);

  const shareLobbyLink = async () => {
    try {
      const result = await shareInviteLink(game?.lobbyCode);

      if (result?.type === 'manual' && typeof window !== 'undefined') {
        window.prompt('انسخ رابط الدعوة:', result.link);
      }

      if (result?.type === 'invalid' && typeof window !== 'undefined') {
        window.alert('كود الغرفة غير صالح');
      }
    } catch (error) {
      if (typeof window !== 'undefined') {
        window.alert('تعذر مشاركة الرابط');
      }
    }
  };

  const contactSupport = () => {
    Linking.openURL('mailto:tarafalkhayt@gmail.com?subject=تواصل من لعبة طرف الخيط').catch(() => {});
  };

  return (
    <View style={styles.screen}>
      <LobbyBackdrop />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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
              name="cards-outline"
              size={16}
              color={NAVY}
            />
            <Text style={styles.modePillText}>
              {isDisplayMode ? 'كلمة · شاشة عرض' : 'اختيار الأدوار'}
            </Text>
          </View>

          <View style={styles.readyInlineBadge}>
            <Text style={styles.readyNumber}>
              {readyCount}/{game.players.length}
            </Text>
            <Text style={styles.readyLabel}>جاهزين</Text>
          </View>
        </View>

        {isDisplayMode && (
          <View style={styles.displayNoticeBox}>
            <Text style={styles.displayNoticeText}>
              شاشة عرض فقط · التحكم من أجهزة اللاعبين
            </Text>
          </View>
        )}

        <AccountMiniCard
          authUser={authUser}
          premiumCredits={premiumCredits}
          walletLoading={walletLoading}
          onRefreshPremiumWallet={onRefreshPremiumWallet}
        />

        <View style={styles.packSection}>
          <View style={styles.packHeader}>
            <Text style={styles.packHeaderTitle}>باقة الكلمات</Text>
            <Text style={styles.packHeaderSub}>
              {isHost ? 'صاحب الغرفة يختار' : 'اختيار صاحب الغرفة'}
            </Text>
          </View>

          <View style={styles.packGrid}>
            {WORD_PACKS.map((pack) => (
              <PackButton
                key={pack.id}
                pack={pack}
                selected={selectedWordPack === pack.id}
                disabled={!isHost || !!pack.comingSoon}
                onPress={() => {
                  if (pack.comingSoon) return;
                  onSelectWordPack(pack.id);
                }}
                tall={isWebPhonePortrait}
              />
            ))}
          </View>
        </View>

        <View style={styles.tierSection}>
          <View style={styles.packHeader}>
            <Text style={styles.packHeaderTitle}>نوع اللعبة</Text>
            <Text style={styles.packHeaderSub}>
              {isHost ? 'صاحب الغرفة يختار' : 'اختيار صاحب الغرفة'}
            </Text>
          </View>

          <View style={styles.tierChoicesRow}>
            <TierChoiceButton
              title="Free"
              subtitle="بدون خصم"
              icon="lock-open-outline"
              selected={contentTier === 'FREE'}
              disabled={!isHost}
              onPress={() => setContentTier('FREE')}
            />

            <TierChoiceButton
              title="Premium"
              subtitle="تخصم 1 لعبة"
              icon="crown-outline"
              selected={contentTier === 'PREMIUM'}
              disabled={!isHost}
              onPress={() => {
                if (!isAuthConfigured) {
                  Alert.alert('Premium', 'إعدادات تسجيل الدخول غير مفعلة حالياً.');
                  return;
                }

                if (!authUser) {
                  setShowAuthModal(true);
                  return;
                }

                if (walletLoading) {
                  Alert.alert('Premium', 'استنى شوي، جاري تحميل رصيد Premium.');
                  return;
                }

                if (premiumCredits <= 0) {
                  setContentTier('PREMIUM');
                  setShowPremiumStore(true);
                  return;
                }

                setContentTier('PREMIUM');
              }}
            />
          </View>

          <View style={styles.tierStatusBox}>
            <MaterialCommunityIcons
              name={authUser ? 'account-check-outline' : 'account-alert-outline'}
              size={16}
              color={contentTier === 'PREMIUM' ? ORANGE_LIGHT : 'rgba(255,255,255,0.75)'}
            />
            <Text style={styles.tierStatusText}>
              {contentTier === 'PREMIUM'
                ? authUser
                  ? `الحساب: ${accountName || 'مستخدم'} · الرصيد: ${walletLoading ? '...' : premiumCredits} Premium`
                  : 'Premium يحتاج تسجيل دخول صاحب الغرفة'
                : 'Free لا يخصم من رصيد Premium'}
            </Text>

            {isHost && authUser && (
              <Pressable
                onPress={() => {
                  if (premiumCredits <= 0) {
                    setShowPremiumStore(true);
                    return;
                  }

                  onRefreshPremiumWallet?.();
                }}
                disabled={walletLoading}
                style={({ pressed }) => [styles.tierRefreshButton, pressed && styles.pressed]}
              >
                <Text style={styles.tierRefreshText}>
                  {walletLoading ? '...' : premiumCredits <= 0 ? 'اشحن زيادة' : 'تحديث الرصيد'}
                </Text>
              </Pressable>
            )}
          </View>

          {contentTier === 'PREMIUM' && isHost && (
            <Pressable
              onPress={() => (authUser ? setShowPremiumStore(true) : setShowAuthModal(true))}
              style={({ pressed }) => [styles.premiumRechargeButton, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="crown-outline" size={18} color={NAVY} />
              <Text style={styles.premiumRechargeButtonText}>
                {premiumCredits > 0 ? 'شحن رصيد إضافي' : 'شحن رصيد Premium'}
              </Text>
            </Pressable>
          )}


          {isHost && wantsPremium && !!premiumUnavailableReason && (
            <Text style={styles.tierWarningText}>{premiumUnavailableReason}</Text>
          )}
        </View>

        <View style={styles.teamsRow}>
          <TeamBox
            team={TEAMS.RED}
            players={redPlayers}
            teamNames={teamNames}
            currentPlayer={currentPlayer}
            spymasterTaken={redSpymasterTaken}
            isDisplayMode={isDisplayMode}
            onChooseRole={onChooseRole}
            onRenameTeam={onRenameTeam}
          />

          <TeamBox
            team={TEAMS.BLUE}
            players={bluePlayers}
            teamNames={teamNames}
            currentPlayer={currentPlayer}
            spymasterTaken={blueSpymasterTaken}
            isDisplayMode={isDisplayMode}
            onChooseRole={onChooseRole}
            onRenameTeam={onRenameTeam}
          />
        </View>

        <View style={styles.infoCardsRow}>
          <View style={styles.requirementsBox}>
            <Text style={styles.boxTitle}>المطلوب قبل البداية</Text>

            <View style={styles.requirementsGrid}>
              <RequirementItem done={requirements.enoughPlayers} text="4 لاعبين على الأقل" />
              <RequirementItem done={requirements.hasRedName} text="تسمية الفريق الأول" />
              <RequirementItem done={requirements.hasBlueName} text="تسمية الفريق الثاني" />
              <RequirementItem done={requirements.hasRedLeader} text={`ليدر ${teamLabel(TEAMS.RED, teamNames)}`} />
              <RequirementItem done={requirements.hasRedAgent} text={`لاعب ${teamLabel(TEAMS.RED, teamNames)}`} />
              <RequirementItem done={requirements.hasBlueLeader} text={`ليدر ${teamLabel(TEAMS.BLUE, teamNames)}`} />
              <RequirementItem done={requirements.hasBlueAgent} text={`لاعب ${teamLabel(TEAMS.BLUE, teamNames)}`} />
            </View>
          </View>

          <View style={styles.allPlayersBox}>
            <Text style={styles.boxTitle}>مين باللعبة؟</Text>

            <View style={styles.allPlayersList}>
              {game.players.map((player) => (
                <View key={player.clientId} style={styles.allPlayerChip}>
                  <Text numberOfLines={1} style={styles.allPlayerName}>
                    {player.nickname}
                  </Text>

                  <Text numberOfLines={1} style={styles.allPlayerMeta}>
                    {roleLabel(player.role)} · {teamLabel(player.team, teamNames)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {!!waitingPlayers.length && (
          <View style={styles.waitingBox}>
            <Text style={styles.waitingTitle}>بانتظار اختيار الدور</Text>
            <Text style={styles.waitingNames}>
              {waitingPlayers.map((player) => player.nickname).join('، ')}
            </Text>
          </View>
        )}

        <View style={styles.inlineActions}>
          <View style={styles.bottomRow}>
            {!isDisplayMode && (
              <View style={styles.bottomItem}>
                <AppButton
                  title={
                    isHost
                      ? wantsPremium
                        ? 'ابدأ Premium'
                        : 'ابدأ اللعبة'
                      : 'بانتظار صاحب الغرفة'
                  }
                  variant="navy"
                  disabled={!canStart}
                  onPress={() => {
                    if (wantsPremium && premiumUnavailableReason) {
                      Alert.alert('Premium', premiumUnavailableReason);
                      return;
                    }

                    onStartGame?.({ contentTier });
                  }}
                />
              </View>
            )}

            <View style={styles.bottomItem}>
              <AppButton
                title="الخروج"
                variant="ghost"
                onPress={onLeave}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      <TopBarPopup
        type={topPopup}
        lobbyCode={game?.lobbyCode}
        onShare={shareLobbyLink}
        onContact={contactSupport}
        onClose={() => setTopPopup(null)}
      />

      <PremiumStoreModal
        visible={showPremiumStore}
        onClose={() => setShowPremiumStore(false)}
        authUser={authUser}
        premiumWallet={premiumWallet}
        walletLoading={walletLoading}
        onRefreshPremiumWallet={onRefreshPremiumWallet}
        onPurchasePackage={onPremiumPurchasePackage}
        onRequireLogin={() => setShowAuthModal(true)}
        afterPurchase={(result) => {
          const nextCredits = Number(result?.wallet?.premiumGameCredits || 0);
          if (nextCredits > 0) {
            setContentTier('PREMIUM');
          }
        }}
      />

      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSignIn={onAuthSignIn}
        onSignUp={onAuthSignUp}
        onGoogleSignIn={onAuthGoogleSignIn}
        onResetPassword={onAuthResetPassword}
        isAuthConfigured={isAuthConfigured}
        afterSuccess={async () => {
          const wallet = await onRefreshPremiumWallet?.();
          const nextCredits = Number(wallet?.premiumGameCredits || premiumWallet?.premiumGameCredits || 0);

          if (nextCredits > 0) {
            setContentTier('PREMIUM');
            return;
          }

          setShowPremiumStore(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ORANGE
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
    marginBottom: 4,
    gap: 7
  },

  brandTitle: {
    color: NAVY,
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
    color: NAVY,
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
    shadowColor: NAVY_DARK,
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

  topActionRow: {
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
    gap: 8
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
    fontSize: 10,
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

  roomCodeText: {
    color: ORANGE_LIGHT,
    fontSize: 17,
    fontWeight: '900',
    fontFamily: 'monospace',
    textAlign: 'center',
    letterSpacing: 1
  },

  inviteDarkBox: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 7,
    justifyContent: 'center',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5
  },

  readyBadge: {
    width: 82,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4
  },

  readyInlineBadge: {
    minHeight: 32,
    borderRadius: 999,
    backgroundColor: NAVY,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 13,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.10,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },

  readyNumber: {
    color: ORANGE_LIGHT,
    fontSize: 16,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  readyLabel: {
    color: 'rgba(255,255,255,0.70)',
    fontSize: 10,
    fontWeight: '800',
    writingDirection: 'rtl'
  },

  displayNoticeBox: {
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },

  displayNoticeText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  premiumStoreLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 6000,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 18
  },

  premiumStoreBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.58)'
  },

  premiumStoreCard: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '92%',
    borderRadius: 24,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10000
  },

  premiumStoreScroll: {
    width: '100%'
  },

  premiumStoreScrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 8
  },

  premiumStoreIcon: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignSelf: 'center',
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },

  premiumStoreTitle: {
    color: WHITE,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  premiumStoreSubtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  currentCreditsPill: {
    minHeight: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.28)',
    backgroundColor: 'rgba(255,138,31,0.12)',
    paddingHorizontal: 12,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },

  currentCreditsText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  premiumPackagesList: {
    gap: 8
  },

  premiumPackageCard: {
    minHeight: 68,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10
  },

  packagePriceBadge: {
    minWidth: 72,
    minHeight: 34,
    borderRadius: 999,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },

  packagePriceText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  packageTextBlock: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-end'
  },

  packageTitle: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  packageSubtitle: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 3
  },

  premiumDiscountBlock: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    marginBottom: 10,
    alignItems: 'stretch'
  },

  premiumDiscountLabel: {
    color: ORANGE_LIGHT,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 7
  },

  premiumDiscountInput: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(0,0,0,0.16)',
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    paddingHorizontal: 12,
    writingDirection: 'ltr'
  },

  premiumDiscountHint: {
    color: 'rgba(255,255,255,0.56)',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 15,
    marginTop: 6
  },

  premiumStoreNote: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  premiumStoreActions: {
    flexDirection: 'row-reverse',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },

  premiumStoreGhostButton: {
    flex: 1,
    minHeight: 38,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  premiumStoreGhostText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  premiumStoreCloseButton: {
    flex: 1,
    minHeight: 38,
    borderRadius: 14,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center'
  },

  premiumStoreCloseText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  authModalLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5000,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16
  },

  authModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.58)'
  },

  authModalCard: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 24,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 16,
    gap: 9,
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10000
  },

  authModalTitle: {
    color: WHITE,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  authModalSubtitle: {
    color: 'rgba(255,255,255,0.70)',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  authModalLabel: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  authModalInput: {
    minHeight: 45,
    borderRadius: 15,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: WHITE,
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: 12,
    writingDirection: 'rtl'
  },

  authModalError: {
    color: '#FFD6A8',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  authModalNotice: {
    color: '#B9F7C9',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  authModalHint: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: -3
  },

  authModalPrimaryButton: {
    minHeight: 45,
    borderRadius: 15,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2
  },

  authModalPrimaryText: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  authModalSwitchButton: {
    minHeight: 37,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  authModalSwitchText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  authModalCloseButton: {
    minHeight: 34,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },

  authModalCloseText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  accountMiniCard: {
    minHeight: 58,
    borderRadius: 20,
    borderWidth: 1.25,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4
  },

  accountAvatar: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(255,245,229,0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.35)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  accountMiniTextBlock: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-end'
  },

  accountMiniTitle: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  accountMiniSubtitle: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2
  },

  accountRefreshButton: {
    minHeight: 28,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.35)',
    paddingHorizontal: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },

  accountRefreshText: {
    color: ORANGE_LIGHT,
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  packSection: {
    borderRadius: 20,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    gap: 5,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.20,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5
  },

  packHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2
  },

  packHeaderTitle: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  packHeaderSub: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 9,
    fontWeight: '900',
    textAlign: 'left',
    writingDirection: 'rtl'
  },

  packGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6
  },

packCard: {
  flex: 1,
  minWidth: 0,
  maxWidth: '24%',
  aspectRatio: 3.0,
  borderRadius: 13,
  backgroundColor: WHITE,
  overflow: 'visible',
  position: 'relative',
  shadowColor: NAVY_DARK,
  shadowOpacity: 0.12,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3
},

packCardWebPhonePortrait: {
  aspectRatio: 1.85,
  borderRadius: 14
},

packCardImage: {
  width: '100%',
  height: '100%',
  borderRadius: 13
},

packCardImageWebPhonePortrait: {
  borderRadius: 14
},

packCardSelected: {
  transform: [{ scale: 1.015 }],
  shadowOpacity: 0.20,
  shadowRadius: 8,
  elevation: 4,
  borderWidth: 2,
  borderColor: ORANGE_LIGHT
},

packComingSoonShade: {
  ...StyleSheet.absoluteFillObject,
  borderRadius: 13,
  backgroundColor: 'rgba(8,23,53,0.46)',
  zIndex: 3
},

packComingSoonBadge: {
  position: 'absolute',
  top: -9,
  left: 6,
  right: 6,
  minHeight: 22,
  borderRadius: 999,
  backgroundColor: ORANGE_LIGHT,
  borderWidth: 1.2,
  borderColor: WHITE,
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 8,
  elevation: 8,
  paddingHorizontal: 8
},

packComingSoonText: {
  color: NAVY,
  fontSize: 11,
  lineHeight: 15,
  fontWeight: '900',
  writingDirection: 'rtl',
  textAlign: 'center'
},

packSelectedMark: {
  position: 'absolute',
  top: 3,
  right: 3,
  width: 16,
  height: 16,
  borderRadius: 999,
  backgroundColor: '#FFFFFF',
  alignItems: 'center',
  justifyContent: 'center',
  borderWidth: 1.5,
  borderColor: ORANGE_LIGHT
},
  disabledPack: {
    opacity: 0.72
  },

  tierSection: {
    borderRadius: 20,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 8,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.20,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5
  },

  tierChoicesRow: {
    flexDirection: 'row-reverse',
    gap: 8,
    alignItems: 'stretch'
  },

  tierChoiceButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 17,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    padding: 9,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 9
  },

  tierChoiceButtonSelected: {
    borderColor: ORANGE_LIGHT,
    backgroundColor: 'rgba(255,138,31,0.18)'
  },

  tierChoiceIcon: {
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.35)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  tierChoiceIconSelected: {
    backgroundColor: ORANGE_LIGHT,
    borderColor: ORANGE_LIGHT
  },

  tierChoiceTextBlock: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-end'
  },

  tierChoiceTitle: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  tierChoiceTitleSelected: {
    color: ORANGE_LIGHT
  },

  tierChoiceSubtitle: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 10,
    fontWeight: '800',
    writingDirection: 'rtl',
    textAlign: 'right'
  },

  tierStatusBox: {
    minHeight: 34,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7
  },

  tierStatusText: {
    flex: 1,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    fontWeight: '800',
    writingDirection: 'rtl',
    textAlign: 'right'
  },

  tierRefreshButton: {
    minHeight: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.35)',
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },

  tierRefreshText: {
    color: ORANGE_LIGHT,
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  premiumRechargeButton: {
    alignSelf: 'flex-end',
    minHeight: 34,
    borderRadius: 999,
    backgroundColor: ORANGE_LIGHT,
    borderWidth: 1.2,
    borderColor: 'rgba(8,23,53,0.28)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: ORANGE_LIGHT,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  premiumRechargeButtonText: {
    color: NAVY,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  tierWarningText: {
    color: '#FFD6A8',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 16
  },

  teamsRow: {
    flexDirection: 'row-reverse',
    gap: 10,
    alignItems: 'stretch'
  },

  teamBox: {
    flex: 1,
    minHeight: 330,
    borderRadius: 28,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    position: 'relative',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5
  },

  teamContent: {
    position: 'relative',
    zIndex: 2,
    flex: 1,
    padding: 11,
    gap: 10
  },

  redTeamBox: {
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY
  },

  blueTeamBox: {
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY
  },

  textureGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 999,
    top: -70,
    left: -62,
    opacity: 0.13
  },

  redTextureGlow: {
    backgroundColor: '#D93A3A'
  },

  blueTextureGlow: {
    backgroundColor: '#2E6BFF'
  },

  textureBandOne: {
    position: 'absolute',
    width: 210,
    height: 48,
    right: -78,
    top: 18,
    borderRadius: 999,
    transform: [{ rotate: '-24deg' }],
    opacity: 0.08
  },

  textureBandTwo: {
    position: 'absolute',
    width: 190,
    height: 40,
    left: -72,
    bottom: 34,
    borderRadius: 999,
    transform: [{ rotate: '-24deg' }],
    opacity: 0.06
  },

  redTextureBand: {
    backgroundColor: '#D93A3A'
  },

  blueTextureBand: {
    backgroundColor: '#2E6BFF'
  },

  redTextureBandSoft: {
    backgroundColor: ORANGE_LIGHT
  },

  blueTextureBandSoft: {
    backgroundColor: ORANGE_LIGHT
  },

  textureCircle: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 999,
    right: -28,
    bottom: -24,
    opacity: 0.07,
    borderWidth: 18
  },

  redTextureCircle: {
    borderColor: '#D93A3A'
  },

  blueTextureCircle: {
    borderColor: '#2E6BFF'
  },

  textureTopLight: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 5,
    backgroundColor: ORANGE_LIGHT,
    opacity: 0.75
  },

  teamHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8
  },

  teamIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.18)'
  },

  redIcon: {
    backgroundColor: '#D93A3A'
  },

  blueIcon: {
    backgroundColor: '#2E6BFF'
  },

  teamTitleBlock: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  teamTitle: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  teamSub: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 1
  },

  roleButtonsGrid: {
    gap: 8
  },

  roleButton: {
    minHeight: 46,
    borderRadius: 15,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 8
  },

  roleButtonShine: {
    position: 'absolute',
    width: 90,
    height: 28,
    top: -8,
    right: -24,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.13)',
    transform: [{ rotate: '-22deg' }]
  },

  redRoleButton: {
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.07)'
  },

  blueRoleButton: {
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.07)'
  },

  redRoleButtonSelected: {
    borderColor: ORANGE_LIGHT,
    backgroundColor: 'rgba(255,138,31,0.18)'
  },

  blueRoleButtonSelected: {
    borderColor: ORANGE_LIGHT,
    backgroundColor: 'rgba(255,138,31,0.18)'
  },

  roleButtonText: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  teamNameEditor: {
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 9,
    paddingVertical: 7,
    gap: 4
  },

  teamNameHint: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 9.5,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  teamNameInput: {
    minHeight: 34,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    paddingHorizontal: 9,
    paddingVertical: 0,
    writingDirection: 'rtl'
  },

  disabled: {
    opacity: 0.45
  },

  pressed: {
    transform: [{ scale: 0.985 }]
  },

  teamWarning: {
    color: '#FFD8DC',
    fontSize: 10,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: -4
  },

  playersList: {
    gap: 7
  },

  playerRow: {
    minHeight: 44,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8
  },

  playerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.18)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  playerAvatarText: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900'
  },

  playerInfo: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  playerName: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  playerRole: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  emptyTeamText: {
    color: 'rgba(255,255,255,0.70)',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 10
  },

  myTeamBadge: {
    minHeight: 30,
    borderRadius: 999,
    backgroundColor: ORANGE_LIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10
  },

  myTeamText: {
    color: NAVY,
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  infoCardsRow: {
    flexDirection: 'row-reverse',
    gap: 10,
    alignItems: 'stretch'
  },

  requirementsBox: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 11,
    gap: 8,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.20,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    minWidth: 0
  },

  allPlayersBox: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 11,
    gap: 8,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.20,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    minWidth: 0
  },

  boxTitle: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  requirementsGrid: {
    gap: 7
  },

  requirementItem: {
    minHeight: 34,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 8
  },

  requirementIcon: {
    width: 22,
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center'
  },

  requirementDone: {
    backgroundColor: ORANGE_LIGHT
  },

  requirementMissing: {
    backgroundColor: 'rgba(255,255,255,0.12)'
  },

  requirementText: {
    flex: 1,
    color: 'rgba(255,255,255,0.66)',
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 15
  },

  requirementTextDone: {
    color: WHITE
  },

  allPlayersList: {
    gap: 7
  },

  allPlayerChip: {
    minHeight: 38,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 9,
    justifyContent: 'center'
  },

  allPlayerName: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  allPlayerMeta: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  waitingBox: {
    borderRadius: 22,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 11,
    gap: 4,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },

  waitingTitle: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  waitingNames: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  inlineActions: {
    marginTop: 2,
    marginBottom: 6
  },

  bottomRow: {
    flexDirection: 'row-reverse',
    gap: 10
  },

  bottomItem: {
    flex: 1,
    minWidth: 0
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
    padding: 20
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
    gap: 7,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10000,
    position: 'relative'
  },

  topPopupCloseX: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10
  },

  topPopupIcon: {
    width: 58,
    height: 58,
    borderRadius: 22,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },

  topPopupTitle: {
    color: WHITE,
    fontSize: 19,
    lineHeight: 23,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    includeFontPadding: false,
    marginTop: 0,
    marginBottom: -1
  },

  topPopupSubtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    includeFontPadding: false,
    marginBottom: 1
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
    width: '100%',
    maxWidth: 310,
    color: WHITE,
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '900',
    fontFamily: 'monospace',
    letterSpacing: 0.4,
    textAlign: 'center',
    includeFontPadding: false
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
    maxHeight: 290
  },

  topPopupRulesContent: {
    gap: 9,
    paddingBottom: 4
  },

  topPopupRuleRow: {
    width: '100%',
    minHeight: 48,
    borderRadius: 18,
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
    fontSize: 13,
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
    minHeight: 36,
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