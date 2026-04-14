import type { TransferListItem } from '@/src/api/types.api';

const tryParse = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
};

const coercePayeer = (raw: unknown): { document: string; name: string } => {
  if (!raw || typeof raw !== 'object') {
    return { document: '', name: '' };
  }
  const p = raw as Record<string, unknown>;
  return {
    document: String(p.document ?? ''),
    name: String(p.name ?? ''),
  };
};

const coerceItem = (raw: unknown): TransferListItem | null => {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const o = raw as Record<string, unknown>;
  const value = typeof o.value === 'number' ? o.value : Number(o.value);
  if (!Number.isFinite(value)) {
    return null;
  }
  const date = String(o.date ?? '');
  const currency = String(o.currency ?? 'BRL');
  const payeer = coercePayeer(o.payeer ?? o.payee);
  return { value, date, currency, payeer };
};

/**
 * La documentación muestra un array JSON; en la práctica la API puede devolver
 * un envoltorio (`body` string u objeto) u otras claves. Convierte a `TransferListItem[]`.
 */
export const normalizeTransferListResponse = (raw: unknown): TransferListItem[] => {
  if (raw === null || raw === undefined) {
    return [];
  }
  if (Array.isArray(raw)) {
    return raw.map(coerceItem).filter((x): x is TransferListItem => x !== null);
  }
  if (typeof raw === 'string') {
    return normalizeTransferListResponse(tryParse(raw));
  }
  if (typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    if (typeof o.body === 'string') {
      return normalizeTransferListResponse(tryParse(o.body));
    }
    if (Array.isArray(o.body)) {
      return normalizeTransferListResponse(o.body);
    }
    if (Array.isArray(o.data)) {
      return normalizeTransferListResponse(o.data);
    }
    if (Array.isArray(o.transfers)) {
      return normalizeTransferListResponse(o.transfers);
    }
    if (Array.isArray(o.items)) {
      return normalizeTransferListResponse(o.items);
    }
    if (o.result !== undefined) {
      return normalizeTransferListResponse(o.result);
    }
  }
  return [];
};
