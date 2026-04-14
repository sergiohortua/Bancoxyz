export const bankQueryKeys = {
  balance: (token: string | null) => ['balance', token] as const,
  transfers: (token: string | null) => ['transfers', token] as const,
};
