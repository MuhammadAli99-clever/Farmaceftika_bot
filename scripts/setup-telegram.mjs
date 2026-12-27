// Vercel production build oxirida ishga tushadi: webhook, menyu tugmasi,
// buyruqlar va bot tavsifini avtomatik sozlaydi. Xato bo'lsa build to'xtamaydi.
import { createHash } from 'node:crypto';

const token = process.env.BOT_TOKEN;
const isProd = process.env.VERCEL_ENV === 'production' || process.env.FORCE_TELEGRAM_SETUP === '1';

if (!token || !isProd) {
  console.log(`[telegram-setup] o'tkazib yuborildi (BOT_TOKEN: ${token ? 'bor' : "yo'q"}, VERCEL_ENV: ${process.env.VERCEL_ENV || '-'})`);
  process.exit(0);
}

const host = process.env.APP_URL?.replace(/\/+$/, '') ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
if (!host) {
  console.log('[telegram-setup] APP_URL yoki VERCEL_PROJECT_PRODUCTION_URL topilmadi — o\'tkazib yuborildi');
  process.exit(0);
}

const secret = createHash('sha256').update(`webhook:${token}`).digest('hex').slice(0, 48);

async function call(method, payload) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await r.json();
    console.log(`[telegram-setup] ${method}: ${d.ok ? 'OK' : d.description}`);
  } catch (e) {
    console.log(`[telegram-setup] ${method}: xato — ${e.message}`);
  }
}

await call('setWebhook', {
  url: `${host}/api/webhook`,
  secret_token: secret,
  allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
});
await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Dorixona', web_app: { url: host } } });

const commands = {
  uz: [{ command: 'start', description: 'Dorixonani ochish' }, { command: 'id', description: 'Telegram ID\'ni bilish' }],
  ru: [{ command: 'start', description: 'Открыть аптеку' }, { command: 'id', description: 'Узнать Telegram ID' }],
  en: [{ command: 'start', description: 'Open the pharmacy' }, { command: 'id', description: 'Show your Telegram ID' }],
};
await call('setMyCommands', { commands: commands.uz });
await call('setMyCommands', { commands: commands.ru, language_code: 'ru' });
await call('setMyCommands', { commands: commands.en, language_code: 'en' });

await call('setMyShortDescription', { short_description: "Dori ma'lumotnoma va onlayn dorixona: qidiruv, analoglar, yetkazib berish." });
await call('setMyShortDescription', { short_description: 'Справочник лекарств и онлайн-аптека: поиск, аналоги, доставка.', language_code: 'ru' });
await call('setMyShortDescription', { short_description: 'Medicine guide & online pharmacy: search, analogues, delivery.', language_code: 'en' });

console.log(`[telegram-setup] tayyor → ${host}`);
