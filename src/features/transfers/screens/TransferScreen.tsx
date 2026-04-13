import { useMutation, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { queryClient } from '@/src/query/queryClient';
import { bankQueryKeys } from '@/src/query/queryKeys';
import { useAppSelector } from '@/src/store/hooks';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha local en AAAA-MM-DD (evita desfases UTC). */
const formatLocalYmd = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** Mañana en hora local (AAAA-MM-DD) como fecha inicial al programar. */
const tomorrowYmd = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatLocalYmd(d);
};

/** Hora local HH:mm (24 h). */
const formatLocalHm = (d: Date): string => {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const parseTimeParts = (timeStr: string): { hh: number; mm: number } | null => {
  const m = timeStr.trim().match(/^(\d{1,2}):(\d{1,2})$/);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return null;
  }
  return { hh, mm };
};

const parseLocalDateTimeFromInputs = (dateStr: string, timeStr: string): Date | null => {
  const d = dateStr.trim();
  if (!datePattern.test(d)) return null;
  const tp = parseTimeParts(timeStr);
  if (!tp) return null;
  const [y, mo, day] = d.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(day)) return null;
  return new Date(y, mo - 1, day, tp.hh, tp.mm, 0, 0);
};

const validateScheduledInputs = (dateStr: string, timeStr: string): string | null => {
  const d = dateStr.trim();
  if (!datePattern.test(d)) return 'La fecha debe ser AAAA-MM-DD.';
  if (!parseTimeParts(timeStr)) return 'La hora debe ser HH:mm (24 h, minutos 00–59).';
  const today = formatLocalYmd(new Date());
  if (d < today) return 'La fecha no puede ser anterior a hoy.';
  const combined = parseLocalDateTimeFromInputs(d, timeStr);
  if (!combined) return 'Fecha u hora no válidas.';
  if (combined.getTime() <= Date.now()) {
    if (d === today) return 'Hoy debes indicar una hora posterior a la actual.';
    return 'La fecha y hora deben ser posteriores al momento actual.';
  }
  return null;
};

type ScheduleMode = 'today' | 'scheduled';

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
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('today');
  const [scheduledDateInput, setScheduledDateInput] = useState(() => tomorrowYmd());
  const [scheduledTimeInput, setScheduledTimeInput] = useState(() => formatLocalHm(new Date()));
  const [formError, setFormError] = useState<string | null>(null);
  /** Momento (epoch ms) en que se disparará el POST si la app sigue abierta. */
  const [pendingScheduleFireAt, setPendingScheduleFireAt] = useState<number | null>(null);
  const [scheduledCountdownSec, setScheduledCountdownSec] = useState(0);
  const [transferSuccessVisible, setTransferSuccessVisible] = useState(false);
  const [transferErrorSheet, setTransferErrorSheet] = useState<{ title: string; message: string } | null>(null);

  const scheduledTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTransferBodyRef = useRef<TransferRequestBody | null>(null);

  const clearScheduledSend = useCallback(() => {
    if (scheduledTimeoutRef.current !== null) {
      clearTimeout(scheduledTimeoutRef.current);
      scheduledTimeoutRef.current = null;
    }
    pendingTransferBodyRef.current = null;
    setPendingScheduleFireAt(null);
  }, []);

  useEffect(() => {
    return () => clearScheduledSend();
  }, [clearScheduledSend]);

  useEffect(() => {
    if (pendingScheduleFireAt === null) {
      setScheduledCountdownSec(0);
      return;
    }
    const tick = (): void => {
      setScheduledCountdownSec(Math.max(0, Math.ceil((pendingScheduleFireAt - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [pendingScheduleFireAt]);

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
      clearScheduledSend();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bankQueryKeys.balance(token) }),
        queryClient.invalidateQueries({ queryKey: bankQueryKeys.transfers(token) }),
      ]);
      setAmount('');
      setPayeeDocument('');
      setScheduleMode('today');
      setScheduledDateInput(tomorrowYmd());
      setScheduledTimeInput(formatLocalHm(new Date()));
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

  const formLocked = transferMutation.isPending || pendingScheduleFireAt !== null;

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
    if (!currency.trim()) {
      setFormError('Indica la moneda (p. ej. BRL).');
      return;
    }

    const body: TransferRequestBody = {
      value,
      currency: currency.trim().toUpperCase(),
      payeerDocument: payeeDocument.trim(),
      transferDate: '',
    };

    if (scheduleMode === 'today') {
      const today = formatLocalYmd(new Date());
      if (!datePattern.test(today)) {
        setFormError('La fecha debe tener formato AAAA-MM-DD.');
        return;
      }
      body.transferDate = today;
      transferMutation.mutate(body);
      return;
    }

    const scheduledErr = validateScheduledInputs(scheduledDateInput, scheduledTimeInput);
    if (scheduledErr) {
      setFormError(scheduledErr);
      return;
    }
    const dateOnly = scheduledDateInput.trim();
    const combined = parseLocalDateTimeFromInputs(dateOnly, scheduledTimeInput.trim());
    if (!combined) {
      setFormError('Fecha u hora no válidas.');
      return;
    }
    const delayMs = combined.getTime() - Date.now();
    if (delayMs <= 0) {
      setFormError('Elige una fecha y hora futuras.');
      return;
    }

    body.transferDate = dateOnly;
    clearScheduledSend();
    pendingTransferBodyRef.current = body;
    setPendingScheduleFireAt(combined.getTime());
    scheduledTimeoutRef.current = setTimeout(() => {
      scheduledTimeoutRef.current = null;
      const pending = pendingTransferBodyRef.current;
      pendingTransferBodyRef.current = null;
      setPendingScheduleFireAt(null);
      if (pending) {
        transferMutation.mutate(pending);
      }
    }, delayMs);
  };

  const selectTodayMode = (): void => {
    clearScheduledSend();
    setScheduleMode('today');
  };

  const selectScheduledMode = (): void => {
    clearScheduledSend();
    setScheduleMode('scheduled');
    const today = formatLocalYmd(new Date());
    setScheduledDateInput((prev) => (prev >= today ? prev : tomorrowYmd()));
    setScheduledTimeInput(formatLocalHm(new Date()));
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

            <NeomorphSurface variant="inset" style={styles.fieldBlock}>
              <Text style={styles.label}>Valor a transferir</Text>
              <TextInput
                accessibilityLabel="Importe"
                editable={!formLocked}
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
                editable={!formLocked}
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
                editable={!formLocked}
                onChangeText={setCurrency}
                placeholder="BRL"
                placeholderTextColor={BankTheme.textMuted}
                style={[styles.input, inputSurface]}
                value={currency}
              />

              <Text style={styles.label}>Cuándo transferir</Text>
              <View style={styles.scheduleRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: scheduleMode === 'today' }}
                  disabled={formLocked}
                  onPress={selectTodayMode}
                  style={({ pressed }) => [
                    styles.scheduleChip,
                    scheduleMode === 'today' && styles.scheduleChipActive,
                    pressed && styles.scheduleChipPressed,
                  ]}>
                  <Text
                    style={[
                      styles.scheduleChipLabel,
                      scheduleMode === 'today' && styles.scheduleChipLabelActive,
                    ]}>
                    Hoy
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: scheduleMode === 'scheduled' }}
                  disabled={formLocked}
                  onPress={selectScheduledMode}
                  style={({ pressed }) => [
                    styles.scheduleChip,
                    scheduleMode === 'scheduled' && styles.scheduleChipActive,
                    pressed && styles.scheduleChipPressed,
                  ]}>
                  <Text
                    style={[
                      styles.scheduleChipLabel,
                      scheduleMode === 'scheduled' && styles.scheduleChipLabelActive,
                    ]}>
                    Programar
                  </Text>
                </Pressable>
              </View>
              <Text style={styles.scheduleHint}>
                {scheduleMode === 'today'
                  ? 'Se enviará con la fecha de hoy (solo día) al confirmar.'
                  : 'La petición se enviará en la fecha y hora indicadas; el cuerpo solo incluye la fecha (AAAA-MM-DD). Mantén la app abierta hasta el envío.'}
              </Text>

              {scheduleMode === 'today' ? (
                <>
                  <Text style={styles.label}>Fecha de hoy</Text>
                  <Text style={[styles.input, inputSurface, styles.scheduledPreview, styles.inputReadonly]}>
                    {formatLocalYmd(new Date())}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.label}>Fecha programada</Text>
                  <TextInput
                    accessibilityLabel="Fecha programada AAAA-MM-DD"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!formLocked}
                    keyboardType="numbers-and-punctuation"
                    onChangeText={setScheduledDateInput}
                    placeholder="AAAA-MM-DD"
                    placeholderTextColor={BankTheme.textMuted}
                    style={[styles.input, inputSurface]}
                    value={scheduledDateInput}
                  />
                  <Text style={styles.label}>Hora (24 h)</Text>
                  <TextInput
                    accessibilityLabel="Hora programada HH:mm"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!formLocked}
                    keyboardType="numbers-and-punctuation"
                    onChangeText={setScheduledTimeInput}
                    placeholder="HH:mm"
                    placeholderTextColor={BankTheme.textMuted}
                    style={[styles.input, inputSurface]}
                    value={scheduledTimeInput}
                  />
                </>
              )}
            </NeomorphSurface>

            {formError ? <Text style={styles.error}>{formError}</Text> : null}

            {pendingScheduleFireAt !== null ? (
              <View style={styles.schedulePendingBanner}>
                <Text style={styles.schedulePendingText}>
                  Envío programado: se enviará en {scheduledCountdownSec}s. Mantén la app abierta hasta el envío; si la
                  cierras, no se garantiza la petición.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancelar envío programado"
                  disabled={transferMutation.isPending}
                  onPress={clearScheduledSend}
                  style={({ pressed }) => [
                    styles.scheduleCancelBtn,
                    pressed && styles.scheduleChipPressed,
                    transferMutation.isPending && styles.scheduleCancelBtnDisabled,
                  ]}>
                  <Text style={styles.scheduleCancelBtnLabel}>Cancelar programación</Text>
                </Pressable>
              </View>
            ) : null}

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
              disabled={formLocked}
              onPress={onSubmit}
              style={({ pressed }) => [
                styles.buttonWrap,
                { opacity: formLocked ? 0.65 : pressed ? 0.9 : 1 },
              ]}>
              <View style={styles.buttonSolid}>
                {transferMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonLabel}>
                    {pendingScheduleFireAt !== null ? 'Programada…' : 'Enviar transferencia'}
                  </Text>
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
  inputReadonly: {
    opacity: 0.65,
  },
  scheduleRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  scheduleChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
    backgroundColor: BankTheme.inset,
  },
  scheduleChipActive: {
    backgroundColor: BankTheme.primarySolid,
    borderColor: BankTheme.primarySolid,
  },
  scheduleChipPressed: {
    opacity: 0.88,
  },
  scheduleChipLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: BankTheme.textSecondary,
  },
  scheduleChipLabelActive: {
    color: '#fff',
  },
  scheduleHint: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
    color: BankTheme.textMuted,
    fontWeight: '500',
  },
  scheduledPreview: {
    marginTop: 6,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  error: {
    marginTop: 10,
    fontSize: 14,
    color: BankTheme.danger,
    fontWeight: '600',
  },
  schedulePendingBanner: {
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: BankTheme.inset,
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
    gap: 10,
  },
  schedulePendingText: {
    fontSize: 13,
    lineHeight: 18,
    color: BankTheme.textSecondary,
    fontWeight: '600',
  },
  scheduleCancelBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: BankTheme.surface,
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
  },
  scheduleCancelBtnDisabled: {
    opacity: 0.45,
  },
  scheduleCancelBtnLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: BankTheme.textPrimary,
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
