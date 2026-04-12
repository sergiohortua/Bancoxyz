import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { ApiUser } from '@/src/api/types.api';
import { useAppDispatch } from '@/src/store/hooks';
import { setCredentials } from '@/src/store/slices/authSlice';

const MOCK_TOKEN = 'demo-mock-jwt';

const buildMockUser = (email: string): ApiUser => ({
  id: 1,
  name: 'Gabriel Topaz',
  email: email.trim(),
});

export const LoginScreen = () => {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const onLogin = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Datos incompletos', 'Introduce correo y contraseña.');
      return;
    }
    dispatch(setCredentials({ token: MOCK_TOKEN, user: buildMockUser(email) }));
    router.replace('/(app)');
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
          <ThemedText style={styles.lead}>Inicia sesión en tu cuenta (sesión mock)</ThemedText>

          <ThemedText style={styles.label}>Correo electrónico</ThemedText>
          <TextInput
            accessibilityLabel="Correo electrónico"
            autoCapitalize="none"
            autoComplete="email"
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
            onPress={onLogin}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.tint, opacity: pressed ? 0.88 : 1 },
            ]}>
            <ThemedText style={styles.buttonLabel}>Entrar</ThemedText>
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
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
