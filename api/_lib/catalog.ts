import { DEFAULT_PRODUCTS } from '../../shared/products';
import type { Product } from '../../shared/types';
import { redis } from './redis';

const KEY = 'catalog:products';

export async function loadProducts(): Promise<Product[]> {
  if (redis.enabled) {
    try {
      const saved = await redis.getJson<Product[]>(KEY);
      if (saved && Array.isArray(saved)) return saved;
    } catch (e) {
      console.error('loadProducts', e);
    }
  }
  return DEFAULT_PRODUCTS;
}

export async function saveProducts(products: Product[]) {
  await redis.setJson(KEY, products);
}
