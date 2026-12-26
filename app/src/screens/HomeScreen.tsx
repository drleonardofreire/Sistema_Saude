import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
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
  SyncStatusBanner,
} from '../components';
import { useAuth } from '../contexts/AuthContext';
import { useContent } from '../contexts/ContentContext';
import { ContentItem } from '../services/contentService';
import { useTheme } from '../theme/ThemeContext';

export function HomeScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { items, latestProgress } = useContent();
  const navigation = useNavigation<any>();

  const [search, setSearch] = useState('');
  const [comingSoonNotice, setComingSoonNotice] = useState(false);

  const firstName = user?.name?.trim().split(' ')[0] || 'Fisioterapeuta';

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false)
    );
  }, [items, search]);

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
        title={`Olá, ${firstName}`}
        subtitle="Pronto para o plantão de hoje?"
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { padding: theme.spacing.lg, gap: theme.spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SyncStatusBanner compact />

        {/* Barra de busca em tempo real */}
        <View style={{ gap: theme.spacing.xs }}>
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
              placeholder="Buscar calculadora, escala ou categoria..."
              placeholderTextColor={theme.colors.textSecondary}
              style={[styles.searchInput, { color: theme.colors.text }]}
            />
            {search ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={theme.colors.textSecondary}
                />
              </Pressable>
            ) : null}
          </View>

          {search.trim().length > 0 ? (
            <View
              style={[
                styles.resultsBox,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              {searchResults.length === 0 ? (
                <Text
                  style={[
                    theme.typography.body,
                    {
                      color: theme.colors.textSecondary,
                      padding: theme.spacing.md,
                    },
                  ]}
                >
                  Nenhum resultado para "{search.trim()}".
                </Text>
              ) : (
                searchResults.map((item, idx) => (
                  <Pressable
                    key={item.id}
                    onPress={() => openItem(item)}
                    style={[
                      styles.resultRow,
                      idx > 0 && {
                        borderTopWidth: 1,
                        borderTopColor: theme.colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        item.type === 'calculator'
                          ? 'calculator-outline'
                          : 'clipboard-outline'
                      }
                      size={18}
                      color={theme.colors.primary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          theme.typography.bodyBold,
                          { color: theme.colors.text },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        {item.category}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={theme.colors.textSecondary}
                    />
                  </Pressable>
                ))
              )}
            </View>
          ) : null}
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

          {latestProgress ? (
            <>
              <Text
                style={[
                  theme.typography.h2,
                  {
                    color: theme.colors.darkCardText,
                    marginTop: theme.spacing.xs,
                  },
                ]}
              >
                {latestProgress.item.title}
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  {
                    color: theme.colors.darkCardSubtext,
                    marginTop: theme.spacing.xs,
                  },
                ]}
                numberOfLines={2}
              >
                {(latestProgress.progress.last_result?.summary as string) ||
                  latestProgress.item.subtitle ||
                  latestProgress.item.category}
              </Text>
              <PrimaryButton
                title="Retomar"
                onPress={() => openItem(latestProgress.item)}
                style={{ marginTop: theme.spacing.md, alignSelf: 'flex-start' }}
              />
            </>
          ) : (
            <>
              <Text
                style={[
                  theme.typography.h2,
                  {
                    color: theme.colors.darkCardText,
                    marginTop: theme.spacing.xs,
                  },
                ]}
              >
                Comece sua primeira avaliação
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
                Abra uma calculadora ou escala abaixo para registrar seu histórico.
              </Text>
              <PrimaryButton
                title="Explorar Calculadoras"
                onPress={() => navigation.navigate('CalculatorsList')}
                style={{ marginTop: theme.spacing.md, alignSelf: 'flex-start' }}
              />
            </>
          )}
        </View>

        {/* Grid 2x2 de atalhos */}
        <View style={styles.sectionHeader}>
          <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
            Acesso Rápido
          </Text>
        </View>

        {comingSoonNotice ? (
          <AlertBadge
            label="POPs em mapas mentais, Guias de Exames e Questões chegam na v1.1!"
            variant="warning"
          />
        ) : null}

        <View style={[styles.grid, { gap: theme.spacing.md }]}>
          <View style={[styles.gridRow, { gap: theme.spacing.md }]}>
            <ModuleCard
              icon="calculator-outline"
              title="Calculadoras"
              subtitle="Ventilação, Gasometria e Índices"
              onPress={() => navigation.navigate('CalculatorsList')}
              style={styles.gridItem}
            />
            <ModuleCard
              icon="clipboard-outline"
              title="Escalas"
              subtitle="Glasgow, MRC e Borg CR10"
              onPress={() => navigation.navigate('ScalesList')}
              style={styles.gridItem}
            />
          </View>

          <View style={[styles.gridRow, { gap: theme.spacing.md }]}>
            <ModuleCard
              icon="star-outline"
              title="Favoritos"
              subtitle="Itens salvos"
              onPress={() => navigation.navigate('Favoritos')}
              style={styles.gridItem}
            />
            <ModuleCard
              icon="document-text-outline"
              title="POPs / Exames / Questões"
              subtitle="Mapas mentais e guias"
              badge={<AlertBadge label="Em breve na v1.1" variant="warning" />}
              onPress={() => setComingSoonNotice((prev) => !prev)}
              style={styles.gridItem}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: 32 },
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
  resultsBox: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  continueCard: { width: '100%' },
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
  grid: { width: '100%' },
  gridRow: { flexDirection: 'row', width: '100%' },
  gridItem: { flex: 1, minHeight: 148 },
});
