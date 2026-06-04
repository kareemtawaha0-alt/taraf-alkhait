import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GAME_TYPES } from '@almokhber/shared';
import BrandLogo3D from '../components/BrandLogo3D';
import LobbyBackdrop from '../components/LobbyBackdrop';
import HowToPlayModal from '../components/HowToPlayModal';

const GAME_OPTIONS = [
  {
    id: GAME_TYPES.CODENAMES,
    title: 'كود نيمز',
    subtitle: 'تلميح وتحدي',
    icon: 'cards-outline'
  },
  {
    id: GAME_TYPES.HINT,
    title: 'راس براس',
    subtitle: 'اسئلة ونقاط',
    icon: 'lightbulb-on-outline'
  }
];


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

const LEGAL_LINKS = [
  { label: 'الخصوصية', path: '/privacy.html' },
  { label: 'الشروط', path: '/terms.html' },
  { label: 'الاسترداد', path: '/refund-policy.html' },
  { label: 'تواصل معنا', path: '/contact.html' }
];

const WORD_PACK_PRELOAD_IMAGES = [
  require('../assets/word-packs/random.webp'),
  require('../assets/word-packs/football-hard.webp'),
  require('../assets/word-packs/entertainment-hard.webp'),
  require('../assets/word-packs/english.webp')
];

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
  const immediate = Number(options.immediate || 4);
  const delay = Number(options.delay || 25);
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
    } else if (frameOrTimer !== null) {
      clearTimeout(frameOrTimer);
    }

    timers.forEach(clearTimeout);
  };
}

function openLegalPage(path) {
  if (typeof window !== 'undefined' && window.location?.origin) {
    window.open(`${window.location.origin}${path}`, '_blank', 'noopener,noreferrer');
  }
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  maxLength,
  autoCapitalize = 'none',
  secureTextEntry = false,
  keyboardType = 'default'
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <View style={styles.inputShell}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.42)"
          style={styles.input}
          textAlign="right"
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
        />

        <View style={styles.iconBox}>
          <MaterialCommunityIcons
            name={icon}
            size={22}
            color="#FF8A1F"
          />
        </View>
      </View>
    </View>
  );
}

function ActionButton({ title, icon, variant = 'primary', onPress, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? styles.primaryButton : styles.secondaryButton,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={22}
        color="#FF8A1F"
      />

      <Text
        style={[
          styles.buttonText,
          variant === 'primary' ? styles.primaryButtonText : styles.secondaryButtonText
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}


function getUserDisplayName(user) {
  return (
    user?.user_metadata?.displayName ||
    user?.user_metadata?.fullName ||
    user?.user_metadata?.name ||
    user?.email?.split('@')?.[0] ||
    ''
  );
}

function SmallAuthButton({ title, onPress, variant = 'solid', disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.authSmallButton,
        variant === 'ghost' && styles.authSmallButtonGhost,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed
      ]}
    >
      <Text style={[styles.authSmallButtonText, variant === 'ghost' && styles.authSmallButtonTextGhost]}>
        {title}
      </Text>
    </Pressable>
  );
}

function AuthStatusCard({ authUser, authLoading, premiumWallet, walletLoading, isAuthConfigured, onOpenAuth, onOpenPremiumStore, onSignOut }) {
  const displayName = getUserDisplayName(authUser);

  return (
    <View style={styles.authCard}>
      <View style={styles.authIconCircle}>
        <MaterialCommunityIcons
          name={authUser ? 'account-check-outline' : 'account-outline'}
          size={22}
          color="#FF8A1F"
        />
      </View>

      <View style={styles.authTextBlock}>
        <Text style={styles.authTitle}>
          {authUser ? `أهلاً ${displayName || 'فيك'}` : 'اللعب كضيف متاح'}
        </Text>
        <Text style={styles.authSubtitle}>
          {authUser
            ? walletLoading
              ? 'جاري تحميل رصيد Premium...'
              : `رصيدك: ${Number(premiumWallet?.premiumGameCredits || 0)} ألعاب Premium`
            : 'تقدر تلعب مجاناً الآن، وتسجيل الدخول للبريميوم .'}
        </Text>
      </View>

      {authUser ? (
        <View style={styles.authButtonsColumn}>
          <SmallAuthButton title="شحن" onPress={onOpenPremiumStore} disabled={authLoading} />
          <SmallAuthButton title="خروج" variant="ghost" onPress={onSignOut} disabled={authLoading} />
        </View>
      ) : (
        <SmallAuthButton
          title="دخول"
          onPress={onOpenAuth}
          disabled={authLoading || !isAuthConfigured}
        />
      )}
    </View>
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
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanName = displayName.trim();

    if (!isAuthConfigured) {
      setAuthError('إعدادات Supabase غير موجودة في client/.env');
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
        await onSignUp?.({ displayName: cleanName, email: cleanEmail, password: cleanPassword });
      } else {
        await onSignIn?.({ email: cleanEmail, password: cleanPassword });
      }

      setPassword('');
      afterSuccess?.();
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
    <View style={styles.authModalBackdrop} pointerEvents="auto">
      <Pressable style={styles.authModalBackdropTap} onPress={onClose} />

      <Pressable
        style={styles.authModalCard}
        onPress={(event) => event.stopPropagation?.()}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.authModalScrollContent}
        >
          <Text style={styles.authModalTitle}>
            {mode === 'signup' ? 'إنشاء حساب' : 'تسجيل الدخول'}
          </Text>

          <Text style={styles.authModalSubtitle}>
            الحساب اختياري الآن، ورح نستخدمه لحفظ رصيد ألعاب Premium.
          </Text>

          <Text style={styles.authModalHint}>
            استخدم بريدًا حقيقيًا تستطيع فتحه، لأنه ضروري لاسترجاع كلمة السر ورصيد Premium.
          </Text>

          <ActionButton
            title={loading ? 'جاري فتح Google...' : 'الدخول باستخدام Google'}
            icon="google"
            variant="secondary"
            disabled={loading || !isAuthConfigured || !onGoogleSignIn}
            onPress={handleGoogleSignIn}
          />

          {mode === 'signup' && (
            <Field
              label="اسمك"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="مثال: كريم"
              icon="account-outline"
              maxLength={24}
            />
          )}

          <Field
            label="الإيميل"
            value={email}
            onChangeText={setEmail}
            placeholder="name@email.com"
            icon="email-outline"
            keyboardType="email-address"
          />

          <Field
            label="كلمة السر"
            value={password}
            onChangeText={setPassword}
            placeholder="6 أحرف على الأقل"
            icon="lock-outline"
            secureTextEntry
          />

          {!!authNotice && <Text style={styles.authNoticeText}>{authNotice}</Text>}
          {!!authError && <Text style={styles.authErrorText}>{authError}</Text>}

          <ActionButton
            title={loading ? 'جاري المعالجة...' : mode === 'signup' ? 'إنشاء حساب' : 'دخول'}
            icon={mode === 'signup' ? 'account-plus-outline' : 'login-variant'}
            disabled={loading}
            onPress={submit}
          />

          {mode === 'signin' && (
            <Pressable
              onPress={handleForgotPassword}
              disabled={loading}
              style={({ pressed }) => [styles.authSwitchButton, pressed && !loading && styles.buttonPressed]}
            >
              <Text style={styles.authSwitchText}>
                نسيت كلمة السر؟
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={() => {
              setAuthError('');
              setAuthNotice('');
              setMode((current) => (current === 'signup' ? 'signin' : 'signup'));
            }}
            style={({ pressed }) => [styles.authSwitchButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.authSwitchText}>
              {mode === 'signup' ? 'عندي حساب بالفعل' : 'إنشاء حساب جديد'}
            </Text>
          </Pressable>

          <Pressable onPress={onClose} style={({ pressed }) => [styles.authCloseButton, pressed && styles.buttonPressed]}>
            <Text style={styles.authCloseText}>إغلاق واللعب كضيف</Text>
          </Pressable>
        </ScrollView>
      </Pressable>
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
  onRequireLogin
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
        `اخترت: ${pack.title}\nالسعر المتوقع: ${pack.priceLabel}\n\nالدفع الحقيقي غير مربوط حالياً. حالياً اشحن نفس الحساب من لوحة الأدمن.`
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
    <View style={styles.authModalBackdrop} pointerEvents="auto">
      <Pressable style={styles.authModalBackdropTap} onPress={onClose} />

      <Pressable
        style={styles.premiumStoreCard}
        onPress={(event) => event.stopPropagation?.()}
      >
        <View style={styles.premiumStoreIcon}>
          <MaterialCommunityIcons name="crown-outline" size={30} color="#102A63" />
        </View>

        <Text style={styles.authModalTitle}>شحن ألعاب Premium</Text>
        <Text style={styles.authModalSubtitle}>
          اختر عدد الألعاب على راحتك. كل لعبة Premium تخصم رصيد واحد من صاحب الغرفة وتفتح أسئلة جديدة قدر الإمكان.
        </Text>

        <View style={styles.currentCreditsPill}>
          <MaterialCommunityIcons name="ticket-confirmation-outline" size={18} color="#FF8A1F" />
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
                !!purchasingPackageId && styles.buttonDisabled,
                pressed && !purchasingPackageId && styles.buttonPressed
              ]}
            >
              <View style={styles.packagePriceBadge}>
                <Text style={styles.packagePriceText}>{purchasingPackageId === pack.id ? 'جاري...' : pack.priceLabel}</Text>
              </View>

              <View style={styles.packageTextBlock}>
                <Text style={styles.packageTitle}>{pack.title}</Text>
                <Text style={styles.packageSubtitle}>{pack.subtitle}</Text>
              </View>

              <MaterialCommunityIcons name="chevron-left" size={24} color="rgba(255,255,255,0.72)" />
            </Pressable>
          ))}
        </View>

        <Text style={styles.premiumStoreNote}>
          دفع بأمان 
        </Text>

        <View style={styles.storeActionsRow}>
          <Pressable
            onPress={onRefreshPremiumWallet}
            style={({ pressed }) => [styles.storeGhostButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.storeGhostButtonText}>تحديث الرصيد</Text>
          </Pressable>

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.storeCloseButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.storeCloseButtonText}>إغلاق</Text>
          </Pressable>
        </View>
      </Pressable>
    </View>
  );
}


function LobbyWelcomeModal({ visible, onClose }) {
  if (!visible) return null;

  const steps = [
    {
      icon: 'account-edit-outline',
      title: 'اكتب اسمك',
      text: 'اكتب اسم اللاعب حتى يظهر داخل الغرفة.'
    },
    {
      icon: 'gamepad-variant-outline',
      title: 'اختار اللعبة',
      text: 'كود نيمز للتلميحات، وراس براس للأسئلة والتحديات.'
    },
    {
      icon: 'door-open',
      title: 'أنشئ أو انضم',
      text: 'أنشئ غرفة جديدة أو ادخل بكود غرفة جاهزة.'
    },
    {
      icon: 'crown-outline',
      title: 'مجاني أو Premium',
      text: 'تقدر تلعب مجانًا، أو تستخدم Premium لأسئلة أكثر وتحديات أقوى.'
    }
  ];

  return (
    <View style={styles.welcomeModalBackdrop} pointerEvents="auto">
      <Pressable style={styles.welcomeModalBackdropTap} onPress={onClose} />

      <Pressable
        style={styles.welcomeModalCard}
        onPress={(event) => event.stopPropagation?.()}
      >
        <View style={styles.welcomeIconCircle}>
          <MaterialCommunityIcons name="hand-wave-outline" size={30} color="#FF8A1F" />
        </View>

        <Text style={styles.welcomeTitle}>أهلاً في طرف الخيط</Text>
        <Text style={styles.welcomeSubtitle}>
          العب مع أصحابك بسهولة: اختار اللعبة، أنشئ غرفة، وشارك الكود.
        </Text>

        <View style={styles.welcomePremiumNote}>
          <MaterialCommunityIcons name="ticket-confirmation-outline" size={18} color="#FF8A1F" />
          <Text style={styles.welcomePremiumNoteText}>
            اللعب المجاني متاح، و Premium اختياري لأسئلة أكثر وتجربة أقوى.
          </Text>
        </View>

        <View style={styles.welcomeStepsList}>
          {steps.map((step, index) => (
            <View key={step.title} style={styles.welcomeStepRow}>
              <View style={styles.welcomeStepIcon}>
                <MaterialCommunityIcons name={step.icon} size={20} color="#FF8A1F" />
              </View>

              <View style={styles.welcomeStepTextBlock}>
                <Text style={styles.welcomeStepTitle}>
                  {index + 1}. {step.title}
                </Text>
                <Text style={styles.welcomeStepText}>{step.text}</Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable
          onPress={onClose}
          style={({ pressed }) => [
            styles.welcomeStartButton,
            pressed && styles.buttonPressed
          ]}
        >
          <Text style={styles.welcomeStartButtonText}>يلا نبدأ</Text>
        </Pressable>
      </Pressable>
    </View>
  );
}

function GameChoice({ option, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.gameChoice,
        selected && styles.gameChoiceSelected,
        pressed && styles.buttonPressed
      ]}
    >
      <View style={[styles.gameIcon, selected && styles.gameIconSelected]}>
        <MaterialCommunityIcons name={option.icon} size={25} color="#FF8A1F"/>
      </View>

      <Text style={styles.gameChoiceTitle}>{option.title}</Text>
      <Text style={styles.gameChoiceSub}>{option.subtitle}</Text>

      {selected && (
        <View style={styles.selectedMark}>
          <MaterialCommunityIcons name="check" size={14} color="#102A63" />
        </View>
      )}
    </Pressable>
  );
}

export default function LobbyScreen({
  defaultNickname = '',
  defaultCode = '',
  serverUrl,
  socketReady,
  error,
  authUser = null,
  authLoading = false,
  premiumWallet = null,
  walletLoading = false,
  isAuthConfigured = false,
  onAuthSignIn,
  onAuthSignUp,
  onAuthGoogleSignIn,
  onAuthResetPassword,
  onAuthSignOut,
  onRefreshPremiumWallet,
  onPremiumPurchasePackage,
  onPremiumTestPurchase,
  onCreateRoom,
  onJoinRoom,
  onJoinDisplayRoom
}) {
  const [nickname, setNickname] = useState(defaultNickname || '');
  const [lobbyCode, setLobbyCode] = useState(defaultCode || '');
  const [selectedGameType, setSelectedGameType] = useState(GAME_TYPES.CODENAMES);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPremiumStore, setShowPremiumStore] = useState(false);
  const [openPremiumAfterLogin, setOpenPremiumAfterLogin] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(true);

  useEffect(() => {
    return preloadImageBatch(WORD_PACK_PRELOAD_IMAGES, {
      immediate: 4,
      delay: 25
    });
  }, []);

  useEffect(() => {
    if (defaultNickname) setNickname(defaultNickname);
  }, [defaultNickname]);

  useEffect(() => {
    if (defaultCode) setLobbyCode(defaultCode);
  }, [defaultCode]);

  useEffect(() => {
    if (!authUser || !openPremiumAfterLogin) return;

    setShowAuthModal(false);
    setShowPremiumStore(true);
    setOpenPremiumAfterLogin(false);
    onRefreshPremiumWallet?.();
  }, [authUser, openPremiumAfterLogin, onRefreshPremiumWallet]);

  const requireLoginForPremium = () => {
    setShowPremiumStore(false);
    setOpenPremiumAfterLogin(true);
    setShowAuthModal(true);
  };

  const cleanNickname = nickname.trim();
  const cleanCode = lobbyCode.trim().toUpperCase();
  const hasCodeInput = lobbyCode.trim().length > 0;
  const selectedGame = GAME_OPTIONS.find((option) => option.id === selectedGameType) || GAME_OPTIONS[0];

  return (
    <SafeAreaView style={styles.screen}>
      <View style={StyleSheet.absoluteFill}>
        <LobbyBackdrop />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        

      <View style={styles.hero}>
  <BrandLogo3D size="large" />
</View>

          <View style={styles.formCard}>
            <AuthStatusCard
              authUser={authUser}
              authLoading={authLoading}
              premiumWallet={premiumWallet}
              walletLoading={walletLoading}
              isAuthConfigured={isAuthConfigured}
              onOpenAuth={() => setShowAuthModal(true)}
              onOpenPremiumStore={() => setShowPremiumStore(true)}
              onSignOut={onAuthSignOut}
            />

            <Field
              label="اسمك"
              value={nickname}
              onChangeText={setNickname}
              placeholder="مثال: أحمد"
              icon="account-outline"
            />

            <View style={styles.gamePickerBlock}>
              <Text style={styles.fieldLabel}>اختار اللعبة</Text>

              <View style={styles.gameChoicesRow}>
                {GAME_OPTIONS.map((option) => (
                  <GameChoice
                    key={option.id}
                    option={option}
                    selected={selectedGameType === option.id}
                    onPress={() => setSelectedGameType(option.id)}
                  />
                ))}
              </View>
            </View>

            <Field
              label="كود الغرفة"
              value={lobbyCode}
              onChangeText={(text) => setLobbyCode(text.toUpperCase().replace(/\s+/g, ''))}
              placeholder="الكود"
              icon="pound"
              maxLength={6}
              autoCapitalize="characters"
            />

            {!!error && (
              <Text style={styles.errorText}>{error}</Text>
            )}

            <ActionButton
              title={hasCodeInput ? 'امسح الكود لإنشاء غرفة' : `أنشئ غرفة ${selectedGame.title}`}
              icon="account-plus-outline"
              variant="primary"
              disabled={!cleanNickname || hasCodeInput}
              onPress={() => onCreateRoom(cleanNickname, selectedGameType)}
            />

            <ActionButton
              title="انضم بالكود"
              icon="login-variant"
              variant="secondary"
              disabled={!cleanNickname || cleanCode.length !== 6}
              onPress={() => onJoinRoom(cleanNickname, cleanCode)}
            />

            <ActionButton
              title="فتح كشاشة عرض"
              icon="television-play"
              variant="secondary"
              disabled={cleanCode.length !== 6}
              onPress={() => onJoinDisplayRoom?.(cleanCode)}
            />

            <Text style={styles.displayHelpText}>
              للشاشة أو التلفزيون · أدخل كود الروم وافتح كشاشة عرض
            </Text>

            <Pressable
              onPress={() => setShowHowToPlay(true)}
              style={({ pressed }) => [
                styles.helpButton,
                pressed && styles.buttonPressed
              ]}
            >
              <MaterialCommunityIcons
                name="help-circle-outline"
                size={21}
                color="#F8E8B7"
              />
              <Text style={styles.helpButtonText}>كيف نلعب {selectedGame.title}؟</Text>
            </Pressable>

            <Text style={styles.serverStatus}>
              {socketReady ? 'اهلا وسهلا' : 'بانتظار اتصال السيرفر'}
            </Text>
          </View>

          <View style={styles.legalFooter}>
            <View style={styles.legalLinksRow}>
              {LEGAL_LINKS.map((item) => (
                <Pressable
                  key={item.path}
                  onPress={() => openLegalPage(item.path)}
                  style={({ pressed }) => [
                    styles.legalLinkButton,
                    pressed && styles.buttonPressed
                  ]}
                >
                  <Text style={styles.legalLinkText}>{item.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.footer}>
              Copyright 2026 Taraf alkhayt- All Rights Reserved ©.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <LobbyWelcomeModal
        visible={showWelcomeModal}
        onClose={() => setShowWelcomeModal(false)}
      />

      <AuthModal
        visible={showAuthModal}
        isAuthConfigured={isAuthConfigured}
        onSignIn={onAuthSignIn}
        onSignUp={onAuthSignUp}
        onGoogleSignIn={onAuthGoogleSignIn}
        onResetPassword={onAuthResetPassword}
        afterSuccess={() => {
          if (openPremiumAfterLogin) {
            setShowPremiumStore(true);
          }
        }}
        onClose={() => setShowAuthModal(false)}
      />

      <PremiumStoreModal
        visible={showPremiumStore}
        authUser={authUser}
        premiumWallet={premiumWallet}
        walletLoading={walletLoading}
        onRefreshPremiumWallet={onRefreshPremiumWallet}
        onPurchasePackage={onPremiumPurchasePackage || onPremiumTestPurchase}
        onRequireLogin={requireLoginForPremium}
        onClose={() => setShowPremiumStore(false)}
      />

      <HowToPlayModal
        visible={showHowToPlay}
        mode={selectedGameType}
        onClose={() => setShowHowToPlay(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },

screen: {
  flex: 1,
  backgroundColor: '#F26A00',
  position: 'relative'
},
content: {
  flexGrow: 1,
  paddingTop: 18,
  paddingBottom: 42,
  paddingHorizontal: 18
},

  cornerBrand: {
    alignSelf: 'flex-start',
    marginBottom: 38
  },

  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 36
  },

  heroTitle: {
    color: '#102A63',
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  heroLightLine: {
    width: 160,
    height: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.55)',
    marginTop: 6,
    marginBottom: 16
  },

  heroLatin: {
    color: '#102A63',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 6,
    marginBottom: 10
  },

  heroTagline: {
    color: 'rgba(16,42,99,0.82)',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  formCard: {
  width: '100%',
  maxWidth: 560,
  alignSelf: 'center',
  borderWidth: 1.5,
  borderColor: 'rgba(255,255,255,0.18)',
  borderRadius: 30,
  paddingHorizontal: 18,
  paddingTop: 22,
  paddingBottom: 18,
  backgroundColor: '#102A63',
  shadowColor: '#081735',
  shadowOpacity: 0.30,
  shadowRadius: 22,
  shadowOffset: { width: 0, height: 12 },
  elevation: 8
},

  authCard: {
    minHeight: 74,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255,138,31,0.30)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginBottom: 18
  },

  authIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.34)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  authTextBlock: {
    flex: 1,
    alignItems: 'flex-end'
  },

  authTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'right'
  },

  authSubtitle: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 17,
    writingDirection: 'rtl',
    textAlign: 'right',
    marginTop: 2
  },

  authSmallButton: {
    minHeight: 38,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14
  },

  authSmallButtonGhost: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)'
  },

  authSmallButtonText: {
    color: '#102A63',
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  authSmallButtonTextGhost: {
    color: '#FFFFFF'
  },


  authButtonsColumn: {
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: 7
  },

  premiumStoreCard: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 30,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: '#102A63',
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12
  },

  premiumStoreIcon: {
    width: 58,
    height: 58,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 10
  },

  currentCreditsPill: {
    minHeight: 42,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.30)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    marginBottom: 12
  },

  currentCreditsText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  premiumPackagesList: {
    gap: 10
  },

  premiumPackageCard: {
    minHeight: 72,
    borderRadius: 20,
    borderWidth: 1.1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    padding: 12
  },

  packagePriceBadge: {
    minWidth: 82,
    minHeight: 44,
    borderRadius: 16,
    backgroundColor: '#FF8A1F',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },

  packagePriceText: {
    color: '#102A63',
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  packageTextBlock: {
    flex: 1,
    alignItems: 'flex-end'
  },

  packageTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'right'
  },

  packageSubtitle: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 17,
    writingDirection: 'rtl',
    textAlign: 'right',
    marginTop: 2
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
    color: '#FF8A1F',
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
    color: '#FFFFFF',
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
    color: 'rgba(255,255,255,0.66)',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    writingDirection: 'rtl',
    textAlign: 'center',
    marginTop: 12
  },

  storeActionsRow: {
    flexDirection: 'row-reverse',
    gap: 9,
    marginTop: 12
  },

  storeGhostButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  storeGhostButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  storeCloseButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },

  storeCloseButtonText: {
    color: '#102A63',
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },



  welcomeModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.50)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    zIndex: 998,
    elevation: 998
  },

  welcomeModalBackdropTap: {
    ...StyleSheet.absoluteFillObject
  },

  welcomeModalCard: {
    width: '100%',
    maxWidth: 470,
    borderRadius: 30,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: '#102A63',
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.30,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12
  },

  welcomeIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 10
  },

  welcomeTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  welcomeSubtitle: {
    color: 'rgba(255,255,255,0.70)',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 12
  },

  welcomePremiumNote: {
    minHeight: 48,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.34)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 13
  },

  welcomePremiumNoteText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 19
  },

  welcomeStepsList: {
    gap: 9
  },

  welcomeStepRow: {
    minHeight: 64,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    padding: 11
  },

  welcomeStepIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.32)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  welcomeStepTextBlock: {
    flex: 1,
    alignItems: 'flex-end'
  },

  welcomeStepTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  welcomeStepText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 17,
    marginTop: 2
  },

  welcomeStartButton: {
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15
  },

  welcomeStartButtonText: {
    color: '#102A63',
    fontSize: 17,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  authModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    zIndex: 999,
    elevation: 999
  },

  authModalBackdropTap: {
    ...StyleSheet.absoluteFillObject
  },

  authModalCard: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '88%',
    borderRadius: 28,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: '#102A63',
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.30,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10
  },

  authModalScrollContent: {
    paddingBottom: 6
  },

  authModalTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  authModalSubtitle: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 8
  },

  authModalHint: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 14
  },

  authNoticeText: {
    color: '#B9F7C9',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 8
  },

  authErrorText: {
    color: '#FFB3B3',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 8
  },

  authSwitchButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8
  },

  authSwitchText: {
    color: '#F8E8B7',
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  authCloseButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center'
  },

  authCloseText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 13,
    fontWeight: '800',
    writingDirection: 'rtl'
  },

  hostPill: {
    height: 58,
    borderRadius: 18,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22
  },

  fieldBlock: {
    marginBottom: 20
  },

  fieldLabel: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'right',
    marginBottom: 10,
    writingDirection: 'rtl'
  },

  inputShell: {
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 14
  },

  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: 14,
    writingDirection: 'rtl'
  },

iconBox: {
  width: 38,
  height: 38,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: 'rgba(255,138,31,0.34)',
  backgroundColor: 'rgba(255,138,31,0.10)',
  alignItems: 'center',
  justifyContent: 'center',
  marginLeft: 12
},

  gamePickerBlock: {
    marginBottom: 20
  },

  gameChoicesRow: {
    flexDirection: 'row-reverse',
    gap: 10
  },

  gameChoice: {
    flex: 1,
    minHeight: 104,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,138,31,0.34)',
  backgroundColor: 'rgba(255,138,31,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    position: 'relative',
    overflow: 'hidden'
  },

  gameChoiceSelected: {
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.14)'
  },

  gameIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7
  },

  gameIconSelected: {
    backgroundColor: 'rgba(255,255,255,0.16)'
  },

  gameChoiceTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  gameChoiceSub: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 3,
    writingDirection: 'rtl'
  },

  selectedMark: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },

  errorText: {
    color: '#FFB3B3',
    textAlign: 'center',
    writingDirection: 'rtl',
    fontWeight: '800',
    marginBottom: 8
  },

  button: {
    minHeight: 58,
    borderRadius: 18,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10
  },

  primaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.35)',
    shadowColor: '#081735',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 }
  },

  secondaryButton: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.18)'
  },

  buttonText: {
    fontSize: 18,
    fontWeight: '900',
    marginRight: 10,
    writingDirection: 'rtl'
  },

  primaryButtonText: {
    color: '#102A63'
  },

  secondaryButtonText: {
    color: '#FFFFFF'
  },

  buttonPressed: {
    transform: [{ scale: 0.985 }]
  },

  buttonDisabled: {
    opacity: 0.55
  },

  helpButton: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1.1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10
  },

  displayHelpText: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 6,
    lineHeight: 17
  },

  helpButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    marginRight: 9,
    writingDirection: 'rtl'
  },

  serverStatus: {
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 14,
    fontSize: 12,
    fontWeight: '700'
  },

  legalFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
    gap: 10
  },

  legalLinksRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },

  legalLinkButton: {
    minHeight: 34,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },

  legalLinkText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  footer: {
    color: 'rgba(16,42,99,0.78)',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700'
  }
});
