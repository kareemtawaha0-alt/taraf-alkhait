import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import CardTile from './CardTile';

const COLUMNS = 7;
const ROWS = 5;

export default function BoardGrid({ words, players, currentPlayer, currentTurn, onSelectCard }) {
  const { width, height } = useWindowDimensions();

  const shortSide = Math.min(width, height);
  const isPhone = shortSide < 600;
  const isLandscapePhone = isPhone && width > height;
  const isPortraitPhone = isPhone && height >= width;

  const gap = isLandscapePhone ? 4 : isPortraitPhone ? 3 : isPhone ? 5 : 6;
  const horizontalPadding = isLandscapePhone ? 6 : isPortraitPhone ? 4 : isPhone ? 18 : 36;

  const boardWidth = Math.min(width - horizontalPadding, isLandscapePhone ? width - 6 : 860);
  const widthBasedTile = Math.floor((boardWidth - gap * (COLUMNS - 1)) / COLUMNS);

  const reservedVerticalSpace = isLandscapePhone ? 126 : isPhone ? 360 : 0;
  const availableBoardHeight = isLandscapePhone
    ? Math.max(320, height - reservedVerticalSpace)
    : Number.POSITIVE_INFINITY;

  const heightBasedTile = isLandscapePhone
    ? Math.floor((availableBoardHeight - gap * (ROWS - 1)) / ROWS)
    : Number.POSITIVE_INFINITY;

  const tileWidth = isLandscapePhone
    ? Math.max(70, Math.min(widthBasedTile, 90))
    : Math.max(isPortraitPhone ? 46 : isPhone ? 43 : 58, widthBasedTile);

  const tileHeight = isLandscapePhone
    ? Math.max(58, Math.min(Math.floor(tileWidth * 0.86), heightBasedTile, 70))
    : isPortraitPhone
      ? Math.max(60, Math.floor(tileWidth * 1.18))
      : isPhone
        ? Math.max(52, Math.floor(tileWidth * 1.02))
        : Math.max(62, Math.floor(tileWidth * 0.95));

  const isSpymaster = currentPlayer?.role === 'SPYMASTER';

  const canSelect =
    currentPlayer?.team === currentTurn &&
    currentPlayer?.role === 'AGENT';

  return (
    <View
      style={[
        styles.grid,
        {
          gap,
          width: tileWidth * COLUMNS + gap * (COLUMNS - 1)
        }
      ]}
    >
      {words.slice(0, COLUMNS * ROWS).map((word) => (
        <CardTile
          key={word.id}
          word={word}
          width={tileWidth}
          height={tileHeight}
          isSpymaster={isSpymaster}
          canSelect={canSelect}
          currentTurn={currentTurn}
          onSelect={onSelectCard}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    alignSelf: 'center',
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center'
  }
});
