const pick = (value: string | undefined, fallback: string): string =>
  typeof value === 'string' && value.trim().length > 0 ? value : fallback;

export const bankApiEndpoints = {
  login: pick(
    process.env.EXPO_PUBLIC_BANCO_API_LOGIN_URL,
    'https://qf5k9fspl0.execute-api.us-east-1.amazonaws.com/default/login',
  ),
  balance: pick(
    process.env.EXPO_PUBLIC_BANCO_API_BALANCE_URL,
    'https://2k0ic4z7s5.execute-api.us-east-1.amazonaws.com/default/balance',
  ),
  transfer: pick(
    process.env.EXPO_PUBLIC_BANCO_API_TRANSFER_URL,
    'https://ofqx4zxgcf.execute-api.us-east-1.amazonaws.com/default/transfer',
  ),
  transferList: pick(
    process.env.EXPO_PUBLIC_BANCO_API_TRANSFER_LIST_URL,
    'https://n0qaa2fx3c.execute-api.us-east-1.amazonaws.com/default/transferList',
  ),
} as const;

export type BankApiEndpointKey = keyof typeof bankApiEndpoints;
