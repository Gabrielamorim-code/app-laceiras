import { MD3LightTheme, configureFonts } from 'react-native-paper';
import { Platform } from 'react-native';

export const Colors = {
  background: '#FFFFFF',
  surface: '#FBF7EC',
  border: '#EADFC2',
  text: '#1F1B16',
  secondary: '#6B6358',
  gold: '#D4AF37',
  goldDark: '#8C6A12',
  success: '#2E7D4F',
  danger: '#B3261E',
  shimmer: '#F4EEDC',
  white: '#FFFFFF',
} as const;

export const Fonts = {
  display: Platform.select({ ios: 'PlayfairDisplay_700Bold', android: 'PlayfairDisplay_700Bold', web: 'PlayfairDisplay_700Bold', default: 'serif' }),
  displaySemiBold: Platform.select({ ios: 'PlayfairDisplay_600SemiBold', android: 'PlayfairDisplay_600SemiBold', web: 'PlayfairDisplay_600SemiBold', default: 'serif' }),
  body: Platform.select({ ios: 'Inter_400Regular', android: 'Inter_400Regular', web: 'Inter_400Regular', default: 'System' }),
  bodyMedium: Platform.select({ ios: 'Inter_500Medium', android: 'Inter_500Medium', web: 'Inter_500Medium', default: 'System' }),
  bodySemiBold: Platform.select({ ios: 'Inter_600SemiBold', android: 'Inter_600SemiBold', web: 'Inter_600SemiBold', default: 'System' }),
  fallback: Platform.select({ ios: 'System', android: 'Roboto', default: 'Arial, sans-serif' }),
} as const;

export const TypeScale = {
  display: { fontSize: 36, lineHeight: 42, fontFamily: Fonts.display },
  title: { fontSize: 22, lineHeight: 28, fontFamily: Fonts.display },
  subtitle: { fontSize: 17, lineHeight: 22, fontFamily: Fonts.bodySemiBold },
  body: { fontSize: 15, lineHeight: 20, fontFamily: Fonts.body },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: Fonts.bodyMedium, letterSpacing: 0.6, textTransform: 'uppercase' as const },
} as const;

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const Radii = { sm: 8, md: 12, lg: 16, full: 999 } as const;

export const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: Colors.gold,
    onPrimary: Colors.text,
    primaryContainer: Colors.surface,
    secondary: Colors.goldDark,
    background: Colors.background,
    surface: Colors.background,
    surfaceVariant: Colors.surface,
    error: Colors.danger,
    outline: Colors.border,
    onSurface: Colors.text,
    onSurfaceVariant: Colors.secondary,
  },
};

export const formatCurrency = (value: number | null | undefined): string => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value ?? 0);
};

export const formatDate = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return '—'; }
};
