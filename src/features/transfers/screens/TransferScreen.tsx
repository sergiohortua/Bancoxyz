import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery } from '@tanstack/react-query';

import { NeomorphSurface } from '@/components/ui/neomorph-surface';
import { bankScreenBottomPadding, BankTheme } from '@/constants/bank-theme';
import {
  bankApiEndpoints,
  bankRequestWithAuth,
  isBankApiError,
  type BalanceResponse,
  type TransferRequestBody,
  type TransferResponse,
} from '@/src/api';
import { bankQueryKeys } from '@/src/query/queryKeys';
import { queryClient } from '@/src/query/queryClient';
import { useAppSelector } from '@/src/store/hooks';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const TransferScreen = () => {
  const insets = useSafeAreaInsets();
  const token = useAppSelector((s) => s.auth.token);

  const balanceQuery = useQuery({
    queryKey: bankQueryKeys.balance(token),
    queryFn: () =>
      bankRequestWithAuth<BalanceResponse>(bankApiEndpoints.balance, {
        method: 'GET',
      }),
    enabled: !!token,
  });

  const balance = balanceQuery.data?.accountBalance ?? 0;
  const defaultCurrency = balanceQuery.data?.currency ?? 'BRL';

  const [amount, setAmount] = useState('');
  const [payeeDocument, setPayeeDocument] = useState('');
  const [currency, setCurrency] = useState('BRL');
  const [transferDate, setTransferDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const transferMutation = useMutation({
    mutationFn: async (body: TransferRequestBody) => {
      if (__DEV__) {
        console.log('[transfer] POST request', bankApiEndpoints.transfer, {
          jsonBody: body,
          hasBearerToken: Boolean(token),
        });
      }
      const response = await bankRequestWithAuth<TransferResponse>(bankApiEndpoints.transfer, {
        method: 'POST',
        jsonBody: body,
      });
      if (__DEV__) {
        console.log('[transfer] POST response', bankApiEndpoints.transfer, '→', response);
      }
      return response;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bankQueryKeys.balance(token) }),
        queryClient.invalidateQueries({ queryKey: bankQueryKeys.transfers(token) }),
      ]);
      Alert.alert('Transferencia', 'La operación se registró correctamente.');
      setAmount('');
      setPayeeDocument('');
      setTransferDate('');
      setCurrency(defaultCurrency);
    },
    onError: (error: unknown) => {
      const msg = isBankApiError(error) ? error.message : 'No se pudo completar la transferencia.';
      Alert.alert('Error', msg);
    },
  });

  const inputSurface = useMemo(
    () => ({
      color: BankTheme.textPrimary,
      borderColor: 'transparent',
      backgroundColor: 'transparent',
    }),
    [],
  );

  const onSubmit = () => {
    setFormError(null);
    const value = Number(amount.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      setFormError('Introduce un importe válido mayor que 0.');
      return;
    }
    if (value > balance) {
      setFormError('El importe supera el saldo disponible.');
      return;
    }
    if (!payeeDocument.trim()) {
      setFormError('Indica el documento del destinatario (payeerDocument).');
      return;
    }
    if (!transferDate.trim() || !datePattern.test(transferDate.trim())) {
      setFormError('La fecha debe tener formato AAAA-MM-DD.');
      return;
    }
    if (!currency.trim()) {
      setFormError('Indica la moneda (p. ej. BRL).');
      return;
    }

    transferMutation.mutate({
      value,
      currency: currency.trim().toUpperCase(),
      payeerDocument: payeeDocument.trim(),
      transferDate: transferDate.trim(),
    });
  };

  return (
    <View style={styles.canvas}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
          keyboardVerticalOffset={72}>
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: bankScreenBottomPadding(insets.bottom) },
            ]}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Text style={styles.screenTitle}>Nueva transferencia</Text>
            <Text style={styles.lead}>
              Cuerpo según API: importe, moneda, payeerDocument y transferDate (AAAA-MM-DD).
            </Text>

            <NeomorphSurface variant="inset" style={styles.fieldBlock}>
              <Text style={styles.label}>Importe</Text>
              <TextInput
                accessibilityLabel="Importe"
                editable={!transferMutation.isPending}
                keyboardType="decimal-pad"
                onChangeText={setAmount}
                placeholder="0,00"
                placeholderTextColor={BankTheme.textMuted}
                style={[styles.input, inputSurface]}
                value={amount}
              />

              <Text style={styles.label}>Documento del destinatario</Text>
              <TextInput
                accessibilityLabel="Documento del destinatario"
                editable={!transferMutation.isPending}
                onChangeText={setPayeeDocument}
                placeholder="payeerDocument"
                placeholderTextColor={BankTheme.textMuted}
                style={[styles.input, inputSurface]}
                value={payeeDocument}
              />

              <Text style={styles.label}>Moneda</Text>
              <TextInput
                accessibilityLabel="Moneda"
                autoCapitalize="characters"
                editable={!transferMutation.isPending}
                onChangeText={setCurrency}
                placeholder="BRL"
                placeholderTextColor={BankTheme.textMuted}
                style={[styles.input, inputSurface]}
                value={currency}
              />

              <Text style={styles.label}>Fecha de la transferencia</Text>
              <TextInput
                accessibilityLabel="Fecha de la transferencia"
                editable={!transferMutation.isPending}
                onChangeText={setTransferDate}
                placeholder="2026-04-15"
                placeholderTextColor={BankTheme.textMuted}
                style={[styles.input, inputSurface]}
                value={transferDate}
              />
            </NeomorphSurface>

            {formError ? <Text style={styles.error}>{formError}</Text> : null}

            <NeomorphSurface style={styles.balanceStrip}>
              <Text style={styles.balanceLabel}>Saldo actual (API)</Text>
              {balanceQuery.isPending ? (
                <ActivityIndicator color={BankTheme.accent} />
              ) : (
                <Text style={styles.balanceValue}>
                  {balance.toFixed(2)} {defaultCurrency}
                </Text>
              )}
            </NeomorphSurface>

            <Pressable
              accessibilityRole="button"
              disabled={transferMutation.isPending}
              onPress={onSubmit}
              style={({ pressed }) => [
                styles.buttonWrap,
                { opacity: transferMutation.isPending ? 0.65 : pressed ? 0.9 : 1 },
              ]}>
              <View style={styles.buttonSolid}>
                {transferMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonLabel}>Enviar transferencia</Text>
                )}
              </View>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: BankTheme.canvas,
  },
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 22,
    paddingTop: 12,
    gap: 4,
  },
  screenTitle: {
    color: BankTheme.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  lead: {
    marginBottom: 16,
    color: BankTheme.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  fieldBlock: {
    padding: 18,
    gap: 2,
  },
  label: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '700',
    color: BankTheme.textSecondary,
  },
  input: {
    marginTop: 6,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '500',
  },
  error: {
    marginTop: 10,
    fontSize: 14,
    color: BankTheme.danger,
    fontWeight: '600',
  },
  balanceStrip: {
    marginTop: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 13,
    color: BankTheme.textSecondary,
    fontWeight: '600',
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: '800',
    color: BankTheme.textPrimary,
  },
  buttonWrap: {
    marginTop: 22,
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 14,
      },
      default: { elevation: 8 },
    }),
  },
  buttonSolid: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
    backgroundColor: BankTheme.primarySolid,
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
});
