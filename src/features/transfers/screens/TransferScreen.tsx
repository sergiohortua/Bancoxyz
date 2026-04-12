import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery } from '@tanstack/react-query';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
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
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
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
    mutationFn: (body: TransferRequestBody) =>
      bankRequestWithAuth<TransferResponse>(bankApiEndpoints.transfer, {
        method: 'POST',
        jsonBody: body,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['balance'] });
      await queryClient.invalidateQueries({ queryKey: ['transfers'] });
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
      color: colors.text,
      borderColor: colors.icon,
      backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
    }),
    [colorScheme, colors.icon, colors.text],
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
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
        keyboardVerticalOffset={72}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled">
          <ThemedText type="subtitle">Nueva transferencia</ThemedText>
          <ThemedText style={styles.lead}>
            Cuerpo según API: importe, moneda, payeerDocument y transferDate (AAAA-MM-DD).
          </ThemedText>

          <ThemedText style={styles.label}>Importe</ThemedText>
          <TextInput
            accessibilityLabel="Importe"
            editable={!transferMutation.isPending}
            keyboardType="decimal-pad"
            onChangeText={setAmount}
            placeholder="0,00"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={amount}
          />

          <ThemedText style={styles.label}>Documento del destinatario</ThemedText>
          <TextInput
            accessibilityLabel="Documento del destinatario"
            editable={!transferMutation.isPending}
            onChangeText={setPayeeDocument}
            placeholder="payeerDocument"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={payeeDocument}
          />

          <ThemedText style={styles.label}>Moneda</ThemedText>
          <TextInput
            accessibilityLabel="Moneda"
            autoCapitalize="characters"
            editable={!transferMutation.isPending}
            onChangeText={setCurrency}
            placeholder="BRL"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={currency}
          />

          <ThemedText style={styles.label}>Fecha de la transferencia</ThemedText>
          <TextInput
            accessibilityLabel="Fecha de la transferencia"
            editable={!transferMutation.isPending}
            onChangeText={setTransferDate}
            placeholder="2026-04-15"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={transferDate}
          />

          {formError ? (
            <ThemedText style={[styles.error, { color: '#c62828' }]}>{formError}</ThemedText>
          ) : null}

          <ThemedView style={[styles.balanceStrip, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#eef6ff' }]}>
            <ThemedText style={styles.balanceLabel}>Saldo actual (API)</ThemedText>
            {balanceQuery.isPending ? (
              <ActivityIndicator />
            ) : (
              <ThemedText type="defaultSemiBold">
                {balance.toFixed(2)} {defaultCurrency}
              </ThemedText>
            )}
          </ThemedView>

          <Pressable
            accessibilityRole="button"
            disabled={transferMutation.isPending}
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.tint,
                opacity: transferMutation.isPending ? 0.65 : pressed ? 0.88 : 1,
              },
            ]}>
            {transferMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.buttonLabel}>Enviar transferencia</ThemedText>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 6,
  },
  lead: {
    marginBottom: 12,
    opacity: 0.8,
  },
  label: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: {
    marginTop: 8,
    fontSize: 14,
  },
  balanceStrip: {
    marginTop: 16,
    padding: 12,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 13,
    opacity: 0.85,
  },
  button: {
    marginTop: 20,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
