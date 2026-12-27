import type { CatalogResponse, Order, Product } from '../shared/types';
import { tg } from './telegram';

export class ApiError extends Error {
  constructor(public code: string, message?: string, public status = 0) {
    super(message || code);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, { ...init, headers: { 'content-type': 'application/json', ...(init?.headers || {}) } });
  } catch {
    throw new ApiError('network');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.ok === false) throw new ApiError(data.error || 'http_' + r.status, data.message, r.status);
  return data as T;
}

const post = <T>(path: string, payload: object) =>
  request<T>(path, { method: 'POST', body: JSON.stringify({ initData: tg?.initData || '', ...payload }) });

export const api = {
  catalog: () => request<CatalogResponse>('/api/catalog'),
  order: (payload: object) => post<{ ok: true; orderId: string; total: number; invoiceLink?: string }>('/api/order', payload),
  me: () => post<{ isAdmin: boolean; storage: boolean }>('/api/admin', { action: 'me' }),
  myOrders: () => post<{ orders: Order[]; storage: boolean }>('/api/admin', { action: 'myOrders' }),
  adminOrders: () => post<{ orders: Order[]; storage: boolean }>('/api/admin', { action: 'orders' }),
  setStatus: (id: string, status: string) => post<{ order: Order }>('/api/admin', { action: 'setStatus', id, status }),
  upsert: (product: Product) => post<{ product: Product; products: Product[] }>('/api/admin', { action: 'upsert', product }),
  remove: (id: string) => post<{ products: Product[] }>('/api/admin', { action: 'delete', id }),
};
