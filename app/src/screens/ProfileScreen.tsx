import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { AlertBadge, CurvedHeader, SyncStatusBanner } from '../components';
import { ProfileType, useAuth } from '../contexts/AuthContext';
import { useContent } from '../contexts/ContentContext';
import { useTheme } from '../theme/ThemeContext';

const PROFILE_LABELS: Record<ProfileType, string> = {
  estudante: 'Estudante',
  estagiario: 'Estagiário',
  residente: 'Residente',
  fisioterapeuta: 'Fisioterapeuta',
};

export function ProfileScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, signOut, deleteAccount } = useAuth();
  const { isSyncing, syncNow } = useContent();

  const [deleting, setDeleting] = useState(false);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function executeDeleteAccount() {
    setErrorMsg(null);
    setDeleting(true);
    try {
      await deleteAccount();
    } catch {
      setErrorMsg('Não foi possível excluir a conta. Tente novamente.');
    } finally {
      setDeleting(false);
      setConfirmModalVisible(false);
    }
  }

  function handleDeletePress() {
    if (Platform.OS === 'web') {
      setConfirmModalVisible(true);
      return;
    }

    Alert.alert(
      'Excluir conta (LGPD)',
      'Tem certeza? Seus dados, favoritos e histórico serão excluídos definitivamente.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir definitivamente',
          style: 'destructive',
          onPress: executeDeleteAccount,
        },
      ]
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <CurvedHeader
        title="Perfil"
        subtitle="Conta, aparência e privacidade (LGPD)"
      />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
          paddingBottom: 36,
        }}
      >
        {errorMsg ? <AlertBadge label={errorMsg} variant="error" /> : null}

        {/* Dados do usuário logado */}
        <View
          style={[
            styles.card,
            theme.shadows.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.lg,
              gap: theme.spacing.xs,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
                {user?.name ?? 'Usuário'}
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textSecondary, marginTop: 2 },
                ]}
              >
                {user?.email ?? ''}
              </Text>
            </View>
            {user?.profile_type ? (
              <AlertBadge
                label={PROFILE_LABELS[user.profile_type] ?? user.profile_type}
                variant="success"
              />
            ) : null}
          </View>
        </View>

        {/* Alternância Claro / Escuro */}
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
              <View style={{ marginLeft: theme.spacing.md, flex: 1 }}>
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

        {/* Sincronização Offline-First */}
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
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
            Sincronização Offline
          </Text>
          <SyncStatusBanner />
          <Pressable
            onPress={syncNow}
            disabled={isSyncing}
            style={({ pressed }) => [
              styles.syncButton,
              {
                borderColor: theme.colors.primary,
                borderRadius: theme.radius.pill,
                opacity: isSyncing ? 0.6 : pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="sync-outline"
              size={18}
              color={theme.colors.primary}
            />
            <Text
              style={[
                theme.typography.bodyBold,
                { color: theme.colors.primary },
              ]}
            >
              {isSyncing ? 'Sincronizando...' : 'Sincronizar agora'}
            </Text>
          </Pressable>
        </View>

        {/* Sair */}
        <Pressable
          onPress={signOut}
          style={({ pressed }) => [
            styles.logoutButton,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.lg,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons name="log-out-outline" size={20} color={theme.colors.text} />
          <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
            Sair da conta
          </Text>
        </Pressable>

        {/* Excluir conta (LGPD) */}
        <Pressable
          onPress={handleDeletePress}
          disabled={deleting}
          style={styles.deleteLink}
        >
          {deleting ? (
            <ActivityIndicator size="small" color={theme.colors.error} />
          ) : (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.error, fontWeight: '700' },
              ]}
            >
              Excluir conta (LGPD)
            </Text>
          )}
        </Pressable>
      </ScrollView>

      {/* Modal de confirmação para Web */}
      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.xl,
                gap: theme.spacing.md,
              },
            ]}
          >
            <AlertBadge label="AÇÃO IRREVERSÍVEL (LGPD)" variant="error" />
            <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
              Excluir conta definitivamente?
            </Text>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary },
              ]}
            >
              Todos os seus dados cadastrais, favoritos e histórico serão removidos permanentemente.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setConfirmModalVisible(false)}
                style={[
                  styles.modalBtn,
                  {
                    borderColor: theme.colors.border,
                    borderWidth: 1,
                    borderRadius: theme.radius.pill,
                  },
                ]}
              >
                <Text
                  style={[theme.typography.bodyBold, { color: theme.colors.text }]}
                >
                  Cancelar
                </Text>
              </Pressable>
              <Pressable
                onPress={executeDeleteAccount}
                disabled={deleting}
                style={[
                  styles.modalBtn,
                  {
                    backgroundColor: theme.colors.error,
                    borderRadius: theme.radius.pill,
                  },
                ]}
              >
                <Text style={[theme.typography.bodyBold, { color: '#FFFFFF' }]}>
                  {deleting ? 'Excluindo...' : 'Excluir'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    paddingVertical: 10,
    marginTop: 4,
  },
  deleteLink: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  modalBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
});
