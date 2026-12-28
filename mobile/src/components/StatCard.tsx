import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '../theme/tokens';

interface Props {
  label: string;
  value: number;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'sage' | 'blue' | 'amber' | 'coral';
}

const TONE_MAP = {
  sage: { bg: Colors.primarySoft, fg: Colors.primaryMid },
  blue: { bg: Colors.blueSoft, fg: Colors.blue },
  amber: { bg: Colors.amberSoft, fg: Colors.amber },
  coral: { bg: Colors.coralSoft, fg: Colors.coral },
};

export function StatCard({ label, value, hint, icon, tone }: Props) {
  const palette = TONE_MAP[tone];
  return (
    <View style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: palette.bg }]}>
        <Ionicons name={icon} size={18} color={palette.fg} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.hint}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  value: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 2,
  },
  hint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
