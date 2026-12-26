import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeContext';

export type AlertBadgeVariant = 'warning' | 'error' | 'success';

interface AlertBadgeProps {
  label: string;
  variant?: AlertBadgeVariant;
}

export function AlertBadge({ label, variant = 'warning' }: AlertBadgeProps) {
  const { theme, isDark } = useTheme();

  const palette: Record<
    AlertBadgeVariant,
    { bg: string; border: string; text: string }
  > = isDark
    ? {
        warning: {
          bg: 'rgba(245, 158, 11, 0.22)',
          border: 'rgba(245, 158, 11, 0.55)',
          text: '#FDE68A',
        },
        error: {
          bg: 'rgba(248, 113, 113, 0.20)',
          border: 'rgba(248, 113, 113, 0.50)',
          text: '#FECACA',
        },
        success: {
          bg: 'rgba(34, 197, 94, 0.20)',
          border: 'rgba(34, 197, 94, 0.50)',
          text: '#A7F3D0',
        },
      }
    : {
        warning: {
          bg: 'rgba(245, 158, 11, 0.18)',
          border: 'rgba(245, 158, 11, 0.55)',
          text: '#78350F',
        },
        error: {
          bg: 'rgba(220, 38, 38, 0.12)',
          border: 'rgba(220, 38, 38, 0.45)',
          text: '#991B1B',
        },
        success: {
          bg: 'rgba(34, 197, 94, 0.18)',
          border: 'rgba(34, 197, 94, 0.50)',
          text: '#0B3D2E',
        },
      };

  const colors = palette[variant];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.sm + 2,
          paddingVertical: theme.spacing.xs,
        },
      ]}
    >
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
});
