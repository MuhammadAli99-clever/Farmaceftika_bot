# Farmaceftika — Telegram Mini App

Dori ma'lumotnoma + onlayn dorixona. Telegram bot ichida ochiladigan Mini App
(React + Vite) va Vercel serverless API (`/api`). Ma'lumotlar bazasi shart emas:
katalog `shared/products.ts` da, buyurtmalar admin Telegram chatiga yuboriladi.
Upstash Redis ulansa — admin panel mahsulotlarni saqlaydi va buyurtmalar tarixi yuritiladi.

## Tuzilma

```
shared/            Frontend va API uchun umumiy kod
  types.ts         Product, Order, I18n turlari
  config.ts        Dorixona sozlamalari (nom, telefon, manzil, yetkazib berish narxi) va kategoriyalar
  products.ts      Boshlang'ich katalog (demo ma'lumot — almashtiring)
api/               Vercel serverless funksiyalar (Node, CommonJS, api/tsconfig.json)
  catalog.ts       GET  — mahsulotlar + yoqilgan funksiyalar
  order.ts         POST — buyurtma (initData tekshiriladi, narx serverda hisoblanadi, Telegram invoice)
  admin.ts         POST — me / myOrders / orders / setStatus / upsert / delete (ADMIN_IDS)
  webhook.ts       POST — Telegram webhook: /start, /id, status tugmalari, to'lovlar
  _lib/            initData imzosi, Telegram API, Upstash Redis, buyurtma xabarlari
src/               Mini App (React 18, lucide-react, oddiy CSS)
  telegram.ts      WebApp SDK o'rovchi: MainButton, BackButton, haptic, theme
  state.tsx        Global holat: til, katalog, savat, navigatsiya (stack), toast
  i18n.ts          uz / ru / en lug'at
  screens/         Home, Catalog, Search, Product, Cart, Checkout, Success, Profile, Orders, Admin, AdminEdit
scripts/
  setup-telegram.mjs  Production build oxirida webhook, menyu tugmasi va buyruqlarni o'rnatadi
  local-api.ts        Lokal API server (Vercel'siz)
```

## Muhit o'zgaruvchilari (Vercel → Settings → Environment Variables)

| Nomi | Majburiy | Tavsif |
|---|---|---|
| `BOT_TOKEN` | ha | @BotFather tokeni |
| `ADMIN_CHAT_ID` | ha | Buyurtmalar keladigan chat/guruh ID (`/id` buyrug'i bilan bilinadi) |
| `ADMIN_IDS` | ha | Admin panelga kira oladigan user ID'lar, vergul bilan |
| `PAYMENT_PROVIDER_TOKEN` | yo'q | @BotFather → Payments → Click/Payme. Bo'lmasa onlayn to'lov yashiriladi |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | yo'q | Upstash Redis (Vercel Storage orqali ulansa avtomatik) |
| `APP_URL` | yo'q | Maxsus domen. Bo'lmasa `VERCEL_PROJECT_PRODUCTION_URL` ishlatiladi |

Webhook secret alohida kerak emas — `BOT_TOKEN` dan hosil qilinadi (`api/_lib/env.ts`).

## Buyruqlar

```bash
npm install
npm run dev:api     # API: http://localhost:3001 (.env.local dan o'qiydi)
npm run dev         # Mini App: http://localhost:5173 (/api proksi qilinadi)
npm run typecheck
npm run build       # typecheck + vite build + telegram setup (faqat Vercel production'da)
```

Brauzerda ochilganda `initData` bo'lmaydi: katalog ishlaydi, buyurtma berish uchun Telegram kerak.

## Deploy tartibi (Vercel)

1. `npm run build` lokal xatosiz o'tishi kerak.
2. Deploy:
   ```bash
   npx vercel deploy --prod --yes --token "$VERCEL_TOKEN"
   ```
   Birinchi marta loyiha avtomatik yaratiladi (`.vercel/` gitga kirmaydi).
3. Vercel → Project → Settings → Environment Variables ga yuqoridagi o'zgaruvchilarni
   **Production** uchun qo'shing.
4. Qayta deploy qiling (2-qadam). Build oxirida `scripts/setup-telegram.mjs`
   webhook (`/api/webhook`), menyu tugmasi va buyruqlarni avtomatik o'rnatadi —
   build logida `[telegram-setup] setWebhook: OK` ko'rinishi kerak.
5. Tekshirish: botga `/start` → "Dorixonani ochish" tugmasi → buyurtma → admin chatiga xabar keladi.

Env o'zgartirilgandan keyin har doim qayta deploy qiling (env build va runtime'da o'qiladi).

## Qoidalar

- Narx va jami summa faqat serverda (`api/order.ts`) hisoblanadi; mijozdan kelgan narxga ishonilmaydi.
- Har bir API so'rovi `initData` imzosi bilan tekshiriladi (`api/_lib/initData.ts`).
- Admin Telegram xabarining oxirgi qatori `Holat: …` bo'lishi shart — Redis bo'lmaganda
  status tugmalari shu qatorni almashtiradi (`api/webhook.ts → editStatusLineInPlace`).
- Yangi matn qo'shilsa uchala tilga (`src/i18n.ts`) qo'shing.
- Tibbiy ma'lumotlar demo; retseptli dorilar `rx: true` bilan belgilanadi.
