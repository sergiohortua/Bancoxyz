import { normalizeTransferListResponse } from './normalizeTransferListResponse';

describe('normalizeTransferListResponse', () => {
  it('returns array items as TransferListItem shape', () => {
    const raw = [
      {
        value: 100,
        date: '2026-03-10',
        currency: 'BRL',
        payeer: { document: '1', name: 'Ana' },
      },
    ];
    expect(normalizeTransferListResponse(raw)).toHaveLength(1);
    expect(normalizeTransferListResponse(raw)[0]?.payeer.name).toBe('Ana');
  });

  it('unwraps API Gateway style body string', () => {
    const inner = [{ value: 50, date: '2026-01-01', currency: 'USD', payeer: { document: 'x', name: 'Bob' } }];
    const raw = { body: JSON.stringify(inner) };
    expect(normalizeTransferListResponse(raw)).toHaveLength(1);
    expect(normalizeTransferListResponse(raw)[0]?.value).toBe(50);
  });

  it('reads data / transfers / items arrays', () => {
    const row = { value: 1, date: '2026-01-01', currency: 'BRL', payeer: { document: 'd', name: 'n' } };
    expect(normalizeTransferListResponse({ data: [row] })).toHaveLength(1);
    expect(normalizeTransferListResponse({ transfers: [row] })).toHaveLength(1);
    expect(normalizeTransferListResponse({ items: [row] })).toHaveLength(1);
  });

  it('returns empty for unknown shape', () => {
    expect(normalizeTransferListResponse({ foo: 1 })).toEqual([]);
    expect(normalizeTransferListResponse(null)).toEqual([]);
  });
});
