import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppButton from '../components/AppButton';
import BoardGrid from '../components/BoardGrid';
import CluePanel from '../components/CluePanel';
import TimerBar from '../components/TimerBar';
import GameOverPanel from '../components/GameOverPanel';
import BrandLogo3D from '../components/BrandLogo3D';
import LobbyBackdrop from '../components/LobbyBackdrop';
import { COLORS } from '../theme/colors';
import { roleLabel, teamLabel, fullTeamLabel } from '../utils/labels';

const ORANGE = '#F26A00';
const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';
const BABY_BLUE = '#A7D8FF';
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



function getTeamTheme(team, teamNames) {
  if (team === 'RED') {
    return {
      title: fullTeamLabel(team, teamNames),
      main: '#FF6B78',
      dark: '#8E1E31',
      soft: '#B72F48',
      light: '#FFE2E6'
    };
  }

  return {
    title: fullTeamLabel(team, teamNames),
    main: '#6AA7FF',
    dark: '#16468A',
    soft: '#2F6BD6',
    light: '#E3EEFF'
  };
}

function getClueKey(game) {
  if (!game?.clue) return null;

  const word = game.clue.word || '';
  const count = game.clue.count || '';
  const raw = game.clue.raw || '';

  return `${game.id}:${game.currentTurn}:${word}:${count}:${raw}`;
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
      : 'شرح سريع';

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

function CodenamesPauseOverlay({
  pause,
  onLeave,
  onRestartGame,
  restartButtonTitle,
  restartDisabled
}) {
  if (!pause?.active) return null;

  return (
    <View style={styles.pauseLayer} pointerEvents="auto">
      <View style={styles.pauseCard}>
        <View style={styles.pauseIconCircle}>
          <MaterialCommunityIcons name="account-clock-outline" size={30} color={NAVY} />
        </View>

        <Text style={styles.pauseTitle}>اللعبة متوقفة مؤقتاً</Text>
        <Text style={styles.pauseText}>
          {pause.message || 'بانتظار عودة لاعب مهم حتى تكمل اللعبة.'}
        </Text>

        {!!pause.playerName && (
          <Text style={styles.pauseSubText}>
            اللاعب: {pause.playerName}
          </Text>
        )}

        <Text style={styles.pauseHintText}>
          تقدر تنتظر اللاعب، أو تطلع من الروم، أو تطلب إعادة اللعب إذا اللاعب ما رجع.
        </Text>

        <View style={styles.pauseActions}>
          <View style={styles.pauseActionItem}>
            <AppButton
              title={restartButtonTitle || 'رجوع لاعادة اللعب'}
              variant="navy"
              disabled={restartDisabled}
              onPress={onRestartGame}
            />
          </View>

          <View style={styles.pauseActionItem}>
            <AppButton
              title="الخروج"
              variant="ghost"
              onPress={onLeave}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

export default function GameScreen({
  game,
  currentPlayer,
  isDisplayMode = false,
  onSendClue,
  onSelectCard,
  onEndTurn,
  onRestartGame,
  onLeave
}) {
  const isFinished = game.status === 'FINISHED';
  const visiblePlayer = isDisplayMode ? null : currentPlayer;
  const codenamesPause = game?.codenamesPause || null;
  const isCodenamesPaused = !isFinished && codenamesPause?.active === true;

  const restartVotes = Array.isArray(game.restartVotes) ? game.restartVotes : [];
  const connectedPlayers = game.players.filter((player) => player.isConnected);
  const connectedPlayerIds = connectedPlayers.map((player) => player.clientId);

  const restartVoteCount = restartVotes.filter((clientId) =>
    connectedPlayerIds.includes(clientId)
  ).length;

  const restartVoteTotal = Math.max(1, connectedPlayers.length);
  const hasRequestedRestart =
    !!currentPlayer?.clientId && restartVotes.includes(currentPlayer.clientId);

  const restartButtonTitle = hasRequestedRestart
    ? `طلبك وصل (${restartVoteCount}/${restartVoteTotal})`
    : `رجوع لاعادة اللعب (${restartVoteCount}/${restartVoteTotal})`;

  const [showGameOverPopup, setShowGameOverPopup] = useState(false);
  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.9)).current;
  const lastGameOverSoundRef = useRef(null);

  const [showCluePopup, setShowCluePopup] = useState(false);
  const [turnPopup, setTurnPopup] = useState(null);
  const [topPopup, setTopPopup] = useState(null);

  useEffect(() => {
    return preloadImageBatch([TOP_BAR_LOGO], {
      immediate: 1,
      delay: 30
    });
  }, []);

  useEffect(() => {
    return () => {
      if (turnPopupTimerRef.current) {
        clearTimeout(turnPopupTimerRef.current);
        turnPopupTimerRef.current = null;
      }
    };
  }, []);

  const cluePopupOpacity = useRef(new Animated.Value(0)).current;
  const cluePopupScale = useRef(new Animated.Value(0.9)).current;
  const lastClueKeyRef = useRef(null);
  const currentClueKey = getClueKey(game);

  const lastStartSoundRef = useRef(null);
  const lastTurnRef = useRef(null);
  const turnPopupTimerRef = useRef(null);
  const boardIdRef = useRef(null);
  const revealedSignatureRef = useRef('');

  const revealedSignature = game.gameWords
    .filter((word) => word.isRevealed)
    .map((word) => `${word.id}:${word.type}`)
    .join('|');

  useEffect(() => {
    if (game.status !== 'PLAYING') return;

    if (lastStartSoundRef.current !== game.id) {
      lastStartSoundRef.current = game.id;
}
  }, [game.id, game.status]);

  useEffect(() => {
    if (game.status !== 'PLAYING') {
      lastTurnRef.current = null;
      setTurnPopup(null);

      if (turnPopupTimerRef.current) {
        clearTimeout(turnPopupTimerRef.current);
        turnPopupTimerRef.current = null;
      }

      return;
    }

    const nextTurnKey = `${game.id}:${game.currentTurn}`;

    if (!lastTurnRef.current) {
      lastTurnRef.current = nextTurnKey;
      return;
    }

    if (lastTurnRef.current !== nextTurnKey) {
      lastTurnRef.current = nextTurnKey;

      const nextTeamTheme = getTeamTheme(game.currentTurn, game.teamNames);

      setTurnPopup({
        team: game.currentTurn,
        title: nextTeamTheme.title
      });

      if (turnPopupTimerRef.current) {
        clearTimeout(turnPopupTimerRef.current);
      }

      turnPopupTimerRef.current = setTimeout(() => {
        setTurnPopup(null);
        turnPopupTimerRef.current = null;
      }, 2400);
    }
  }, [game.id, game.status, game.currentTurn, game.teamNames]);

  useEffect(() => {
    if (!game.gameWords.length) {
      boardIdRef.current = null;
      revealedSignatureRef.current = '';
      return;
    }

    if (boardIdRef.current !== game.id) {
      boardIdRef.current = game.id;
      revealedSignatureRef.current = revealedSignature;
      return;
    }

    if (revealedSignatureRef.current === revealedSignature) {
      return;
    }

    const previousSet = new Set(
      revealedSignatureRef.current
        .split('|')
        .filter(Boolean)
    );

    const newlyRevealed = game.gameWords.filter((word) => {
      const key = `${word.id}:${word.type}`;
      return word.isRevealed && !previousSet.has(key);
    });

    revealedSignatureRef.current = revealedSignature;

    if (!newlyRevealed.length) return;

    if (newlyRevealed.some((word) => word.type === 'ASSASSIN')) {
return;
    }
}, [game.id, game.gameWords, revealedSignature]);

  useEffect(() => {
    let hideTimer;

    if (isFinished) {
      setShowGameOverPopup(true);
      setShowCluePopup(false);

      if (lastGameOverSoundRef.current !== game.id) {
        lastGameOverSoundRef.current = game.id;
}

      popupOpacity.setValue(0);
      popupScale.setValue(0.9);

      Animated.parallel([
        Animated.timing(popupOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: false
        }),
        Animated.spring(popupScale, {
          toValue: 1,
          friction: 7,
          tension: 75,
          useNativeDriver: false
        })
      ]).start();

      hideTimer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(popupOpacity, {
            toValue: 0,
            duration: 220,
            useNativeDriver: false
          }),
          Animated.timing(popupScale, {
            toValue: 0.96,
            duration: 220,
            useNativeDriver: false
          })
        ]).start(() => {
          setShowGameOverPopup(false);
        });
      }, 5000);
    } else {
      setShowGameOverPopup(false);
      popupOpacity.setValue(0);
      popupScale.setValue(0.9);
    }

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [isFinished, game.id, popupOpacity, popupScale]);

  useEffect(() => {
    let hideTimer;

    if (isFinished || game.status !== 'PLAYING' || !currentClueKey) {
      if (!currentClueKey) {
        lastClueKeyRef.current = null;
      }

      setShowCluePopup(false);
      return undefined;
    }

    if (lastClueKeyRef.current === currentClueKey) {
      return undefined;
    }

    lastClueKeyRef.current = currentClueKey;
    setShowCluePopup(true);

    hideTimer = setTimeout(() => {
      setShowCluePopup(false);
    }, 3000);

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [
    currentClueKey,
    game.status,
    isFinished
  ]);

  const redLeft = game.gameWords.filter(
    (word) => word.type === 'RED' && !word.isRevealed
  ).length;

  const blueLeft = game.gameWords.filter(
    (word) => word.type === 'BLUE' && !word.isRevealed
  ).length;

  const clueTheme = getTeamTheme(game.currentTurn, game.teamNames);
  const clueWord = String(game.clue?.word || '').trim();
  const clueCount = game.clue?.count || game.clueGuessesRemaining || 0;

  const shareLobbyLink = async () => {
    const lobbyCode = game?.lobbyCode || '';
    const baseUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : '';

    const inviteUrl = baseUrl
      ? `${baseUrl}/?code=${encodeURIComponent(lobbyCode)}`
      : lobbyCode;

    try {
      if (Share?.share) {
        await Share.share({
          message: inviteUrl,
          url: inviteUrl,
          title: 'رابط الدعوة'
        });
        return;
      }
    } catch (error) {
      // نكمل للنسخ اليدوي إذا المشاركة غير متاحة.
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
        if (typeof window !== 'undefined') {
          window.alert('تم نسخ رابط الدعوة');
        }
        return;
      }
    } catch (error) {
      // fallback below
    }

    if (typeof window !== 'undefined' && inviteUrl) {
      window.prompt('انسخ رابط الدعوة:', inviteUrl);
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
          <BrandLogo3D size="small" />

          <View style={styles.modePill}>
            <MaterialCommunityIcons
              name={isDisplayMode ? 'television-play' : 'cards-outline'}
              size={16}
              color={NAVY}
            />
            <Text style={styles.modePillText}>
              {isDisplayMode ? 'كود نيمز · شاشة عرض' : 'كود نيمز'}
            </Text>
          </View>
        </View>
        <View style={styles.scoreRow}>
          <View style={styles.scoreBox}>
            <View style={[styles.scoreIdentityCard, styles.scoreIdentityRed]}>
              <View style={styles.scoreIdentityIcon}>
                <MaterialCommunityIcons name="flag-variant" size={18} color="#C92535" />
              </View>

              <Text numberOfLines={1} style={styles.scoreIdentityText}>
                {teamLabel('RED', game.teamNames) || 'الفريق الأول'}
              </Text>
            </View>

            <Text style={styles.scoreNumber}>
              {redLeft}
            </Text>
            <Text style={styles.scoreLabel}>متبقي</Text>
          </View>

          <View style={styles.timerInlineBox}>
            <TimerBar game={game} />
          </View>

          <View style={styles.scoreBox}>
            <View style={[styles.scoreIdentityCard, styles.scoreIdentityBlue]}>
              <View style={styles.scoreIdentityIcon}>
                <MaterialCommunityIcons name="shield-outline" size={18} color="#145BE8" />
              </View>

              <Text numberOfLines={1} style={styles.scoreIdentityText}>
                {teamLabel('BLUE', game.teamNames) || 'الفريق الثاني'}
              </Text>
            </View>

            <Text style={styles.scoreNumber}>
              {blueLeft}
            </Text>
            <Text style={styles.scoreLabel}>متبقي</Text>
          </View>
        </View>

        <BoardGrid
          words={game.gameWords}
          players={game.players}
          currentPlayer={visiblePlayer}
          currentTurn={game.currentTurn}
          onSelectCard={isFinished || isDisplayMode || isCodenamesPaused ? () => {} : onSelectCard}
        />

        {!isFinished && !isDisplayMode && (
          <View style={styles.playControlsRow}>
            <View style={styles.clueControlBox}>
              <CluePanel
                game={game}
                currentPlayer={currentPlayer}
                onSendClue={isCodenamesPaused ? () => {} : onSendClue}
                onEndTurn={isCodenamesPaused ? () => {} : onEndTurn}
              />
            </View>

            <View style={styles.micControlBox}>
              <View style={styles.voiceSoonCard}>
                <View pointerEvents="none" style={styles.voiceSoonGlow} />
                <View pointerEvents="none" style={styles.voiceSoonDim} />

                <View style={styles.voiceSoonContent}>
                  <View style={styles.voiceSoonIconCircle}>
                    <MaterialCommunityIcons name="account-voice" size={28} color={NAVY} />
                  </View>

                  <Text style={styles.voiceSoonTitle}>روم الصوت</Text>
                  <Text style={styles.voiceSoonSub}>الميزة جاهزة ونأجلها شوي</Text>
                </View>

                <View style={styles.voiceSoonCover}>
                  <View style={styles.voiceSoonBadge}>
                    <MaterialCommunityIcons name="lock-clock" size={15} color={NAVY} />
                    <Text style={styles.voiceSoonBadgeText}>قريباً</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}

        {!isFinished && isDisplayMode && (
          <View style={styles.displayNoticeBox}>
            <Text style={styles.displayNoticeText}>
              شاشة عرض فقط · التحكم من أجهزة اللاعبين
            </Text>
          </View>
        )}

        <View style={styles.inlineActions}>
          <View style={styles.bottomRow}>
            {!isDisplayMode && (
              <View style={styles.bottomItem}>
                <AppButton
                  title={restartButtonTitle}
                  variant="navy"
                  disabled={hasRequestedRestart}
                  onPress={onRestartGame}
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

      {turnPopup && (
        <View pointerEvents="none" style={styles.turnToastLayer}>
          <View style={styles.turnPopupCard}>
            <View pointerEvents="none" style={styles.turnShineOne} />
            <View pointerEvents="none" style={styles.turnShineTwo} />

            <View style={styles.turnIconCircle}>
              <MaterialCommunityIcons
                name="swap-horizontal-bold"
                size={24}
                color={NAVY}
              />
            </View>

            <Text style={styles.turnPopupSmallTitle}>تغيير الدور</Text>
            <Text style={styles.turnPopupTitle}>الدور الآن</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.turnPopupTeam}>
              {turnPopup.title}
            </Text>
          </View>
        </View>
      )}

      {showCluePopup && (
        <View pointerEvents="none" style={styles.clueToastLayer}>
          <View style={styles.cluePopupCard}>
            <View style={styles.clueShineOne} />
            <View style={styles.clueShineTwo} />

            <Text style={styles.cluePopupSmallTitle}>وصل التلميح</Text>

            <Text style={styles.cluePopupTeam}>
              {clueTheme.title}
            </Text>

            <View style={styles.clueDataRow}>
              <View style={styles.clueDataBox}>
                <Text style={styles.clueDataLabel}>الرقم</Text>
                <Text style={styles.clueCountText}>
                  {clueCount}
                </Text>
              </View>

              <View style={styles.clueDataBox}>
                <Text style={styles.clueDataLabel}>الكلمة</Text>
                <Text numberOfLines={1} style={styles.clueWordText}>
                  {clueWord || 'بدون كلمة'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}

      <Modal
        visible={showGameOverPopup}
        transparent
        animationType="none"
        onRequestClose={() => {}}
      >
        <View style={styles.modalLayer}>
          <Animated.View
            style={[
              styles.modalBackdrop,
              {
                opacity: popupOpacity
              }
            ]}
          />

          <Animated.View
            style={[
              styles.popupCard,
              {
                opacity: popupOpacity,
                transform: [{ scale: popupScale }]
              }
            ]}
          >
            <GameOverPanel game={game} />
          </Animated.View>
        </View>
      </Modal>

      <CodenamesPauseOverlay
        pause={codenamesPause}
        onLeave={onLeave}
        onRestartGame={onRestartGame}
        restartButtonTitle={restartButtonTitle}
        restartDisabled={hasRequestedRestart}
      />

      <TopBarPopup
        type={topPopup}
        lobbyCode={game?.lobbyCode}
        onShare={shareLobbyLink}
        onContact={contactSupport}
        onClose={() => setTopPopup(null)}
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
    gap: 12,
    backgroundColor: 'transparent'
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

  inlineTopControls: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2
  },

  inlineRoomCode: {
    minWidth: 78,
    minHeight: 42,
    borderRadius: 16,
    borderWidth: 1.1,
    borderColor: 'rgba(255,255,255,0.24)',
    backgroundColor: 'rgba(16,42,99,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  inlineRoomLabel: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 9,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 1
  },

  inlineRoomText: {
    color: ORANGE_LIGHT,
    fontSize: 14,
    fontWeight: '900',
    fontFamily: 'monospace',
    textAlign: 'center',
    letterSpacing: 0.4
  },

  inlineSoundBox: {
    minWidth: 78,
    minHeight: 42,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },

  brandArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
    marginBottom: 2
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








  scoreRow: {
    flexDirection: 'row-reverse',
    gap: 8,
    alignItems: 'stretch'
  },

  scoreBox: {
    flex: 1,
    minHeight: 90,
    borderWidth: 1.4,
    borderRadius: 24,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    paddingHorizontal: 9,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.20,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
    overflow: 'hidden'
  },

  timerInlineBox: {
    width: 112,
    minHeight: 90,
    borderRadius: 24,
    overflow: 'hidden'
  },

redScoreBox: {
  borderColor: 'rgba(255,255,255,0.18)',
  backgroundColor: NAVY
},

blueScoreBox: {
  borderColor: 'rgba(255,255,255,0.18)',
  backgroundColor: NAVY
},

  scoreIdentityCard: {
    alignSelf: 'center',
    minHeight: 34,
    maxWidth: '94%',
    borderRadius: 14,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingLeft: 10,
    paddingRight: 7,
    marginBottom: 4,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.35)'
  },

  scoreIdentityRed: {
    backgroundColor: '#C92535'
  },

  scoreIdentityBlue: {
    backgroundColor: '#145BE8'
  },

  scoreIdentityIcon: {
    width: 24,
    height: 24,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },

  scoreIdentityText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    maxWidth: 86
  },

  scoreNumber: {
    color: WHITE,
    fontSize: 34,
    fontWeight: '900',
    fontFamily: 'monospace',
    lineHeight: 38,
    marginTop: 0,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4
  },

  redScoreNumber: {
    color: '#FF6B78',
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4
  },

  blueScoreNumber: {
    color: BABY_BLUE,
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4
  },

  scoreLabel: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 10,
    fontWeight: '800',
    writingDirection: 'rtl'
  },

  playControlsRow: {
    flexDirection: 'row-reverse',
    gap: 10,
    alignItems: 'stretch',
    marginTop: 2
  },

  clueControlBox: {
    flex: 1.55,
    minWidth: 0,
    alignSelf: 'stretch'
  },

  micControlBox: {
    flex: 0.85,
    minWidth: 0,
    alignSelf: 'stretch'
  },

  voiceSoonCard: {
    flex: 1,
    minHeight: 166,
    borderRadius: 24,
    borderWidth: 1.35,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.22,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 7 },
    elevation: 6
  },

  voiceSoonGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: 'rgba(167,216,255,0.16)',
    top: -68,
    left: -48
  },

  voiceSoonDim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8,23,53,0.48)'
  },

  voiceSoonContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    opacity: 0.42,
    transform: [{ scale: 0.96 }]
  },

  voiceSoonIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 20,
    backgroundColor: BABY_BLUE,
    borderWidth: 1.8,
    borderColor: 'rgba(255,255,255,0.42)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  voiceSoonTitle: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  voiceSoonSub: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 9.5,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 14
  },

  voiceSoonCover: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8,23,53,0.56)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  voiceSoonBadge: {
    minHeight: 38,
    borderRadius: 999,
    backgroundColor: ORANGE_LIGHT,
    borderWidth: 1.8,
    borderColor: 'rgba(255,255,255,0.42)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 17,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  voiceSoonBadgeText: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  turnToastLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 118,
    alignItems: 'center',
    paddingHorizontal: 22,
    zIndex: 55,
    elevation: 55
  },

  turnPopupCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.20)',
    overflow: 'hidden',
    paddingVertical: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    backgroundColor: NAVY,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.40,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 18
  },

  turnShineOne: {
    position: 'absolute',
    width: 170,
    height: 170,
    top: -112,
    right: -82,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.18)'
  },

  turnShineTwo: {
    position: 'absolute',
    width: 130,
    height: 130,
    bottom: -82,
    left: -66,
    borderRadius: 999,
    backgroundColor: 'rgba(167,216,255,0.12)'
  },

  turnIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.38)'
  },

  turnPopupSmallTitle: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 11.5,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  turnPopupTitle: {
    color: WHITE,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 3
  },

  turnPopupTeam: {
    width: '100%',
    color: ORANGE_LIGHT,
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 5
  },

  clueToastLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 118,
    alignItems: 'center',
    paddingHorizontal: 22,
    zIndex: 50,
    elevation: 50
  },

  clueModalLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    backgroundColor: 'transparent'
  },

  clueModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8,23,53,0.58)'
  },

  cluePopupCard: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    padding: 18,
    alignItems: 'center',
    backgroundColor: NAVY,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.42,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 14 },
    elevation: 18
  },

  clueShineOne: {
    position: 'absolute',
    width: 190,
    height: 190,
    top: -118,
    right: -88,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.16)'
  },

  clueShineTwo: {
    position: 'absolute',
    width: 150,
    height: 150,
    bottom: -92,
    left: -76,
    borderRadius: 999,
    backgroundColor: 'rgba(167,216,255,0.11)'
  },

  cluePopupSmallTitle: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  cluePopupTeam: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 4,
    marginBottom: 14,
    color: ORANGE_LIGHT
  },

  clueDataRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 10
  },

  clueDataBox: {
    flex: 1,
    minHeight: 84,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.075)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },

  clueDataLabel: {
    color: 'rgba(255,255,255,0.60)',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 3
  },

  clueCountText: {
    color: BABY_BLUE,
    fontSize: 34,
    fontWeight: '900',
    fontFamily: 'monospace',
    lineHeight: 38,
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5
  },

  clueWordText: {
    color: WHITE,
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    maxWidth: '100%'
  },

  modalLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    backgroundColor: 'transparent'
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8,23,53,0.68)'
  },

  popupCard: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: NAVY,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.18)',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.46,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 18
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
  }
,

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
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  pauseLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9000,
    elevation: 9000,
    backgroundColor: 'rgba(8,23,53,0.64)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22
  },

  pauseCard: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 28,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: NAVY,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10
  },

  pauseIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 22,
    backgroundColor: ORANGE_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },

  pauseTitle: {
    color: WHITE,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  pauseText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 8
  },

  pauseSubText: {
    color: ORANGE_LIGHT,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 8
  },

  pauseHintText: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 10,
    marginBottom: 12
  },

  pauseActions: {
    width: '100%',
    flexDirection: 'row-reverse',
    gap: 10,
    alignItems: 'stretch',
    marginTop: 2
  },

  pauseActionItem: {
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
    elevation: 10000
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
