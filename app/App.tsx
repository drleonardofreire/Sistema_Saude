import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { AuthStack } from './src/navigation/AuthStack';
import { RootTabs } from './src/navigation/RootTabs';
import { SplashTermsScreen } from './src/screens/SplashTermsScreen';
import { ThemeProvider } from './src/theme/ThemeContext';

function RootNavigator() {
  const { isLoading, hasAcceptedTerms, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.splashLoading}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={styles.loadingText}>Carregando Jaleco Digital...</Text>
      </View>
    );
  }

  if (!hasAcceptedTerms) {
    return <SplashTermsScreen />;
  }

  if (!isAuthenticated) {
    return <AuthStack />;
  }

  return <RootTabs />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <NavigationContainer>
            <StatusBar style="light" />
            <RootNavigator />
          </NavigationContainer>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashLoading: {
    flex: 1,
    backgroundColor: '#0E7A5F',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
