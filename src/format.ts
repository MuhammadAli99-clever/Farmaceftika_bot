import type { Lang } from '../shared/types';

export function money(n: number, lang: Lang): string {
  const v = Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : '\u00a0');
  return lang === 'ru' ? `${v}\u00a0сум` : lang === 'en' ? `${v}\u00a0UZS` : `${v}\u00a0so'm`;
}

export function dateTime(ts: number, lang: Lang): string {
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-GB' : 'uz-UZ';
  try {
    return new Date(ts).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch {
    return new Date(ts).toISOString().slice(0, 16).replace('T', ' ');
  }
}

/** Qidiruv uchun normalizatsiya: kichik harf, apostroflar va diakritikasiz */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʻʼ'`‘’]/g, '')
    .replace(/ё/g, 'е')
    .trim();
}

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode */
  }
}
