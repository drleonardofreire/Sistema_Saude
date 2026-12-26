import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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

type FilterType = 'all' | 'calculator' | 'scale';

export function ModulesScreen() {
  const { theme } = useTheme();
  const { items, isLoading, isFavorite, toggleFavorite } = useContent();
  const navigation = useNavigation<any>();
  const [filter, setFilter] = useState<FilterType>('all');

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.type === filter);
  }, [items, filter]);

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
        title="Módulos"
        subtitle="Todas as ferramentas clínicas do MVP"
      />

      <View
        style={[
          styles.filterRow,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.md,
            gap: theme.spacing.sm,
          },
        ]}
      >
        {(
          [
            { key: 'all', label: 'Todos' },
            { key: 'calculator', label: 'Calculadoras' },
            { key: 'scale', label: 'Escalas' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active
                    ? theme.colors.primary
                    : theme.colors.surface,
                  borderColor: active
                    ? theme.colors.primary
                    : theme.colors.border,
                  borderRadius: theme.radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: active ? '#FFFFFF' : theme.colors.text,
                    fontWeight: '700',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
          paddingBottom: 32,
        }}
      >
        {isLoading && filteredItems.length === 0 ? (
          <ActivityIndicator size="large" color={theme.colors.primary} />
        ) : (
          filteredItems.map((item) => {
            const fav = isFavorite(item.id);
            return (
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
                  >
                    <Ionicons
                      name={fav ? 'star' : 'star-outline'}
                      size={22}
                      color={
                        fav ? theme.colors.warning : theme.colors.textSecondary
                      }
                    />
                  </Pressable>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap' },
  filterPill: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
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
