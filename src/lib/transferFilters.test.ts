import type { TransferListItem } from '@/src/api/types.api';

import { applyTransferFilters, emptyTransferFilters } from './transferFilters';

const sampleRows: TransferListItem[] = [
  {
    value: 100,
    date: '2026-03-10',
    currency: 'BRL',
    payeer: { document: '111', name: 'Ana Costa' },
  },
  {
    value: 250.5,
    date: '2026-03-20',
    currency: 'BRL',
    payeer: { document: '222', name: 'Bruno Lima' },
  },
  {
    value: 50,
    date: '2026-04-01',
    currency: 'BRL',
    payeer: { document: '333', name: 'Carla Mota' },
  },
];

describe('applyTransferFilters', () => {
  it('treats non-array API payloads as empty list', () => {
    expect(applyTransferFilters(undefined, emptyTransferFilters())).toEqual([]);
    expect(applyTransferFilters({} as unknown, emptyTransferFilters())).toEqual([]);
  });

  it('returns all rows when filters are empty', () => {
    const result = applyTransferFilters(sampleRows, emptyTransferFilters());
    expect(result).toHaveLength(3);
  });

  it('filters by payee name (case insensitive)', () => {
    const result = applyTransferFilters(sampleRows, {
      ...emptyTransferFilters(),
      nameQuery: 'bruno',
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.payeer.name).toBe('Bruno Lima');
  });

  it('filters by min and max amount', () => {
    const result = applyTransferFilters(sampleRows, {
      ...emptyTransferFilters(),
      minAmount: '100',
      maxAmount: '200',
    });
    expect(result.map((r) => r.value)).toEqual([100]);
  });

  it('parses decimal amounts with comma', () => {
    const result = applyTransferFilters(sampleRows, {
      ...emptyTransferFilters(),
      minAmount: '250,5',
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.value).toBe(250.5);
  });

  it('filters by date range inclusive on string compare', () => {
    const result = applyTransferFilters(sampleRows, {
      ...emptyTransferFilters(),
      dateFrom: '2026-03-15',
      dateTo: '2026-03-25',
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.date).toBe('2026-03-20');
  });
});
