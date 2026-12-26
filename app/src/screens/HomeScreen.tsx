import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  AlertBadge,
  CurvedHeader,
  ModuleCard,
  PrimaryButton,
} from '../components';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/ThemeContext';

export function HomeScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const firstName = user?.name?.trim().split(' ')[0] || 'Fisioterapeuta';

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <CurvedHeader
        title={`Olá, ${firstName}`}
        subtitle="Pronto para o plantão de hoje?"
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { padding: theme.spacing.lg, gap: theme.spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Barra de busca visual */}
        <View
          style={[
            styles.searchBar,
            theme.shadows.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              paddingHorizontal: theme.spacing.md,
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={20}
            color={theme.colors.textSecondary}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar calculadora, escala ou termo..."
            placeholderTextColor={theme.colors.textSecondary}
            style={[styles.searchInput, { color: theme.colors.text }]}
          />
        </View>

        {/* Card escuro "Continue de onde parou" */}
        <View
          style={[
            styles.continueCard,
            {
              backgroundColor: theme.colors.darkCard,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.lg,
            },
          ]}
        >
          <View style={styles.continueHeader}>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.darkCardSubtext },
              ]}
            >
              CONTINUE DE ONDE PAROU
            </Text>
            <Ionicons
              name="time-outline"
              size={18}
              color={theme.colors.darkCardSubtext}
            />
          </View>

          <Text
            style={[
              theme.typography.h2,
              {
                color: theme.colors.darkCardText,
                marginTop: theme.spacing.xs,
              },
            ]}
          >
            Gasometria Arterial
          </Text>
          <Text
            style={[
              theme.typography.body,
              {
                color: theme.colors.darkCardSubtext,
                marginTop: theme.spacing.xs,
              },
            ]}
          >
            Equilíbrio ácido-base e relação PaO₂/FiO₂
          </Text>

          <PrimaryButton
            title="Retomar"
            onPress={() => {}}
            style={{ marginTop: theme.spacing.md, alignSelf: 'flex-start' }}
          />
        </View>

        {/* Grid 2x2 de atalhos */}
        <View style={styles.sectionHeader}>
          <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
            Acesso Rápido
          </Text>
        </View>

        <View style={[styles.grid, { gap: theme.spacing.md }]}>
          <View style={[styles.gridRow, { gap: theme.spacing.md }]}>
            <ModuleCard
              icon="calculator-outline"
              title="Calculadoras"
              subtitle="Ventilação, Gasometria e Índices"
              onPress={() => {}}
              style={styles.gridItem}
            />
            <ModuleCard
              icon="clipboard-outline"
              title="Escalas"
              subtitle="Glasgow, MRC e Borg CR10"
              onPress={() => {}}
              style={styles.gridItem}
            />
          </View>

          <View style={[styles.gridRow, { gap: theme.spacing.md }]}>
            <ModuleCard
              icon="star-outline"
              title="Favoritos"
              subtitle="Itens salvos offline"
              onPress={() => {}}
              style={styles.gridItem}
            />
            <ModuleCard
              icon="document-text-outline"
              title="POPs / Exames"
              subtitle="Mapas mentais e guias"
              badge={<AlertBadge label="Em breve" variant="warning" />}
              onPress={() => {}}
              style={styles.gridItem}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 48,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  continueCard: {
    width: '100%',
  },
  continueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  grid: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
  },
  gridItem: {
    flex: 1,
    minHeight: 148,
  },
});
