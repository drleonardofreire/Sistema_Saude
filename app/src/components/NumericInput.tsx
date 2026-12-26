import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '../theme/ThemeContext';

interface NumericInputProps {
  label: string;
  unit?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
}

export function NumericInput({
  label,
  unit,
  value,
  onChangeText,
  placeholder = '0',
  helperText,
  error,
}: NumericInputProps) {
  const { theme } = useTheme();
  const borderColor = error ? theme.colors.error : theme.colors.border;

  return (
    <View style={styles.container}>
      <Text style={[theme.typography.bodyBold, { color: theme.colors.text }]}>
        {label}
      </Text>

      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: theme.colors.surface,
            borderColor,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.spacing.md,
            marginTop: theme.spacing.xs,
          },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textSecondary}
          keyboardType="decimal-pad"
          style={[
            styles.input,
            { color: theme.colors.text },
          ]}
        />
        {unit ? (
          <Text
            style={[
              theme.typography.caption,
              {
                color: theme.colors.textSecondary,
                marginLeft: theme.spacing.sm,
              },
            ]}
          >
            {unit}
          </Text>
        ) : null}
      </View>

      {error ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.error, marginTop: theme.spacing.xs },
          ]}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            theme.typography.caption,
            {
              color: theme.colors.textSecondary,
              marginTop: theme.spacing.xs,
            },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 46,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    paddingVertical: 10,
  },
});
