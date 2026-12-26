import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlertBadge, PrimaryButton } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/ThemeContext';

export function SplashTermsScreen() {
  const { theme } = useTheme();
  const { acceptTerms } = useAuth();
  const insets = useSafeAreaInsets();
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleContinue() {
    if (!checked || submitting) return;
    setSubmitting(true);
    try {
      await acceptTerms();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: '#0E7A5F' }]}>
      <View
        style={[
          styles.hero,
          { paddingTop: Math.max(insets.top, 24) + 16 },
        ]}
      >
        <View style={styles.logoCircle}>
          <Ionicons name="medkit" size={38} color="#0E7A5F" />
        </View>
        <Text style={styles.brand}>Jaleco Digital</Text>
        <Text style={styles.tagline}>
          Fisioterapia Hospitalar e UTI no seu bolso
        </Text>
      </View>

      <View
        style={[
          styles.sheet,
          {
            backgroundColor: theme.colors.background,
            borderTopLeftRadius: theme.radius.xl,
            borderTopRightRadius: theme.radius.xl,
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.xl,
            gap: theme.spacing.md,
          }}
          showsVerticalScrollIndicator={false}
        >
          <AlertBadge label="TERMO DE RESPONSABILIDADE CLÍNICA" variant="warning" />

          <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
            Uso Educacional e Apoio à Decisão
          </Text>

          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.lg,
                gap: theme.spacing.sm,
              },
            ]}
          >
            <Text style={[theme.typography.body, { color: theme.colors.text }]}>
              O aplicativo <Text style={styles.bold}>Jaleco Digital</Text> destina-se
              exclusivamente ao apoio rápido ao estudo, residência e consulta clínica
              em Fisioterapia.
            </Text>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary },
              ]}
            >
              • As calculadoras e escalas não substituem o julgamento clínico,
              a avaliação individualizada do paciente nem os protocolos oficiais
              da sua instituição.
            </Text>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary },
              ]}
            >
              • Confira sempre os valores inseridos e as unidades antes de tomar
              condutas assistenciais.
            </Text>
          </View>

          <Pressable
            onPress={() => setChecked((prev) => !prev)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            style={styles.checkboxRow}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: checked
                    ? theme.colors.primary
                    : theme.colors.border,
                  backgroundColor: checked
                    ? theme.colors.primary
                    : theme.colors.surface,
                  borderRadius: theme.radius.sm,
                },
              ]}
            >
              {checked ? (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              ) : null}
            </View>
            <Text
              style={[
                theme.typography.bodyBold,
                { color: theme.colors.text, flex: 1 },
              ]}
            >
              Li e concordo com o Termo de Responsabilidade Clínica
            </Text>
          </Pressable>

          <PrimaryButton
            title="Entendi e Continuar"
            onPress={handleContinue}
            disabled={!checked}
            loading={submitting}
            style={{ marginTop: theme.spacing.sm }}
          />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 28,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brand: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tagline: {
    fontSize: 14,
    color: '#D1FAE5',
    marginTop: 4,
    textAlign: 'center',
  },
  sheet: {
    flex: 1,
  },
  card: {
    borderWidth: 1,
  },
  bold: {
    fontWeight: '700',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
