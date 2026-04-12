import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { clearCredentials } from '@/src/store/slices/authSlice';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';

const formatMoney = (value: number, currency: string): string => {
  try {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
};

export const HomeScreen = () => {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const balance = useAppSelector((s) => s.mockBank.balance);
  const currency = useAppSelector((s) => s.mockBank.currency);

  const onLogout = () => {
    Alert.alert('Cerrar sesión', '¿Volver al login de demostración?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () => {
          dispatch(clearCredentials());
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ThemedView style={styles.header}>
        <View>
          <ThemedText type="subtitle">Hola</ThemedText>
          <ThemedText type="title" style={styles.userName}>
            {user?.name ?? 'Invitado'}
          </ThemedText>
          <ThemedText style={styles.email}>{user?.email}</ThemedText>
        </View>
        <Pressable
          accessibilityLabel="Cerrar sesión"
          accessibilityRole="button"
          onPress={onLogout}
          style={({ pressed }) => [styles.logout, { opacity: pressed ? 0.7 : 1 }]}>
          <ThemedText type="link">Salir</ThemedText>
        </Pressable>
      </ThemedView>

      <ThemedView style={[styles.card, { borderColor: colors.icon }]}>
        <ThemedText style={styles.cardLabel}>Saldo disponible</ThemedText>
        <ThemedText type="title" style={styles.balance}>
          {formatMoney(balance, currency)}
        </ThemedText>
        <ThemedText style={styles.hint}>Datos mock — se actualiza al transferir (fase B).</ThemedText>
      </ThemedView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  userName: {
    marginTop: 4,
  },
  email: {
    marginTop: 4,
    opacity: 0.75,
    fontSize: 14,
  },
  logout: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  card: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  cardLabel: {
    fontSize: 14,
    opacity: 0.8,
  },
  balance: {
    fontSize: 32,
    lineHeight: 40,
  },
  hint: {
    fontSize: 13,
    opacity: 0.65,
    marginTop: 8,
  },
});
