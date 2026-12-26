import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { ContentProvider } from './src/contexts/ContentContext';
import { AuthStack } from './src/navigation/AuthStack';
import { MainStack } from './src/navigation/MainStack';
import { SplashTermsScreen } from './src/screens/SplashTermsScreen';
import { initMonitoring } from './src/services/monitoring';
import { ThemeProvider } from './src/theme/ThemeContext';

initMonitoring();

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

  return <MainStack />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ContentProvider>
            <NavigationContainer>
              <StatusBar style="light" />
              <RootNavigator />
            </NavigationContainer>
          </ContentProvider>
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
