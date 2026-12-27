import { STORE } from '../shared/config';
import type { Lang, OrderStatus } from '../shared/types';
import { appUrl, env, webhookSecret } from './_lib/env';
import { handler, HttpError, requireMethod } from './_lib/http';
import { applyStatus, customerConfirmText, getOrder, money, saveOrder, STATUS_ADMIN, statusKeyboard, userStatusText } from './_lib/orders';
import { esc, tgSafe } from './_lib/telegram';

const WELCOME: Record<Lang, { text: string; button: string }> = {
  uz: {
    text: `💊 <b>${STORE.name}</b> ga xush kelibsiz!\n\nBu yerda siz:\n• dorilar haqida ma'lumot va analoglarini topasiz\n• narxlarni solishtirasiz\n• buyurtma berib, uyingizga yetkazib olasiz\n\nBoshlash uchun pastdagi tugmani bosing 👇`,
    button: '💊 Dorixonani ochish',
  },
  ru: {
    text: `💊 Добро пожаловать в <b>${STORE.name}</b>!\n\nЗдесь вы можете:\n• найти информацию о лекарствах и их аналогах\n• сравнить цены\n• оформить заказ с доставкой на дом\n\nНажмите кнопку ниже, чтобы начать 👇`,
    button: '💊 Открыть аптеку',
  },
  en: {
    text: `💊 Welcome to <b>${STORE.name}</b>!\n\nHere you can:\n• look up medicines and their analogues\n• compare prices\n• order with home delivery\n\nTap the button below to start 👇`,
    button: '💊 Open pharmacy',
  },
};

function langOf(code?: string): Lang {
  if (!code) return 'uz';
  if (code.startsWith('ru')) return 'ru';
  if (code.startsWith('en')) return 'en';
  return 'uz';
}

async function sendWelcome(chatId: number, lang: Lang) {
  const w = WELCOME[lang];
  const url = appUrl();
  await tgSafe('sendMessage', {
    chat_id: chatId,
    text: w.text,
    parse_mode: 'HTML',
    reply_markup: url ? { inline_keyboard: [[{ text: w.button, web_app: { url } }]] } : undefined,
  });
}

/** Redis bo'lmaganda: admin xabaridagi oxirgi "Holat:" qatorini almashtiramiz (formatlash saqlanadi). */
async function editStatusLineInPlace(msg: any, status: OrderStatus, kb: unknown) {
  const text: string = msg.text || '';
  const idx = text.lastIndexOf('\n\nHolat:');
  if (idx < 0) return;
  const paid = text.slice(idx).includes("To'langan") ? " · 💰 To'langan" : '';
  const newText = `${text.slice(0, idx)}\n\nHolat: ${STATUS_ADMIN[status]}${paid}`;
  const entities = (msg.entities || []).filter((e: any) => e.offset + e.length <= idx);
  await tgSafe('editMessageText', {
    chat_id: msg.chat.id,
    message_id: msg.message_id,
    text: newText,
    entities,
    link_preview_options: { is_disabled: true },
    reply_markup: kb,
  });
}

async function onCallback(q: any) {
  const data: string = q.data || '';
  const msg = q.message;
  if (!data.startsWith('s|') || !msg) return tgSafe('answerCallbackQuery', { callback_query_id: q.id });
  if (String(msg.chat.id) !== String(env.adminChatId)) {
    return tgSafe('answerCallbackQuery', { callback_query_id: q.id, text: "Ruxsat yo'q", show_alert: true });
  }
  const [, status, userId, orderId, lang, d] = data.split('|') as [string, OrderStatus, string, string, Lang, string];

  const order = await getOrder(orderId);
  if (order) {
    await applyStatus(order, status);
  } else {
    const kb = statusKeyboard({ id: orderId, userId: Number(userId), lang, delivery: d === 'd' ? 'delivery' : 'pickup', status });
    await editStatusLineInPlace(msg, status, kb);
    const text = userStatusText(lang, status, orderId);
    if (text) await tgSafe('sendMessage', { chat_id: Number(userId), text });
  }
  const who = q.from?.first_name ? ` (${q.from.first_name})` : '';
  await tgSafe('answerCallbackQuery', { callback_query_id: q.id, text: `${STATUS_ADMIN[status]}${who}` });
}

async function onSuccessfulPayment(message: any) {
  const sp = message.successful_payment;
  const [orderId, adminMsgId, , lang = 'uz'] = String(sp.invoice_payload || '').split('|');
  const amount = Math.round(Number(sp.total_amount) / 100);

  const order = await getOrder(orderId);
  if (order) {
    order.paid = true;
    await saveOrder(order);
    await applyStatus(order, 'new');
    await tgSafe('sendMessage', { chat_id: message.chat.id, text: customerConfirmText(order), parse_mode: 'HTML' });
  } else {
    const l = (['uz', 'ru', 'en'].includes(lang) ? lang : 'uz') as Lang;
    const t = {
      uz: `✅ To'lov qabul qilindi! Buyurtma <b>#${esc(orderId)}</b> — ${money(amount, l)}. Tez orada bog'lanamiz.`,
      ru: `✅ Оплата получена! Заказ <b>#${esc(orderId)}</b> — ${money(amount, l)}. Скоро свяжемся с вами.`,
      en: `✅ Payment received! Order <b>#${esc(orderId)}</b> — ${money(amount, l)}. We'll contact you soon.`,
    }[l];
    await tgSafe('sendMessage', { chat_id: message.chat.id, text: t, parse_mode: 'HTML' });
  }
  if (env.adminChatId) {
    await tgSafe('sendMessage', {
      chat_id: env.adminChatId,
      text: `💰 <b>To'lov qabul qilindi</b> — buyurtma #${esc(orderId)}: ${money(amount)}\nTelegram ID: <code>${esc(sp.telegram_payment_charge_id)}</code>\nProvider ID: <code>${esc(sp.provider_payment_charge_id)}</code>`,
      parse_mode: 'HTML',
      reply_parameters: Number(adminMsgId) ? { message_id: Number(adminMsgId), allow_sending_without_reply: true } : undefined,
    });
  }
}

export default handler(async (req) => {
  requireMethod(req, 'POST');
  if (!env.botToken) throw new HttpError(503, 'bot_not_configured');
  if (req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret()) throw new HttpError(401, 'bad_secret');

  const u = (req.body || {}) as any;

  if (u.pre_checkout_query) {
    await tgSafe('answerPreCheckoutQuery', { pre_checkout_query_id: u.pre_checkout_query.id, ok: true });
  } else if (u.callback_query) {
    await onCallback(u.callback_query);
  } else if (u.message) {
    const m = u.message;
    if (m.successful_payment) await onSuccessfulPayment(m);
    else if (m.chat?.type === 'private') {
      const text: string = m.text || '';
      if (text.startsWith('/id')) {
        await tgSafe('sendMessage', { chat_id: m.chat.id, text: `Sizning ID: <code>${m.from.id}</code>`, parse_mode: 'HTML' });
      } else {
        await sendWelcome(m.chat.id, langOf(m.from?.language_code));
      }
    } else if (typeof m.text === 'string' && m.text.startsWith('/id')) {
      // Guruh ID'sini bilish uchun: guruhda /id yozing
      await tgSafe('sendMessage', { chat_id: m.chat.id, text: `Chat ID: <code>${m.chat.id}</code>`, parse_mode: 'HTML' });
    }
  }
  return { ok: true };
});
