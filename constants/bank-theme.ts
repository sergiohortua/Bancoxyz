import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/** Paleta y tokens UI inspirados en la referencia (modo banco oscuro). */
export const BankTheme = {
  canvas: '#121826',
  surface: '#1a2234',
  surfaceSoft: '#222b3f',
  inset: '#141b2c',
  textPrimary: '#FFFFFF',
  textSecondary: '#9aa3b8',
  textMuted: '#5c6478',
  accent: '#a090ff',
  accentSoft: '#8b7cff',
  /** Tarjeta de saldo y botones principales (color sólido, sin gradiente). */
  primarySolid: '#5B4FCF',
  danger: '#ff7a7a',
  borderSubtle: 'rgba(255,255,255,0.08)',
  overlayDark: 'rgba(0,0,0,0.22)',
} as const;

export const bankTabBarStyle: ViewStyle = {
  position: 'absolute',
  left: 20,
  right: 20,
  bottom: Platform.select({ ios: 28, default: 20 }),
  height: 64,
  borderRadius: 36,
  backgroundColor: BankTheme.surface,
  borderTopWidth: 0,
  paddingTop: 8,
  paddingBottom: 8,
  ...Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.45,
      shadowRadius: 20,
    },
    default: {
      elevation: 16,
    },
  }),
  borderWidth: 1,
  borderColor: BankTheme.borderSubtle,
};

export const bankScreenBottomPadding = (insetBottom: number): number => insetBottom + 88;

export const bankTitle: TextStyle = {
  color: BankTheme.textPrimary,
  fontSize: 28,
  fontWeight: '800',
  letterSpacing: -0.5,
};

export const bankSubtitle: TextStyle = {
  color: BankTheme.textSecondary,
  fontSize: 15,
  fontWeight: '500',
};
