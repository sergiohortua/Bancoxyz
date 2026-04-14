import { bankRequest, type BankRequestOptions } from '@/src/api/client';
import { store } from '@/src/store';

/**
 * `fetch` con Bearer tomado del store (sesión Redux).
 */
export const bankRequestWithAuth = async <T>(
  url: string,
  options: BankRequestOptions = {},
): Promise<T> => {
  const token = store.getState().auth.token;
  return bankRequest<T>(url, {
    ...options,
    withAuth: options.withAuth ?? true,
    bearerToken: options.bearerToken ?? token ?? undefined,
  });
};
