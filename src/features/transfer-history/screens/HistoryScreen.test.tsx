import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { authReducer } from '@/src/store/slices/authSlice';

import { HistoryScreen } from './HistoryScreen';

const mockBankRequestWithAuth = jest.fn();

jest.mock('@/src/api', () => {
  const actual = jest.requireActual<typeof import('@/src/api')>('@/src/api');
  return {
    ...actual,
    bankRequestWithAuth: (...args: unknown[]) => mockBankRequestWithAuth(...args),
  };
});

let lastQueryClient: QueryClient | null = null;

const sampleTransfers = [
  {
    value: 10,
    date: '2026-01-01',
    currency: 'BRL',
    payeer: { document: '111', name: 'Luis Pérez' },
  },
  {
    value: 25.5,
    date: '2026-01-02',
    currency: 'BRL',
    payeer: { document: '222', name: 'María López' },
  },
];

function renderHistory() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  lastQueryClient = queryClient;
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        token: 't',
        user: { id: 1, name: 'User', email: 'u@test.com' },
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
        <QueryClientProvider client={queryClient}>
          <HistoryScreen />
        </QueryClientProvider>
      </Provider>
    </SafeAreaProvider>,
  );
}

describe('HistoryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockBankRequestWithAuth.mockResolvedValue(sampleTransfers);
  });

  afterEach(() => {
    lastQueryClient?.clear();
    lastQueryClient = null;
    cleanup();
  });

  it('carga y muestra filtros y movimientos', async () => {
    renderHistory();
    await waitFor(() => {
      expect(screen.getByText('Filtros')).toBeTruthy();
    });
    expect(screen.getByText('Luis Pérez')).toBeTruthy();
  });

  it('si el filtro no coincide con nadie muestra sin resultados', async () => {
    renderHistory();
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Contiene…')).toBeTruthy();
    });
    fireEvent.changeText(screen.getByPlaceholderText('Contiene…'), 'zzz');
    await waitFor(() => {
      expect(screen.getByText('Sin resultados')).toBeTruthy();
    });
  });

  it('si falla la carga permite reintentar', async () => {
    mockBankRequestWithAuth.mockRejectedValueOnce(new Error('red'));
    renderHistory();
    await waitFor(() => {
      expect(screen.getByText('No se pudo cargar el historial')).toBeTruthy();
    });
    mockBankRequestWithAuth.mockResolvedValueOnce(sampleTransfers);
    fireEvent.press(screen.getByText('Reintentar'));
    await waitFor(() => {
      expect(screen.getByText('Filtros')).toBeTruthy();
    });
  });
});
