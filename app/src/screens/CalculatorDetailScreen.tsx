import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  AlertBadge,
  CurvedHeader,
  NumericInput,
  PrimaryButton,
} from '../components';
import { useContent } from '../contexts/ContentContext';
import { MainStackParamList } from '../navigation/MainStack';
import { ContentItem, contentService } from '../services/contentService';
import { useTheme } from '../theme/ThemeContext';
import {
  ClinicalInterpretation,
  evaluateCalculator,
  parseLocalizedNumber,
} from '../utils/clinicalCalculators';

type Props = NativeStackScreenProps<MainStackParamList, 'CalculatorDetail'>;

interface PayloadInput {
  key: string;
  label: string;
  unit?: string;
  type: 'number' | 'select';
  min?: number;
  max?: number;
  required?: boolean;
  reference?: string;
  options?: Array<{ label: string; value: string }>;
}

export function CalculatorDetailScreen({ navigation, route }: Props) {
  const { slug, title } = route.params;
  const { theme } = useTheme();
  const { items, isFavorite, toggleFavorite, recordProgress } = useContent();

  const cachedItem = useMemo(
    () => items.find((i) => i.slug === slug) ?? null,
    [items, slug]
  );

  const [item, setItem] = useState<ContentItem | null>(cachedItem);
  const [loading, setLoading] = useState(!cachedItem);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ClinicalInterpretation | null>(null);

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

  const inputs: PayloadInput[] = item?.payload?.inputs ?? [];

  useEffect(() => {
    if (!item) return;
    const defaults: Record<string, string> = {};
    (item.payload?.inputs ?? []).forEach((inp: PayloadInput) => {
      if (inp.type === 'select' && inp.options?.length && !values[inp.key]) {
        defaults[inp.key] = inp.options[0].value;
      }
    });
    if (Object.keys(defaults).length > 0) {
      setValues((prev) => ({ ...defaults, ...prev }));
    }
  }, [item]);

  function handleChange(key: string, val: string) {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleInterpret() {
    if (!item) return;
    const nextErrors: Record<string, string> = {};

    for (const inp of inputs) {
      const raw = values[inp.key] ?? '';
      if (inp.type === 'select') {
        if (inp.required && !raw) {
          nextErrors[inp.key] = 'Selecione uma opção.';
        }
        continue;
      }

      const trimmed = raw.trim();
      if (!trimmed) {
        if (inp.required) {
          nextErrors[inp.key] = 'Campo obrigatório.';
        }
        continue;
      }

      const parsed = parseLocalizedNumber(trimmed);
      if (parsed === null) {
        nextErrors[inp.key] = 'Informe um número válido.';
        continue;
      }

      if (inp.min !== undefined && parsed < inp.min) {
        nextErrors[inp.key] = `Valor mínimo permitido: ${inp.min}${inp.unit ? ` ${inp.unit}` : ''}.`;
        continue;
      }
      if (inp.max !== undefined && parsed > inp.max) {
        nextErrors[inp.key] = `Valor máximo permitido: ${inp.max}${inp.unit ? ` ${inp.unit}` : ''}.`;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setResult(null);
      return;
    }

    const interpretation = evaluateCalculator(item.slug, values);
    setResult(interpretation);
    recordProgress(item.id, {
      title: interpretation.title,
      summary: interpretation.summary,
      inputs: values,
    });
  }

  const fav = item ? isFavorite(item.id) : false;

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <CurvedHeader
        title={item?.title ?? title ?? 'Calculadora'}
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
            Calculadora não encontrada.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.lg,
            gap: theme.spacing.md,
            paddingBottom: 40,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.formCard,
              theme.shadows.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.lg,
                gap: theme.spacing.md,
              },
            ]}
          >
            {inputs.map((inp) => {
              if (inp.type === 'select' && inp.options) {
                return (
                  <View key={inp.key} style={{ gap: 6 }}>
                    <Text
                      style={[
                        theme.typography.bodyBold,
                        { color: theme.colors.text },
                      ]}
                    >
                      {inp.label}
                    </Text>
                    <View style={styles.selectRow}>
                      {inp.options.map((opt) => {
                        const selected = values[inp.key] === opt.value;
                        return (
                          <Pressable
                            key={opt.value}
                            onPress={() => handleChange(inp.key, opt.value)}
                            style={[
                              styles.selectPill,
                              {
                                backgroundColor: selected
                                  ? theme.colors.primary
                                  : theme.colors.background,
                                borderColor: selected
                                  ? theme.colors.primary
                                  : theme.colors.border,
                                borderRadius: theme.radius.pill,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                theme.typography.bodyBold,
                                {
                                  color: selected
                                    ? '#FFFFFF'
                                    : theme.colors.text,
                                },
                              ]}
                            >
                              {opt.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {errors[inp.key] ? (
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.error },
                        ]}
                      >
                        {errors[inp.key]}
                      </Text>
                    ) : null}
                  </View>
                );
              }

              const rangeHelper =
                inp.min !== undefined && inp.max !== undefined
                  ? `Faixa fisiológica: ${inp.min} a ${inp.max}${inp.unit ? ` ${inp.unit}` : ''}${inp.reference ? ` • Ref: ${inp.reference}` : ''}`
                  : inp.reference
                  ? `Referência: ${inp.reference}`
                  : undefined;

              return (
                <NumericInput
                  key={inp.key}
                  label={inp.label}
                  unit={inp.unit}
                  value={values[inp.key] ?? ''}
                  onChangeText={(txt) => handleChange(inp.key, txt)}
                  placeholder={inp.reference ? inp.reference : '0'}
                  helperText={rangeHelper}
                  error={errors[inp.key]}
                />
              );
            })}

            <PrimaryButton
              title="Interpretar"
              onPress={handleInterpret}
              style={{ marginTop: theme.spacing.xs }}
            />
          </View>

          {result ? (
            <View
              style={[
                styles.resultCard,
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
              <AlertBadge
                label={
                  result.severity === 'normal'
                    ? 'DENTRO DO ESPERADO'
                    : result.severity === 'warning'
                    ? 'ATENÇÃO CLÍNICA'
                    : 'ALERTA CLÍNICO'
                }
                variant={
                  result.severity === 'normal'
                    ? 'success'
                    : result.severity === 'warning'
                    ? 'warning'
                    : 'error'
                }
              />

              <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
                {result.title}
              </Text>
              <Text
                style={[
                  theme.typography.bodyBold,
                  { color: theme.colors.primary },
                ]}
              >
                {result.summary}
              </Text>

              {result.metrics.length > 0 ? (
                <View style={[styles.metricsBox, { gap: 6 }]}>
                  {result.metrics.map((m) => (
                    <View key={m.label} style={styles.metricRow}>
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        {m.label}
                      </Text>
                      <Text
                        style={[
                          theme.typography.bodyBold,
                          { color: theme.colors.text },
                        ]}
                      >
                        {m.value}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {result.details.map((line, idx) => (
                <Text
                  key={idx}
                  style={[
                    theme.typography.body,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  • {line}
                </Text>
              ))}
            </View>
          ) : null}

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
    </KeyboardAvoidingView>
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
  formCard: { borderWidth: 1 },
  selectRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectPill: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  resultCard: { borderWidth: 1 },
  metricsBox: {
    marginVertical: 4,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
