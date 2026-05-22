import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

function DecoIcon({
  name,
  size = 26,
  style,
  color = 'rgba(16,42,99,0.13)',
  rotate = '0deg'
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.decoIcon,
        style,
        { transform: [{ rotate }] }
      ]}
    >
      <MaterialCommunityIcons name={name} size={size} color={color} />
    </View>
  );
}

function MiniCard({
  style,
  rotate = '0deg',
  borderColor = 'rgba(16,42,99,0.11)',
  backgroundColor = 'rgba(255,255,255,0.045)',
  children
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.miniCard,
        {
          borderColor,
          backgroundColor,
          transform: [{ rotate }]
        },
        style
      ]}
    >
      {children}
    </View>
  );
}

function AssassinCard({ style, rotate = '0deg' }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.assassinCard,
        style,
        { transform: [{ rotate }] }
      ]}
    >
      <MaterialCommunityIcons
        name="skull-outline"
        size={22}
        color="rgba(255,255,255,0.18)"
      />
    </View>
  );
}

function Dot({ style, color = 'rgba(16,42,99,0.15)' }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.dot, { backgroundColor: color }, style]}
    />
  );
}

function Thread({ style, color = 'rgba(16,42,99,0.10)' }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.thread, { borderColor: color }, style]}
    />
  );
}

export default function LobbyBackdrop() {
  return (
    <View pointerEvents="none" style={styles.root}>
      <View style={styles.base} />

      {/* cards */}
      <MiniCard style={styles.cardOne} rotate="-10deg" />
      <MiniCard
        style={styles.cardTwo}
        rotate="12deg"
        borderColor="rgba(255,255,255,0.12)"
        backgroundColor="rgba(255,255,255,0.05)"
      />
      <MiniCard
        style={styles.cardThree}
        rotate="8deg"
        borderColor="rgba(16,42,99,0.10)"
        backgroundColor="rgba(16,42,99,0.035)"
      />
      <MiniCard
        style={styles.cardFour}
        rotate="-8deg"
        borderColor="rgba(255,255,255,0.11)"
        backgroundColor="rgba(255,255,255,0.04)"
      />
      <MiniCard
        style={styles.cardFive}
        rotate="9deg"
        borderColor="rgba(16,42,99,0.10)"
        backgroundColor="rgba(16,42,99,0.03)"
      />

      {/* assassin / killer card */}
      <AssassinCard style={styles.assassinOne} rotate="-14deg" />
      <AssassinCard style={styles.assassinTwo} rotate="10deg" />

      {/* game-related icons */}
      <DecoIcon
        name="lightbulb-on-outline"
        size={30}
        style={styles.iconBulb}
        rotate="-10deg"
      />

      <DecoIcon
        name="cards-outline"
        size={32}
        style={styles.iconCards}
        color="rgba(255,255,255,0.13)"
        rotate="9deg"
      />

      <DecoIcon
        name="help-circle-outline"
        size={34}
        style={styles.iconQuestion}
        rotate="8deg"
      />

      <DecoIcon
        name="link-variant"
        size={28}
        style={styles.iconLink}
        color="rgba(255,255,255,0.12)"
        rotate="-16deg"
      />

      <DecoIcon
        name="puzzle-outline"
        size={31}
        style={styles.iconPuzzle}
        rotate="12deg"
      />

      <DecoIcon
        name="head-question-outline"
        size={29}
        style={styles.iconHead}
        color="rgba(255,255,255,0.12)"
        rotate="-8deg"
      />

      <DecoIcon
        name="star-four-points-outline"
        size={22}
        style={styles.iconStarOne}
        color="rgba(255,255,255,0.13)"
        rotate="18deg"
      />

      <DecoIcon
        name="star-four-points-outline"
        size={18}
        style={styles.iconStarTwo}
        color="rgba(16,42,99,0.11)"
        rotate="-12deg"
      />

      <DecoIcon
        name="star-four-points-outline"
        size={16}
        style={styles.iconStarThree}
        color="rgba(255,255,255,0.10)"
        rotate="12deg"
      />

      {/* soft threads */}
      <Thread style={styles.threadOne} />
      <Thread style={styles.threadTwo} color="rgba(255,255,255,0.10)" />
      <Thread style={styles.threadThree} />
      <Thread style={styles.threadFour} color="rgba(255,255,255,0.09)" />

      {/* dots */}
      <Dot style={styles.dotOne} />
      <Dot style={styles.dotTwo} color="rgba(255,255,255,0.15)" />
      <Dot style={styles.dotThree} />
      <Dot style={styles.dotFour} color="rgba(255,255,255,0.13)" />
      <Dot style={styles.dotFive} />
      <Dot style={styles.dotSix} color="rgba(255,255,255,0.12)" />
      <Dot style={styles.dotSeven} color="rgba(16,42,99,0.12)" />
      <Dot style={styles.dotEight} color="rgba(255,255,255,0.10)" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden'
  },

  base: {
  ...StyleSheet.absoluteFillObject,
  backgroundColor: '#F26A00'
},

  decoIcon: {
    position: 'absolute'
  },

  miniCard: {
    position: 'absolute',
    width: 58,
    height: 76,
    borderRadius: 16,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center'
  },

  assassinCard: {
    position: 'absolute',
    width: 62,
    height: 82,
    borderRadius: 17,
    borderWidth: 1.2,
    borderColor: 'rgba(16,42,99,0.12)',
    backgroundColor: 'rgba(16,42,99,0.07)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  thread: {
    position: 'absolute',
    width: 118,
    height: 58,
    borderTopWidth: 1.2,
    borderRightWidth: 1.2,
    borderTopRightRadius: 999
  },

  dot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 999
  },

  cardOne: {
    top: 94,
    left: 26
  },

  cardTwo: {
    top: 424,
    right: 28
  },

  cardThree: {
    bottom: 96,
    left: 34,
    width: 48,
    height: 62
  },

  cardFour: {
    top: 210,
    left: 72,
    width: 48,
    height: 62
  },

  cardFive: {
    bottom: 250,
    right: 84,
    width: 50,
    height: 66
  },

  assassinOne: {
    top: 122,
    right: 78
  },

  assassinTwo: {
    bottom: 138,
    left: 88,
    width: 54,
    height: 72
  },

  iconBulb: {
    top: 210,
    right: 34
  },

  iconCards: {
    bottom: 182,
    left: 22
  },

  iconQuestion: {
    top: 304,
    left: 28
  },

  iconLink: {
    top: 382,
    right: 28
  },

  iconPuzzle: {
    bottom: 112,
    right: 48
  },

  iconHead: {
    top: 520,
    left: 40
  },

  iconStarOne: {
    top: 102,
    right: 188
  },

  iconStarTwo: {
    bottom: 266,
    left: 150
  },

  iconStarThree: {
    top: 430,
    left: 118
  },

  threadOne: {
    top: 160,
    right: 150,
    transform: [{ rotate: '-22deg' }]
  },

  threadTwo: {
    bottom: 214,
    left: 146,
    transform: [{ rotate: '152deg' }]
  },

  threadThree: {
    top: 478,
    right: 82,
    transform: [{ rotate: '20deg' }]
  },

  threadFour: {
    top: 250,
    left: 110,
    transform: [{ rotate: '-8deg' }]
  },

  dotOne: {
    top: 150,
    right: 82
  },

  dotTwo: {
    top: 246,
    left: 76,
    width: 9,
    height: 9
  },

  dotThree: {
    top: 374,
    right: 56,
    width: 6,
    height: 6
  },

  dotFour: {
    bottom: 204,
    left: 70
  },

  dotFive: {
    bottom: 105,
    right: 76,
    width: 8,
    height: 8
  },

  dotSix: {
    top: 92,
    left: 54,
    width: 6,
    height: 6
  },

  dotSeven: {
    top: 582,
    right: 110,
    width: 8,
    height: 8
  },

  dotEight: {
    bottom: 300,
    left: 210,
    width: 6,
    height: 6
  }
});