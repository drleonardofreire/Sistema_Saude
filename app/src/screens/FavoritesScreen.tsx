import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CurvedHeader } from '../components';
import { useTheme } from '../theme/ThemeContext';

export function FavoritesScreen() {
  const { theme } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <CurvedHeader
        title="Favoritos"
        subtitle="Seus itens salvos para acesso rápido offline"
      />

      <View style={[styles.center, { padding: theme.spacing.xl }]}>
        <View
          style={[
            styles.emptyCard,
            theme.shadows.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.xxl,
            },
          ]}
        >
          <Ionicons
            name="star-outline"
            size={40}
            color={theme.colors.warning}
          />
          <Text
            style={[
              theme.typography.h2,
              {
                color: theme.colors.text,
                marginTop: theme.spacing.md,
                textAlign: 'center',
              },
            ]}
          >
            Nenhum favorito ainda
          </Text>
          <Text
            style={[
              theme.typography.body,
              {
                color: theme.colors.textSecondary,
                marginTop: theme.spacing.sm,
                textAlign: 'center',
              },
            ]}
          >
            Ao favoritar calculadoras e escalas, elas ficarão disponíveis aqui mesmo sem internet.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
  emptyCard: {
    borderWidth: 1,
    alignItems: 'center',
  },
});
