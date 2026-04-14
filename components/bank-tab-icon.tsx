import Ionicons from '@expo/vector-icons/Ionicons';

export type BankTabIconName = 'home' | 'transfer' | 'history';

type Props = {
  name: BankTabIconName;
  color: string;
  focused: boolean;
};

const map = {
  home: { on: 'home' as const, off: 'home-outline' as const },
  transfer: { on: 'swap-horizontal' as const, off: 'swap-horizontal-outline' as const },
  history: { on: 'list' as const, off: 'list-outline' as const },
};

/** Iconos tipo outline / filled para tabs; tamaño alto para sensación “bold”. */
export function BankTabIcon({ name, color, focused }: Props) {
  const pair = map[name];
  const iconName = focused ? pair.on : pair.off;
  return <Ionicons name={iconName} size={28} color={color} />;
}
