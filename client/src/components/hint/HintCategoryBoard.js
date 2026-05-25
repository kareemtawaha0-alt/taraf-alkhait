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
  teamNames,
  disabled,
  currentSelection,
  onSelectCategory,
  isPhone = false
}) {
  const isRed = slot.team === TEAMS.RED;
  const isCurrentTeam = slot.team === currentTurn;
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
      onPress={() => onSelectCategory(optionId, slot.team, slot.points)}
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

function CategoryCard({
  option,
  board,
  currentTurn,
  teamNames,
  disabled,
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
              teamNames={teamNames}
              disabled={isDisabled}
              currentSelection={currentSelection}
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
              teamNames={teamNames}
              disabled={isDisabled}
              currentSelection={currentSelection}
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
  disabled = false,
  onSelectCategory
}) {
  const [infoCategory, setInfoCategory] = useState(null);
  const { width } = useWindowDimensions();
  // Force phone/tablet layout to stay 3 columns × 2 rows for the 6 selected categories.
  const isPhone = Platform.OS !== 'web' || width < 900;

  const totalCount = useMemo(() => Number(board?.totalCount || 0), [board?.totalCount]);
  const completedCount = useMemo(() => Number(board?.completedCount || 0), [board?.completedCount]);

  return (
    <View style={[styles.board, isPhone && styles.boardPhone]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>اختاروا السؤال</Text>
        <Text style={styles.headerSub}>النقاط تظهر حسب نظام كل فئة</Text>

        <View style={styles.progressPill}>
          <MaterialCommunityIcons name="format-list-checks" size={16} color={NAVY} />
          <Text style={styles.progressText}>
            المتبقي {totalCount ? `${Math.max(0, totalCount - completedCount)}/${totalCount}` : '-'}
          </Text>
        </View>
      </View>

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
            teamNames={teamNames}
            disabled={disabled}
            onSelectCategory={onSelectCategory}
            onInfo={setInfoCategory}
            isPhone={isPhone}
          />
        ))}
      </View>

      <CategoryInfoOverlay
        category={infoCategory}
        onClose={() => setInfoCategory(null)}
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

  header: {
    alignItems: 'center',
    gap: 4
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
    height: 146,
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
