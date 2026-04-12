import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  applyTransferFilters,
  emptyTransferFilters,
  type TransferListFilterState,
} from '@/src/lib/transferFilters';
import type { MockTransferRow } from '@/src/mocks/fakeTransfers';
import { useAppSelector } from '@/src/store/hooks';

const formatMoney = (value: number, currency: string): string => {
  try {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
};

const TransferRow = ({ item }: { item: MockTransferRow }) => {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  return (
    <ThemedView style={[styles.row, { borderColor: colors.icon }]}>
      <ThemedText type="defaultSemiBold">{item.payeeName}</ThemedText>
      <ThemedText style={styles.meta}>{item.payeeDocument}</ThemedText>
      <View style={styles.rowFooter}>
        <ThemedText type="subtitle">{formatMoney(item.value, item.currency)}</ThemedText>
        <ThemedText style={[styles.date, { color: colorScheme === 'dark' ? '#9ba1a6' : '#687076' }]}>
          {item.date}
        </ThemedText>
      </View>
    </ThemedView>
  );
};

export const HistoryScreen = () => {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const transfers = useAppSelector((s) => s.mockBank.transfers);
  const [filters, setFilters] = useState<TransferListFilterState>(emptyTransferFilters);

  const filtered = useMemo(() => applyTransferFilters(transfers, filters), [transfers, filters]);

  const inputSurface = useMemo(
    () => ({
      color: colors.text,
      borderColor: colors.icon,
      backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
    }),
    [colorScheme, colors.icon, colors.text],
  );

  const setField =
    (key: keyof TransferListFilterState) =>
    (text: string): void => {
      setFilters((prev) => ({ ...prev, [key]: text }));
    };

  const listHeader = (
    <ThemedView style={styles.filters}>
      <ThemedText type="subtitle">Filtros</ThemedText>
      <ThemedText style={styles.filterHint}>Nombre, importe y fechas (AAAA-MM-DD).</ThemedText>
      <ThemedText style={styles.label}>Destinatario (nombre)</ThemedText>
      <TextInput
        onChangeText={setField('nameQuery')}
        placeholder="Contiene…"
        placeholderTextColor={colors.icon}
        style={[styles.input, inputSurface]}
        value={filters.nameQuery}
      />
      <View style={styles.rowTwo}>
        <View style={styles.half}>
          <ThemedText style={styles.label}>Importe mín.</ThemedText>
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={setField('minAmount')}
            placeholder="0"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={filters.minAmount}
          />
        </View>
        <View style={styles.half}>
          <ThemedText style={styles.label}>Importe máx.</ThemedText>
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={setField('maxAmount')}
            placeholder="9999"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={filters.maxAmount}
          />
        </View>
      </View>
      <View style={styles.rowTwo}>
        <View style={styles.half}>
          <ThemedText style={styles.label}>Desde fecha</ThemedText>
          <TextInput
            onChangeText={setField('dateFrom')}
            placeholder="2026-03-01"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={filters.dateFrom}
          />
        </View>
        <View style={styles.half}>
          <ThemedText style={styles.label}>Hasta fecha</ThemedText>
          <TextInput
            onChangeText={setField('dateTo')}
            placeholder="2026-12-31"
            placeholderTextColor={colors.icon}
            style={[styles.input, inputSurface]}
            value={filters.dateTo}
          />
        </View>
      </View>
    </ThemedView>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={filtered}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <ThemedView style={styles.empty}>
            <ThemedText type="subtitle">Sin resultados</ThemedText>
            <ThemedText style={styles.emptyText}>
              No hay transferencias que coincidan con los filtros o el historial mock está vacío.
            </ThemedText>
          </ThemedView>
        }
        ListHeaderComponent={listHeader}
        renderItem={({ item }) => <TransferRow item={item} />}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingBottom: 24,
  },
  filters: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 6,
  },
  filterHint: {
    fontSize: 13,
    opacity: 0.75,
    marginBottom: 8,
  },
  label: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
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
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  meta: {
    fontSize: 13,
    opacity: 0.75,
  },
  rowFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  date: {
    fontSize: 14,
  },
  empty: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.8,
  },
});
