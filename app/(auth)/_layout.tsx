import { Stack } from 'expo-router';

const AuthLayout = () => (
  <Stack
    screenOptions={{
      headerTitleAlign: 'center',
      headerShadowVisible: false,
    }}>
    <Stack.Screen
      name="login"
      options={{
        headerShown: false,
      }}
    />
  </Stack>
);

export default AuthLayout;
