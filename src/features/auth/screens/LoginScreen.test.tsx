import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { authReducer } from '@/src/store/slices/authSlice';

import { LoginScreen } from './LoginScreen';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

const mockBankRequest = jest.fn();

jest.mock('@/src/api', () => {
  const actual = jest.requireActual<typeof import('@/src/api')>('@/src/api');
  return {
    ...actual,
    bankRequest: (...args: unknown[]) => mockBankRequest(...args),
  };
});

let lastQueryClient: QueryClient | null = null;

function renderWithProviders() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  lastQueryClient = queryClient;
  const store = configureStore({ reducer: { auth: authReducer } });

  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}>
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <LoginScreen />
        </QueryClientProvider>
      </Provider>
    </SafeAreaProvider>,
  );
}

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    lastQueryClient?.clear();
    lastQueryClient = null;
    cleanup();
  });

  it('renderiza la pantalla de acceso', () => {
    renderWithProviders();
    expect(screen.getByText('BancoXYZ')).toBeTruthy();
    expect(screen.getByText('Entrar')).toBeTruthy();
  });

  it('al pulsar Entrar vacío muestra errores en correo y contraseña', () => {
    renderWithProviders();
    fireEvent.press(screen.getByText('Entrar'));
    expect(screen.getByText('Digite su correo electrónico')).toBeTruthy();
    expect(screen.getByText('Digite su contraseña')).toBeTruthy();
  });

  it('con correo y contraseña envía el login y redirige', async () => {
    mockBankRequest.mockResolvedValue({
      token: 'fake-token',
      user: { id: 1, name: 'Test', email: 'a@b.com' },
    });
    renderWithProviders();

    fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'a@b.com');
    fireEvent.changeText(screen.getByLabelText('Contraseña'), '1234');
    fireEvent.press(screen.getByText('Entrar'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/(app)');
    });
  });
});
