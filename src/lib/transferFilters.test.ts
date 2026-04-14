import type { TransferListItem } from '@/src/api/types.api';

import { applyTransferFilters, emptyTransferFilters } from './transferFilters';

const rows: TransferListItem[] = [
  {
    value: 100,
    date: '2026-03-10',
    currency: 'BRL',
    payeer: { document: '111', name: 'Ana Costa' },
  },
  {
    value: 50,
    date: '2026-04-01',
    currency: 'BRL',
    payeer: { document: '222', name: 'Bruno Lima' },
  },
];

describe('transferFilters', () => {
  it('sin texto de búsqueda devuelve la lista completa', () => {
    expect(applyTransferFilters(rows, emptyTransferFilters())).toHaveLength(2);
  });

  it('filtra por nombre del destinatario', () => {
    const filtered = applyTransferFilters(rows, {
      ...emptyTransferFilters(),
      nameQuery: 'bruno',
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.payeer.name).toBe('Bruno Lima');
  });
});
