import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_COLORS, Colors, Radius } from '../theme/tokens';

interface Props {
  uri?: string | null;
  category?: string;
  size?: number;
  borderRadius?: number;
}

export function PlantAvatar({ uri, category = 'Other', size = 56, borderRadius = Radius.md }: Props) {
  const tint = CATEGORY_COLORS[category] || Colors.primaryMid;

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[styles.image, { width: size, height: size, borderRadius }]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: `${tint}1A`,
          borderColor: `${tint}33`,
        },
      ]}
    >
      <Ionicons name="leaf" size={Math.round(size * 0.44)} color={tint} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: Colors.surfaceMuted,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
