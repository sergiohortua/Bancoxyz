const fromEnv = (key: string, fallback: string): string => {
  const v = process.env[key];
  return typeof v === 'string' && v.trim().length > 0 ? v : fallback;
};

export const bankApiEndpoints = {
  login: fromEnv(
    'EXPO_PUBLIC_BANCO_API_LOGIN_URL',
    'https://qf5k9fspl0.execute-api.us-east-1.amazonaws.com/default/login',
  ),
  balance: fromEnv(
    'EXPO_PUBLIC_BANCO_API_BALANCE_URL',
    'https://2k0ic4z7s5.execute-api.us-east-1.amazonaws.com/default/balance',
  ),
  transfer: fromEnv(
    'EXPO_PUBLIC_BANCO_API_TRANSFER_URL',
    'https://ofqx4zxgcf.execute-api.us-east-1.amazonaws.com/default/transfer',
  ),
  transferList: fromEnv(
    'EXPO_PUBLIC_BANCO_API_TRANSFER_LIST_URL',
    'https://n0qaa2fx3c.execute-api.us-east-1.amazonaws.com/default/transferList',
  ),
} as const;

export type BankApiEndpointKey = keyof typeof bankApiEndpoints;
