import { normalizeTransferListResponse } from './normalizeTransferListResponse';

describe('normalizeTransferListResponse', () => {
  it('normaliza un array de transferencias', () => {
    const raw = [
      {
        value: 100,
        date: '2026-03-10',
        currency: 'BRL',
        payeer: { document: '1', name: 'Ana' },
      },
    ];
    const out = normalizeTransferListResponse(raw);
    expect(out).toHaveLength(1);
    expect(out[0]?.payeer.name).toBe('Ana');
  });

  it('devuelve vacío si el cuerpo no es reconocible', () => {
    expect(normalizeTransferListResponse(null)).toEqual([]);
    expect(normalizeTransferListResponse({})).toEqual([]);
  });
});
