import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { addTransfer } from '@/src/store/slices/mockBankSlice';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const TransferScreen = () => {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const dispatch = useAppDispatch();
  const balance = useAppSelector((s) => s.mockBank.balance);
  const defaultCurrency = useAppSelector((s) => s.mockBank.currency);

  const [amount, setAmount] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [payeeDocument, setPayeeDocument] = useState('');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [transferDate, setTransferDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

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
      setFormError('El importe supera el saldo mock disponible.');
      return;
    }
    if (!payeeName.trim()) {
      setFormError('Indica el nombre del destinatario.');
      return;
    }
    if (!payeeDocument.trim()) {
      setFormError('Indica el documento del destinatario.');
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

    dispatch(
      addTransfer({
        value,
        currency: currency.trim().toUpperCase(),
        date: transferDate.trim(),
        payeeDocument: payeeDocument.trim(),
        payeeName: payeeName.trim(),
      }),
    );
    Alert.alert('Transferencia mock', 'Se registró la transferencia en memoria.');
    setAmount('');
    setPayeeName('');
    setPayeeDocument('');
    setTransferDate('');
    setCurrency(defaultCurrency);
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
            Programación: usa una fecha futura en formato AAAA-MM-DD.
          </ThemedText>

          <ThemedText style={styles.label}>Importe</ThemedText>
          <TextInput
            accessibilityLabel="Importe"
            keyboardType="decimal-pad"
            onChangeText={setAmount}
            placeholder="0,00"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={amount}
          />

          <ThemedText style={styles.label}>Nombre del destinatario</ThemedText>
          <TextInput
            accessibilityLabel="Nombre del destinatario"
            onChangeText={setPayeeName}
            placeholder="Nombre completo"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={payeeName}
          />

          <ThemedText style={styles.label}>Documento del destinatario</ThemedText>
          <TextInput
            accessibilityLabel="Documento del destinatario"
            onChangeText={setPayeeDocument}
            placeholder="Solo números o alfanumérico"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={payeeDocument}
          />

          <ThemedText style={styles.label}>Moneda</ThemedText>
          <TextInput
            accessibilityLabel="Moneda"
            autoCapitalize="characters"
            onChangeText={setCurrency}
            placeholder="BRL"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={currency}
          />

          <ThemedText style={styles.label}>Fecha de la transferencia</ThemedText>
          <TextInput
            accessibilityLabel="Fecha de la transferencia"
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
            <ThemedText style={styles.balanceLabel}>Saldo mock actual</ThemedText>
            <ThemedText type="defaultSemiBold">
              {balance.toFixed(2)} {defaultCurrency}
            </ThemedText>
          </ThemedView>

          <Pressable
            accessibilityRole="button"
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.tint, opacity: pressed ? 0.88 : 1 },
            ]}>
            <ThemedText style={styles.buttonLabel}>Registrar transferencia</ThemedText>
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
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
