import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AlertBadge, CurvedHeader, ModuleCard } from '../components';
import { useTheme } from '../theme/ThemeContext';

export function ModulesScreen() {
  const { theme } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <CurvedHeader
        title="Módulos"
        subtitle="Ferramentas clínicas organizadas por especialidade"
      />

      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}
      >
        <ModuleCard
          icon="calculator-outline"
          title="Calculadoras Clínicas"
          subtitle="Gasometria, Peso Predito e Índice de Tobin"
          badge={<AlertBadge label="MVP" variant="success" />}
        />
        <ModuleCard
          icon="clipboard-outline"
          title="Escalas Hospitalares"
          subtitle="Glasgow, MRC e Borg Modificada"
          badge={<AlertBadge label="MVP" variant="success" />}
        />
        <ModuleCard
          icon="git-branch-outline"
          title="POPs e Guias de Exames"
          subtitle="Fluxogramas e mapas mentais de bolso"
          badge={<AlertBadge label="v1.1 / v2.0" variant="warning" />}
        />

        <Text
          style={[
            theme.typography.caption,
            {
              color: theme.colors.textSecondary,
              textAlign: 'center',
              marginTop: theme.spacing.md,
            },
          ]}
        >
          Listagem dinâmica conectada ao SQLite offline será integrada nas próximas etapas.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
