/**
 * API pública BancoXYZ — importar desde `@/src/api`.
 */

export { bankApiEndpoints, type BankApiEndpointKey } from './endpoints';

export type {
  ApiUser,
  BalanceResponse,
  LoginRequestBody,
  LoginResponse,
  TransferListItem,
  TransferListPayee,
  TransferListResponse,
  TransferRequestBody,
  TransferResponse,
} from './types.api';

export {
  bankRequest,
  createBankApiError,
  isBankApiError,
  type BankApiError,
  type BankRequestOptions,
} from './client';

export { bankRequestWithAuth } from './bankRequestWithAuth';
export { normalizeTransferListResponse } from './normalizeTransferListResponse';
