/**
 * Contratos JSON de la API BancoXYZ .
 */

/** POST /login — cuerpo */
export type LoginRequestBody = {
  email: string;
  password: string;
};

/** Usuario devuelto en login */
export type ApiUser = {
  id: number;
  name: string;
  email: string;
};

/** POST /login — 200 OK */
export type LoginResponse = {
  token: string;
  user: ApiUser;
};

/** GET /balance — 200 OK */
export type BalanceResponse = {
  currency: string;
  accountBalance: number;
};

/**
 * POST /transfer — cuerpo.
 * El enunciado usa `payeerDocument` (mantener el nombre para la API).
 */
export type TransferRequestBody = {
  value: number;
  currency: string;
  payeerDocument: string;
  /** Fecha acordada con la API (p. ej. YYYY-MM-DD). */
  transferDate: string;
};

/** POST /transfer — 200 OK */
export type TransferResponse = {
  status: 'success' | string;
};

/** Beneficiario en el listado (API usa `payeer`). */
export type TransferListPayee = {
  document: string;
  name: string;
};

/** Un elemento de GET /transferlist */
export type TransferListItem = {
  value: number;
  date: string;
  currency: string;
  payeer: TransferListPayee;
};

/** GET /transferlist — 200 OK (array) */
export type TransferListResponse = TransferListItem[];
