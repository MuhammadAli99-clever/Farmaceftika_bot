import { env } from './env';

export async function tg<T = any>(method: string, payload: Record<string, unknown>, token = env.botToken): Promise<T> {
  if (!token) throw new Error('BOT_TOKEN is not set');
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await r.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
  if (!data.ok) throw new Error(`Telegram ${method} failed: ${data.description || r.status}`);
  return data.result as T;
}

/** Xatoni yutib yuboradigan variant (masalan, foydalanuvchi botni bloklagan bo'lsa). */
export async function tgSafe<T = any>(method: string, payload: Record<string, unknown>): Promise<T | null> {
  try {
    return await tg<T>(method, payload);
  } catch (e) {
    console.warn(String(e));
    return null;
  }
}

export function esc(s: string | number | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
