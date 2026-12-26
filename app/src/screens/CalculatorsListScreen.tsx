import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { CurvedHeader } from '../components';
import { useContent } from '../contexts/ContentContext';
import { MainStackParamList } from '../navigation/MainStack';
import { ContentItem } from '../services/contentService';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<MainStackParamList, 'CalculatorsList'>;

export function CalculatorsListScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { items, isLoading, isFavorite, toggleFavorite } = useContent();

  const grouped = useMemo(() => {
    const calcs = items.filter((i) => i.type === 'calculator');
    const map = new Map<string, ContentItem[]>();
    calcs.forEach((item) => {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    });
    return Array.from(map.entries());
  }, [items]);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <CurvedHeader
        title="Calculadoras Clínicas"
        subtitle="Ventilação, gasometria e índices preditivos"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.lg,
          paddingBottom: 32,
        }}
      >
        {isLoading && grouped.length === 0 ? (
          <ActivityIndicator size="large" color={theme.colors.primary} />
        ) : grouped.length === 0 ? (
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary, textAlign: 'center' },
            ]}
          >
            Nenhuma calculadora encontrada.
          </Text>
        ) : (
          grouped.map(([category, list]) => (
            <View key={category} style={{ gap: theme.spacing.sm }}>
              <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
                {category}
              </Text>

              {list.map((item) => {
                const fav = isFavorite(item.id);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      navigation.navigate('CalculatorDetail', {
                        slug: item.slug,
                        title: item.title,
                      })
                    }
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
                          name="calculator-outline"
                          size={22}
                          color={theme.colors.primary}
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            theme.typography.h3,
                            { color: theme.colors.text },
                          ]}
                        >
                          {item.title}
                        </Text>
                        {item.subtitle ? (
                          <Text
                            style={[
                              theme.typography.caption,
                              {
                                color: theme.colors.textSecondary,
                                marginTop: 2,
                              },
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
                        accessibilityLabel={
                          fav ? 'Remover dos favoritos' : 'Favoritar'
                        }
                      >
                        <Ionicons
                          name={fav ? 'star' : 'star-outline'}
                          size={22}
                          color={
                            fav
                              ? theme.colors.warning
                              : theme.colors.textSecondary
                          }
                        />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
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
