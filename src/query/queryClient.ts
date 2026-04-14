import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { isBankApiError } from '@/src/api/client';
import { store } from '@/src/store';
import { clearCredentials } from '@/src/store/slices/authSlice';

const handleUnauthorized = () => {
  if (!store.getState().auth.token) {
    return;
  }
  store.dispatch(clearCredentials());
  queryClient.clear();
  router.replace('/login');
};

const onBankQueryError = (error: unknown) => {
  if (!isBankApiError(error) || error.status !== 401) {
    return;
  }
  handleUnauthorized();
};

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: onBankQueryError,
  }),
  mutationCache: new MutationCache({
    onError: onBankQueryError,
  }),
  defaultOptions: {
    queries: {
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
