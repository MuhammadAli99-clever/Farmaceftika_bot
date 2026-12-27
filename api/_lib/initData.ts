import { createHmac, timingSafeEqual } from 'crypto';
import { env } from './env';
import { HttpError } from './http';

export interface TgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

/**
 * Telegram.WebApp.initData imzosini tekshiradi.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyInitData(initData: unknown, maxAgeSec = 24 * 3600): TgUser {
  if (!env.botToken) throw new HttpError(503, 'bot_not_configured', 'BOT_TOKEN is not set');
  if (typeof initData !== 'string' || !initData) throw new HttpError(401, 'no_init_data');

  const params = new URLSearchParams(initData);
  const hash = params.get('hash') || '';
  params.delete('hash');
  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');

  const secret = createHmac('sha256', 'WebAppData').update(env.botToken).digest();
  const expected = createHmac('sha256', secret).update(dataCheckString).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(401, 'bad_init_data');

  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) throw new HttpError(401, 'init_data_expired');

  const userRaw = params.get('user');
  if (!userRaw) throw new HttpError(401, 'no_user');
  const user = JSON.parse(userRaw) as TgUser;
  if (!user?.id) throw new HttpError(401, 'no_user');
  return user;
}
