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
import { ProfileType, useAuth } from '../contexts/AuthContext';
import { AuthStackParamList } from '../navigation/AuthStack';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const PROFILE_OPTIONS: Array<{ value: ProfileType; label: string }> = [
  { value: 'estudante', label: 'Estudante' },
  { value: 'estagiario', label: 'Estagiário' },
  { value: 'residente', label: 'Residente' },
  { value: 'fisioterapeuta', label: 'Fisioterapeuta' },
];

export function RegisterScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { signUp } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profileType, setProfileType] = useState<ProfileType>('estudante');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleRegister() {
    setErrorMsg(null);
    if (name.trim().length < 2) {
      setErrorMsg('Informe seu nome completo (mínimo 2 caracteres).');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      await signUp({
        name: name.trim(),
        email,
        password,
        profile_type: profileType,
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setErrorMsg(
          typeof detail === 'string'
            ? detail
            : 'Erro ao criar conta. Verifique os dados.'
        );
      } else {
        setErrorMsg('Erro inesperado ao cadastrar.');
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
        title="Criar Conta"
        subtitle="Personalize seu perfil no Jaleco Digital"
      />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {errorMsg ? <AlertBadge label={errorMsg} variant="error" /> : null}

        <View style={styles.field}>
          <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
            Nome
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ex.: Leonardo Silva"
            placeholderTextColor={theme.colors.textSecondary}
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

        <View style={styles.field}>
          <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
            Senha (mínimo 6 caracteres)
          </Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Crie uma senha"
            placeholderTextColor={theme.colors.textSecondary}
            secureTextEntry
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

        <View style={styles.field}>
          <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
            Perfil de atuação
          </Text>
          <View style={styles.chipsContainer}>
            {PROFILE_OPTIONS.map((opt) => {
              const selected = profileType === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setProfileType(opt.value)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected
                        ? theme.colors.primary
                        : theme.colors.surface,
                      borderColor: selected
                        ? theme.colors.primary
                        : theme.colors.border,
                      borderRadius: theme.radius.pill,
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
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <PrimaryButton
          title="Criar Conta"
          onPress={handleRegister}
          loading={loading}
          style={{ marginTop: theme.spacing.sm }}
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
            Já tenho conta — Voltar para Login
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
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
});
