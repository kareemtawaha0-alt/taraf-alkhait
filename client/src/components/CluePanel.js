import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fullTeamLabel } from '../utils/labels';

const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';
const BABY_BLUE = '#A7D8FF';

function getButtonPalette(variant) {
  if (variant === 'danger') {
    return {
      backgroundColor: '#D93A3A',
      borderColor: 'rgba(255,255,255,0.18)',
      textColor: WHITE,
      iconColor: WHITE
    };
  }

  if (variant === 'baby') {
    return {
      backgroundColor: BABY_BLUE,
      borderColor: 'rgba(255,255,255,0.28)',
      textColor: NAVY,
      iconColor: NAVY
    };
  }

  return {
    backgroundColor: NAVY,
    borderColor: 'rgba(255,255,255,0.18)',
    textColor: WHITE,
    iconColor: WHITE
  };
}

function CapsuleButton({
  title,
  icon,
  onPress,
  disabled,
  variant = 'baby'
}) {
  const palette = getButtonPalette(variant);

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor
        },
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <View pointerEvents="none" style={styles.buttonGlow} />

      <View style={styles.buttonContent}>
        {!!icon && (
          <MaterialCommunityIcons
            name={icon}
            size={18}
            color={palette.iconColor}
          />
        )}

        <Text
          numberOfLines={1}
          style={[
            styles.buttonText,
            { color: palette.textColor }
          ]}
        >
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

function StepButton({ icon, onPress, disabled }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepButton,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={17}
        color={NAVY}
      />
    </Pressable>
  );
}

function clampCount(value) {
  const number = Number(value) || 1;
  return Math.max(1, Math.min(9, number));
}

export default function CluePanel({
  game,
  currentPlayer,
  onSendClue,
  onEndTurn
}) {
  const { width, height } = useWindowDimensions();
  const isWebPhonePortrait = Platform.OS === 'web' && width <= 560 && height >= width;

  const [word, setWord] = useState('');
  const [count, setCount] = useState(1);

  const isPlaying = game?.status === 'PLAYING';
  const isMyTurn = currentPlayer?.team === game?.currentTurn;
  const isLeader = currentPlayer?.role === 'SPYMASTER';
  const isAgent = currentPlayer?.role === 'AGENT';
  const hasClue = Boolean(game?.clue);

  const cleanWord = word.trim().replace(/\s+/g, ' ');
  const cleanCount = String(clampCount(count));

  const canSendClue =
    isPlaying &&
    isMyTurn &&
    isLeader &&
    !hasClue &&
    cleanCount.length > 0;

  const canEndTurn =
    isPlaying &&
    isMyTurn &&
    hasClue;

  const currentClueText = useMemo(() => {
    if (!game?.clue) return 'لا يوجد تلميح';

    const clueWord = String(game.clue.word || '').trim();
    const clueCount = game.clue.count || game.clueGuessesRemaining || '';

    if (clueWord) return `${clueWord} : ${clueCount}`;
    return `رقم ${clueCount}`;
  }, [game?.clue, game?.clueGuessesRemaining]);

  const hintText = useMemo(() => {
    if (!isPlaying) return 'اللعبة غير مفعّلة';
    if (!isMyTurn) return `الدور لـ ${fullTeamLabel(game?.currentTurn, game?.teamNames)}`;
    if (isLeader && !hasClue) return 'اكتب التلميح وحدد الرقم';
    if (isLeader && hasClue) return 'تم إرسال التلميح';
    if (isAgent && !hasClue) return 'بانتظار الليدر';
    if (isAgent && hasClue) return 'اختاروا البطاقات';
    return 'بانتظار الفريق';
  }, [isPlaying, isMyTurn, isLeader, isAgent, hasClue, game?.currentTurn, game?.teamNames]);

  const increaseCount = () => {
    setCount((previous) => clampCount(Number(previous) + 1));
  };

  const decreaseCount = () => {
    setCount((previous) => clampCount(Number(previous) - 1));
  };

  const handleCountInput = (value) => {
    const cleanValue = String(value || '').replace(/[^\d]/g, '').slice(0, 1);

    if (!cleanValue) {
      setCount(1);
      return;
    }

    setCount(clampCount(cleanValue));
  };

  const handleSend = () => {
    if (!canSendClue) return;

    const rawClue = cleanWord ? `${cleanWord}:${cleanCount}` : cleanCount;

    onSendClue(rawClue);

    setWord('');
    setCount(1);
  };

  return (
    <View style={[styles.panel, isWebPhonePortrait && styles.panelWebPhonePortrait]}>
      <View pointerEvents="none" style={styles.panelGlow} />

      <View style={styles.headerRow}>
        <View style={styles.titleIcon}>
          <MaterialCommunityIcons
            name="lightbulb-on-outline"
            size={19}
            color={ORANGE_LIGHT}
          />
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.title}>لوحة التلميح</Text>
          <Text numberOfLines={1} style={styles.subtitle}>
            {hintText}
          </Text>
        </View>
      </View>

      {!(isLeader && !hasClue && isMyTurn) && (
        <View style={styles.currentClueBox}>
          <MaterialCommunityIcons
            name="message-text-outline"
            size={15}
            color={ORANGE_LIGHT}
          />
          <Text numberOfLines={1} style={styles.currentClueText}>
            {currentClueText}
          </Text>
        </View>
      )}

      {isLeader && !hasClue && isMyTurn && (
        <View style={[styles.formArea, isWebPhonePortrait && styles.formAreaWebPhonePortrait]}>
          <View style={[styles.inputRow, isWebPhonePortrait && styles.inputRowWebPhonePortrait]}>
            <TextInput
              value={word}
              onChangeText={setWord}
              placeholder="كلمة اختيارية"
              placeholderTextColor="rgba(255,255,255,0.44)"
              style={[styles.wordInput, isWebPhonePortrait && styles.wordInputWebPhonePortrait]}
              textAlign="right"
            />

            <View style={[styles.stepperBox, isWebPhonePortrait && styles.stepperBoxWebPhonePortrait]}>
              <StepButton
                icon="minus"
                onPress={decreaseCount}
                disabled={Number(count) <= 1}
              />

              <TextInput
                value={String(count)}
                onChangeText={handleCountInput}
                style={styles.countInput}
                textAlign="center"
                keyboardType="number-pad"
                maxLength={1}
              />

              <StepButton
                icon="plus"
                onPress={increaseCount}
                disabled={Number(count) >= 9}
              />
            </View>
          </View>

          <CapsuleButton
            title="إرسال التلميح"
            icon="send"
            variant="baby"
            disabled={!canSendClue}
            onPress={handleSend}
          />
        </View>
      )}

      {canEndTurn && (
        <CapsuleButton
          title="إنهاء الدور"
          icon="flag"
          variant="baby"
          onPress={onEndTurn}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 166,
    borderRadius: 24,
    borderWidth: 1.35,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: NAVY,
    padding: 10,
    gap: 8,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.18,
    shadowRadius: 11,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4
  },

  panelWebPhonePortrait: {
    minHeight: 224,
    padding: 12,
    gap: 10
  },

  panelGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.10)',
    top: -72,
    right: -66
  },

  headerRow: {
    minHeight: 34,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8
  },

  titleIcon: {
    width: 34,
    height: 34,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.34)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  titleBlock: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  title: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  subtitle: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 9.5,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 1
  },

  currentClueBox: {
    minHeight: 34,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    flexDirection: 'row-reverse',
    gap: 7
  },

  currentClueText: {
    flex: 1,
    color: WHITE,
    fontSize: 12.5,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  formArea: {
    gap: 9,
    flex: 1,
    justifyContent: 'center'
  },

  formAreaWebPhonePortrait: {
    gap: 10,
    justifyContent: 'flex-start'
  },

  inputRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7
  },

  inputRowWebPhonePortrait: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8
  },

  wordInput: {
    flex: 1,
    height: 38,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: WHITE,
    fontSize: 13,
    fontWeight: '900',
    paddingHorizontal: 13,
    writingDirection: 'rtl',
    outlineStyle: 'none'
  },

  wordInputWebPhonePortrait: {
    flex: 0,
    width: '100%',
    height: 50,
    minHeight: 50,
    paddingVertical: 10,
    fontSize: 14
  },

  stepperBox: {
    width: 108,
    height: 38,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4
  },

  stepperBoxWebPhonePortrait: {
    width: '100%',
    height: 42,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    paddingHorizontal: 8
  },

  countInput: {
    width: 30,
    height: 30,
    color: WHITE,
    fontSize: 18,
    fontWeight: '900',
    fontFamily: 'monospace',
    padding: 0,
    margin: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    outlineStyle: 'none'
  },

  stepButton: {
    width: 28,
    height: 28,
    borderRadius: 11,
    backgroundColor: BABY_BLUE,
    alignItems: 'center',
    justifyContent: 'center'
  },

  button: {
    minHeight: 40,
    borderRadius: 15,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    overflow: 'hidden',
    position: 'relative'
  },

  buttonGlow: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    top: -62,
    right: -42
  },

  buttonContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7
  },

  buttonText: {
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  pressed: {
    transform: [{ scale: 0.985 }]
  },

  disabled: {
    opacity: 0.5
  }
});
