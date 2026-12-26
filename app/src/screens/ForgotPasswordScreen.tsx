import { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios from 'axios';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AlertBadge, CurvedHeader, PrimaryButton } from '../components';
import { AuthStackParamList } from '../navigation/AuthStack';
import { api } from '../services/api';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  async function handleSubmit() {
    setFeedback(null);
    if (!email.trim()) {
      setFeedback({ type: 'error', message: 'Informe seu e-mail cadastrado.' });
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post<{ message: string }>(
        '/auth/forgot-password',
        { email: email.trim().toLowerCase() }
      );
      setFeedback({ type: 'success', message: data.message });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setFeedback({
          type: 'error',
          message:
            typeof detail === 'string'
              ? detail
              : 'Não foi possível processar a solicitação.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: 'Erro inesperado ao solicitar recuperação.',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <CurvedHeader
        title="Recuperar Senha"
        subtitle="Informe seu e-mail para redefinir o acesso"
      />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {feedback ? (
          <AlertBadge
            label={feedback.message}
            variant={feedback.type === 'success' ? 'success' : 'error'}
          />
        ) : null}

        <View style={styles.field}>
          <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
            E-mail
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="seu@email.com"
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
                borderRadius: theme.radius.md,
              },
            ]}
          />
        </View>

        <PrimaryButton
          title="Enviar instruções"
          onPress={handleSubmit}
          loading={loading}
        />

        <Pressable
          onPress={() => navigation.goBack()}
          style={{ alignSelf: 'center', marginTop: theme.spacing.sm }}
        >
          <Text
            style={[
              theme.typography.bodyBold,
              { color: theme.colors.primary },
            ]}
          >
            Voltar para o Login
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  field: { gap: 6 },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
});
