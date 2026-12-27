import { randomInt } from 'crypto';
import { STORE } from '../../shared/config';
import type { Lang, Order, OrderStatus } from '../../shared/types';
import { env } from './env';
import { redis } from './redis';
import { esc, tg, tgSafe } from './telegram';

export function newOrderId(): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += abc[randomInt(abc.length)];
  return s;
}

export function money(n: number, lang: Lang = 'uz'): string {
  const v = Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : ' ');
  return lang === 'ru' ? `${v} сум` : lang === 'en' ? `${v} UZS` : `${v} so'm`;
}

// ---------- Holatlar ----------

export const STATUS_ADMIN: Record<OrderStatus, string> = {
  pending_payment: "⏳ To'lov kutilmoqda",
  new: '🟡 Yangi',
  confirmed: '🔵 Tasdiqlandi',
  delivering: "🚚 Yo'lda",
  ready: '📦 Olib ketishga tayyor',
  done: '✅ Yakunlandi',
  cancelled: '❌ Bekor qilindi',
};

const STATUS_USER: Record<Lang, Partial<Record<OrderStatus, string>>> = {
  uz: {
    confirmed: '🔵 Buyurtmangiz #{id} tasdiqlandi va yig\'ilmoqda.',
    delivering: "🚚 Buyurtmangiz #{id} yo'lda! Kuryer tez orada bog'lanadi.",
    ready: '📦 Buyurtmangiz #{id} tayyor. Dorixonadan olib ketishingiz mumkin.',
    done: '✅ Buyurtma #{id} yakunlandi. Xaridingiz uchun rahmat! Sog\' bo\'ling.',
    cancelled: "❌ Buyurtma #{id} bekor qilindi. Savollar bo'lsa: {phone}",
  },
  ru: {
    confirmed: '🔵 Ваш заказ #{id} подтверждён и собирается.',
    delivering: '🚚 Ваш заказ #{id} в пути! Курьер скоро свяжется с вами.',
    ready: '📦 Ваш заказ #{id} готов. Можно забрать в аптеке.',
    done: '✅ Заказ #{id} выполнен. Спасибо за покупку! Будьте здоровы.',
    cancelled: '❌ Заказ #{id} отменён. Вопросы: {phone}',
  },
  en: {
    confirmed: '🔵 Your order #{id} is confirmed and being packed.',
    delivering: '🚚 Your order #{id} is on its way! The courier will contact you soon.',
    ready: '📦 Your order #{id} is ready for pickup at the pharmacy.',
    done: '✅ Order #{id} completed. Thank you and stay healthy!',
    cancelled: '❌ Order #{id} was cancelled. Questions: {phone}',
  },
};

export function userStatusText(lang: Lang, status: OrderStatus, id: string): string | null {
  const t = STATUS_USER[lang]?.[status] || STATUS_USER.uz[status];
  return t ? t.replace('{id}', id).replace('{phone}', STORE.phone) : null;
}

const CONFIRM_TEXT: Record<Lang, string> = {
  uz: "✅ <b>Buyurtmangiz qabul qilindi!</b>\nBuyurtma raqami: <b>#{id}</b>\nJami: <b>{total}</b>\n\nOperatorimiz tez orada {phone} raqamiga qo'ng'iroq qiladi. Holat o'zgarsa, shu yerda xabar beramiz.",
  ru: '✅ <b>Ваш заказ принят!</b>\nНомер заказа: <b>#{id}</b>\nИтого: <b>{total}</b>\n\nОператор скоро позвонит вам на номер {phone}. Об изменении статуса сообщим здесь.',
  en: '✅ <b>Your order has been received!</b>\nOrder number: <b>#{id}</b>\nTotal: <b>{total}</b>\n\nOur operator will call you shortly at {phone}. We will post status updates here.',
};

export function customerConfirmText(o: Order): string {
  return CONFIRM_TEXT[o.lang]
    .replace('{id}', o.id)
    .replace('{total}', money(o.total, o.lang))
    .replace('{phone}', esc(o.customer.phone));
}

// ---------- Admin xabari ----------

const PAY_LABEL: Record<Order['payment'], string> = {
  cash: '💵 Naqd',
  card_courier: '💳 Karta (kuryerga)',
  online: '🌐 Onlayn (Click/Payme)',
};

export function statusLine(o: Pick<Order, 'status' | 'paid'>): string {
  return `Holat: ${STATUS_ADMIN[o.status]}${o.paid ? " · 💰 To'langan" : ''}`;
}

export function renderAdminMessage(o: Order): string {
  const lines: string[] = [];
  lines.push(`🛒 <b>Buyurtma #${o.id}</b>`);
  const uname = o.username ? ` (@${esc(o.username)})` : '';
  lines.push(`👤 <a href="tg://user?id=${o.userId}">${esc(o.customer.name)}</a>${uname}`);
  lines.push(`📞 ${esc(o.customer.phone)}`);
  if (o.delivery === 'delivery') lines.push(`🚚 Yetkazib berish: ${esc(o.customer.address)}`);
  else lines.push('🏪 Olib ketish (dorixonadan)');
  lines.push(`To'lov: ${PAY_LABEL[o.payment]}`);
  lines.push(`🌐 Til: ${o.lang.toUpperCase()}`);
  if (o.customer.comment) lines.push(`📝 ${esc(o.customer.comment)}`);
  if (o.hasRx) lines.push('⚠️ <b>Retseptli dori bor — retseptni tekshiring!</b>');
  lines.push('');
  o.items.forEach((it, i) => {
    lines.push(`${i + 1}. ${esc(it.name)} × ${it.qty} = ${money(it.price * it.qty)}`);
  });
  lines.push('');
  lines.push(`Mahsulotlar: ${money(o.subtotal)}`);
  lines.push(`Yetkazib berish: ${o.deliveryFee ? money(o.deliveryFee) : 'bepul'}`);
  lines.push(`<b>Jami: ${money(o.total)}</b>`);
  lines.push('');
  lines.push(statusLine(o));
  return lines.join('\n');
}

/** callback_data: s|status|userId|orderId|lang|d/p  (64 baytdan kam) */
export function statusKeyboard(o: Pick<Order, 'id' | 'userId' | 'lang' | 'delivery' | 'status'>) {
  if (o.status === 'done' || o.status === 'cancelled') return { inline_keyboard: [] };
  const base = `${o.userId}|${o.id}|${o.lang}|${o.delivery === 'delivery' ? 'd' : 'p'}`;
  const btn = (text: string, s: OrderStatus) => ({ text, callback_data: `s|${s}|${base}` });
  const second = o.delivery === 'delivery' ? btn("🚚 Yo'lda", 'delivering') : btn('📦 Tayyor', 'ready');
  return {
    inline_keyboard: [
      [btn('🔵 Tasdiqlash', 'confirmed'), second],
      [btn('✅ Yakunlandi', 'done'), btn('❌ Bekor qilish', 'cancelled')],
    ],
  };
}

// ---------- Saqlash (Redis bo'lsa) ----------

export async function saveOrder(o: Order) {
  if (!redis.enabled) return;
  try {
    const exists = await redis.cmd<number>('EXISTS', `order:${o.id}`);
    await redis.setJson(`order:${o.id}`, o);
    if (!exists) {
      await redis.cmd('LPUSH', 'orders', o.id);
      await redis.cmd('LTRIM', 'orders', 0, 999);
      await redis.cmd('LPUSH', `user:${o.userId}:orders`, o.id);
      await redis.cmd('LTRIM', `user:${o.userId}:orders`, 0, 99);
    }
  } catch (e) {
    console.error('saveOrder', e);
  }
}

export async function getOrder(id: string): Promise<Order | null> {
  if (!redis.enabled) return null;
  try {
    return await redis.getJson<Order>(`order:${id}`);
  } catch {
    return null;
  }
}

export async function listOrders(key: string, limit = 50): Promise<Order[]> {
  if (!redis.enabled) return [];
  const ids = await redis.cmd<string[]>('LRANGE', key, 0, limit - 1);
  if (!ids?.length) return [];
  const raw = await redis.cmd<(string | null)[]>('MGET', ...ids.map((id) => `order:${id}`));
  return raw.filter(Boolean).map((s) => JSON.parse(s as string) as Order);
}

export async function sendAdminOrder(o: Order): Promise<number | undefined> {
  if (!env.adminChatId) return undefined;
  const msg = await tg<{ message_id: number }>('sendMessage', {
    chat_id: env.adminChatId,
    text: renderAdminMessage(o),
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
    reply_markup: statusKeyboard(o),
  });
  return msg.message_id;
}

/** Holatni o'zgartiradi: admin xabarini yangilaydi va mijozga xabar yuboradi. */
export async function applyStatus(o: Order, status: OrderStatus) {
  o.status = status;
  await saveOrder(o);
  if (o.adminMessageId && env.adminChatId) {
    await tgSafe('editMessageText', {
      chat_id: env.adminChatId,
      message_id: o.adminMessageId,
      text: renderAdminMessage(o),
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: statusKeyboard(o),
    });
  }
  const text = userStatusText(o.lang, status, o.id);
  if (text) await tgSafe('sendMessage', { chat_id: o.userId, text });
}
