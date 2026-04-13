import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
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
  normalizeTransferListResponse,
  type TransferListItem,
} from '@/src/api';
import {
  applyTransferFilters,
  emptyTransferFilters,
  type TransferListFilterState,
} from '@/src/lib/transferFilters';
import { bankQueryKeys } from '@/src/query/queryKeys';
import { useAppSelector } from '@/src/store/hooks';

const formatMoney = (value: number, currency: string): string => {
  try {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
};

const TransferRow = ({ item }: { item: TransferListItem }) => {
  const payeerName = item.payeer?.name?.trim() ? item.payeer.name : '—';
  const payeerDoc = item.payeer?.document ?? '';
  return (
    <NeomorphSurface style={styles.row}>
      <Text style={styles.rowName}>{payeerName}</Text>
      <Text style={styles.meta}>{payeerDoc}</Text>
      <View style={styles.rowFooter}>
        <Text style={styles.rowAmount}>{formatMoney(item.value, item.currency)}</Text>
        <Text style={styles.date}>{item.date}</Text>
      </View>
    </NeomorphSurface>
  );
};

export const HistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const token = useAppSelector((s) => s.auth.token);
  const [filters, setFilters] = useState<TransferListFilterState>(emptyTransferFilters);

  const transfersQuery = useQuery({
    queryKey: bankQueryKeys.transfers(token),
    queryFn: async () => {
      const data = await bankRequestWithAuth<unknown>(bankApiEndpoints.transferList, {
        method: 'GET',
      });
      const rows = normalizeTransferListResponse(data);
      if (__DEV__) {
        console.log('[transferList] GET', bankApiEndpoints.transferList, { raw: data, normalized: rows });
      }
      return rows;
    },
    enabled: !!token,
  });

  const filtered = useMemo(() => {
    const rows = transfersQuery.data ?? [];
    return applyTransferFilters(rows, filters);
  }, [transfersQuery.data, filters]);

  const inputSurface = useMemo(
    () => ({
      color: BankTheme.textPrimary,
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    }),
    [],
  );

  const setField =
    (key: keyof TransferListFilterState) =>
    (text: string): void => {
      setFilters((prev) => ({ ...prev, [key]: text }));
    };

  const listHeader = (
    <NeomorphSurface variant="inset" style={styles.filters}>
      <Text style={styles.filtersTitle}>Filtros</Text>
      <Text style={styles.filterHint}>Nombre del beneficiario, importe y fechas (AAAA-MM-DD).</Text>
      <Text style={styles.label}>Destinatario (nombre)</Text>
      <TextInput
        onChangeText={setField('nameQuery')}
        placeholder="Contiene…"
        placeholderTextColor={BankTheme.textMuted}
        style={[styles.input, inputSurface]}
        value={filters.nameQuery}
      />
      <View style={styles.rowTwo}>
        <View style={styles.half}>
          <Text style={styles.label}>Importe mín.</Text>
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={setField('minAmount')}
            placeholder="0"
            placeholderTextColor={BankTheme.textMuted}
            style={[styles.input, inputSurface]}
            value={filters.minAmount}
          />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>Importe máx.</Text>
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={setField('maxAmount')}
            placeholder="9999"
            placeholderTextColor={BankTheme.textMuted}
            style={[styles.input, inputSurface]}
            value={filters.maxAmount}
          />
        </View>
      </View>
      <View style={styles.rowTwo}>
        <View style={styles.half}>
          <Text style={styles.label}>Desde fecha</Text>
          <TextInput
            onChangeText={setField('dateFrom')}
            placeholder="2026-03-01"
            placeholderTextColor={BankTheme.textMuted}
            style={[styles.input, inputSurface]}
            value={filters.dateFrom}
          />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>Hasta fecha</Text>
          <TextInput
            onChangeText={setField('dateTo')}
            placeholder="2026-12-31"
            placeholderTextColor={BankTheme.textMuted}
            style={[styles.input, inputSurface]}
            value={filters.dateTo}
          />
        </View>
      </View>
    </NeomorphSurface>
  );

  if (transfersQuery.isPending) {
    return (
      <View style={styles.canvas}>
        <SafeAreaView style={styles.safe} edges={['top']}>
          <ActivityIndicator color={BankTheme.accent} size="large" style={styles.centered} />
        </SafeAreaView>
      </View>
    );
  }

  if (transfersQuery.isError) {
    return (
      <View style={styles.canvas}>
        <SafeAreaView style={styles.safe} edges={['top']}>
          <NeomorphSurface style={styles.errorWrap}>
            <Text style={styles.errorTitle}>No se pudo cargar el historial</Text>
            <Text style={styles.errorBody}>
              {isBankApiError(transfersQuery.error)
                ? transfersQuery.error.message
                : 'Error desconocido.'}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => transfersQuery.refetch()} style={styles.retry}>
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </NeomorphSurface>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.canvas}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <FlatList
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: bankScreenBottomPadding(insets.bottom) },
          ]}
          data={filtered}
          keyExtractor={(item, index) => `${item.date}-${item.payeer.document}-${item.value}-${index}`}
          ListEmptyComponent={
            <NeomorphSurface style={styles.empty}>
              <Text style={styles.emptyTitle}>Sin resultados</Text>
              <Text style={styles.emptyText}>
                No hay transferencias que coincidan con los filtros o la lista está vacía.
              </Text>
            </NeomorphSurface>
          }
          ListHeaderComponent={listHeader}
          renderItem={({ item }) => <TransferRow item={item} />}
          showsVerticalScrollIndicator={false}
        />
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
  centered: { marginTop: 48 },
  listContent: {
    paddingTop: 12,
  },
  filters: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 18,
    gap: 4,
  },
  filtersTitle: {
    color: BankTheme.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  filterHint: {
    fontSize: 13,
    color: BankTheme.textSecondary,
    marginBottom: 8,
    lineHeight: 18,
  },
  label: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '700',
    color: BankTheme.textSecondary,
  },
  input: {
    marginTop: 4,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '500',
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  row: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    gap: 4,
  },
  rowName: {
    color: BankTheme.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    fontSize: 13,
    color: BankTheme.textMuted,
    fontWeight: '500',
  },
  rowFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  rowAmount: {
    color: BankTheme.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  date: {
    fontSize: 14,
    color: BankTheme.textSecondary,
    fontWeight: '600',
  },
  empty: {
    marginHorizontal: 20,
    marginVertical: 24,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    color: BankTheme.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  emptyText: {
    textAlign: 'center',
    color: BankTheme.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  errorWrap: {
    margin: 24,
    padding: 24,
    gap: 12,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: BankTheme.textPrimary,
  },
  errorBody: {
    color: BankTheme.danger,
    fontSize: 15,
    lineHeight: 22,
  },
  retry: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  retryText: {
    color: BankTheme.accent,
    fontSize: 16,
    fontWeight: '800',
  },
});
