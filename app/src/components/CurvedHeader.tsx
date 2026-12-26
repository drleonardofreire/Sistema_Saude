import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme/ThemeContext';

interface CurvedHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  showThemeToggle?: boolean;
  onBack?: () => void;
}

export function CurvedHeader({
  title,
  subtitle,
  rightSlot,
  showThemeToggle = true,
  onBack,
}: CurvedHeaderProps) {
  const { theme, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.primary,
          paddingTop: Math.max(insets.top, theme.spacing.lg) + theme.spacing.sm,
          paddingBottom: theme.spacing.xl,
          paddingHorizontal: theme.spacing.lg,
          borderBottomLeftRadius: theme.radius.xl,
          borderBottomRightRadius: theme.radius.xl,
        },
      ]}
    >
      <View style={styles.row}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityLabel="Voltar"
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.themeButton,
              {
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderRadius: theme.radius.pill,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>
        ) : null}

        <View style={styles.textBlock}>
          <Text
            style={[
              theme.typography.h1,
              { color: theme.colors.headerText },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                theme.typography.body,
                {
                  color: theme.colors.headerSubtext,
                  marginTop: theme.spacing.xs,
                },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          {rightSlot}
          {showThemeToggle ? (
            <Pressable
              onPress={toggleTheme}
              accessibilityLabel={
                isDark ? 'Ativar modo claro' : 'Ativar modo escuro'
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.themeButton,
                {
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  borderRadius: theme.radius.pill,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color="#FFFFFF"
              />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  textBlock: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
