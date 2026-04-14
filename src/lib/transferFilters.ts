import type { TransferListItem } from '@/src/api/types.api';

export type TransferListFilterState = {
  nameQuery: string;
};

export const emptyTransferFilters = (): TransferListFilterState => ({
  nameQuery: '',
});

const includesIgnoreCase = (haystack: string, needle: string): boolean =>
  haystack.toLowerCase().includes(needle.trim().toLowerCase());

/** Filtra por nombre del beneficiario (`payeer`). */
export const applyTransferFilters = (
  rows: TransferListItem[] | undefined | null | unknown,
  filters: TransferListFilterState,
): TransferListItem[] => {
  const list = Array.isArray(rows) ? rows : [];

  return list.filter((row) => {
    if (filters.nameQuery.trim() && !includesIgnoreCase(row.payeer.name, filters.nameQuery)) {
      return false;
    }
    return true;
  });
};
