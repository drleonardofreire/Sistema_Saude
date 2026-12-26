import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { useTheme } from '../theme/ThemeContext';

interface ModuleCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ModuleCard({
  icon,
  title,
  subtitle,
  badge,
  onPress,
  style,
}: ModuleCardProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.card,
        theme.shadows.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          opacity: pressed && onPress ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: `${theme.colors.primary}18`,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Ionicons name={icon} size={22} color={theme.colors.primary} />
        </View>
        {badge}
      </View>

      <Text
        style={[
          theme.typography.h3,
          { color: theme.colors.text, marginTop: theme.spacing.md },
        ]}
        numberOfLines={2}
      >
        {title}
      </Text>

      {subtitle ? (
        <Text
          style={[
            theme.typography.caption,
            {
              color: theme.colors.textSecondary,
              marginTop: theme.spacing.xs,
            },
          ]}
          numberOfLines={2}
        >
          {subtitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconBox: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
