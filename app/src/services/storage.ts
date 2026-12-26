import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  ACCESS_TOKEN: 'jaleco_access_token',
  REFRESH_TOKEN: 'jaleco_refresh_token',
  ACCEPTED_TERMS: 'jaleco_accepted_terms',
} as const;

const isWeb = Platform.OS === 'web';

async function getItem(key: string): Promise<string | null> {
  if (isWeb) {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function removeItem(key: string): Promise<void> {
  if (isWeb) {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const storage = {
  getAccessToken: () => getItem(KEYS.ACCESS_TOKEN),
  setAccessToken: (token: string) => setItem(KEYS.ACCESS_TOKEN, token),
  getRefreshToken: () => getItem(KEYS.REFRESH_TOKEN),
  setRefreshToken: (token: string) => setItem(KEYS.REFRESH_TOKEN, token),

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      setItem(KEYS.ACCESS_TOKEN, accessToken),
      setItem(KEYS.REFRESH_TOKEN, refreshToken),
    ]);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      removeItem(KEYS.ACCESS_TOKEN),
      removeItem(KEYS.REFRESH_TOKEN),
    ]);
  },

  async getAcceptedTerms(): Promise<boolean> {
    const val = await getItem(KEYS.ACCEPTED_TERMS);
    return val === 'true';
  },

  async setAcceptedTerms(accepted: boolean): Promise<void> {
    if (accepted) {
      await setItem(KEYS.ACCEPTED_TERMS, 'true');
    } else {
      await removeItem(KEYS.ACCEPTED_TERMS);
    }
  },
};
