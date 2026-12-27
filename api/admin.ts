import { CATEGORIES } from '../shared/config';
import type { I18n, OrderStatus, Product } from '../shared/types';
import { loadProducts, saveProducts } from './_lib/catalog';
import { isAdmin } from './_lib/env';
import { body, handler, HttpError, requireMethod, str } from './_lib/http';
import { verifyInitData } from './_lib/initData';
import { applyStatus, getOrder, listOrders } from './_lib/orders';
import { redis } from './_lib/redis';

const I18N_FIELDS = ['form', 'country', 'description', 'indications', 'dosage', 'contraindications', 'sideEffects', 'storage'] as const;
const STATUSES: OrderStatus[] = ['new', 'confirmed', 'delivering', 'ready', 'done', 'cancelled'];

function i18n(v: any, max = 2000): I18n | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: I18n = { uz: str(v.uz, max) };
  const ru = str(v.ru, max);
  const en = str(v.en, max);
  if (ru) out.ru = ru;
  if (en) out.en = en;
  if (!out.uz && !ru && !en) return undefined;
  if (!out.uz) out.uz = ru || en;
  return out;
}

function sanitize(p: any): Product {
  const name = str(p?.name, 120);
  if (!name) throw new HttpError(400, 'name_required');
  const category = str(p?.category, 40);
  if (!CATEGORIES.some((c) => c.id === category)) throw new HttpError(400, 'bad_category');
  const price = Math.round(Number(p?.price));
  if (!(price >= 0 && price < 1e9)) throw new HttpError(400, 'bad_price');
  const oldPrice = Math.round(Number(p?.oldPrice)) || undefined;
  const image = str(p?.image, 500);
  if (image && !/^https:\/\//i.test(image)) throw new HttpError(400, 'bad_image');

  const out: Product = {
    id: str(p?.id, 40) || `p${Date.now().toString(36)}`,
    name,
    substance: str(p?.substance, 120) || undefined,
    category,
    form: i18n(p?.form, 200) || { uz: '' },
    manufacturer: str(p?.manufacturer, 120) || undefined,
    price,
    oldPrice: oldPrice && oldPrice > price ? oldPrice : undefined,
    rx: !!p?.rx,
    inStock: !!p?.inStock,
    popular: !!p?.popular,
    image: image || undefined,
    analogs: Array.isArray(p?.analogs) ? p.analogs.map((x: unknown) => str(x, 40)).filter(Boolean).slice(0, 20) : undefined,
  };
  for (const f of I18N_FIELDS) {
    if (f === 'form') continue;
    const v = i18n(p?.[f]);
    if (v) out[f] = v;
  }
  return out;
}

export default handler(async (req) => {
  requireMethod(req, 'POST');
  const b = body<any>(req);
  const user = verifyInitData(b.initData);
  const admin = isAdmin(user.id);

  if (b.action === 'me') return { ok: true, isAdmin: admin, storage: redis.enabled };
  if (b.action === 'myOrders') {
    const orders = await listOrders(`user:${user.id}:orders`, 30);
    return { ok: true, storage: redis.enabled, orders };
  }
  if (!admin) throw new HttpError(403, 'forbidden');

  switch (b.action) {
    case 'upsert': {
      if (!redis.enabled) throw new HttpError(400, 'storage_disabled');
      const product = sanitize(b.product);
      const products = [...(await loadProducts())];
      const i = products.findIndex((x) => x.id === product.id);
      if (i >= 0) products[i] = product;
      else products.unshift(product);
      await saveProducts(products);
      return { ok: true, product, products };
    }
    case 'delete': {
      if (!redis.enabled) throw new HttpError(400, 'storage_disabled');
      const id = str(b.id, 40);
      const products = (await loadProducts()).filter((x) => x.id !== id);
      await saveProducts(products);
      return { ok: true, products };
    }
    case 'orders': {
      return { ok: true, storage: redis.enabled, orders: await listOrders('orders', 100) };
    }
    case 'setStatus': {
      if (!redis.enabled) throw new HttpError(400, 'storage_disabled');
      const status = b.status as OrderStatus;
      if (!STATUSES.includes(status)) throw new HttpError(400, 'bad_status');
      const order = await getOrder(str(b.id, 20));
      if (!order) throw new HttpError(404, 'not_found');
      await applyStatus(order, status);
      return { ok: true, order };
    }
    default:
      throw new HttpError(400, 'bad_action');
  }
});
