import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';

import { bankScreenBottomPadding, BankTheme, bankSubtitle, bankTitle } from '@/constants/bank-theme';
import { bankApiEndpoints, bankRequestWithAuth, isBankApiError, type BalanceResponse } from '@/src/api';
import { bankQueryKeys } from '@/src/query/queryKeys';
import { queryClient } from '@/src/query/queryClient';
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
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const token = useAppSelector((s) => s.auth.token);
  const [balanceHidden, setBalanceHidden] = useState(false);

  const balanceQuery = useQuery({
    queryKey: bankQueryKeys.balance(token),
    queryFn: () =>
      bankRequestWithAuth<BalanceResponse>(bankApiEndpoints.balance, {
        method: 'GET',
      }),
    enabled: !!token,
  });

  const onLogout = () => {
    Alert.alert('Cerrar sesión', '¿Salir de la aplicación?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () => {
          dispatch(clearCredentials());
          queryClient.clear();
          router.replace('/login');
        },
      },
    ]);
  };

  const balance = balanceQuery.data?.accountBalance ?? 0;
  const currency = balanceQuery.data?.currency ?? 'BRL';
  const firstName = user?.name?.split(/\s+/)[0] ?? 'Invitado';

  return (
    <View style={styles.canvas}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bankScreenBottomPadding(insets.bottom) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.greeting}>Hola, {firstName} 👋</Text>
              <Text style={[bankTitle, styles.welcome]}>¡Bienvenido!</Text>
              {user?.email ? (
                <Text style={[bankSubtitle, styles.email]} numberOfLines={1}>
                  {user.email}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityLabel="Cerrar sesión"
              accessibilityRole="button"
              onPress={onLogout}
              style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}>
              <Ionicons name="log-out-outline" size={24} color={BankTheme.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.balanceCard}>
            <View style={styles.balanceTop}>
              <Text style={styles.balanceLabel}>Balance total disponible</Text>
              <Pressable
                accessibilityLabel={balanceHidden ? 'Mostrar saldo' : 'Ocultar saldo'}
                accessibilityRole="button"
                hitSlop={12}
                onPress={() => setBalanceHidden((v) => !v)}
                style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressed]}>
                <Ionicons
                  name={balanceHidden ? 'eye-off-outline' : 'eye-outline'}
                  size={24}
                  color="rgba(255,255,255,0.95)"
                />
              </Pressable>
            </View>
            {balanceQuery.isPending ? (
              <ActivityIndicator color="#fff" size="large" style={styles.loader} />
            ) : balanceQuery.isError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {isBankApiError(balanceQuery.error)
                    ? balanceQuery.error.message
                    : 'No se pudo cargar el saldo.'}
                </Text>
                <Pressable accessibilityRole="button" onPress={() => balanceQuery.refetch()} style={styles.retry}>
                  <Text style={styles.retryText}>Reintentar</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.balanceAmount}>
                {balanceHidden ? '••••••' : formatMoney(balance, currency)}
              </Text>
            )}
          </View>

          <Text style={styles.hint}>Saldo obtenido desde la API (GET /balance).</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: BankTheme.canvas,
  },
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 22,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  greeting: {
    ...bankSubtitle,
    fontSize: 14,
    marginBottom: 6,
  },
  welcome: {
    marginTop: 0,
  },
  email: {
    marginTop: 6,
    fontSize: 13,
    opacity: 0.85,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: BankTheme.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 4, height: 5 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      default: { elevation: 6 },
    }),
  },
  pressed: {
    opacity: 0.82,
  },
  balanceCard: {
    borderRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 22,
    backgroundColor: BankTheme.primarySolid,
    overflow: 'hidden',
  },
  balanceTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8,
  },
  eyeBtn: {
    padding: 4,
  },
  balanceAmount: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '800',
    marginTop: 14,
    letterSpacing: -0.5,
  },
  loader: {
    marginVertical: 20,
    alignSelf: 'flex-start',
  },
  errorBox: {
    marginTop: 12,
    gap: 10,
  },
  errorText: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 15,
    lineHeight: 22,
  },
  retry: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  retryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  hint: {
    marginTop: 18,
    color: BankTheme.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
});
