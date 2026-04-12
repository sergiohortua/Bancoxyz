import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import {
  INITIAL_MOCK_BALANCE,
  INITIAL_TRANSFER_SEED,
  type MockTransferRow,
} from '@/src/mocks/fakeTransfers';

export type MockBankState = {
  balance: number;
  currency: string;
  transfers: MockTransferRow[];
};

const initialState: MockBankState = {
  balance: INITIAL_MOCK_BALANCE,
  currency: 'BRL',
  transfers: [...INITIAL_TRANSFER_SEED],
};

const mockBankSlice = createSlice({
  name: 'mockBank',
  initialState,
  reducers: {
    addTransfer: (
      state,
      action: PayloadAction<{
        value: number;
        currency: string;
        date: string;
        payeeDocument: string;
        payeeName: string;
      }>,
    ) => {
      const { value, currency, date, payeeDocument, payeeName } = action.payload;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      state.transfers.unshift({
        id,
        value,
        currency,
        date,
        payeeDocument,
        payeeName,
      });
      state.balance = Math.round((state.balance - value) * 100) / 100;
    },
  },
});

export const { addTransfer } = mockBankSlice.actions;
export const mockBankReducer = mockBankSlice.reducer;
