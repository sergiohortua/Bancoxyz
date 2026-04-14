import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { bankScreenBottomPadding, bankSubtitle, BankTheme, bankTitle } from '@/constants/bank-theme';
import { bankApiEndpoints, bankRequestWithAuth, isBankApiError, type BalanceResponse } from '@/src/api';
import { queryClient } from '@/src/query/queryClient';
import { bankQueryKeys } from '@/src/query/queryKeys';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import { clearCredentials } from '@/src/store/slices/authSlice';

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
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  //useQuery: es el hook que se encarga de hacer la peticion a la API y ejecutar la query
  const balanceQuery = useQuery({
    queryKey: bankQueryKeys.balance(token),
    queryFn: () =>
      bankRequestWithAuth<BalanceResponse>(bankApiEndpoints.balance, {
        method: 'GET',
      }),
    enabled: !!token,
  });

  const onLogout = () => {
    setLogoutModalVisible(true);
  };

  const confirmLogout = () => {
    setLogoutModalVisible(false);
    dispatch(clearCredentials());
    queryClient.clear();
    router.replace('/login');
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
        </ScrollView>
      </SafeAreaView>

      <Modal
        animationType="fade"
        onRequestClose={() => setLogoutModalVisible(false)}
        transparent
        visible={logoutModalVisible}>
        <View style={styles.logoutModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar cierre de sesión"
            onPress={() => setLogoutModalVisible(false)}
            style={styles.logoutModalBackdrop}
          />
          <View style={styles.logoutModalCenter} pointerEvents="box-none">
            <View style={styles.logoutCard}>
              <Text style={styles.logoutTitle}>Cerrar sesión</Text>
              <Text style={styles.logoutMessage}>¿Salir de la aplicación?</Text>
              <View style={styles.logoutActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setLogoutModalVisible(false)}
                  style={({ pressed }) => [
                    styles.logoutBtn,
                    styles.logoutBtnSecondary,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.logoutBtnSecondaryLabel}>Cancelar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={confirmLogout}
                  style={({ pressed }) => [
                    styles.logoutBtn,
                    styles.logoutBtnDanger,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.logoutBtnDangerLabel}>Salir</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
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
  logoutModalRoot: {
    flex: 1,
  },
  logoutModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  logoutModalCenter: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoutCard: {
    backgroundColor: BankTheme.surface,
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 20,
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
      },
      default: { elevation: 14 },
    }),
  },
  logoutTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: BankTheme.textPrimary,
    letterSpacing: -0.3,
  },
  logoutMessage: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: BankTheme.textSecondary,
  },
  logoutActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },
  logoutBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  logoutBtnSecondary: {
    backgroundColor: BankTheme.inset,
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
  },
  logoutBtnSecondaryLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: BankTheme.textSecondary,
  },
  logoutBtnDanger: {
    backgroundColor: 'rgba(255,122,122,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,122,122,0.35)',
  },
  logoutBtnDangerLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: BankTheme.danger,
  },
});
