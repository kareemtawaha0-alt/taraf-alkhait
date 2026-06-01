import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io } from 'socket.io-client';
import { getInitialLobbyCodeFromUrl } from './src/utils/inviteLink';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { SOCKET_EVENTS, GAME_STATUS, GAME_TYPES } from '@almokhber/shared';
import { getServerUrl } from './src/config/server';
import { COLORS } from './src/theme/colors';
import LobbyScreen from './src/screens/LobbyScreen';
import RoleSelectionScreen from './src/screens/RoleSelectionScreen';
import GameScreen from './src/screens/GameScreen';
import HintSetupScreen from './src/screens/HintSetupScreen';
import HintGameScreen from './src/screens/HintGameScreen';
import { leaveVoiceSession } from './src/services/voiceSession';
import { supabase, isSupabaseConfigured } from './src/services/supabaseClient';
import { Asset } from 'expo-asset';
import { CATEGORY_IMAGES } from './src/assets/categories';


const SESSION_KEY = 'almokhber.session.v1';

let categoryImagesPreloadStarted = false;

async function preloadCategoryImagesInBackground() {
  if (categoryImagesPreloadStarted) return;

  categoryImagesPreloadStarted = true;

  try {
    const images = Array.from(
      new Set(Object.values(CATEGORY_IMAGES).filter(Boolean))
    );

    await Promise.all(
      images.map((image) => Asset.fromModule(image).downloadAsync())
    );
  } catch (error) {
    console.warn('[category-images-preload] failed:', error?.message || error);
  }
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

function makeClientId() {
  return `client_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

async function saveSession(nextSession) {
  try {
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        clientId: nextSession.clientId,
        nickname: nextSession.nickname || '',
        lobbyCode: nextSession.lobbyCode || '',
        isDisplayMode: nextSession.isDisplayMode === true
      })
    );
  } catch (_) {}
}

function RejoinPlayerModal({ visible, message, candidates, onSelect, onClose }) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.rejoinLayer}>
        <View style={styles.rejoinCard}>
          <Text style={styles.rejoinTitle}>الرجوع للعبة</Text>
          <Text style={styles.rejoinMessage}>
            {message || 'اختر اسمك السابق حتى ترجع لنفس الفريق والدور.'}
          </Text>

          <ScrollView
            style={styles.rejoinList}
            contentContainerStyle={styles.rejoinListContent}
            showsVerticalScrollIndicator={false}
          >
            {(candidates || []).map((candidate) => (
              <Pressable
                key={`${candidate.id || candidate.clientId}`}
                onPress={() => onSelect?.(candidate)}
                style={({ pressed }) => [
                  styles.rejoinCandidateButton,
                  pressed && styles.rejoinPressed
                ]}
              >
                <Text numberOfLines={1} style={styles.rejoinCandidateName}>
                  {candidate.nickname || 'لاعب سابق'}
                </Text>
                <Text numberOfLines={1} style={styles.rejoinCandidateMeta}>
                  {candidate.roleLabel || 'لاعب'} {candidate.teamName || ''}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.rejoinCloseButton, pressed && styles.rejoinPressed]}
          >
            <Text style={styles.rejoinCloseText}>إلغاء</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function PasswordResetModal({
  visible,
  loading,
  error,
  notice,
  password,
  confirmPassword,
  onChangePassword,
  onChangeConfirmPassword,
  onSubmit,
  onClose
}) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.rejoinLayer}>
        <View style={styles.rejoinCard}>
          <Text style={styles.rejoinTitle}>تغيير كلمة السر</Text>
          <Text style={styles.rejoinMessage}>
            اكتب كلمة سر جديدة لحسابك. بعد الحفظ تقدر تستخدم نفس الحساب ورصيد Premium.
          </Text>

          <View style={styles.passwordResetFieldBlock}>
            <Text style={styles.passwordResetLabel}>كلمة السر الجديدة</Text>
            <TextInput
              value={password}
              onChangeText={onChangePassword}
              placeholder="6 أحرف على الأقل"
              placeholderTextColor="rgba(255,255,255,0.42)"
              style={styles.passwordResetInput}
              textAlign="right"
              autoCapitalize="none"
              secureTextEntry
            />
          </View>

          <View style={styles.passwordResetFieldBlock}>
            <Text style={styles.passwordResetLabel}>تأكيد كلمة السر</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={onChangeConfirmPassword}
              placeholder="أعد كتابة كلمة السر"
              placeholderTextColor="rgba(255,255,255,0.42)"
              style={styles.passwordResetInput}
              textAlign="right"
              autoCapitalize="none"
              secureTextEntry
            />
          </View>

          {!!notice && <Text style={styles.passwordResetNotice}>{notice}</Text>}
          {!!error && <Text style={styles.passwordResetError}>{error}</Text>}

          <Pressable
            disabled={loading}
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.passwordResetPrimaryButton,
              loading && styles.passwordResetDisabled,
              pressed && !loading && styles.rejoinPressed
            ]}
          >
            <Text style={styles.passwordResetPrimaryText}>
              {loading ? 'جاري الحفظ...' : 'حفظ كلمة السر الجديدة'}
            </Text>
          </Pressable>

          <Pressable
            disabled={loading}
            onPress={onClose}
            style={({ pressed }) => [styles.rejoinCloseButton, pressed && !loading && styles.rejoinPressed]}
          >
            <Text style={styles.rejoinCloseText}>إغلاق</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}


export default function App() {
  const serverUrl = useMemo(() => getServerUrl(), []);

  const socketRef = useRef(null);
  const pendingEmitRef = useRef(null);
  const leavingRef = useRef(false);
  const nicknameRef = useRef('');
  const lobbyCodeRef = useRef('');

  const [socketReady, setSocketReady] = useState(false);
  const [screen, setScreen] = useState('lobby');
  const [clientId, setClientId] = useState(null);
  const [nickname, setNickname] = useState('');
  const [lobbyCode, setLobbyCode] = useState('');
  const [game, setGame] = useState(null);
  const [error, setError] = useState('');
  const [isDisplayMode, setIsDisplayMode] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [premiumWallet, setPremiumWallet] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [rejoinPrompt, setRejoinPrompt] = useState(null);
  const [passwordResetVisible, setPasswordResetVisible] = useState(false);
  const [passwordResetValue, setPasswordResetValue] = useState('');
  const [passwordResetConfirm, setPasswordResetConfirm] = useState('');
  const [passwordResetError, setPasswordResetError] = useState('');
  const [passwordResetNotice, setPasswordResetNotice] = useState('');
  const [passwordResetLoading, setPasswordResetLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      preloadCategoryImagesInBackground();
    }, 1800);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    nicknameRef.current = nickname;
  }, [nickname]);

  useEffect(() => {
    lobbyCodeRef.current = lobbyCode;
  }, [lobbyCode]);

  const currentPlayer = useMemo(() => {
    if (!game || !clientId) return null;
    return game.players.find((player) => player.clientId === clientId) || null;
  }, [game, clientId]);

  useEffect(() => {
    async function boot() {
      const inviteCode = await getInitialLobbyCodeFromUrl();
      const stored = await AsyncStorage.getItem(SESSION_KEY);

      if (stored) {
        try {
          const parsed = JSON.parse(stored);

          setClientId(parsed.clientId || makeClientId());
          setNickname(parsed.nickname || '');
          setLobbyCode(inviteCode || parsed.lobbyCode || '');
          setIsDisplayMode(inviteCode ? false : parsed.isDisplayMode === true);
        } catch (_) {
          setClientId(makeClientId());
          setLobbyCode(inviteCode || '');
        }
      } else {
        setClientId(makeClientId());
        setLobbyCode(inviteCode || '');
      }

      setScreen('lobby');
    }

    boot().catch(() => {
      setClientId(makeClientId());
      setLobbyCode('');
      setScreen('lobby');
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let mounted = true;
    setAuthLoading(true);

    supabase.auth.getSession()
      .then(({ data }) => {
        if (!mounted) return;

        setAuthUser(data?.session?.user || null);

        const isUpdatePasswordUrl =
          typeof window !== 'undefined' &&
          window.location?.search?.includes('mode=update-password');

        if (data?.session && isUpdatePasswordUrl) {
          setPasswordResetVisible(true);
          setPasswordResetValue('');
          setPasswordResetConfirm('');
          setPasswordResetError('');
          setPasswordResetNotice('');
        }
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      setAuthUser(session?.user || null);

      if (event === 'PASSWORD_RECOVERY') {
        setPasswordResetVisible(true);
        setPasswordResetValue('');
        setPasswordResetConfirm('');
        setPasswordResetError('');
        setPasswordResetNotice('');
      }
    });

    return () => {
      mounted = false;
      data?.subscription?.unsubscribe?.();
    };
  }, []);

  const loadPremiumWallet = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setPremiumWallet(null);
      return null;
    }

    setWalletLoading(true);

    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;

      if (!token) {
        setPremiumWallet(null);
        return null;
      }

      const response = await fetch(`${serverUrl}/api/me/wallet`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || payload.ok === false) {
        throw new Error(payload.message || 'تعذر تحميل رصيد Premium.');
      }

      setPremiumWallet(payload.wallet || null);
      return payload.wallet || null;
    } catch (error) {
      console.warn('[premium-wallet] failed:', error?.message || error);
      setPremiumWallet(null);
      return null;
    } finally {
      setWalletLoading(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    if (authUser) {
      loadPremiumWallet();
    } else {
      setPremiumWallet(null);
      setWalletLoading(false);
    }
  }, [authUser, loadPremiumWallet]);


  const purchasePremiumPackage = useCallback(async (productId, options = {}) => {
    const discountCode = typeof options === 'string'
      ? options
      : String(options?.discountCode || '').trim().toUpperCase();

    if (!isSupabaseConfigured || !supabase) {
      throw new Error('إعدادات Supabase غير موجودة.');
    }

    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token || '';

    if (!token) {
      throw new Error('جلسة الدخول انتهت. سجل دخول مرة ثانية.');
    }

    setWalletLoading(true);

    try {
      const response = await fetch(`${serverUrl}/api/payments/lemon/create-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          productId,
          discountCode: discountCode || undefined
        })
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || payload.ok === false) {
        throw new Error(payload.message || 'تعذر إنشاء رابط الدفع.');
      }

      const checkoutUrl = payload.checkoutUrl || payload.url;

      if (!checkoutUrl) {
        throw new Error('لم يصل رابط دفع صالح من السيرفر.');
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.assign(checkoutUrl);
      } else {
        await Linking.openURL(checkoutUrl);
      }

      return payload;
    } finally {
      setWalletLoading(false);
    }
  }, [serverUrl]);


  const signInWithEmail = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('إعدادات Supabase غير موجودة في client/.env');
    }

    setAuthLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: String(email || '').trim().toLowerCase(),
        password: String(password || '')
      });

      if (authError) throw authError;

      setAuthUser(data?.user || data?.session?.user || null);
      setTimeout(() => {
        loadPremiumWallet();
      }, 0);
      return data;
    } finally {
      setAuthLoading(false);
    }
  }, [loadPremiumWallet]);

  const signUpWithEmail = useCallback(async ({ displayName, email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('إعدادات Supabase غير موجودة في client/.env');
    }

    setAuthLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email: String(email || '').trim().toLowerCase(),
        password: String(password || ''),
        options: {
          data: {
            displayName: String(displayName || '').trim()
          }
        }
      });

      if (authError) throw authError;

      setAuthUser(data?.user || data?.session?.user || null);
      setTimeout(() => {
        loadPremiumWallet();
      }, 0);
      return data;
    } finally {
      setAuthLoading(false);
    }
  }, [loadPremiumWallet]);

  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('إعدادات Supabase غير موجودة في client/.env');
    }

    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin.replace(/\/$/, '')
        : String(process.env.EXPO_PUBLIC_APP_URL || process.env.EXPO_PUBLIC_WEB_URL || '').replace(/\/$/, '');

    setAuthLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: origin ? { redirectTo: origin } : undefined
      });

      if (authError) throw authError;

      return data;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const sendPasswordResetEmail = useCallback(async ({ email }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('إعدادات Supabase غير موجودة في client/.env');
    }

    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail) {
      throw new Error('اكتب الإيميل أولاً.');
    }

    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin.replace(/\/$/, '')
        : String(process.env.EXPO_PUBLIC_APP_URL || '').replace(/\/$/, '');

    const redirectTo = origin ? `${origin}/?mode=update-password` : undefined;

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      cleanEmail,
      redirectTo ? { redirectTo } : undefined
    );

    if (resetError) throw resetError;

    return true;
  }, []);

  const closePasswordResetModal = useCallback(() => {
    setPasswordResetVisible(false);
    setPasswordResetValue('');
    setPasswordResetConfirm('');
    setPasswordResetError('');
    setPasswordResetNotice('');
    setPasswordResetLoading(false);
  }, []);

  const submitPasswordReset = useCallback(async () => {
    const nextPassword = String(passwordResetValue || '').trim();
    const confirmPassword = String(passwordResetConfirm || '').trim();

    if (!isSupabaseConfigured || !supabase) {
      setPasswordResetError('إعدادات Supabase غير موجودة في client/.env');
      return;
    }

    if (nextPassword.length < 6) {
      setPasswordResetError('كلمة السر لازم تكون 6 أحرف على الأقل.');
      setPasswordResetNotice('');
      return;
    }

    if (nextPassword !== confirmPassword) {
      setPasswordResetError('تأكيد كلمة السر غير مطابق.');
      setPasswordResetNotice('');
      return;
    }

    setPasswordResetLoading(true);
    setPasswordResetError('');
    setPasswordResetNotice('');

    try {
      const { data, error: updateError } = await supabase.auth.updateUser({
        password: nextPassword
      });

      if (updateError) throw updateError;

      setAuthUser(data?.user || authUser || null);
      setPasswordResetNotice('تم تغيير كلمة السر بنجاح.');
      setPasswordResetValue('');
      setPasswordResetConfirm('');

      setTimeout(() => {
        closePasswordResetModal();
      }, 900);
    } catch (error) {
      setPasswordResetError(error?.message || 'تعذر تغيير كلمة السر.');
    } finally {
      setPasswordResetLoading(false);
    }
  }, [
    authUser,
    closePasswordResetModal,
    passwordResetConfirm,
    passwordResetValue
  ]);

  const signOutAuth = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;

    setAuthLoading(true);

    try {
      const { error: authError } = await supabase.auth.signOut();
      if (authError) throw authError;
      setAuthUser(null);
      setPremiumWallet(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const flushPendingEmit = useCallback((socket) => {
    const pending = pendingEmitRef.current;

    if (!pending || !socket || !socket.connected) return false;

    pendingEmitRef.current = null;
    setError('');
    socket.emit(pending.event, pending.payload);

    return true;
  }, []);

  useEffect(() => {
    if (!clientId) return undefined;

    const socket = io(serverUrl, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 700
    });

    socketRef.current = socket;

    socket.on('connect', async () => {
      setSocketReady(true);

      const flushed = flushPendingEmit(socket);
      if (flushed) return;

      try {
        const stored = await AsyncStorage.getItem(SESSION_KEY);
        if (!stored) return;

        const parsed = JSON.parse(stored);

        if (parsed?.clientId && parsed?.lobbyCode) {
          socket.emit(SOCKET_EVENTS.RECONNECT_PLAYER, {
            clientId: parsed.clientId,
            lobbyCode: parsed.lobbyCode,
            nickname: parsed.isDisplayMode ? 'شاشة عرض' : parsed.nickname || '',
            isDisplayMode: parsed.isDisplayMode === true,
            displayOnly: parsed.isDisplayMode === true
          });
        }
      } catch (_) {}
    });

    socket.on('disconnect', () => {
      setSocketReady(false);
    });

    const handleState = (state) => {
      if (leavingRef.current) return;

      setGame(state);
      setLobbyCode(state.lobbyCode);

      const me = state.players.find((player) => player.clientId === clientId);
      const nextNickname = me?.nickname || nicknameRef.current || '';

      if (nextNickname) {
        setNickname(nextNickname);
      }

      saveSession({
        clientId,
        nickname: nextNickname,
        lobbyCode: state.lobbyCode,
        isDisplayMode
      });

      if (state.gameType === GAME_TYPES.HINT) {
        if (state.status === GAME_STATUS.PLAYING || state.status === GAME_STATUS.FINISHED) {
          setScreen('hintGame');
        } else {
          setScreen('hintSetup');
        }
        return;
      }

      if (state.status === GAME_STATUS.PLAYING || state.status === GAME_STATUS.FINISHED) {
        setScreen('game');
      } else {
        setScreen('role');
      }
    };

    socket.on(SOCKET_EVENTS.ROOM_CREATED, handleState);
    socket.on(SOCKET_EVENTS.JOINED_ROOM, handleState);
    socket.on(SOCKET_EVENTS.STATE_UPDATE, handleState);
    socket.on(SOCKET_EVENTS.GAME_OVER, handleState);

    socket.on(SOCKET_EVENTS.ERROR_MESSAGE, (payload = {}) => {
      const message = payload.message || 'حدث خطأ غير متوقع.';
      const rejoinCandidates = Array.isArray(payload.rejoinCandidates)
        ? payload.rejoinCandidates
        : [];

      pendingEmitRef.current = null;
      setError(message);

      if (rejoinCandidates.length > 0) {
        setRejoinPrompt({
          message,
          candidates: rejoinCandidates
        });
        return;
      }

      Alert.alert('تنبيه', message);
    });

    return () => {
      pendingEmitRef.current = null;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [clientId, flushPendingEmit, serverUrl]);

  const emit = useCallback((event, payload, options = {}) => {
    const shouldQueue = options.queue === true;
    const socket = socketRef.current;

    if (socket && socket.connected) {
      setError('');
      socket.emit(event, payload);
      return true;
    }

    if (shouldQueue) {
      pendingEmitRef.current = { event, payload };
      setError('');
      return true;
    }

    Alert.alert('غير متصل', 'تأكد أن السيرفر يعمل ثم حاول مرة أخرى.');
    return false;
  }, []);

  const createRoom = (name, gameType = GAME_TYPES.CODENAMES) => {
    const cleanName = String(name || '').trim();

    if (!cleanName || !clientId) return;

    leavingRef.current = false;
    setIsDisplayMode(false);

    nicknameRef.current = cleanName;
    lobbyCodeRef.current = '';

    setNickname(cleanName);
    setLobbyCode('');

    saveSession({
      clientId,
      nickname: cleanName,
      lobbyCode: '',
      isDisplayMode: false
    });

    emit(
      SOCKET_EVENTS.CREATE_ROOM,
      {
        nickname: cleanName,
        clientId,
        gameType
      },
      { queue: true }
    );
  };

  const joinRoom = (name, code) => {
    const cleanName = String(name || '').trim();
    const cleanCode = String(code || '').trim().toUpperCase();

    if (!cleanName || !clientId || cleanCode.length !== 6) return;

    leavingRef.current = false;
    setIsDisplayMode(false);

    nicknameRef.current = cleanName;
    lobbyCodeRef.current = cleanCode;

    setNickname(cleanName);
    setLobbyCode(cleanCode);

    saveSession({
      clientId,
      nickname: cleanName,
      lobbyCode: cleanCode,
      isDisplayMode: false
    });

    emit(
      SOCKET_EVENTS.JOIN_ROOM,
      {
        nickname: cleanName,
        lobbyCode: cleanCode,
        clientId
      },
      { queue: true }
    );
  };

  const chooseRejoinPlayer = (candidate) => {
    const cleanCode = String(lobbyCodeRef.current || lobbyCode || '').trim().toUpperCase();
    const previousName = String(candidate?.nickname || '').trim();

    if (!clientId || cleanCode.length !== 6 || !candidate || !previousName) return;

    leavingRef.current = false;
    setIsDisplayMode(false);
    setRejoinPrompt(null);
    setError('');

    nicknameRef.current = previousName;
    lobbyCodeRef.current = cleanCode;

    setNickname(previousName);
    setLobbyCode(cleanCode);

    saveSession({
      clientId,
      nickname: previousName,
      lobbyCode: cleanCode,
      isDisplayMode: false
    });

    emit(
      SOCKET_EVENTS.JOIN_ROOM,
      {
        nickname: previousName,
        lobbyCode: cleanCode,
        clientId,
        rejoinPlayerId: candidate.id,
        rejoinClientId: candidate.clientId
      },
      { queue: true }
    );
  };

  const joinDisplayRoom = (code) => {
    const cleanCode = String(code || '').trim().toUpperCase();

    if (!clientId || cleanCode.length !== 6) return;

    const displayName = 'شاشة عرض';

    leavingRef.current = false;
    setIsDisplayMode(true);

    nicknameRef.current = displayName;
    lobbyCodeRef.current = cleanCode;

    setNickname(displayName);
    setLobbyCode(cleanCode);

    saveSession({
      clientId,
      nickname: displayName,
      lobbyCode: cleanCode,
      isDisplayMode: true
    });

    emit(
      SOCKET_EVENTS.JOIN_ROOM,
      {
        nickname: displayName,
        lobbyCode: cleanCode,
        clientId,
        isDisplayMode: true,
        displayOnly: true
      },
      { queue: true }
    );
  };

  const chooseRole = (role, team) => {
    emit(SOCKET_EVENTS.CHOOSE_ROLE, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      role,
      team
    });
  };

  const renameTeam = (team, name) => {
    emit(SOCKET_EVENTS.RENAME_TEAM, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      team,
      name
    });
  };

  const selectWordPack = (wordPack) => {
    const codeToUse = game?.lobbyCode || lobbyCodeRef.current || lobbyCode;

    if (!codeToUse || !clientId) return;

    emit('select_word_pack', {
      lobbyCode: codeToUse,
      clientId,
      wordPack
    });
  };

  const startGame = async ({ contentTier = 'FREE' } = {}) => {
    const requestedTier = String(contentTier || 'FREE').trim().toUpperCase() === 'PREMIUM'
      ? 'PREMIUM'
      : 'FREE';

    let authToken = '';

    if (requestedTier === 'PREMIUM') {
      if (!authUser) {
        Alert.alert('Premium', 'سجل دخول أولاً لاستخدام ألعاب Premium.');
        return;
      }

      if (Number(premiumWallet?.premiumGameCredits || 0) <= 0) {
        Alert.alert('Premium', 'رصيدك صفر ألعاب Premium. اشحن رصيدك أولاً.');
        return;
      }

      if (!isSupabaseConfigured || !supabase) {
        Alert.alert('Premium', 'إعدادات Supabase غير موجودة.');
        return;
      }

      const { data } = await supabase.auth.getSession();
      authToken = data?.session?.access_token || '';

      if (!authToken) {
        Alert.alert('Premium', 'جلسة الدخول انتهت. سجل دخول مرة ثانية.');
        return;
      }
    }

    emit(SOCKET_EVENTS.START_GAME, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      contentTier: requestedTier,
      authToken
    });

    if (requestedTier === 'PREMIUM') {
      setTimeout(() => {
        loadPremiumWallet();
      }, 1200);
    }
  };

  const startHintGame = async ({
    gameName,
    redTeamName,
    blueTeamName,
    selectedCategories,
    selectedCategoryIds,
    contentTier = 'FREE'
  } = {}) => {
    const pickedCategories =
      Array.isArray(selectedCategories) && selectedCategories.length
        ? selectedCategories
        : Array.isArray(selectedCategoryIds)
          ? selectedCategoryIds
          : [];

    const requestedTier = String(contentTier || 'FREE').trim().toUpperCase() === 'PREMIUM'
      ? 'PREMIUM'
      : 'FREE';

    let authToken = '';

    if (requestedTier === 'PREMIUM') {
      if (!authUser) {
        Alert.alert('Premium', 'سجل دخول أولاً لاستخدام ألعاب Premium.');
        return;
      }

      if (Number(premiumWallet?.premiumGameCredits || 0) <= 0) {
        Alert.alert('Premium', 'رصيدك صفر ألعاب Premium. اشحن رصيدك أولاً.');
        return;
      }

      if (!isSupabaseConfigured || !supabase) {
        Alert.alert('Premium', 'إعدادات Supabase غير موجودة.');
        return;
      }

      const { data } = await supabase.auth.getSession();
      authToken = data?.session?.access_token || '';

      if (!authToken) {
        Alert.alert('Premium', 'جلسة الدخول انتهت. سجل دخول مرة ثانية.');
        return;
      }
    }

    emit(SOCKET_EVENTS.START_HINT_GAME, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      gameName,
      redTeamName,
      blueTeamName,
      selectedCategories: pickedCategories,
      selectedCategoryIds: pickedCategories,
      contentTier: requestedTier,
      authToken
    });

    if (requestedTier === 'PREMIUM') {
      setTimeout(() => {
        loadPremiumWallet();
      }, 1200);
    }
  };

  const selectHintCategory = (category, slotTeam, points) => {
    const payload =
      typeof category === 'object' && category !== null
        ? category
        : { category, slotTeam, points };

    emit(SOCKET_EVENTS.SELECT_HINT_CATEGORY, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      ...payload
    });
  };

  const showNextHint = () => {
    emit(SOCKET_EVENTS.SHOW_NEXT_HINT, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId
    });
  };

  const revealHintAnswer = () => {
    emit(SOCKET_EVENTS.REVEAL_HINT_ANSWER, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId
    });
  };

  const resetHintTimer = () => {
    emit('reset_hint_timer', {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId
    });
  };

  const awardHintPoints = ({ points, team, reverseOutcome, steal }) => {
    emit(SOCKET_EVENTS.AWARD_HINT_POINTS, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      points,
      team,
      reverseOutcome,
      steal
    });
  };

  const endHintGame = () => {
    emit(SOCKET_EVENTS.FINISH_HINT_GAME || SOCKET_EVENTS.END_HINT_GAME || 'finish_hint_game', {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId
    });
  };

  const sendClue = (clue) => {
    emit(SOCKET_EVENTS.SEND_CLUE, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      clue
    });
  };

  const selectCard = (wordId) => {
    emit(SOCKET_EVENTS.SELECT_CARD, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId,
      wordId
    });
  };

  const endTurn = () => {
    emit(SOCKET_EVENTS.END_TURN, {
      lobbyCode: lobbyCodeRef.current || lobbyCode,
      clientId
    });
  };

  const claimSelector = () => {
    const codeToUse = game?.lobbyCode || lobbyCodeRef.current || lobbyCode;

    if (!codeToUse || !clientId) return;

    emit('claim_selector', {
      lobbyCode: codeToUse,
      clientId
    });
  };

  const restartGame = () => {
    const codeToRestart = game?.lobbyCode || lobbyCodeRef.current || lobbyCode;

    if (!codeToRestart || !clientId) return;

    emit('restart_game', {
      lobbyCode: codeToRestart,
      clientId
    });
  };

  const leaveToLobby = async () => {
    const codeToLeave = game?.lobbyCode || lobbyCodeRef.current || lobbyCode;

    leavingRef.current = true;
    pendingEmitRef.current = null;

    await leaveVoiceSession();

    if (codeToLeave) {
      emit(SOCKET_EVENTS.LEAVE_ROOM, {
        lobbyCode: codeToLeave,
        clientId
      });
    }

    await AsyncStorage.removeItem(SESSION_KEY);

    nicknameRef.current = '';
    lobbyCodeRef.current = '';

    setGame(null);
    setLobbyCode('');
    setNickname('');
    setIsDisplayMode(false);
    setError('');
    setScreen('lobby');

    setTimeout(() => {
      leavingRef.current = false;
    }, 500);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      <View style={styles.appShell}>
        {screen === 'lobby' && (
          <LobbyScreen
            defaultNickname={nickname || getAuthDisplayName(authUser)}
            defaultCode={lobbyCode}
            serverUrl={serverUrl}
            socketReady={socketReady}
            error={error}
            authUser={authUser}
            authLoading={authLoading}
            premiumWallet={premiumWallet}
            walletLoading={walletLoading}
            isAuthConfigured={isSupabaseConfigured}
            onRefreshPremiumWallet={loadPremiumWallet}
            onPremiumPurchasePackage={purchasePremiumPackage}
            onAuthSignIn={signInWithEmail}
            onAuthSignUp={signUpWithEmail}
            onAuthGoogleSignIn={signInWithGoogle}
            onAuthResetPassword={sendPasswordResetEmail}
            onAuthSignOut={signOutAuth}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onJoinDisplayRoom={joinDisplayRoom}
          />
        )}

        {screen === 'hintSetup' && game && (
          <HintSetupScreen
            game={game}
            isDisplayMode={isDisplayMode}
            authUser={authUser}
            premiumWallet={premiumWallet}
            walletLoading={walletLoading}
            isAuthConfigured={isSupabaseConfigured}
            onAuthSignIn={signInWithEmail}
            onAuthSignUp={signUpWithEmail}
            onAuthGoogleSignIn={signInWithGoogle}
            onAuthResetPassword={sendPasswordResetEmail}
            onPremiumPurchasePackage={purchasePremiumPackage}
            onRefreshPremiumWallet={loadPremiumWallet}
            onStartHintGame={startHintGame}
            onLeave={leaveToLobby}
          />
        )}

        {screen === 'hintGame' && game && (
          <HintGameScreen
            game={game}
            isDisplayMode={isDisplayMode}
            onSelectHintCategory={selectHintCategory}
            onShowNextHint={showNextHint}
            onRevealHintAnswer={revealHintAnswer}
            onAwardHintPoints={awardHintPoints}
            onResetHintTimer={resetHintTimer}
            onEndHintGame={endHintGame}
            onRestartGame={restartGame}
            onLeave={leaveToLobby}
          />
        )}

        {screen === 'role' && game && (
          <RoleSelectionScreen
            game={game}
            currentPlayer={currentPlayer}
            isDisplayMode={isDisplayMode}
            authUser={authUser}
            premiumWallet={premiumWallet}
            walletLoading={walletLoading}
            isAuthConfigured={isSupabaseConfigured}
            onAuthSignIn={signInWithEmail}
            onAuthSignUp={signUpWithEmail}
            onAuthGoogleSignIn={signInWithGoogle}
            onAuthResetPassword={sendPasswordResetEmail}
            onPremiumPurchasePackage={purchasePremiumPackage}
            onRefreshPremiumWallet={loadPremiumWallet}
            onChooseRole={chooseRole}
            onSelectWordPack={selectWordPack}
            onRenameTeam={renameTeam}
            onStartGame={startGame}
            onLeave={leaveToLobby}
          />
        )}

        {screen === 'game' && game && (
          <GameScreen
            game={game}
            currentPlayer={currentPlayer}
            isDisplayMode={isDisplayMode}
            onSendClue={sendClue}
            onSelectCard={selectCard}
            onEndTurn={endTurn}
            onClaimSelector={claimSelector}
            onRestartGame={restartGame}
            onLeave={leaveToLobby}
          />
        )}
      </View>

      <PasswordResetModal
        visible={passwordResetVisible}
        loading={passwordResetLoading}
        error={passwordResetError}
        notice={passwordResetNotice}
        password={passwordResetValue}
        confirmPassword={passwordResetConfirm}
        onChangePassword={setPasswordResetValue}
        onChangeConfirmPassword={setPasswordResetConfirm}
        onSubmit={submitPasswordReset}
        onClose={closePasswordResetModal}
      />

      <RejoinPlayerModal
        visible={!!rejoinPrompt}
        message={rejoinPrompt?.message}
        candidates={rejoinPrompt?.candidates || []}
        onSelect={chooseRejoinPlayer}
        onClose={() => setRejoinPrompt(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0
  },

  appShell: {
    flex: 1,
    backgroundColor: COLORS.background
  },

  rejoinLayer: {
    flex: 1,
    backgroundColor: 'rgba(8,23,53,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22
  },

  rejoinCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '82%',
    borderRadius: 28,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: '#102A63',
    padding: 16,
    alignItems: 'center'
  },

  rejoinTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  rejoinMessage: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 6,
    marginBottom: 12
  },

  rejoinList: {
    width: '100%',
    maxHeight: 250
  },

  rejoinListContent: {
    gap: 9,
    paddingBottom: 4
  },

  rejoinCandidateButton: {
    width: '100%',
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },

  rejoinCandidateName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  rejoinCandidateMeta: {
    color: '#FF8A1F',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 2
  },

  rejoinCloseButton: {
    width: '100%',
    minHeight: 44,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12
  },

  rejoinCloseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  passwordResetFieldBlock: {
    width: '100%',
    gap: 5,
    marginTop: 8
  },

  passwordResetLabel: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  passwordResetInput: {
    width: '100%',
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1.1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    paddingHorizontal: 12,
    writingDirection: 'rtl',
    outlineStyle: 'none'
  },

  passwordResetNotice: {
    color: '#B9F7C9',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 10
  },

  passwordResetError: {
    color: '#FFB3B3',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 10
  },

  passwordResetPrimaryButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: '#FF8A1F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12
  },

  passwordResetPrimaryText: {
    color: '#102A63',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  passwordResetDisabled: {
    opacity: 0.58
  },

  rejoinPressed: {
    transform: [{ scale: 0.985 }]
  }
});
