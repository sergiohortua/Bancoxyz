import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NeomorphSurface } from '@/components/ui/neomorph-surface';
import { BankTheme } from '@/constants/bank-theme';
import {
  bankApiEndpoints,
  bankRequest,
  isBankApiError,
  type LoginRequestBody,
  type LoginResponse,
} from '@/src/api';
import { useAppDispatch } from '@/src/store/hooks';
import { setCredentials } from '@/src/store/slices/authSlice';

export const LoginScreen = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const loginMutation = useMutation({
    mutationFn: (body: LoginRequestBody) =>
      bankRequest<LoginResponse>(bankApiEndpoints.login, {
        withAuth: false,
        jsonBody: body,
        method: 'POST',
      }),
    onSuccess: (data) => {
      console.log('data', data);
      dispatch(setCredentials({ token: data.token, user: data.user }));
      router.replace('/(app)');
    },
    onError: (error: unknown) => {
      const msg = isBankApiError(error) ? error.message : 'No se pudo iniciar sesión.';
      Alert.alert('Error de acceso', msg);
    },
  });

  const onLogin = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Datos incompletos', 'Introduce correo y contraseña.');
      return;
    }
    loginMutation.mutate({ email: email.trim(), password });
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          <View style={styles.inner}>
            <Text style={styles.brand}>BancoXYZ</Text>
            <Text style={styles.lead}>Inicia sesión con tu cuenta (API real)</Text>

            <NeomorphSurface style={styles.card}>
              <Text style={styles.label}>Correo electrónico</Text>
              <TextInput
                accessibilityLabel="Correo electrónico"
                autoCapitalize="none"
                autoComplete="email"
                editable={!loginMutation.isPending}
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="nombre@ejemplo.com"
                placeholderTextColor={BankTheme.textMuted}
                style={styles.input}
                value={email}
              />

              <Text style={styles.label}>Contraseña</Text>
              <TextInput
                accessibilityLabel="Contraseña"
                autoCapitalize="none"
                autoComplete="password"
                editable={!loginMutation.isPending}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={BankTheme.textMuted}
                secureTextEntry
                style={styles.input}
                value={password}
              />

              <Pressable
                accessibilityRole="button"
                disabled={loginMutation.isPending}
                onPress={onLogin}
                style={({ pressed }) => [
                  styles.buttonWrap,
                  { opacity: loginMutation.isPending ? 0.65 : pressed ? 0.9 : 1 },
                ]}>
                <View style={styles.buttonSolid}>
                  {loginMutation.isPending ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonLabel}>Entrar</Text>
                  )}
                </View>
              </Pressable>
            </NeomorphSurface>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BankTheme.canvas,
  },
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    gap: 8,
  },
  brand: {
    color: BankTheme.textPrimary,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  lead: {
    marginBottom: 28,
    color: BankTheme.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  card: {
    padding: 22,
    gap: 4,
  },
  label: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '700',
    color: BankTheme.textSecondary,
  },
  input: {
    marginTop: 6,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '500',
    color: BankTheme.textPrimary,
    backgroundColor: BankTheme.inset,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.35)',
  },
  buttonWrap: {
    marginTop: 26,
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
      default: { elevation: 10 },
    }),
  },
  buttonSolid: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
    backgroundColor: BankTheme.primarySolid,
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
});
