import { Platform, ViewStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  primary: string;
  primaryDark: string;
  accent: string;
  warning: string;
  text: string;
  textSecondary: string;
  error: string;
  border: string;
  darkCard: string;
  darkCardText: string;
  darkCardSubtext: string;
  tabBarBackground: string;
  tabBarInactive: string;
  headerText: string;
  headerSubtext: string;
}

export const lightColors: ThemeColors = {
  background: '#F4F8F5',
  surface: '#FFFFFF',
  primary: '#0E7A5F',
  primaryDark: '#0B3D2E',
  accent: '#22C55E',
  warning: '#F59E0B',
  text: '#0B3D2E',
  textSecondary: '#5B6B62',
  error: '#DC2626',
  border: '#DCE7DF',
  darkCard: '#0B3D2E',
  darkCardText: '#FFFFFF',
  darkCardSubtext: '#B7E4C7',
  tabBarBackground: '#FFFFFF',
  tabBarInactive: '#5B6B62',
  headerText: '#FFFFFF',
  headerSubtext: '#D1FAE5',
};

export const darkColors: ThemeColors = {
  background: '#071A14',
  surface: '#0E2920',
  primary: '#0E7A5F',
  primaryDark: '#0B3D2E',
  accent: '#22C55E',
  warning: '#F59E0B',
  text: '#ECFDF5',
  textSecondary: '#94B3A4',
  error: '#F87171',
  border: '#1B4335',
  darkCard: '#11382B',
  darkCardText: '#ECFDF5',
  darkCardSubtext: '#A7F3D0',
  tabBarBackground: '#0A2019',
  tabBarInactive: '#94B3A4',
  headerText: '#FFFFFF',
  headerSubtext: '#D1FAE5',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  h1: { fontSize: 24, fontWeight: '700' as const, lineHeight: 30 },
  h2: { fontSize: 18, fontWeight: '700' as const, lineHeight: 24 },
  h3: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyBold: { fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
};

export const shadows: Record<'card', ViewStyle> = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#0B3D2E',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#0B3D2E',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
  })!,
};

export interface AppTheme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadows: typeof shadows;
}

export const getTheme = (mode: ThemeMode): AppTheme => ({
  mode,
  colors: mode === 'dark' ? darkColors : lightColors,
  spacing,
  radius,
  typography,
  shadows,
});
