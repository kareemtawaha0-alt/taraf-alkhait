import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

export default function BrandLogo3D({
  size = 'normal',
  style
}) {
  const logoStyle =
    size === 'small'
      ? styles.logoSmall
      : size === 'large'
        ? styles.logoLarge
        : styles.logo;

  return (
    <View style={[styles.wrapper, style]}>
      <Image
        source={require('../assets/branding/taraf-logo-3d.png')}
        style={logoStyle}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center'
  },

  logoSmall: {
    width: 210,
    height: 130
  },

  logo: {
    width: 255,
    height: 155
  },

  logoLarge: {
    width: 300,
    height: 180
  }
});