import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { AlertBadge, CurvedHeader } from '../components';
import { useTheme } from '../theme/ThemeContext';

export function ProfileScreen() {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <CurvedHeader
        title="Perfil"
        subtitle="Preferências, sincronização e privacidade (LGPD)"
      />

      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}
      >
        <View
          style={[
            styles.card,
            theme.shadows.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.lg,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.row}>
              <Ionicons
                name={isDark ? 'moon' : 'sunny'}
                size={22}
                color={theme.colors.primary}
              />
              <View style={{ marginLeft: theme.spacing.md }}>
                <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                  Aparência ({isDark ? 'Modo Escuro' : 'Modo Claro'})
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Alternar entre tema claro e escuro
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.accent,
              }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View
          style={[
            styles.card,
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
          <AlertBadge label="LGPD" variant="warning" />
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
            Conta e Privacidade
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary },
            ]}
          >
            Login, sincronização offline e exclusão definitiva de conta serão conectados na próxima etapa.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  card: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
