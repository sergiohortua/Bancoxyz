import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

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

type LoginErrorSheet = { title: string; message: string };

export const LoginScreen = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<boolean>(false);
  const [loginErrorSheet, setLoginErrorSheet] = useState<LoginErrorSheet | null>(null);

  const loginMutation = useMutation({
    //mutationFn: es la funcion que se encarga de hacer la peticion a la API
    mutationFn: (body: LoginRequestBody) =>
      bankRequest<LoginResponse>(bankApiEndpoints.login, {
        withAuth: false,
        jsonBody: body,
        method: 'POST',
      }),
    onSuccess: (data) => {
      //Si la peticion es exitosa, se setean las credenciales y se redirige a la pantalla de inicio
      dispatch(setCredentials({ token: data.token, user: data.user }));
      router.replace('/(app)');
    },
    //Si existe un error, se muestra un mensaje de error en el modal
    onError: (error: unknown) => {
      const msg = isBankApiError(error) ? error.message : 'No se pudo iniciar sesión.';
      setLoginErrorSheet({ title: 'Error de acceso', message: msg });
    },
  });

  const onLogin = () => {
    //Si el correo o la contraseña no son validos, se muestra un mensaje de error en el modal
    if (!email.trim() || !password.trim()) {
      setEmailError(true);
      setPasswordError(true);
      return;
    }
    setEmailError(false);
    setPasswordError(false);
    //Se hace la peticion a la API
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
              <View>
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
                {emailError ? <Text style={styles.error}>{'Digite su correo electrónico'}</Text> : null}
              </View>

              <Text style={styles.label}>Contraseña</Text>
              <View>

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
                {passwordError ? <Text style={styles.error}>{'Digite su contraseña'}</Text> : null}
              </View>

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

      <Modal
        animationType="fade"
        onRequestClose={() => setLoginErrorSheet(null)}
        transparent
        visible={loginErrorSheet !== null}>
        <View style={styles.errorModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar diálogo de error"
            onPress={() => setLoginErrorSheet(null)}
            style={styles.errorModalBackdrop}
          />
          <View style={styles.errorModalWrap} pointerEvents="box-none">
            <View
              style={[
                styles.errorSheet,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <View style={styles.errorSheetHeader}>
                <Text style={styles.errorSheetTitle} numberOfLines={2}>
                  {loginErrorSheet?.title}
                </Text>
                <Pressable
                  accessibilityLabel="Cerrar"
                  accessibilityRole="button"
                  hitSlop={12}
                  onPress={() => setLoginErrorSheet(null)}
                  style={({ pressed }) => [styles.errorSheetClose, { opacity: pressed ? 0.65 : 1 }]}>
                  <Ionicons name="close" size={26} color={BankTheme.textPrimary} />
                </Pressable>
              </View>
              <Text style={styles.errorSheetMessage}>{loginErrorSheet?.message}</Text>
            </View>
          </View>
        </View>
      </Modal>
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
  error: {
    color: BankTheme.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  errorModalRoot: {
    flex: 1,
  },
  errorModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  errorModalWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  errorSheet: {
    backgroundColor: BankTheme.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: BankTheme.borderSubtle,
    borderBottomWidth: 0,
  },
  errorSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    minHeight: 40,
  },
  errorSheetTitle: {
    flex: 1,
    paddingTop: 4,
    fontSize: 17,
    fontWeight: '800',
    color: BankTheme.textPrimary,
  },
  errorSheetClose: {
    marginTop: 2,
    padding: 4,
  },
  errorSheetMessage: {
    marginTop: 10,
    marginBottom: 8,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: BankTheme.textSecondary,
  },
});
