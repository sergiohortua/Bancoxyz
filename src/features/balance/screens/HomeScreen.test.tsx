import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { authReducer } from '@/src/store/slices/authSlice';

import { HomeScreen } from './HomeScreen';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

const mockBankRequestWithAuth = jest.fn();

jest.mock('@/src/api', () => {
  const actual = jest.requireActual<typeof import('@/src/api')>('@/src/api');
  return {
    ...actual,
    bankRequestWithAuth: (...args: unknown[]) => mockBankRequestWithAuth(...args),
  };
});

jest.mock('@/src/query/queryClient', () => ({
  queryClient: { clear: jest.fn() },
}));

let lastQueryClient: QueryClient | null = null;

function renderHome() {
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
        <QueryClientProvider client={queryClient}>
          <HomeScreen />
        </QueryClientProvider>
      </Provider>
    </SafeAreaProvider>,
  );
}

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockBankRequestWithAuth.mockResolvedValue({
      accountBalance: 100,
      currency: 'BRL',
    });
  });

  afterEach(() => {
    lastQueryClient?.clear();
    lastQueryClient = null;
    cleanup();
  });

  it('renderiza saludo y bloque de saldo', async () => {
    renderHome();
    expect(screen.getByText('¡Bienvenido!')).toBeTruthy();
    expect(screen.getByText('Balance total disponible')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('Hola, Ana 👋')).toBeTruthy();
    });
  });

  it('al pulsar ocultar saldo muestra los puntos', async () => {
    renderHome();
    await waitFor(() => {
      expect(screen.getByLabelText('Ocultar saldo')).toBeTruthy();
    });
    fireEvent.press(screen.getByLabelText('Ocultar saldo'));
    expect(screen.getByText('••••••')).toBeTruthy();
  });

  it('cerrar sesión y confirmar vuelve al login', async () => {
    renderHome();
    await waitFor(() => {
      expect(screen.getByLabelText('Cerrar sesión')).toBeTruthy();
    });
    fireEvent.press(screen.getByLabelText('Cerrar sesión'));
    expect(screen.getByText('¿Salir de la aplicación?')).toBeTruthy();
    fireEvent.press(screen.getByText('Salir'));
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/login');
    });
  });
});
