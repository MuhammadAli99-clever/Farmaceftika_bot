export type Lang = 'uz' | 'ru' | 'en';
export const LANGS: Lang[] = ['uz', 'ru', 'en'];

/** Ko'p tilli matn. `uz` majburiy, qolganlari bo'lmasa uz ko'rsatiladi. */
export type I18n = { uz: string; ru?: string; en?: string };

export interface Category {
  id: string;
  icon: string; // lucide ikon nomi (src/components/Icon.tsx)
  color: string; // ikon foni uchun HEX
  name: I18n;
}

export interface Product {
  id: string;
  name: string;
  substance?: string; // ta'sir etuvchi modda (INN) — analoglar shu bo'yicha topiladi
  category: string;
  form: I18n; // "Tabletka 500 mg, №10"
  manufacturer?: string;
  country?: I18n;
  price: number; // so'mda
  oldPrice?: number;
  rx: boolean; // retsept bo'yicha
  inStock: boolean;
  popular?: boolean;
  image?: string; // URL (bo'lmasa kategoriya ikonkasi chiziladi)
  description?: I18n;
  indications?: I18n;
  dosage?: I18n;
  contraindications?: I18n;
  sideEffects?: I18n;
  storage?: I18n;
  analogs?: string[]; // qo'shimcha analoglar (mahsulot ID'lari)
}

export type DeliveryType = 'delivery' | 'pickup';
export type PaymentType = 'cash' | 'card_courier' | 'online';
export type OrderStatus =
  | 'pending_payment'
  | 'new'
  | 'confirmed'
  | 'delivering'
  | 'ready'
  | 'done'
  | 'cancelled';

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  createdAt: number;
  userId: number;
  userName?: string;
  username?: string;
  lang: Lang;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  delivery: DeliveryType;
  payment: PaymentType;
  paid?: boolean;
  hasRx?: boolean;
  customer: { name: string; phone: string; address?: string; comment?: string };
  status: OrderStatus;
  adminMessageId?: number;
}

export interface CatalogResponse {
  products: Product[];
  features: { onlinePayment: boolean; storage: boolean; bot: boolean };
}

export function tr(text: I18n | undefined, lang: Lang): string {
  if (!text) return '';
  return text[lang] || text.uz || text.ru || text.en || '';
}
