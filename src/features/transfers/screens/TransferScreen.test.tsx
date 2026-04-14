import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from '@/src/query/queryClient';
import { authReducer } from '@/src/store/slices/authSlice';

import { TransferScreen } from './TransferScreen';

const mockBankRequestWithAuth = jest.fn();

jest.mock('@/src/api', () => {
  const actual = jest.requireActual<typeof import('@/src/api')>('@/src/api');
  return {
    ...actual,
    bankRequestWithAuth: (...args: unknown[]) => mockBankRequestWithAuth(...args),
  };
});

jest.mock('@/src/query/queryClient', () => ({
  queryClient: {
    invalidateQueries: jest.fn(() => Promise.resolve()),
    clear: jest.fn(),
  },
}));

let lastQueryClient: QueryClient | null = null;

function renderTransfer() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  lastQueryClient = client;
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        token: 'test-token',
        user: { id: 1, name: 'Ana Prueba', email: 'ana@test.com' },
      },
    },
  });

  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}>
      <Provider store={store}>
        <QueryClientProvider client={client}>
          <TransferScreen />
        </QueryClientProvider>
      </Provider>
    </SafeAreaProvider>,
  );
}

describe('TransferScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockBankRequestWithAuth.mockImplementation((url: string, options?: { method?: string }) => {
      if (options?.method === 'GET') {
        return Promise.resolve({ accountBalance: 1000, currency: 'BRL' });
      }
      return Promise.resolve({ status: 'success' });
    });
  });

  afterEach(() => {
    lastQueryClient?.clear();
    lastQueryClient = null;
    cleanup();
  });

  it('renderiza título, modo Hoy y saldo tras cargar', async () => {
    renderTransfer();
    expect(screen.getByText('Nueva transferencia')).toBeTruthy();
    expect(screen.getByText('Hoy')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('1000.00 BRL')).toBeTruthy();
    });
  });

  it('muestra error al enviar sin importe válido', async () => {
    renderTransfer();
    await waitFor(() => {
      expect(screen.getByText('1000.00 BRL')).toBeTruthy();
    });
    fireEvent.press(screen.getByText('Enviar transferencia'));
    expect(screen.getByText('Introduce un importe válido mayor que 0.')).toBeTruthy();
  });

  it('envía transferencia y muestra modal de éxito', async () => {
    renderTransfer();
    await waitFor(() => {
      expect(screen.getByText('1000.00 BRL')).toBeTruthy();
    });
    fireEvent.changeText(screen.getByLabelText('Importe'), '10');
    fireEvent.changeText(screen.getByLabelText('Documento del destinatario'), '123456');
    fireEvent.press(screen.getByText('Enviar transferencia'));
    await waitFor(() => {
      expect(screen.getByText('La operación se registró correctamente.')).toBeTruthy();
    });
    expect(mockBankRequestWithAuth).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'POST' }),
    );
    expect(queryClient.invalidateQueries).toHaveBeenCalled();
  });
});
