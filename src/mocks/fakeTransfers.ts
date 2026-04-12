/**
 * Datos semilla para el listado mock (PLAN B6).
 * El estado en vivo vive en Redux (`mockBankSlice`).
 */

export type MockTransferRow = {
  id: string;
  value: number;
  currency: string;
  /** Fecha acordada con la UI (YYYY-MM-DD). */
  date: string;
  payeeDocument: string;
  payeeName: string;
};

export const INITIAL_MOCK_BALANCE = 1500.5;

export const INITIAL_TRANSFER_SEED: MockTransferRow[] = [
  {
    id: 'seed-1',
    value: 120.5,
    currency: 'BRL',
    date: '2026-03-18',
    payeeDocument: '98765432100',
    payeeName: 'Carlos Ferreira',
  },
  {
    id: 'seed-2',
    value: 45,
    currency: 'BRL',
    date: '2026-03-19',
    payeeDocument: '11122233344',
    payeeName: 'Ana Souza',
  },
];
