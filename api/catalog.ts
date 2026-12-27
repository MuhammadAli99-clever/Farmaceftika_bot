import type { CatalogResponse } from '../shared/types';
import { loadProducts } from './_lib/catalog';
import { env } from './_lib/env';
import { handler, requireMethod } from './_lib/http';
import { redis } from './_lib/redis';

export default handler(async (req): Promise<CatalogResponse> => {
  requireMethod(req, 'GET');
  return {
    products: await loadProducts(),
    features: {
      onlinePayment: !!env.paymentToken,
      storage: redis.enabled,
      bot: !!env.botToken,
    },
  };
});
