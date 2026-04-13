import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';

import { BankTheme } from '@/constants/bank-theme';

type Variant = 'raised' | 'inset';

export type NeomorphSurfaceProps = ViewProps & {
  variant?: Variant;
  children: ReactNode;
};

/**
 * Contenedor con relieve suave (neomorfo): sombra + borde sutil.
 * Solo presentación; no altera la lógica de las pantallas.
 */
export function NeomorphSurface({ variant = 'raised', style, children, ...rest }: NeomorphSurfaceProps) {
  return (
    <View style={[variant === 'raised' ? styles.raised : styles.inset, style]} {...rest}>
      {children}
    </View>
  );
}

const radiusLg = 24;
const radiusMd = 16;

const styles = StyleSheet.create({
  raised: {
    borderRadius: radiusLg,
    backgroundColor: BankTheme.surface,
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
    ...Platform.select({
      ios: {
        shadowColor: '#03050a',
        shadowOffset: { width: 8, height: 10 },
        shadowOpacity: 0.55,
        shadowRadius: 18,
      },
      default: {
        elevation: 14,
      },
    }),
  },
  inset: {
    borderRadius: radiusMd,
    backgroundColor: BankTheme.inset,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.35)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: -3, height: -3 },
        shadowOpacity: 0.35,
        shadowRadius: 5,
      },
      default: {
        elevation: 2,
      },
    }),
  },
});
