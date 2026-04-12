declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_BANCO_API_LOGIN_URL?: string;
    EXPO_PUBLIC_BANCO_API_BALANCE_URL?: string;
    EXPO_PUBLIC_BANCO_API_TRANSFER_URL?: string;
    EXPO_PUBLIC_BANCO_API_TRANSFER_LIST_URL?: string;
    EXPO_PUBLIC_BANCO_DEV_BEARER_TOKEN?: string;
  }
}
