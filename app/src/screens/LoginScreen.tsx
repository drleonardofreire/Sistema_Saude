import { Ionicons } from '@expo/vector-icons';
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
import { useAuth } from '../contexts/AuthContext';
import { AuthStackParamList } from '../navigation/AuthStack';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState(false);

  async function handleLogin() {
    setErrorMsg(null);
    setGoogleNotice(false);

    if (!email.trim() || !password) {
      setErrorMsg('Preencha seu e-mail e senha para entrar.');
      return;
    }

    setLoading(true);
    try {
      await signIn(email, password);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setErrorMsg(
          typeof detail === 'string'
            ? detail
            : 'Não foi possível conectar ao servidor. Verifique sua conexão.'
        );
      } else {
        setErrorMsg('Erro inesperado ao realizar login.');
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
        title="Jaleco Digital"
        subtitle="Entre para sincronizar favoritos e histórico"
      />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {errorMsg ? <AlertBadge label={errorMsg} variant="error" /> : null}
        {googleNotice ? (
          <AlertBadge
            label="Login com Google será ativado após configurar GOOGLE_CLIENT_ID."
            variant="warning"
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

        <View style={styles.field}>
          <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
            Senha
          </Text>
          <View
            style={[
              styles.passwordWrapper,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Sua senha"
              placeholderTextColor={theme.colors.textSecondary}
              secureTextEntry={!showPassword}
              style={[styles.passwordInput, { color: theme.colors.text }]}
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              style={styles.eyeButton}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={theme.colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={() => navigation.navigate('ForgotPassword')}
          style={{ alignSelf: 'flex-end' }}
        >
          <Text
            style={[
              theme.typography.bodyBold,
              { color: theme.colors.primary },
            ]}
          >
            Esqueci minha senha
          </Text>
        </Pressable>

        <PrimaryButton
          title="Entrar"
          onPress={handleLogin}
          loading={loading}
          style={{ marginTop: theme.spacing.xs }}
        />

        <View style={styles.dividerRow}>
          <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            ou
          </Text>
          <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
        </View>

        <Pressable
          onPress={() => setGoogleNotice(true)}
          style={({ pressed }) => [
            styles.googleButton,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.pill,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons name="logo-google" size={18} color={theme.colors.text} />
          <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
            Continuar com Google
          </Text>
        </Pressable>

        <View style={styles.footerRow}>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Ainda não tem conta?{' '}
          </Text>
          <Pressable onPress={() => navigation.navigate('Register')}>
            <Text
              style={[
                theme.typography.bodyBold,
                { color: theme.colors.primary },
              ]}
            >
              Criar conta
            </Text>
          </Pressable>
        </View>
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
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  line: {
    flex: 1,
    height: 1,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    paddingVertical: 13,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 12,
  },
});
