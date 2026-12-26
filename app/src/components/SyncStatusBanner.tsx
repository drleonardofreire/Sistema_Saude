import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useContent } from '../contexts/ContentContext';
import { useTheme } from '../theme/ThemeContext';

function formatTimeHHMM(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SyncStatusBanner({ compact = false }: { compact?: boolean }) {
  const { theme } = useTheme();
  const { isOnline, isSyncing, lastSyncedAt, pendingSyncCount } = useContent();

  if (compact && isOnline && pendingSyncCount === 0) {
    return null;
  }

  let icon: keyof typeof Ionicons.glyphMap = 'cloud-done-outline';
  let color = theme.colors.accent;
  let message = lastSyncedAt
    ? `Sincronizado às ${formatTimeHHMM(lastSyncedAt)}`
    : 'Conectado';

  if (!isOnline) {
    icon = 'cloud-offline-outline';
    color = theme.colors.warning;
    message = 'Modo offline — usando dados salvos';
  } else if (isSyncing) {
    icon = 'sync-outline';
    color = theme.colors.primary;
    message = 'Sincronizando dados...';
  } else if (pendingSyncCount > 0) {
    icon = 'cloud-upload-outline';
    color = theme.colors.warning;
    message = `${pendingSyncCount} alteração(ões) pendente(s) de sincronização`;
  }

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: `${color}18`,
          borderColor: `${color}45`,
          borderRadius: theme.radius.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
      ]}
    >
      <Ionicons name={icon} size={16} color={color} />
      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.text, flex: 1 },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 8,
  },
});
