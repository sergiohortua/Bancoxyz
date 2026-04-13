import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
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

const transferErrorTitleFromStatus = (status: number): string => {
  if (status === 401) {
    return 'No autorizado';
  }
  if (status === 400) {
    return 'Solicitud inválida';
  }
  if (status >= 500) {
    return 'Error del servidor';
  }
  return 'Error';
};

const transferErrorFromUnknown = (error: unknown): { title: string; message: string } => {
  if (isBankApiError(error)) {
    return {
      title: transferErrorTitleFromStatus(error.status),
      message: error.message,
    };
  }
  if (error instanceof Error && error.message.length > 0) {
    return { title: 'Error', message: error.message };
  }
  return {
    title: 'Error',
    message: 'No se pudo completar la transferencia.',
  };
};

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
  const [transferSuccessVisible, setTransferSuccessVisible] = useState(false);
  const [transferErrorSheet, setTransferErrorSheet] = useState<{ title: string; message: string } | null>(null);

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
      setAmount('');
      setPayeeDocument('');
      setTransferDate('');
      setCurrency(defaultCurrency);
      setTransferSuccessVisible(true);
    },
    onError: (error: unknown) => {
      setTransferErrorSheet(transferErrorFromUnknown(error));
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

      <Modal
        animationType="fade"
        transparent
        visible={transferSuccessVisible}
        onRequestClose={() => setTransferSuccessVisible(false)}>
        <View style={styles.successModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            onPress={() => setTransferSuccessVisible(false)}
            style={styles.successModalBackdrop}
          />
          <View style={styles.successModalCenter} pointerEvents="box-none">
            <View
              style={[
                styles.successCard,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <Text style={styles.successTitle}>Transferencia</Text>
              <Text style={styles.successMessage}>La operación se registró correctamente.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setTransferSuccessVisible(false)}
                style={({ pressed }) => [styles.successBtn, pressed && styles.successBtnPressed]}>
                <Text style={styles.successBtnLabel}>Aceptar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={transferErrorSheet !== null}
        onRequestClose={() => setTransferErrorSheet(null)}>
        <View style={styles.successModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            onPress={() => setTransferErrorSheet(null)}
            style={styles.successModalBackdrop}
          />
          <View style={styles.successModalCenter} pointerEvents="box-none">
            <View
              style={[
                styles.successCard,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <Text style={styles.errorSheetTitle} numberOfLines={2}>
                {transferErrorSheet?.title}
              </Text>
              <Text style={styles.errorSheetMessage}>{transferErrorSheet?.message}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setTransferErrorSheet(null)}
                style={({ pressed }) => [styles.successBtn, pressed && styles.successBtnPressed]}>
                <Text style={styles.successBtnLabel}>Aceptar</Text>
              </Pressable>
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
  successModalRoot: {
    flex: 1,
  },
  successModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  successModalCenter: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  successCard: {
    backgroundColor: BankTheme.surface,
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingTop: 22,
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
  successTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: BankTheme.textPrimary,
    letterSpacing: -0.3,
  },
  successMessage: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: BankTheme.textSecondary,
  },
  successBtn: {
    marginTop: 22,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BankTheme.primarySolid,
  },
  successBtnPressed: {
    opacity: 0.88,
  },
  successBtnLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
  errorSheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: BankTheme.danger,
    letterSpacing: -0.3,
  },
  errorSheetMessage: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: BankTheme.textSecondary,
  },
});
