import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { HINT_CATEGORY_OPTIONS, HINT_TARGET_SCORE } from '@almokhber/shared';
import { CATEGORY_IMAGES } from '../assets/categories';
import BrandLogo3D from '../components/BrandLogo3D';
import AppButton from '../components/AppButton';
import LobbyBackdrop from '../components/LobbyBackdrop';

const TOP_BAR_LOGO = require('../assets/branding/taraf-logo-navy.png');

const ORANGE = '#F26A00';
const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const WHITE = '#FFFFFF';
const CREAM = '#FFF1D6';
const REQUIRED_CATEGORIES = 6;
const SERVER_URL = String(
  process.env.EXPO_PUBLIC_SERVER_URL ||
  (typeof window !== 'undefined' ? window.location.origin.replace(':8081', ':4000') : 'http://localhost:4000')
).replace(/\/$/, '');

const DEFAULT_PUBLIC_APP_URL = String(
  process.env.EXPO_PUBLIC_APP_URL ||
  process.env.EXPO_PUBLIC_WEB_URL ||
  ''
).replace(/\/$/, '');


const PREMIUM_PACKAGES = [
  {
    id: 'premium_1',
    credits: 1,
    title: 'لعبة Premium واحدة',
    priceLabel: '2 دينار',
    subtitle: 'تجربة سريعة أو جلسة قصيرة'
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


function sortSetupCategories(categories) {
  return [...(Array.isArray(categories) ? categories : [])]
    .filter((category) => category?.id !== 'REVERSE')
    .sort((a, b) => {
      const aOpen = !a?.comingSoon;
      const bOpen = !b?.comingSoon;

      if (aOpen !== bOpen) {
        return aOpen ? -1 : 1;
      }

      const aOrder = Number.isFinite(Number(a?.sortOrder)) ? Number(a.sortOrder) : 9999;
      const bOrder = Number.isFinite(Number(b?.sortOrder)) ? Number(b.sortOrder) : 9999;

      if (aOrder !== bOrder) {
        return aOrder - bOrder;
      }

      return String(a?.title || '').localeCompare(String(b?.title || ''), 'ar');
    });
}


function getCategoryImage(category) {
  return (
    CATEGORY_IMAGES[category?.slug] ||
    CATEGORY_IMAGES[category?.imageKey] ||
    CATEGORY_IMAGES[category?.id] ||
    null
  );
}


function getCategoryHowToPlay(category) {
  const value =
    category?.howToPlay ||
    category?.rules ||
    category?.description ||
    category?.subtitle ||
    'اختاروا الفئة وابدأوا التحدي حسب تعليمات المدير.';

  if (Array.isArray(value)) {
    return value.map((line, index) => `${index + 1}. ${line}`).join('\n');
  }

  return String(value);
}

function TopBarButton({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.topBarButton, pressed && styles.pressed]}>
      <MaterialCommunityIcons name={icon} size={19} color={WHITE} />
      <Text style={styles.topBarButtonText}>{label}</Text>
    </Pressable>
  );
}

function SetupTopBar({ lobbyCode, onShare, onHowToPlay, onContact }) {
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
        <Image source={TOP_BAR_LOGO} style={styles.topBarLogo} resizeMode="contain" />
      </View>
    </View>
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

function SetupInfoModal({ visible, onClose }) {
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
          اختاروا اسم اللعبة وأسماء الفريقين، ثم اختاروا 6 فئات فقط. داخل اللعبة تظهر الفئات المختارة، وتحت كل فئة خانات 20 و40 و60 لكل فريق.
        </Text>
        <Pressable style={styles.modalButton} onPress={onClose}>
          <Text style={styles.modalButtonText}>تمام</Text>
        </Pressable>
      </Pressable>
    </View>
  );
}

function CategoryInfoModal({ category, onClose }) {
  if (!category) return null;

  return (
    <View style={styles.modalBackdrop} pointerEvents="auto">
      <Pressable style={styles.modalBackdropTap} onPress={onClose} />
      <Pressable
        style={styles.modalCard}
        onPress={(event) => event.stopPropagation?.()}
      >
        <Text style={styles.modalTitle}>{category?.title}</Text>

        {!!category?.comingSoon && (
          <View style={styles.modalComingSoon}>
            <Text style={styles.modalComingSoonText}>قريباً</Text>
          </View>
        )}

        <Text style={styles.modalBody}>{getCategoryHowToPlay(category)}</Text>

        <Pressable style={styles.modalButton} onPress={onClose}>
          <Text style={styles.modalButtonText}>تمام</Text>
        </Pressable>
      </Pressable>
    </View>
  );
}

function TeamNameField({
  label,
  value,
  onChangeText,
  icon,
  accent,
  placeholder = 'اكتب اسم الفريق',
  maxLength = 18,
  containerStyle
}) {
  return (
    <View style={[styles.fieldBlock, containerStyle]}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <View style={[styles.inputShell, { borderColor: `${accent}55` }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.42)"
          style={styles.input}
          textAlign="right"
          maxLength={maxLength}
        />

        <View style={[styles.iconBox, { borderColor: `${accent}55`, backgroundColor: `${accent}18` }]}>
          <MaterialCommunityIcons name={icon} size={22} color={ORANGE_LIGHT} />
        </View>
      </View>
    </View>
  );
}


function AuthField({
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
    <View style={styles.authFieldBlock}>
      <Text style={styles.authFieldLabel}>{label}</Text>

      <View style={styles.authInputShell}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.42)"
          style={styles.authInput}
          textAlign="right"
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
        />

        <View style={styles.authIconBox}>
          <MaterialCommunityIcons name={icon} size={22} color={ORANGE_LIGHT} />
        </View>
      </View>
    </View>
  );
}

function AuthModal({
  visible,
  onClose,
  onSignIn,
  onSignUp,
  onGoogleSignIn,
  onResetPassword,
  isAuthConfigured,
  afterSuccess
}) {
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
      setLoading(false);
      return;
    }

    setMode('signin');
  }, [visible]);

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanName = displayName.trim();

    if (!isAuthConfigured || (!onSignIn && mode === 'signin') || (!onSignUp && mode === 'signup')) {
      setAuthError('تسجيل الدخول غير مربوط بهذه الشاشة بعد. إذا ظهرت لك هذه الرسالة ابعث App.js حتى نمرر دوال الحساب للسيت أب.');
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
    <View style={styles.modalBackdrop} pointerEvents="auto">
      <Pressable style={styles.modalBackdropTap} onPress={onClose} />

      <Pressable
        style={styles.authModalCard}
        onPress={(event) => event.stopPropagation?.()}
      >
        <Text style={styles.modalTitle}>
          {mode === 'signup' ? 'إنشاء حساب' : 'تسجيل الدخول'}
        </Text>

    <Text style={styles.authModalSmallTitle}>
  تسجيل دخول
</Text>

<Text style={[styles.modalBody, styles.authModalBodyWhite]}>
  سجّل دخولك حتى تستخدم Premium من نفس الرصيد في كود نيمز و راس براس.
</Text>

<Text style={styles.authHintText}>
  استخدم بريدًا حقيقيًا تستطيع فتحه، لأنه ضروري لاسترجاع كلمة السر ورصيد Premium.
</Text>

        <Pressable
          onPress={handleGoogleSignIn}
          disabled={loading || !isAuthConfigured || !onGoogleSignIn}
          style={({ pressed }) => [
            styles.authSubmitButton,
            (loading || !isAuthConfigured || !onGoogleSignIn) && styles.disabledSoft,
            pressed && !loading && styles.pressed
          ]}
        >
          <MaterialCommunityIcons name="google" size={20} color={NAVY} />
          <Text style={styles.authSubmitButtonText}>
            {loading ? 'جاري فتح Google...' : 'الدخول باستخدام Google'}
          </Text>
        </Pressable>

        {mode === 'signup' && (
          <AuthField
            label="اسمك"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="مثال: كريم"
            icon="account-outline"
            maxLength={24}
          />
        )}

        <AuthField
          label="الإيميل"
          value={email}
          onChangeText={setEmail}
          placeholder="name@email.com"
          icon="email-outline"
          keyboardType="email-address"
        />

        <AuthField
          label="كلمة السر"
          value={password}
          onChangeText={setPassword}
          placeholder="6 أحرف على الأقل"
          icon="lock-outline"
          secureTextEntry
        />

        {!!authNotice && <Text style={styles.authNoticeText}>{authNotice}</Text>}
        {!!authError && <Text style={styles.authErrorText}>{authError}</Text>}

        <Pressable
          onPress={submit}
          disabled={loading}
          style={({ pressed }) => [
            styles.authSubmitButton,
            loading && styles.disabledSoft,
            pressed && !loading && styles.pressed
          ]}
        >
          <MaterialCommunityIcons
            name={mode === 'signup' ? 'account-plus-outline' : 'login-variant'}
            size={20}
            color={NAVY}
          />
          <Text style={styles.authSubmitButtonText}>
            {loading ? 'جاري المعالجة...' : mode === 'signup' ? 'إنشاء حساب' : 'دخول'}
          </Text>
        </Pressable>

        {mode === 'signin' && (
          <Pressable
            onPress={handleForgotPassword}
            disabled={loading}
            style={({ pressed }) => [styles.authSwitchButton, pressed && !loading && styles.pressed]}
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
          style={({ pressed }) => [styles.authSwitchButton, pressed && styles.pressed]}
        >
          <Text style={styles.authSwitchText}>
            {mode === 'signup' ? 'عندي حساب بالفعل' : 'إنشاء حساب جديد'}
          </Text>
        </Pressable>

        <Pressable onPress={onClose} style={({ pressed }) => [styles.authCloseButton, pressed && styles.pressed]}>
          <Text style={styles.authCloseText}>إغلاق والرجوع للسيت أب</Text>
        </Pressable>
      </Pressable>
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


function CategorySelectCard({ category, selected, disabled, index, onPress, onInfo, compact = false }) {
  const imageSource = getCategoryImage(category);

  return (
    <Pressable
      onPress={() => {
        if (!disabled) {
          onPress();
        }
      }}
      style={({ pressed }) => [
        styles.categoryCard,
        compact && styles.categoryCardWebPhone,
        selected && styles.categoryCardSelected,
        disabled && styles.categoryCardDisabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <View style={[styles.setupCategoryInner, compact && styles.setupCategoryInnerWebPhone]}>
        <View pointerEvents="none" style={styles.setupCategoryGlow} />
        <View pointerEvents="none" style={styles.setupCategoryDots} />
        <View pointerEvents="none" style={styles.setupCategoryArcLeft} />
        <View pointerEvents="none" style={styles.setupCategoryArcRight} />

        <View style={styles.setupCategoryArtArea}>
          {imageSource ? (
            <Image source={imageSource} style={styles.categoryImage} resizeMode="cover" />
          ) : (
            <View style={styles.categoryFallback}>
              <MaterialCommunityIcons
                name={category.icon || 'cards-outline'}
                size={38}
                color={category.accent || ORANGE_LIGHT}
              />
            </View>
          )}
        </View>

        <View pointerEvents="none" style={[styles.setupCategoryTitleBar, compact && styles.setupCategoryTitleBarWebPhone]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.62}
            style={[styles.setupCategoryTitle, compact && styles.setupCategoryTitleWebPhone]}
          >
            {category.title}
          </Text>
        </View>

        {category.comingSoon && (
          <View pointerEvents="none" style={[styles.soonBadge, compact && styles.soonBadgeWebPhone]}>
            <Text style={styles.soonBadgeText}>قريباً</Text>
          </View>
        )}

        {disabled && !selected && !category.comingSoon && (
          <View pointerEvents="none" style={styles.lockOverlay}>
            <Text style={styles.lockText}>اخترت 6</Text>
          </View>
        )}
      </View>

      {selected ? (
        <View style={[styles.selectedMark, compact && styles.selectedMarkWebPhone]}>
          <MaterialCommunityIcons name="check-bold" size={20} color={NAVY} />
        </View>
      ) : (
        <View style={[styles.orderMark, compact && styles.orderMarkWebPhone]}>
          <Text style={styles.orderMarkText}>{index + 1}</Text>
        </View>
      )}

      <Pressable
        hitSlop={10}
        onPress={(event) => {
          event.stopPropagation?.();
          onInfo(category);
        }}
        style={({ pressed }) => [
          styles.hiddenInfoButton,
          compact && styles.hiddenInfoButtonWebPhone,
          pressed && styles.hiddenInfoButtonPressed
        ]}
      >
        <Text style={styles.hiddenInfoButtonText}>i</Text>
      </Pressable>
    </Pressable>
  );
}

function MiniInfo({ icon, title, text }) {
  return (
    <View style={styles.miniInfo}>
      <View style={styles.miniInfoIcon}>
        <MaterialCommunityIcons name={icon} size={20} color={ORANGE_LIGHT} />
      </View>

      <View style={styles.miniInfoTextBlock}>
        <Text style={styles.miniInfoTitle}>{title}</Text>
        <Text style={styles.miniInfoText}>{text}</Text>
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
        `اخترت: ${pack.title}\nالسعر المتوقع: ${pack.priceLabel}\n\nالدفع الحقيقي غير مربوط حالياً. للتجربة اشحن نفس الحساب من لوحة الأدمن.\nبعد ربط الدفع لاحقاً، هذه الباقة ستضيف ${pack.credits} ألعاب Premium تلقائياً.`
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
    <View style={styles.modalBackdrop} pointerEvents="auto">
      <Pressable style={styles.modalBackdropTap} onPress={onClose} />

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
                  !!purchasingPackageId && styles.disabledSoft,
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
            دفع حقيقي بأمان.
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


function getAuthDisplayName(user) {
  return (
    user?.user_metadata?.displayName ||
    user?.user_metadata?.fullName ||
    user?.user_metadata?.name ||
    user?.email?.split('@')?.[0] ||
    ''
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


export default function HintSetupScreen({
  game,
  authUser = null,
  premiumWallet = null,
  walletLoading = false,
  isAuthConfigured = false,
  onAuthSignIn,
  onAuthSignUp,
  onAuthGoogleSignIn,
  onAuthResetPassword,
  onPremiumPurchasePackage,
  onPremiumTestPurchase,
  onRefreshPremiumWallet,
  onStartHintGame,
  onLeave,
  publicAppUrl = ''
}) {
  const { width, height } = useWindowDimensions();
  const isWebPhonePortrait = Platform.OS === 'web' && width <= 560 && height >= width;

  const [serverCategories, setServerCategories] = useState([]);

  const fallbackCategories = useMemo(() => {
    return sortSetupCategories(HINT_CATEGORY_OPTIONS);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadServerCategories() {
      try {
        const response = await fetch(`${SERVER_URL}/admin/api/public-categories`);
        const data = await response.json();

        if (!mounted) return;

        if (data?.ok && Array.isArray(data.categories)) {
          setServerCategories(sortSetupCategories(data.categories));
        }
      } catch (error) {
        // لو السيرفر غير متاح، نرجع تلقائياً لملف shared المحلي.
      }
    }

    loadServerCategories();

    return () => {
      mounted = false;
    };
  }, []);

  const allCategories = useMemo(() => {
    return sortSetupCategories(serverCategories.length ? serverCategories : fallbackCategories);
  }, [serverCategories, fallbackCategories]);

  const selectableCategories = useMemo(() => {
    return allCategories.filter((category) => !category.comingSoon);
  }, [allCategories]);

  const [gameName, setGameName] = useState('');
  const [redTeamName, setRedTeamName] = useState('');
  const [blueTeamName, setBlueTeamName] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showSetupInfo, setShowSetupInfo] = useState(false);
  const [infoCategory, setInfoCategory] = useState(null);
  const [contentTier, setContentTier] = useState('FREE');
  const [showPremiumStore, setShowPremiumStore] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingPremiumAfterLogin, setPendingPremiumAfterLogin] = useState(false);
  const [shareInfo, setShareInfo] = useState(null);
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [topPopup, setTopPopup] = useState('howToPlay');
  const [isStartingGame, setIsStartingGame] = useState(false);
  const startResetTimerRef = useRef(null);

  const premiumCredits = Number(premiumWallet?.premiumGameCredits || 0);
  const premiumUnavailableReason = contentTier === 'PREMIUM'
    ? !authUser
      ? 'سجل دخول لاستخدام Premium.'
      : premiumCredits <= 0
        ? 'رصيدك صفر ألعاب Premium.'
        : ''
    : '';

  useEffect(() => {
    if (!authUser || !pendingPremiumAfterLogin) return;

    setShowAuthModal(false);
    setContentTier('PREMIUM');
    setShowPremiumStore(true);
    setPendingPremiumAfterLogin(false);
    onRefreshPremiumWallet?.();
  }, [authUser, pendingPremiumAfterLogin, onRefreshPremiumWallet]);

  useEffect(() => {
    return () => {
      if (startResetTimerRef.current) {
        clearTimeout(startResetTimerRef.current);
      }
    };
  }, []);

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
      await Linking.openURL('mailto:tarafalkhayt@gmail.com?subject=طرف الخيط');
    } catch (error) {
      Alert.alert('تواصل معنا', 'راسلنا على الإيميل:\ntarafalkhayt@gmail.com');
    }
  };

  const shareLobbyLink = () => {
    const inviteData = getInviteData();
    setShareInfo(inviteData);
  };

  const requestPremiumLogin = () => {
    setShowPremiumStore(false);
    setPendingPremiumAfterLogin(true);
    setShowAuthModal(true);
  };

  const selectPremiumTier = () => {
    if (!authUser) {
      setShowPremiumStore(false);
      setPendingPremiumAfterLogin(true);
      setShowAuthModal(true);
      return;
    }

    if (premiumCredits <= 0) {
      setContentTier('PREMIUM');
      setShowPremiumStore(true);
      return;
    }

    setContentTier('PREMIUM');
  };


  const toggleCategory = (categoryId) => {
    setSelectedCategories((current) => {
      if (current.includes(categoryId)) {
        return current.filter((id) => id !== categoryId);
      }

      if (current.length >= REQUIRED_CATEGORIES) {
        return current;
      }

      return [...current, categoryId];
    });
  };

  const pickRandomSix = () => {
    const pool = [...selectableCategories];
    const shuffled = pool
      .map((category) => ({ category, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map((item) => item.category.id)
      .slice(0, REQUIRED_CATEGORIES);

    setSelectedCategories(shuffled);
  };

  const canStart =
    gameName.trim().length >= 2 &&
    redTeamName.trim().length >= 2 &&
    blueTeamName.trim().length >= 2 &&
    selectedCategories.length === REQUIRED_CATEGORIES &&
    !premiumUnavailableReason;

  return (
    <View style={styles.screen}>
      <LobbyBackdrop />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <SetupTopBar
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
              <MaterialCommunityIcons name="cards-outline" size={16} color={NAVY} />
              <Text style={styles.modePillText}>تجهيز لوحة التحديات</Text>
            </View>
          </View>

          <AccountMiniCard
            authUser={authUser}
            premiumCredits={premiumCredits}
            walletLoading={walletLoading}
            onRefreshPremiumWallet={onRefreshPremiumWallet}
          />

          <View style={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroIcon}>
                <MaterialCommunityIcons name="view-dashboard-outline" size={32} color={ORANGE_LIGHT} />
              </View>

              <View style={styles.heroTextBlock}>
                <Text style={styles.title}>اختيار الفئات</Text>
                <Text style={styles.subtitle}>
                  كل الفئات تظهر هنا، حتى فئات قريباً. اختاروا 6 فئات جاهزة فقط للوحة اللعبة.
                </Text>
              </View>
            </View>

            <View style={styles.targetBadge}>
              <MaterialCommunityIcons name="target" size={17} color={NAVY} />
              <Text style={styles.targetText}>الفوز للفريق ألاعلى نقاط عند نهاية اللعبة</Text>
            </View>
          </View>

          <View style={styles.premiumModeBox}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <MaterialCommunityIcons name="star-four-points-outline" size={20} color={ORANGE_LIGHT} />
              </View>

              <View style={styles.sectionTextBlock}>
                <Text style={styles.boxTitle}>نوع اللعبة</Text>
                <Text style={styles.boxSub}>Free يعيد نفس الأسئلة المجانية، وPremium يستخدم رصيد لعبة واحدة لأسئلة جديدة.</Text>
              </View>
            </View>

            <View style={styles.tierSwitchRow}>
              <Pressable
                onPress={() => setContentTier('FREE')}
                style={({ pressed }) => [
                  styles.tierCard,
                  contentTier === 'FREE' && styles.tierCardSelected,
                  pressed && styles.pressed
                ]}
              >
                <MaterialCommunityIcons name="lock-open-outline" size={22} color={contentTier === 'FREE' ? NAVY : ORANGE_LIGHT} />
                <Text style={[styles.tierTitle, contentTier === 'FREE' && styles.tierTitleSelected]}>Free</Text>
                <Text style={[styles.tierSub, contentTier === 'FREE' && styles.tierSubSelected]}>مفتوحة للجميع</Text>
              </Pressable>

              <Pressable
                onPress={selectPremiumTier}
                style={({ pressed }) => [
                  styles.tierCard,
                  contentTier === 'PREMIUM' && styles.tierCardSelected,
                  pressed && styles.pressed
                ]}
              >
                <MaterialCommunityIcons name="crown-outline" size={22} color={contentTier === 'PREMIUM' ? NAVY : ORANGE_LIGHT} />
                <Text style={[styles.tierTitle, contentTier === 'PREMIUM' && styles.tierTitleSelected]}>Premium</Text>
                <Text style={[styles.tierSub, contentTier === 'PREMIUM' && styles.tierSubSelected]}>
                  الرصيد: {walletLoading ? '...' : premiumCredits}
                </Text>
              </Pressable>
            </View>

            {!!premiumUnavailableReason && (
              <Text style={styles.premiumWarning}>{premiumUnavailableReason}</Text>
            )}

            {contentTier === 'PREMIUM' && (
              <Pressable
                onPress={() => (authUser ? setShowPremiumStore(true) : requestPremiumLogin())}
                style={({ pressed }) => [styles.premiumRechargeButton, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons name="crown-outline" size={18} color={NAVY} />
                <Text style={styles.premiumRechargeButtonText}>
                  {premiumCredits > 0 ? 'شحن رصيد إضافي' : 'شحن رصيد Premium'}
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.setupBox}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <MaterialCommunityIcons name="account-group-outline" size={20} color={ORANGE_LIGHT} />
              </View>

              <View style={styles.sectionTextBlock}>
                <Text style={styles.boxTitle}>اسم اللعبة والفرق</Text>
                <Text style={styles.boxSub}>اكتبوا اسم اللعبة واسم الفريقين قبل بدء اللعب</Text>
              </View>
            </View>

            <View style={styles.fieldsGrid}>
              <TeamNameField
                label="الفريق الأول"
                value={redTeamName}
                onChangeText={setRedTeamName}
                icon="flag-variant"
                accent="#D93A3A"
              />

              <TeamNameField
                label="اسم اللعبة"
                value={gameName}
                onChangeText={setGameName}
                icon="gamepad-variant-outline"
                accent={ORANGE_LIGHT}
                placeholder="مثلاً: تحدي العائلة"
                maxLength={24}
                containerStyle={styles.gameNameField}
              />

              <TeamNameField
                label="الفريق الثاني"
                value={blueTeamName}
                onChangeText={setBlueTeamName}
                icon="shield-outline"
                accent="#2E6BFF"
              />
            </View>
          </View>

          <View style={styles.categoryBox}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <MaterialCommunityIcons name="view-grid-plus-outline" size={20} color={ORANGE_LIGHT} />
              </View>

              <View style={styles.sectionTextBlock}>
                <Text style={styles.boxTitle}>اختاروا 6 فئات</Text>
                <Text style={styles.boxSub}>
                  المختار الآن {selectedCategories.length} من {REQUIRED_CATEGORIES} — فئات قريباً ظاهرة فقط
                </Text>
              </View>
            </View>

            <View style={styles.categoryActionsRow}>
              <Pressable style={styles.randomButton} onPress={pickRandomSix}>
                <MaterialCommunityIcons name="shuffle-variant" size={17} color={NAVY} />
                <Text style={styles.randomButtonText}>اختيار عشوائي</Text>
              </Pressable>

              <View style={styles.counterPill}>
                <Text style={styles.counterText}>
                  {selectedCategories.length}/{REQUIRED_CATEGORIES}
                </Text>
              </View>
            </View>

            <View style={[styles.categoryGrid, isWebPhonePortrait && styles.categoryGridWebPhone]}>
              {allCategories.map((category, index) => {
                const selected = selectedCategories.includes(category.id);
                const disabled = category.comingSoon || (!selected && selectedCategories.length >= REQUIRED_CATEGORIES);

                return (
                  <CategorySelectCard
                    key={category.id}
                    category={category}
                    index={index}
                    selected={selected}
                    disabled={disabled}
                    onPress={() => toggleCategory(category.id)}
                    onInfo={setInfoCategory}
                    compact={isWebPhonePortrait}
                  />
                );
              })}
            </View>
          </View>

          <View style={styles.rulesBox}>
            <MiniInfo
              icon="numeric-6-box-multiple-outline"
              title="٦ فئات فقط"
              text="كل الفئات تظهر هنا، لكن تختاروا فقط 6 فئات جاهزة للعب."
            />

            <MiniInfo
              icon="format-list-numbered-rtl"
              title="خانات باسم الفرق"
              text="كل فئة فيها 20 و40 و60 لكل فريق حسب أسماء الفرق."
            />

            <MiniInfo
              icon="lock-check-outline"
              title="اللعب عادل"
              text="كل فريق يحصل على نفس عدد الأسئلة ونفس مستويات النقاط في كل فئة."
            />
          </View>

          <View style={styles.inlineActions}>
            <View style={styles.bottomRow}>
              <View style={styles.bottomItem}>
                <AppButton
                  title={isStartingGame ? 'جاري تحميل اللعبة...' : 'ابدأ اللعبة'}
                  variant="navy"
                  disabled={!canStart || isStartingGame}
                  onPress={() => {
                    if (premiumUnavailableReason) {
                      Alert.alert('Premium', premiumUnavailableReason);
                      return;
                    }

                    setIsStartingGame(true);

                    try {
                      onStartHintGame({
                        gameName,
                        redTeamName,
                        blueTeamName,
                        selectedCategories,
                        selectedCategoryIds: selectedCategories,
                        contentTier
                      });

                      if (startResetTimerRef.current) {
                        clearTimeout(startResetTimerRef.current);
                      }

                      startResetTimerRef.current = setTimeout(() => {
                        setIsStartingGame(false);
                        startResetTimerRef.current = null;
                      }, 8000);
                    } catch (error) {
                      setIsStartingGame(false);
                      Alert.alert('تنبيه', error?.message || 'تعذر بدء اللعبة.');
                    }
                  }}
                />
              </View>

              <View style={styles.bottomItem}>
                <AppButton title="الخروج" variant="ghost" onPress={onLeave} />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CategoryInfoModal
        category={infoCategory}
        onClose={() => setInfoCategory(null)}
      />

      <TopBarPopup
        type={topPopup}
        variant="hintSetup"
        inviteData={getInviteData()}
        onShare={() => shareInviteNow(getInviteData().shareText)}
        onContact={openSupportEmail}
        onClose={() => setTopPopup(null)}
      />

      <PremiumStoreModal
        visible={showPremiumStore}
        authUser={authUser}
        premiumWallet={premiumWallet}
        walletLoading={walletLoading}
        onRefreshPremiumWallet={onRefreshPremiumWallet}
        onPurchasePackage={onPremiumPurchasePackage || onPremiumTestPurchase}
        onRequireLogin={requestPremiumLogin}
        onClose={() => setShowPremiumStore(false)}
      />

      <AuthModal
        visible={showAuthModal}
        isAuthConfigured={isAuthConfigured}
        onSignIn={onAuthSignIn}
        onSignUp={onAuthSignUp}
        onGoogleSignIn={onAuthGoogleSignIn}
        onResetPassword={onAuthResetPassword}
        afterSuccess={() => {
          if (pendingPremiumAfterLogin) {
            setContentTier('PREMIUM');
          }
        }}
        onClose={() => setShowAuthModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: ORANGE, position: 'relative' },
  content: {
    flexGrow: 1,
    width: '100%',
    paddingTop: 0,
    paddingHorizontal: 18,
    paddingBottom: 32,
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
    marginTop: 8,
    marginBottom: 4
  },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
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
    color: NAVY,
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
    shadowColor: '#07142E',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4
  },

  accountAvatar: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: CREAM,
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

  heroCard: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: NAVY,
    padding: 13,
    gap: 10,
    shadowColor: '#081735',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6
  },
  heroTopRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12
  },
  heroIcon: {
    width: 50,
    height: 50,
    borderRadius: 22,
    borderWidth: 1.4,
    borderColor: 'rgba(255,138,31,0.36)',
    backgroundColor: 'rgba(255,138,31,0.12)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroTextBlock: { flex: 1, alignItems: 'flex-end' },
  title: {
    color: WHITE,
    fontSize: 28,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  subtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 21,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2
  },
  targetBadge: {
    alignSelf: 'flex-end',
    minHeight: 34,
    borderRadius: 999,
    backgroundColor: ORANGE_LIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12
  },
  targetText: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  premiumModeBox: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 13,
    gap: 12,
    shadowColor: '#081735',
    shadowOpacity: 0.16,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5
  },
  tierSwitchRow: {
    flexDirection: 'row-reverse',
    gap: 10
  },
  tierCard: {
    flex: 1,
    minHeight: 92,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,138,31,0.34)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12
  },
  tierCardSelected: {
    backgroundColor: ORANGE_LIGHT,
    borderColor: 'rgba(255,255,255,0.55)'
  },
  tierTitle: {
    color: WHITE,
    fontSize: 18,
    fontWeight: '900',
    writingDirection: 'rtl',
    marginTop: 5
  },
  tierTitleSelected: {
    color: NAVY
  },
  tierSub: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 12,
    fontWeight: '800',
    writingDirection: 'rtl',
    marginTop: 3,
    textAlign: 'center'
  },
  tierSubSelected: {
    color: NAVY
  },
  premiumWarning: {
    color: '#FFD2D2',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  setupBox: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 13,
    gap: 12,
    shadowColor: '#081735',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5
  },
  categoryBox: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 12,
    gap: 12,
    shadowColor: '#081735',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5
  },
  sectionHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 15,
    backgroundColor: 'rgba(255,138,31,0.14)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,138,31,0.28)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  sectionTextBlock: { flex: 1, alignItems: 'flex-end' },
  boxTitle: {
    color: WHITE,
    fontSize: 17,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'right'
  },
  boxSub: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 12,
    fontWeight: '800',
    writingDirection: 'rtl',
    textAlign: 'right',
    marginTop: 2
  },
fieldsGrid: {
  flexDirection: 'row-reverse',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: 12,
  justifyContent: 'space-between',
  width: '100%'
},

fieldBlock: {
  flexGrow: 1,
  flexShrink: 1,
  flexBasis: 220,
  minWidth: 220,
  maxWidth: '100%',
  gap: 6
},

gameNameField: {
  flexGrow: 1.08
},
  fieldLabel: {
    color: 'rgba(255,255,255,0.80)',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },
  inputShell: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1.3,
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10
  },
  input: {
    flex: 1,
    color: WHITE,
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl',
    paddingVertical: 10
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  categoryActionsRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  randomButton: {
    minHeight: 40,
    borderRadius: 999,
    backgroundColor: CREAM,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13
  },
  randomButtonText: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  authModalSmallTitle: {
  color: '#FFFFFF',
  fontSize: 22,
  fontWeight: '900',
  textAlign: 'center',
  writingDirection: 'rtl',
  marginBottom: 4
},
  counterPill: {
    minWidth: 66,
    minHeight: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  counterText: {
    color: ORANGE_LIGHT,
    fontSize: 14,
    fontWeight: '900'
  },
  categoryGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14
  },
  categoryGridWebPhone: {
    justifyContent: 'space-between',
    columnGap: 6,
    rowGap: 10,
    width: '100%'
  },
  categoryCard: {
    width: 158,
    height: 202,
    borderRadius: 22,
    overflow: 'visible',
    position: 'relative',
    backgroundColor: 'transparent',
    shadowColor: '#020617',
    shadowOpacity: 0.15,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4
  },
  categoryCardWebPhone: {
    width: '31.5%',
    height: 148,
    borderRadius: 17,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3
  },
  setupCategoryInner: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#061B3F',
    backgroundColor: '#21008B',
    overflow: 'hidden',
    position: 'relative'
  },
  setupCategoryInnerWebPhone: {
    borderRadius: 17,
    borderWidth: 2
  },
  setupCategoryGlow: {
    position: 'absolute',
    top: -30,
    left: -20,
    width: 140,
    height: 120,
    borderRadius: 999,
    backgroundColor: 'rgba(102,70,255,0.26)'
  },
  setupCategoryDots: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.045)'
  },
  setupCategoryArcLeft: {
    position: 'absolute',
    left: -24,
    bottom: 47,
    width: 80,
    height: 50,
    borderTopRightRadius: 52,
    backgroundColor: 'rgba(113,58,255,0.36)'
  },
  setupCategoryArcRight: {
    position: 'absolute',
    right: -22,
    bottom: 48,
    width: 70,
    height: 48,
    borderTopLeftRadius: 50,
    backgroundColor: 'rgba(113,58,255,0.28)'
  },
  setupCategoryArtArea: {
    flex: 1,
    width: '100%',
    backgroundColor: '#061527',
    overflow: 'hidden'
  },
  categoryImage: {
    width: '100%',
    height: '100%'
  },
  setupCategoryTitleBar: {
    height: 54,
    backgroundColor: ORANGE,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8
  },
  setupCategoryTitleBarWebPhone: {
    height: 38,
    paddingHorizontal: 4
  },
  setupCategoryTitle: {
    color: WHITE,
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    textShadowColor: 'rgba(0,0,0,0.24)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3
  },
  setupCategoryTitleWebPhone: {
    fontSize: 14,
    lineHeight: 18,
    textShadowRadius: 2
  },
  categoryShade: {
    display: 'none'
  },
  categoryFallback: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8
  },
  categoryFallbackText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },
  categoryCardSelected: {
    transform: [{ scale: 1.02 }],
    shadowOpacity: 0.28,
    shadowRadius: 13,
    elevation: 8
  },
  categoryCardDisabled: {
    opacity: 0.45
  },
  selectedMark: {
    position: 'absolute',
    top: -7,
    right: -7,
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#FFD166',
    borderWidth: 3,
    borderColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 9,
    zIndex: 30
  },
  selectedMarkWebPhone: {
    top: -5,
    right: -5,
    width: 30,
    height: 30,
    borderWidth: 2
  },
  orderMark: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.96)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30
  },
  orderMarkWebPhone: {
    top: -4,
    right: -4,
    minWidth: 23,
    height: 23,
    borderWidth: 1.5
  },
  orderMarkText: {
    color: WHITE,
    fontSize: 10,
    fontWeight: '900'
  },
  hiddenInfoButton: {
    position: 'absolute',
    top: -5,
    left: -5,
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: '#096CE8',
    borderWidth: 2,
    borderColor: '#1AD7FF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#020617',
    shadowOpacity: 0.36,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 20,
    zIndex: 50
  },
  hiddenInfoButtonWebPhone: {
    top: -4,
    left: -4,
    width: 23,
    height: 23,
    borderWidth: 1.5
  },
  hiddenInfoButtonText: {
    color: WHITE,
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    textAlign: 'center'
  },
  hiddenInfoButtonPressed: {
    transform: [{ scale: 0.96 }]
  },

  soonBadge: {
    position: 'absolute',
    left: 8,
    bottom: 62,
    minHeight: 28,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.92)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    zIndex: 28
  },
  soonBadgeWebPhone: {
    left: 5,
    bottom: 43,
    minHeight: 21,
    paddingHorizontal: 7
  },
  soonBadgeText: {
    color: WHITE,
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  lockOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
    backgroundColor: 'rgba(16,42,99,0.30)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25
  },
  lockText: {
    color: WHITE,
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.86)',
    overflow: 'hidden'
  },

  rulesBox: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'stretch'
  },
  miniInfo: {
    flex: 1,
    minWidth: 240,
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(16,42,99,0.86)',
    padding: 12,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10
  },
  miniInfoIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: 'rgba(255,138,31,0.14)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  miniInfoTextBlock: {
    flex: 1,
    alignItems: 'flex-end'
  },
  miniInfoTitle: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'right'
  },
  miniInfoText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 19,
    writingDirection: 'rtl',
    textAlign: 'right',
    marginTop: 2
  },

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
    zIndex: 9999,
    elevation: 9999
  },
  modalBackdropTap: {
    ...StyleSheet.absoluteFillObject
  },
  modalCard: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 28,
    backgroundColor: WHITE,
    padding: 20,
    gap: 12,
    alignItems: 'center'
  },
  modalTitle: {
    color: NAVY,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },
  
  modalComingSoon: {
    minHeight: 30,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  modalComingSoonText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  modalBody: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 25,
    textAlign: 'center',
    writingDirection: 'rtl'
  },
  modalButton: {
    minWidth: 140,
    minHeight: 48,
    borderRadius: 18,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    marginTop: 4
  },
  modalButtonText: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '900',
    writingDirection: 'rtl'
  },


  premiumRechargeButton: {
    alignSelf: 'flex-end',
    minHeight: 42,
    borderRadius: 999,
    backgroundColor: ORANGE_LIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 15,
    marginTop: 4
  },
  premiumRechargeButtonText: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  premiumStoreCard: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 30,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12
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
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  premiumPackagesList: {
    gap: 10
  },
  authModalBodyWhite: {
  color: '#FFFFFF'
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
    fontSize: 13,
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
    color: 'rgba(255,255,255,0.66)',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    writingDirection: 'rtl',
    textAlign: 'center',
    marginTop: 12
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


  authModalCard: {
    width: '100%',
    maxWidth: 460,
    borderRadius: 28,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 18,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.30,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10
  },
  authFieldBlock: {
    width: '100%',
    gap: 6
  },
  authFieldLabel: {
    color: 'rgba(255,255,255,0.80)',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },
  authInputShell: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1.3,
    borderColor: 'rgba(255,138,31,0.34)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10
  },
  authInput: {
    flex: 1,
    color: WHITE,
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl',
    paddingVertical: 10
  },
  authIconBox: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.34)',
    backgroundColor: 'rgba(255,138,31,0.12)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  authErrorText: {
    color: '#FFB3B3',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },
  authNoticeText: {
    color: '#B9F7C9',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },
  authHintText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: -4,
    marginBottom: 2
  },
  authSubmitButton: {
    minHeight: 50,
    borderRadius: 18,
    backgroundColor: ORANGE_LIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16
  },
  authSubmitButtonText: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  authSwitchButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  authSwitchText: {
    color: '#F8E8B7',
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  authCloseButton: {
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center'
  },
  authCloseText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 13,
    fontWeight: '800',
    writingDirection: 'rtl'
  },
  disabledSoft: {
    opacity: 0.55
  },
  infoSelectableText: {
    width: '100%',
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 25,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: '#FFF7EA'
  },
  infoNote: {
    color: '#4B5563',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 19,
    textAlign: 'center',
    writingDirection: 'rtl'
  },
  infoActionsRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  infoActionButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 18,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18
  },
  infoActionButtonText: {
    color: WHITE,
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  inlineActions: {
    gap: 10,
    marginTop: 2
  },
  bottomRow: {
    flexDirection: 'row-reverse',
    gap: 10
  },
  bottomItem: { flex: 1 },
  pressed: {
    transform: [{ scale: 0.985 }]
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
    paddingHorizontal: 18,
    paddingVertical: 20
  },

  topPopupBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },

  topPopupCard: {
    width: '94%',
    maxWidth: 430,
    maxHeight: '86%',
    borderRadius: 28,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: NAVY,
    padding: 16,
    alignItems: 'center',
    gap: 9,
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
    width: 52,
    height: 52,
    borderRadius: 20,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1
  },

  topPopupTitle: {
    color: WHITE,
    fontSize: 22,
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
    maxHeight: 156,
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
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '900',
    fontFamily: 'monospace',
    letterSpacing: 1.2,
    textAlign: 'center'
  },

  topPopupLink: {
    width: '100%',
    maxWidth: 340,
    color: WHITE,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'ltr',
    lineHeight: 16,
    flexShrink: 1
  },

  topPopupHint: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 17
  },

  topPopupRulesScroll: {
    width: '100%',
    maxHeight: 220,
    flexShrink: 1
  },

  topPopupRulesContent: {
    gap: 9,
    paddingBottom: 4
  },

  topPopupRuleRow: {
    width: '100%',
    minHeight: 44,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 8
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
    lineHeight: 19
  },

  topPopupActions: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 8,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    paddingHorizontal: 2,
    overflow: 'hidden',
    flexShrink: 0
  },

  topPopupPrimaryButton: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 42,
    borderRadius: 16,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    alignSelf: 'stretch'
  },

  topPopupPrimaryText: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

  topPopupGhostButton: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 42,
    borderRadius: 16,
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
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

});
