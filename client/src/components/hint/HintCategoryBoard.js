import React, { useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CATEGORY_IMAGES } from '../../assets/categories';

const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const ORANGE = '#FF6A2A';
const ORANGE_LIGHT = '#FF8A1F';
const WHITE = '#FFFFFF';
const BABY_BLUE = '#A7D8FF';

const TEAMS = {
  RED: 'RED',
  BLUE: 'BLUE'
};

const DEFAULT_POINTS = [20, 40, 60];
const HINT_POWER_UPS = {
  DOUBLE: 'DOUBLE',
  PIT: 'PIT',
  FRIEND: 'FRIEND',
  STEAL: 'STEAL'
};

const HINT_POWER_UP_LIMIT = 3;

const POWER_UP_OPTIONS = [
  {
    id: HINT_POWER_UPS.DOUBLE,
    title: 'تدبيل',
    iconText: '×2',
    icon: null,
    accent: '#FFD166',
    soft: 'rgba(255,209,102,0.16)',
    timing: 'قبل السؤال'
  },
  {
    id: HINT_POWER_UPS.PIT,
    title: 'حفرة',
    iconText: '↕',
    icon: null,
    accent: '#22C55E',
    secondAccent: '#EF4444',
    soft: 'rgba(34,197,94,0.13)',
    timing: 'قبل السؤال'
  },
  {
    id: HINT_POWER_UPS.STEAL,
    title: 'سرقة',
    iconText: null,
    icon: 'swap-horizontal-bold',
    accent: '#C084FC',
    soft: 'rgba(192,132,252,0.15)',
    timing: 'قبل السؤال'
  },
  {
    id: HINT_POWER_UPS.FRIEND,
    title: 'صديق',
    iconText: null,
    icon: 'account-heart-outline',
    accent: '#38BDF8',
    soft: 'rgba(56,189,248,0.15)',
    timing: 'أثناء السؤال'
  }
];


function getSlotDisplayPoints(categoryId, points) {
  if (categoryId === 'CLASSIC_HINT') return 60;
  if (categoryId === 'FOOTBALL_HINT') return 60;
  if (categoryId === 'CLASSIC_HINT_FOOTBALL') return 60;
  if (categoryId === 'classic_hint_football') return 60;
  if (categoryId === 'FOOTBALL_PLAYER') return 60;
  if (categoryId === 'GUESS_PLAYER') return 60;
  if (categoryId === 'WORD_BY_WORD') return 60;

  return points;
}

function getCategoryImage(option) {
  return (
    CATEGORY_IMAGES[option?.slug] ||
    CATEGORY_IMAGES[option?.imageKey] ||
    CATEGORY_IMAGES[option?.id] ||
    null
  );
}

function getHowToPlay(option) {
  const value =
    option?.howToPlay ||
    option?.rules ||
    option?.description ||
    option?.subtitle ||
    'اختاروا الفئة، ثم اختاروا خانة الفريق صاحب الدور حسب النقاط.';

  if (Array.isArray(value)) {
    return value.map((line, index) => `${index + 1}. ${line}`).join('\n');
  }

  return String(value);
}

function teamName(teamNames, team) {
  const custom = String(teamNames?.[team] || '').trim();
  if (custom) return custom;
  return team === TEAMS.RED ? 'الفريق الأول' : 'الفريق الثاني';
}

function normalizeSlots(option, board) {
  const boardCategory = board?.categories?.find((item) => item.categoryId === option.id);
  const boardSlots = Array.isArray(boardCategory?.slots) ? boardCategory.slots : [];

  if (boardSlots.length) return boardSlots;

  const points = Array.isArray(board?.points) && board.points.length ? board.points : DEFAULT_POINTS;

  return [TEAMS.RED, TEAMS.BLUE].flatMap((team) =>
    points.map((point) => ({
      team,
      points: point,
      status: 'available',
      questionId: null,
      result: null
    }))
  );
}

function SlotButton({
  slot,
  optionId,
  categoryId,
  currentTurn,
  activeSlotTeam,
  teamNames,
  disabled,
  currentSelection,
  selectedPowerUp,
  onSelectCategory,
  isPhone = false
}) {
  const isRed = slot.team === TEAMS.RED;
  const isCurrentTeam = slot.team === (activeSlotTeam || currentTurn);
  const status = slot.status || 'available';
  const isPlayed = status === 'played';
  const isActive =
    status === 'active' ||
    (
      currentSelection?.category === optionId &&
      currentSelection?.team === slot.team &&
      Number(currentSelection?.points) === Number(slot.points)
    );

  const isLocked = disabled || !isCurrentTeam || isPlayed || isActive;
  const displayPoints = getSlotDisplayPoints(categoryId || optionId, slot.points);

  return (
    <Pressable
      disabled={isLocked}
      onPress={() => onSelectCategory({
        category: optionId,
        slotTeam: slot.team,
        points: slot.points,
        powerUp: selectedPowerUp || null
      })}
      style={({ pressed }) => [
        styles.slotButton,
        isPhone && styles.slotButtonPhone,
        isRed ? styles.slotRed : styles.slotBlue,
        isCurrentTeam && styles.slotCurrent,
        isPhone && isCurrentTeam && styles.slotCurrentPhone,
        isPlayed && styles.slotPlayed,
        isActive && styles.slotActive,
        isLocked && !isPlayed && !isActive && styles.slotLocked,
        pressed && !isLocked && styles.pressed
      ]}
    >
      <View style={[styles.slotIconRow, isPhone && styles.slotIconRowPhone]}>
        <MaterialCommunityIcons
          name={isRed ? 'flag-variant' : 'shield-outline'}
          size={isPhone ? 9 : 12}
          color={WHITE}
        />
        <Text numberOfLines={1} style={[styles.slotTeamName, isPhone && styles.slotTeamNamePhone]}>
          {teamName(teamNames, slot.team)}
        </Text>
      </View>

      <Text style={[styles.slotPoints, isPhone && styles.slotPointsPhone]}>
        {isPlayed ? 'تم' : isActive ? 'جارٍ' : displayPoints}
      </Text>
    </Pressable>
  );
}

function CategoryInfoOverlay({ category, onClose }) {
  if (!category) return null;

  return (
    <View style={styles.infoOverlay} pointerEvents="auto">
      <Pressable style={styles.infoBackdrop} onPress={onClose} />

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>{category?.title}</Text>

        {!!category?.comingSoon && (
          <View style={styles.infoSoonBadge}>
            <Text style={styles.infoSoonText}>قريباً</Text>
          </View>
        )}

        <Text style={styles.infoBody}>{getHowToPlay(category)}</Text>

        <Pressable style={styles.infoButton} onPress={onClose}>
          <Text style={styles.infoButtonText}>تمام</Text>
        </Pressable>
      </View>
    </View>
  );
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

function isPowerUpLockedForTeam(powerUps, team, powerUpId) {
  const state = getTeamPowerUpState(powerUps, team);
  return !state.used[powerUpId] && state.usedCount >= HINT_POWER_UP_LIMIT;
}

function PowerUpHelpOverlay({ visible, onClose }) {
  if (!visible) return null;

  const items = [
    {
      icon: '×2',
      title: 'تدبيل النقاط',
      body: 'تُفعّل قبل اختيار السؤال. إذا جاوب الفريق صح، يحصل على ضعف نقاط السؤال.'
    },
    {
      icon: '↕',
      title: 'حفرة',
      body: 'تُفعّل قبل اختيار السؤال. إذا جاوب الفريق صح، يحصل على نقاط السؤال ويتم خصم نفس النقاط من الفريق الخصم.'
    },
    {
      icon: '↔',
      title: 'سرقة الدور',
      body: 'تُفعّل قبل اختيار السؤال. إذا جاوب الفريق صح، يأخذ نقاط السؤال ويسرق دور الخصم لاختيار سؤال واحد من جهته.'
    },
    {
      icon: '♡',
      title: 'مساعدة صديق',
      body: 'تُستخدم أثناء السؤال فقط. تسمح للفريق بطلب مساعدة من صديق ولا تغيّر نقاط السؤال.'
    }
  ];

  return (
    <View style={styles.powerHelpOverlay} pointerEvents="auto">
      <Pressable style={styles.infoBackdrop} onPress={onClose} />

      <View style={styles.powerHelpCard}>
        <Text style={styles.powerHelpTitle}>شرح وسائل المساعدة</Text>

        <Text style={styles.powerHelpIntro}>
          كل فريق عنده 4 وسائل، لكنه يقدر يستخدم 3 فقط خلال اللعبة. بعد استخدام 3 وسائل، الوسيلة الرابعة تُغلق تلقائياً.
        </Text>

        <View style={styles.powerHelpList}>
          {items.map((item) => (
            <View key={item.title} style={styles.powerHelpRow}>
              <View style={styles.powerHelpIcon}>
                <Text style={styles.powerHelpIconText}>{item.icon}</Text>
              </View>

              <View style={styles.powerHelpTextBlock}>
                <Text style={styles.powerHelpItemTitle}>{item.title}</Text>
                <Text style={styles.powerHelpItemBody}>{item.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.powerHelpNote}>
          لا يمكن استخدام أكثر من وسيلة على نفس السؤال.
        </Text>

        <Pressable style={styles.infoButton} onPress={onClose}>
          <Text style={styles.infoButtonText}>تمام</Text>
        </Pressable>
      </View>
    </View>
  );
}

function PowerUpCard({
  item,
  team,
  teamActive,
  selected,
  used,
  locked,
  disabled,
  onPress
}) {
  const isDisabled = disabled || used || locked || item.id === HINT_POWER_UPS.FRIEND;

  return (
    <Pressable
      disabled={isDisabled}
      onPress={() => onPress?.(item.id)}
      style={({ pressed }) => [
        styles.powerCard,
        { borderColor: `${item.accent}38`, backgroundColor: item.soft },
        teamActive && styles.powerCardTeamActive,
        selected && [styles.powerCardSelected, { borderColor: item.accent }],

        used && styles.powerCardUsed,
        locked && styles.powerCardLocked,
        isDisabled && !selected && styles.powerCardDisabled,
        pressed && !isDisabled && styles.pressed
      ]}
    >
      <View style={[
        styles.powerIconBox,
        { backgroundColor: item.soft, borderColor: `${item.accent}55` }
      ]}>
        {item.id === HINT_POWER_UPS.PIT ? (
          <View style={styles.pitIconWrap}>
            <Text style={[styles.pitArrowUp, { color: item.accent }]}>↑</Text>
            <Text style={[styles.pitArrowDown, { color: item.secondAccent || '#EF4444' }]}>↓</Text>
          </View>
        ) : item.iconText ? (
          <Text style={[styles.powerIconText, { color: item.accent }]}>{item.iconText}</Text>
        ) : (
          <MaterialCommunityIcons name={item.icon} size={16} color={item.accent} />
        )}
      </View>

      <Text numberOfLines={1} style={styles.powerTitle}>{item.title}</Text>

      {selected && <Text style={styles.powerStateText}>مفعلة</Text>}
      {used && <Text style={styles.powerStateText}>مستخدمة</Text>}
      {locked && <Text style={styles.powerStateText}>مغلقة</Text>}
      {!selected && !used && !locked && item.id === HINT_POWER_UPS.FRIEND && (
        <Text style={styles.powerStateText}>أثناء</Text>
      )}
    </Pressable>
  );
}

function TeamPowerUps({
  team,
  teamNames,
  powerUps,
  currentTurn,
  selectedPowerUp,
  onSelectPowerUp,
  disabled,
  isStealPick = false
}) {
  const state = getTeamPowerUpState(powerUps, team);
  const teamActive = team === currentTurn && !disabled && !isStealPick;

  return (
    <View style={[styles.teamPowerBox, team === TEAMS.RED ? styles.teamPowerBoxRed : styles.teamPowerBoxBlue]}>
      <View style={styles.teamPowerHeader}>
        <Text style={styles.teamPowerCounter}>{state.usedCount}/{HINT_POWER_UP_LIMIT}</Text>
        <Text numberOfLines={1} style={styles.teamPowerLabel}>{teamName(teamNames, team)}</Text>
      </View>

      <View style={styles.powerCardsRow}>
        {POWER_UP_OPTIONS.map((item) => {
          const used = state.used[item.id] === true;
          const locked = isPowerUpLockedForTeam(powerUps, team, item.id);
          const selected = teamActive && selectedPowerUp === item.id;

          return (
            <PowerUpCard
              key={item.id}
              item={item}
              team={team}
              teamActive={teamActive}
              selected={selected}
              used={used}
              locked={locked}
              disabled={!teamActive}
              onPress={onSelectPowerUp}
            />
          );
        })}
      </View>
    </View>
  );
}


function CategoryCard({
  option,
  board,
  currentTurn,
  activeSlotTeam,
  teamNames,
  disabled,
  selectedPowerUp,
  onSelectCategory,
  onInfo,
  isPhone = false
}) {
  const imageSource = getCategoryImage(option);
  const isComingSoon = !!option.comingSoon;
  const slots = normalizeSlots(option, board);
  const redSlots = slots.filter((slot) => slot.team === TEAMS.RED);
  const blueSlots = slots.filter((slot) => slot.team === TEAMS.BLUE);
  const currentSelection = board?.currentSelection || null;
  const isDisabled = disabled || isComingSoon;

  return (
    <View style={[styles.categoryColumn, isPhone && styles.categoryColumnPhone]}>
      <Pressable
        disabled={isDisabled}
        onPress={() => onInfo(option)}
        style={({ pressed }) => [
          styles.card,
          isPhone && styles.cardPhone,
          isDisabled && styles.disabled,
          pressed && !isDisabled && styles.pressed
        ]}
      >
        <View style={[styles.cardArtArea, isPhone && styles.cardArtAreaPhone]}>
          {imageSource ? (
            <Image
              source={imageSource}
              style={[styles.cardImage, isPhone && styles.cardImagePhone]}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.missingImage, isPhone && styles.missingImagePhone]}>
              <MaterialCommunityIcons
                name={option.icon || 'cards-outline'}
                size={isPhone ? 22 : 38}
                color={option.accent || ORANGE_LIGHT}
              />
              <Text numberOfLines={2} style={[styles.missingText, isPhone && styles.missingTextPhone]}>{option.title}</Text>
            </View>
          )}
        </View>

        <View pointerEvents="none" style={[styles.cardTitleBar, isPhone && styles.cardTitleBarPhone]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
            style={[styles.cardTitleText, isPhone && styles.cardTitleTextPhone]}
          >
            {option.title}
          </Text>
        </View>

        {isComingSoon && (
          <View pointerEvents="none" style={[styles.comingSoonBadge, isPhone && styles.comingSoonBadgePhone]}>
            <Text style={[styles.comingSoonText, isPhone && styles.comingSoonTextPhone]}>قريباً</Text>
          </View>
        )}

        <Pressable
          hitSlop={10}
          onPress={(event) => {
            event.stopPropagation?.();
            onInfo(option);
          }}
          style={({ pressed }) => [
            styles.infoButtonOnCard,
            isPhone && styles.infoButtonOnCardPhone,
            pressed && styles.infoButtonOnCardPressed
          ]}
        >
          <Text style={styles.infoButtonOnCardText}>i</Text>
        </Pressable>
      </Pressable>

      <View style={[styles.slotsPanel, isPhone && styles.slotsPanelPhone]}>
        <View style={[styles.slotRow, isPhone && styles.slotRowPhone]}>
          {redSlots.map((slot, index) => (
            <SlotButton
              key={`${slot.team}_${slot.points}_${index}`}
              slot={slot}
              optionId={option.id}
              categoryId={option.id}
              currentTurn={currentTurn}
              activeSlotTeam={activeSlotTeam}
              teamNames={teamNames}
              disabled={isDisabled}
              currentSelection={currentSelection}
              selectedPowerUp={selectedPowerUp}
              onSelectCategory={onSelectCategory}
              isPhone={isPhone}
            />
          ))}
        </View>

        <View style={[styles.slotRow, isPhone && styles.slotRowPhone]}>
          {blueSlots.map((slot, index) => (
            <SlotButton
              key={`${slot.team}_${slot.points}_${index}`}
              slot={slot}
              optionId={option.id}
              categoryId={option.id}
              currentTurn={currentTurn}
              activeSlotTeam={activeSlotTeam}
              teamNames={teamNames}
              disabled={isDisabled}
              currentSelection={currentSelection}
              selectedPowerUp={selectedPowerUp}
              onSelectCategory={onSelectCategory}
              isPhone={isPhone}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

export default function HintCategoryBoard({
  categories = [],
  board = null,
  currentTurn,
  teamNames = {},
  powerUps = null,
  stealMode = null,
  disabled = false,
  onSelectCategory
}) {
  const [infoCategory, setInfoCategory] = useState(null);
  const [showPowerHelp, setShowPowerHelp] = useState(false);
  const [selectedPowerUp, setSelectedPowerUp] = useState(null);
  const { width } = useWindowDimensions();
  // Force phone/tablet layout to stay 3 columns × 2 rows for the 6 selected categories.
  const isPhone = Platform.OS !== 'web' || width < 900;

  const totalCount = useMemo(() => Number(board?.totalCount || 0), [board?.totalCount]);
  const completedCount = useMemo(() => Number(board?.completedCount || 0), [board?.completedCount]);
  const isStealPick = stealMode?.stealingTeam === currentTurn && !!stealMode?.targetTeam;
  const activeSlotTeam = isStealPick ? stealMode.targetTeam : currentTurn;

  const handleSelectPowerUp = (powerUpId) => {
    setSelectedPowerUp((current) => (current === powerUpId ? null : powerUpId));
  };

  const handleSelectCategory = (payload) => {
    onSelectCategory?.({
      ...payload,
      powerUp: selectedPowerUp || null
    });
    setSelectedPowerUp(null);
  };

  return (
    <View style={[styles.board, isPhone && styles.boardPhone]}>
      {isPhone ? (
        <View style={styles.phonePowerHeaderStack}>
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Pressable
                hitSlop={8}
                onPress={() => setShowPowerHelp(true)}
                style={({ pressed }) => [
                  styles.powerHelpTitleButton,
                  pressed && styles.pressed
                ]}
              >
                <MaterialCommunityIcons name="alert-circle-outline" size={17} color={WHITE} />
              </Pressable>

              <Text style={styles.headerTitle}>
                {isStealPick ? 'سرقة الدور' : 'اختاروا السؤال'}
              </Text>
            </View>
            <Text style={styles.headerSub}>
              {isStealPick ? 'اختاروا سؤالاً من جهة الخصم' : 'النقاط تظهر حسب نظام كل فئة'}
            </Text>

            <View style={styles.progressPill}>
              <MaterialCommunityIcons name="format-list-checks" size={16} color={NAVY} />
              <Text style={styles.progressText}>
                المتبقي {totalCount ? `${Math.max(0, totalCount - completedCount)}/${totalCount}` : '-'}
              </Text>
            </View>
          </View>

          <View style={styles.phonePowerTeamsRow}>
            <TeamPowerUps
              team={TEAMS.BLUE}
              teamNames={teamNames}
              powerUps={powerUps}
              currentTurn={currentTurn}
              selectedPowerUp={selectedPowerUp}
              onSelectPowerUp={handleSelectPowerUp}
              disabled={disabled}
              isStealPick={isStealPick}
            />

            <TeamPowerUps
              team={TEAMS.RED}
              teamNames={teamNames}
              powerUps={powerUps}
              currentTurn={currentTurn}
              selectedPowerUp={selectedPowerUp}
              onSelectPowerUp={handleSelectPowerUp}
              disabled={disabled}
              isStealPick={isStealPick}
            />
          </View>
        </View>
      ) : (
        <View style={styles.powerHeaderWrap}>
          <TeamPowerUps
            team={TEAMS.BLUE}
            teamNames={teamNames}
            powerUps={powerUps}
            currentTurn={currentTurn}
            selectedPowerUp={selectedPowerUp}
            onSelectPowerUp={handleSelectPowerUp}
            disabled={disabled}
            isStealPick={isStealPick}
          />

          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Pressable
                hitSlop={8}
                onPress={() => setShowPowerHelp(true)}
                style={({ pressed }) => [
                  styles.powerHelpTitleButton,
                  pressed && styles.pressed
                ]}
              >
                <MaterialCommunityIcons name="alert-circle-outline" size={17} color={WHITE} />
              </Pressable>

              <Text style={styles.headerTitle}>
                {isStealPick ? 'سرقة الدور' : 'اختاروا السؤال'}
              </Text>
            </View>
            <Text style={styles.headerSub}>
              {isStealPick ? 'اختاروا سؤالاً من جهة الخصم' : 'النقاط تظهر حسب نظام كل فئة'}
            </Text>

            <View style={styles.progressPill}>
              <MaterialCommunityIcons name="format-list-checks" size={16} color={NAVY} />
              <Text style={styles.progressText}>
                المتبقي {totalCount ? `${Math.max(0, totalCount - completedCount)}/${totalCount}` : '-'}
              </Text>
            </View>
          </View>

          <TeamPowerUps
            team={TEAMS.RED}
            teamNames={teamNames}
            powerUps={powerUps}
            currentTurn={currentTurn}
            selectedPowerUp={selectedPowerUp}
            onSelectPowerUp={handleSelectPowerUp}
            disabled={disabled}
            isStealPick={isStealPick}
          />
        </View>
      )}

      {disabled && (
        <Text style={styles.displayNotice}>
          شاشة عرض فقط · بانتظار المدير يختار السؤال
        </Text>
      )}

      <View style={[styles.grid, isPhone ? styles.gridPhone : styles.gridDesktopWrap]}>
        {categories.map((option) => (
          <CategoryCard
            key={option.id}
            option={option}
            board={board}
            currentTurn={currentTurn}
            activeSlotTeam={activeSlotTeam}
            teamNames={teamNames}
            disabled={disabled}
            selectedPowerUp={selectedPowerUp}
            onSelectCategory={handleSelectCategory}
            onInfo={setInfoCategory}
            isPhone={isPhone}
          />
        ))}
      </View>

      <CategoryInfoOverlay
        category={infoCategory}
        onClose={() => setInfoCategory(null)}
      />

      <PowerUpHelpOverlay
        visible={showPowerHelp}
        onClose={() => setShowPowerHelp(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    borderRadius: 30,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 14,
    gap: 14,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
    position: 'relative'
  },

  boardPhone: {
    borderRadius: 24,
    padding: 10,
    gap: 10
  },

  powerHelpTitleButton: {
    width: 27,
    height: 27,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.95)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.42)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  powerHeaderWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 3
  },

  phonePowerHeaderStack: {
    width: '100%',
    alignItems: 'stretch',
    gap: 10,
    paddingTop: 3
  },

  phonePowerTeamsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8
  },

  powerHeaderWrapPhone: {
    gap: 6
  },

  teamPowerBox: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 3,
    paddingVertical: 1,
    gap: 5,
    justifyContent: 'center'
  },

  teamPowerBoxRed: {
    alignItems: 'flex-end'
  },

  teamPowerBoxBlue: {
    alignItems: 'flex-start'
  },

  teamPowerHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 19
  },

  teamPowerLabel: {
    maxWidth: 86,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 9.5,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  teamPowerCounter: {
    minWidth: 34,
    minHeight: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.36)',
    color: ORANGE_LIGHT,
    fontSize: 10,
    lineHeight: 16,
    fontWeight: '900',
    fontFamily: 'monospace',
    textAlign: 'center'
  },

  powerCardsRow: {
    width: '100%',
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    gap: 4
  },

  powerCard: {
    flex: 1,
    maxWidth: 60,
    minHeight: 55,
    borderRadius: 15,
    borderWidth: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    paddingVertical: 5,
    gap: 2,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2
  },

  powerCardRed: {
  },

  powerCardBlue: {
  },

  powerCardTeamActive: {
    opacity: 1,
    shadowColor: ORANGE_LIGHT,
    shadowOpacity: 0.24,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  powerCardSelected: {
    backgroundColor: 'rgba(255,138,31,0.28)',
    borderWidth: 1.45,
    transform: [{ scale: 1.045 }]
  },

  powerCardUsed: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderColor: 'rgba(255,255,255,0.10)',
    opacity: 0.36
  },

  powerCardLocked: {
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderColor: 'rgba(255,255,255,0.08)',
    opacity: 0.30
  },

  powerCardDisabled: {
    opacity: 0.42
  },

  powerIconBox: {
    minWidth: 31,
    height: 25,
    borderRadius: 11,
    borderWidth: 1.1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5
  },

  pitIconWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0
  },

  pitArrowUp: {
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  pitArrowDown: {
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '900',
    fontFamily: 'monospace',
    marginLeft: -1
  },

  powerIconText: {
    fontSize: 17,
    lineHeight: 20,
    fontWeight: '900',
    fontFamily: 'monospace'
  },

  powerTitle: {
    color: WHITE,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

  powerStateText: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 7,
    lineHeight: 9,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

  powerHelpOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    zIndex: 1200,
    elevation: 1200
  },

  powerHelpCard: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 24,
    backgroundColor: WHITE,
    padding: 16,
    gap: 10,
    alignItems: 'center',
    elevation: 1201
  },

  powerHelpTitle: {
    color: NAVY,
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  powerHelpIntro: {
    color: '#334155',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  powerHelpList: {
    width: '100%',
    gap: 8
  },

  powerHelpRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 9,
    borderRadius: 16,
    backgroundColor: 'rgba(16,42,99,0.06)',
    padding: 10
  },

  powerHelpIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center'
  },

  powerHelpIconText: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center'
  },

  powerHelpTextBlock: {
    flex: 1,
    alignItems: 'flex-end'
  },

  powerHelpItemTitle: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'right'
  },

  powerHelpItemBody: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
    writingDirection: 'rtl',
    textAlign: 'right',
    marginTop: 2
  },

  powerHelpNote: {
    color: ORANGE,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

  header: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 118,
    alignSelf: 'center',
    maxWidth: '100%'
  },

  headerTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7
  },

  headerTitle: {
    color: WHITE,
    fontSize: 20,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

  headerSub: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    fontWeight: '800',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

  progressPill: {
    minHeight: 31,
    borderRadius: 999,
    backgroundColor: '#FFF1D6',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    marginTop: 4
  },

  progressText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  displayNotice: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 20
  },

  categoryScroll: {
    width: '100%',
    alignSelf: 'stretch'
  },

  grid: {
    minWidth: '100%',
    flexGrow: 1,
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 16,
    paddingHorizontal: 12,
    paddingBottom: 2
  },

  gridDesktopWrap: {
    width: '100%',
    minWidth: 0,
    alignSelf: 'stretch'
  },

  gridPhone: {
    minWidth: 0,
    width: '100%',
    flexGrow: 0,
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 0,
    paddingHorizontal: 0,
    paddingBottom: 0
  },

  categoryColumn: {
    width: 216,
    gap: 8
  },

  categoryColumnPhone: {
    width: '31.5%',
    gap: 5,
    marginBottom: 10
  },

  card: {
    width: 216,
    height: 270,
    borderRadius: 24,
    overflow: 'visible',
    backgroundColor: '#EAF5FF',
    position: 'relative',
    shadowColor: '#020617',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5
  },

  cardPhone: {
    width: '100%',
    height: 250,
    borderRadius: 16,
    backgroundColor: '#EAF5FF'
  },

  cardArtArea: {
    width: '100%',
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#061527',
    overflow: 'hidden'
  },

  cardArtAreaPhone: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16
  },

  cardImage: {
    width: '100%',
    height: '100%'
  },

  cardImagePhone: {
    backgroundColor: '#EAF5FF'
  },

  cardTitleBar: {
    minHeight: 58,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#FF4B00',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderTopWidth: 1.2,
    borderTopColor: 'rgba(255,255,255,0.14)'
  },

  cardTitleBarPhone: {
    minHeight: 32,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 3
  },

  cardTitleText: {
    color: WHITE,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    textShadowColor: 'rgba(0,0,0,0.24)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2
  },

  cardTitleTextPhone: {
    fontSize: 10.5,
    lineHeight: 13
  },

  missingImage: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#EAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8
  },

  missingImagePhone: {
    borderRadius: 16,
    padding: 4,
    gap: 3
  },

  missingText: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  missingTextPhone: {
    fontSize: 9.5,
    lineHeight: 12
  },

  infoButtonOnCard: {
    position: 'absolute',
    top: -10,
    left: -10,
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center'
  },

  infoButtonOnCardPhone: {
    top: -6,
    left: -6,
    width: 28,
    height: 28
  },

  infoButtonOnCardPressed: {
    backgroundColor: 'rgba(47,149,232,0.10)'
  },

  infoButtonOnCardText: {
    color: 'transparent',
    fontSize: 1
  },

  comingSoonBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    minHeight: 30,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.88)',
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },

  comingSoonBadgePhone: {
    top: 5,
    right: 5,
    minHeight: 20,
    paddingHorizontal: 6,
    borderWidth: 1
  },

  comingSoonText: {
    color: WHITE,
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  comingSoonTextPhone: {
    fontSize: 8
  },

  disabled: {
    opacity: 0.68
  },

  slotsPanel: {
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(8,23,53,0.46)',
    padding: 8,
    gap: 7
  },

  slotsPanelPhone: {
    borderRadius: 13,
    padding: 3,
    gap: 3
  },

  slotRow: {
    flexDirection: 'row-reverse',
    gap: 6
  },

  slotRowPhone: {
    gap: 1
  },

  slotButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 15,
    borderWidth: 1.2,
    paddingHorizontal: 4,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    overflow: 'hidden'
  },

  slotButtonPhone: {
    minHeight: 31,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 1,
    paddingVertical: 2,
    gap: 0
  },

  slotRed: {
    backgroundColor: '#C92535',
    borderColor: '#FF8A96'
  },

  slotBlue: {
    backgroundColor: '#145BE8',
    borderColor: '#8EBDFF'
  },

  slotCurrent: {
    borderColor: ORANGE_LIGHT,
    borderWidth: 2
  },

  slotCurrentPhone: {
    borderWidth: 1.4
  },

  slotPlayed: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.18)'
  },

  slotActive: {
    backgroundColor: ORANGE_LIGHT,
    borderColor: '#FFF1D6'
  },

  slotLocked: {
    opacity: 0.45
  },

  slotIconRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    maxWidth: '100%'
  },

  slotIconRowPhone: {
    gap: 1
  },

  slotTeamName: {
    color: WHITE,
    fontSize: 7.5,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    maxWidth: 42
  },

  slotTeamNamePhone: {
    display: 'none'
  },

  slotPoints: {
    color: WHITE,
    fontSize: 19,
    lineHeight: 22,
    fontWeight: '900',
    fontFamily: 'monospace',
    textAlign: 'center'
  },

  slotPointsPhone: {
    fontSize: 11,
    lineHeight: 13
  },

  pressed: {
    transform: [{ scale: 0.985 }]
  },

  infoOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    zIndex: 999,
    elevation: 999
  },

  infoBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },

  infoCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    backgroundColor: WHITE,
    padding: 16,
    gap: 12,
    alignItems: 'center',
    elevation: 1000
  },

  infoTitle: {
    color: NAVY,
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  infoSoonBadge: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,106,42,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,106,42,0.28)',
    paddingHorizontal: 12,
    paddingVertical: 8
  },

  infoSoonText: {
    color: ORANGE,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  infoBody: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 22,
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  infoButton: {
    minWidth: 120,
    minHeight: 44,
    borderRadius: 18,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    marginTop: 4
  },

  infoButtonText: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '900',
    writingDirection: 'rtl'
  }
});
