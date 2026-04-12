import type { MockTransferRow } from '@/src/mocks/fakeTransfers';

export type TransferListFilterState = {
  nameQuery: string;
  minAmount: string;
  maxAmount: string;
  dateFrom: string;
  dateTo: string;
};

export const emptyTransferFilters = (): TransferListFilterState => ({
  nameQuery: '',
  minAmount: '',
  maxAmount: '',
  dateFrom: '',
  dateTo: '',
});

const includesIgnoreCase = (haystack: string, needle: string): boolean =>
  haystack.toLowerCase().includes(needle.trim().toLowerCase());

const parseAmount = (raw: string): number | undefined => {
  const t = raw.trim();
  if (t.length === 0) {
    return undefined;
  }
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

/**
 * Filtra por nombre de destinatario, importe (min/max) y rango de fechas (YYYY-MM-DD).
 */
export const applyTransferFilters = (
  rows: MockTransferRow[],
  filters: TransferListFilterState,
): MockTransferRow[] => {
  const min = parseAmount(filters.minAmount);
  const max = parseAmount(filters.maxAmount);
  const from = filters.dateFrom.trim();
  const to = filters.dateTo.trim();

  return rows.filter((row) => {
    if (filters.nameQuery.trim() && !includesIgnoreCase(row.payeeName, filters.nameQuery)) {
      return false;
    }
    if (min !== undefined && row.value < min) {
      return false;
    }
    if (max !== undefined && row.value > max) {
      return false;
    }
    if (from.length > 0 && row.date < from) {
      return false;
    }
    if (to.length > 0 && row.date > to) {
      return false;
    }
    return true;
  });
};
