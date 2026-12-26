import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AlertBadge, CurvedHeader } from '../components';
import { useContent } from '../contexts/ContentContext';
import { ContentItem } from '../services/contentService';
import { useTheme } from '../theme/ThemeContext';

export function FavoritesScreen() {
  const { theme } = useTheme();
  const { items, isFavorite, toggleFavorite } = useContent();
  const navigation = useNavigation<any>();

  const favoriteItems = useMemo(
    () => items.filter((item) => isFavorite(item.id)),
    [items, isFavorite]
  );

  function openItem(item: ContentItem) {
    if (item.type === 'calculator') {
      navigation.navigate('CalculatorDetail', {
        slug: item.slug,
        title: item.title,
      });
    } else if (item.type === 'scale') {
      navigation.navigate('ScaleDetail', {
        slug: item.slug,
        title: item.title,
      });
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <CurvedHeader
        title="Favoritos"
        subtitle="Seus itens salvos para acesso rápido"
      />

      {favoriteItems.length === 0 ? (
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
              Toque na estrela de qualquer calculadora ou escala para salvá-la aqui.
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.lg,
            gap: theme.spacing.md,
            paddingBottom: 32,
          }}
        >
          {favoriteItems.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => openItem(item)}
              style={({ pressed }) => [
                styles.card,
                theme.shadows.card,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                  padding: theme.spacing.lg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={styles.cardRow}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: `${theme.colors.primary}18`,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      item.type === 'calculator'
                        ? 'calculator-outline'
                        : 'clipboard-outline'
                    }
                    size={22}
                    color={theme.colors.primary}
                  />
                </View>

                <View style={{ flex: 1, gap: 2 }}>
                  <AlertBadge label={item.category} variant="success" />
                  <Text
                    style={[
                      theme.typography.h3,
                      { color: theme.colors.text, marginTop: 2 },
                    ]}
                  >
                    {item.title}
                  </Text>
                  {item.subtitle ? (
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    toggleFavorite(item.id);
                  }}
                  hitSlop={10}
                  accessibilityLabel="Remover dos favoritos"
                >
                  <Ionicons
                    name="star"
                    size={22}
                    color={theme.colors.warning}
                  />
                </Pressable>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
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
  card: { borderWidth: 1 },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
