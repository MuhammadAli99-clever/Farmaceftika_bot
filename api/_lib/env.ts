import { createHash } from 'crypto';

export const env = {
  botToken: process.env.BOT_TOKEN || '',
  adminChatId: process.env.ADMIN_CHAT_ID || '',
  adminIds: (process.env.ADMIN_IDS || '')
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean),
  paymentToken: process.env.PAYMENT_PROVIDER_TOKEN || '',
  redisUrl: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '',
  redisToken: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '',
};

export function appUrl(): string {
  const explicit = process.env.APP_URL;
  if (explicit) return explicit.replace(/\/+$/, '');
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return prod ? `https://${prod}` : '';
}

/** Telegram webhook'ining maxfiy kaliti — BOT_TOKEN'dan hosil qilinadi (alohida env kerak emas). */
export function webhookSecret(token = env.botToken): string {
  return createHash('sha256').update(`webhook:${token}`).digest('hex').slice(0, 48);
}

export function isAdmin(userId: number | undefined): boolean {
  return !!userId && env.adminIds.includes(String(userId));
}
