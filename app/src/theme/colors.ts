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
