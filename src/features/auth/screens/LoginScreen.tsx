import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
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
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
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
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ThemedView style={styles.inner}>
          <ThemedText type="title" style={styles.brand}>
            BancoXYZ
          </ThemedText>
          <ThemedText style={styles.lead}>Inicia sesión con tu cuenta (API real)</ThemedText>

          <ThemedText style={styles.label}>Correo electrónico</ThemedText>
          <TextInput
            accessibilityLabel="Correo electrónico"
            autoCapitalize="none"
            autoComplete="email"
            editable={!loginMutation.isPending}
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="nombre@ejemplo.com"
            placeholderTextColor={colors.icon}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.icon,
                backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
              },
            ]}
            value={email}
          />

          <ThemedText style={styles.label}>Contraseña</ThemedText>
          <TextInput
            accessibilityLabel="Contraseña"
            autoCapitalize="none"
            autoComplete="password"
            editable={!loginMutation.isPending}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={colors.icon}
            secureTextEntry
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.icon,
                backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
              },
            ]}
            value={password}
          />

          <Pressable
            accessibilityRole="button"
            disabled={loginMutation.isPending}
            onPress={onLogin}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.tint,
                opacity: loginMutation.isPending ? 0.65 : pressed ? 0.88 : 1,
              },
            ]}>
            {loginMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.buttonLabel}>Entrar</ThemedText>
            )}
          </Pressable>
        </ThemedView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 8,
  },
  brand: {
    marginBottom: 4,
  },
  lead: {
    marginBottom: 24,
    opacity: 0.85,
  },
  label: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: {
    marginTop: 28,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
