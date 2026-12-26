import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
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
import { MainStackParamList } from '../navigation/MainStack';
import { ContentItem, contentService } from '../services/contentService';
import { useTheme } from '../theme/ThemeContext';
import { evaluateScale } from '../utils/clinicalCalculators';

type Props = NativeStackScreenProps<MainStackParamList, 'ScaleDetail'>;

interface ScaleOption {
  score: number;
  label: string;
}

interface ScaleDomain {
  key: string;
  label: string;
  options?: ScaleOption[];
  min?: number;
  max?: number;
}

export function ScaleDetailScreen({ navigation, route }: Props) {
  const { slug, title } = route.params;
  const { theme } = useTheme();
  const { items, isFavorite, toggleFavorite, recordProgress } = useContent();

  const cachedItem = useMemo(
    () => items.find((i) => i.slug === slug) ?? null,
    [items, slug]
  );

  const [item, setItem] = useState<ContentItem | null>(cachedItem);
  const [loading, setLoading] = useState(!cachedItem);
  const [selections, setSelections] = useState<Record<string, number>>({});

  useEffect(() => {
    if (cachedItem) {
      setItem(cachedItem);
      setLoading(false);
      return;
    }

    let mounted = true;
    contentService
      .getContentBySlug(slug)
      .then((fetched) => {
        if (mounted) setItem(fetched);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [cachedItem, slug]);

  const domains: ScaleDomain[] = item?.payload?.domains ?? [];
  const gradeScale: ScaleOption[] = item?.payload?.grade_scale ?? [];
  const allSelected =
    domains.length > 0 &&
    domains.every((d) => selections[d.key] !== undefined);

  const evaluation = useMemo(() => {
    if (!item || !allSelected) return null;
    return evaluateScale(item.payload, selections);
  }, [item, allSelected, selections]);

  function handleSelect(domainKey: string, score: number) {
    if (!item) return;
    const next = { ...selections, [domainKey]: score };
    setSelections(next);

    const complete =
      domains.length > 0 && domains.every((d) => next[d.key] !== undefined);
    if (complete) {
      const evalResult = evaluateScale(item.payload, next);
      recordProgress(item.id, {
        title: `Pontuação: ${evalResult.total}`,
        summary: evalResult.label,
        selections: next,
      });
    }
  }

  const fav = item ? isFavorite(item.id) : false;

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <CurvedHeader
        title={item?.title ?? title ?? 'Escala'}
        subtitle={item?.subtitle ?? undefined}
        onBack={() => navigation.goBack()}
        rightSlot={
          item ? (
            <Pressable
              onPress={() => toggleFavorite(item.id)}
              accessibilityLabel={fav ? 'Remover dos favoritos' : 'Favoritar'}
              style={styles.headerStarBtn}
            >
              <Ionicons
                name={fav ? 'star' : 'star-outline'}
                size={20}
                color={fav ? '#F59E0B' : '#FFFFFF'}
              />
            </Pressable>
          ) : null
        }
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : !item ? (
        <View style={styles.center}>
          <Text style={[theme.typography.body, { color: theme.colors.error }]}>
            Escala não encontrada.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.lg,
            gap: theme.spacing.md,
            paddingBottom: 40,
          }}
        >
          {/* Card de pontuação em tempo real */}
          <View
            style={[
              styles.scoreCard,
              {
                backgroundColor: theme.colors.darkCard,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.lg,
              },
            ]}
          >
            <View style={styles.scoreHeader}>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.darkCardSubtext },
                ]}
              >
                PONTUAÇÃO EM TEMPO REAL
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.darkCardSubtext },
                ]}
              >
                {Object.keys(selections).length}/{domains.length} critérios
              </Text>
            </View>

            <Text
              style={[
                theme.typography.h1,
                { color: theme.colors.darkCardText, marginTop: 4 },
              ]}
            >
              {evaluation
                ? `${evaluation.total} pontos`
                : `${Object.values(selections).reduce((a, b) => a + b, 0)} pontos`}
            </Text>

            {evaluation ? (
              <View style={{ marginTop: 8 }}>
                <AlertBadge
                  label={evaluation.label}
                  variant={
                    evaluation.severity === 'normal'
                      ? 'success'
                      : evaluation.severity === 'warning'
                      ? 'warning'
                      : 'error'
                  }
                />
              </View>
            ) : (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.darkCardSubtext, marginTop: 4 },
                ]}
              >
                Selecione todos os critérios abaixo para ver a classificação completa.
              </Text>
            )}
          </View>

          {/* Legenda para escalas de grade (ex.: MRC 0–5) */}
          {gradeScale.length > 0 ? (
            <View
              style={[
                styles.domainCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                  padding: theme.spacing.md,
                  gap: 4,
                },
              ]}
            >
              <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
                Critério de Graduação
              </Text>
              {gradeScale.map((g) => (
                <Text
                  key={g.score}
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {g.label}
                </Text>
              ))}
            </View>
          ) : null}

          {/* Critérios / Domínios dinâmicos */}
          {domains.map((domain) => {
            const currentVal = selections[domain.key];
            if (domain.options && domain.options.length > 0) {
              return (
                <View
                  key={domain.key}
                  style={[
                    styles.domainCard,
                    theme.shadows.card,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.lg,
                      padding: theme.spacing.lg,
                      gap: theme.spacing.sm,
                    },
                  ]}
                >
                  <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                    {domain.label}
                  </Text>
                  {domain.options.map((opt) => {
                    const selected = currentVal === opt.score;
                    return (
                      <Pressable
                        key={`${domain.key}-${opt.score}`}
                        onPress={() => handleSelect(domain.key, opt.score)}
                        style={[
                          styles.optionButton,
                          {
                            backgroundColor: selected
                              ? `${theme.colors.primary}20`
                              : theme.colors.background,
                            borderColor: selected
                              ? theme.colors.primary
                              : theme.colors.border,
                            borderRadius: theme.radius.md,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            theme.typography.body,
                            {
                              color: theme.colors.text,
                              fontWeight: selected ? '700' : '400',
                              flex: 1,
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                        <View
                          style={[
                            styles.scorePill,
                            {
                              backgroundColor: selected
                                ? theme.colors.primary
                                : theme.colors.surface,
                              borderColor: theme.colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              theme.typography.caption,
                              {
                                color: selected ? '#FFFFFF' : theme.colors.text,
                                fontWeight: '700',
                              },
                            ]}
                          >
                            {opt.score}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              );
            }

            // Domínio numérico discreto (ex.: MRC 0..5)
            const min = domain.min ?? 0;
            const max = domain.max ?? 5;
            const scores = Array.from(
              { length: max - min + 1 },
              (_, idx) => min + idx
            );

            return (
              <View
                key={domain.key}
                style={[
                  styles.domainCard,
                  theme.shadows.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.lg,
                    padding: theme.spacing.md,
                    gap: theme.spacing.sm,
                  },
                ]}
              >
                <Text
                  style={[theme.typography.bodyBold, { color: theme.colors.text }]}
                >
                  {domain.label}
                </Text>
                <View style={styles.numericScoreRow}>
                  {scores.map((sc) => {
                    const selected = currentVal === sc;
                    return (
                      <Pressable
                        key={`${domain.key}-${sc}`}
                        onPress={() => handleSelect(domain.key, sc)}
                        style={[
                          styles.numericScoreBtn,
                          {
                            backgroundColor: selected
                              ? theme.colors.primary
                              : theme.colors.background,
                            borderColor: selected
                              ? theme.colors.primary
                              : theme.colors.border,
                            borderRadius: theme.radius.md,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            theme.typography.bodyBold,
                            { color: selected ? '#FFFFFF' : theme.colors.text },
                          ]}
                        >
                          {sc}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {item.clinical_reference ? (
            <View style={{ paddingHorizontal: 4, marginTop: 4 }}>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Referência clínica: {item.clinical_reference}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerStarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreCard: {
    width: '100%',
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  domainCard: {
    borderWidth: 1,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  scorePill: {
    minWidth: 32,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  numericScoreRow: {
    flexDirection: 'row',
    gap: 8,
  },
  numericScoreBtn: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
