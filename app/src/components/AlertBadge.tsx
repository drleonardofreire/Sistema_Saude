import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeContext';

export type AlertBadgeVariant = 'warning' | 'error' | 'success';

interface AlertBadgeProps {
  label: string;
  variant?: AlertBadgeVariant;
}

export function AlertBadge({ label, variant = 'warning' }: AlertBadgeProps) {
  const { theme } = useTheme();

  const colorMap: Record<AlertBadgeVariant, string> = {
    warning: theme.colors.warning,
    error: theme.colors.error,
    success: theme.colors.accent,
  };

  const baseColor = colorMap[variant];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: `${baseColor}22`,
          borderColor: `${baseColor}55`,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.sm + 2,
          paddingVertical: theme.spacing.xs,
        },
      ]}
    >
      <Text style={[styles.label, { color: baseColor }]}>{label}</Text>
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
