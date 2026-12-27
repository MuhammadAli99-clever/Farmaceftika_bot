# 💊 Farmaceftika — Telegram Mini App

Dori ma'lumotnoma va onlayn dorixona Telegram ichida.

**Imkoniyatlar**

- Katalog: 9 ta kategoriya, filtr (retseptsiz / mavjud), saralash
- Aqlli qidiruv: dori nomi, ta'sir etuvchi modda yoki kasallik bo'yicha (uz/ru/en)
- Dori kartochkasi: tavsif, qo'llanilishi, dozasi, qarshi ko'rsatmalar, nojo'ya ta'sirlar
- **Analoglar** — xuddi shu moddali arzonroq dorilar, tejash summasi bilan
- Savat, bepul yetkazib berish progressi, yetkazib berish / olib ketish
- To'lov: naqd, karta (kuryerga), **onlayn Click / Payme** (Telegram Payments)
- Buyurtma admin Telegram chatiga keladi, tugmalar bilan holatini boshqarish,
  mijozga avtomatik xabar
- Admin panel (mini app ichida): mahsulot qo'shish/tahrirlash, mavjudlikni yoqish/o'chirish, buyurtmalar
- 3 til: o'zbek, rus, ingliz · Telegram yorug'/qorong'i mavzusi · haptic · native tugmalar

---

## 🔌 Mini App'ni botga ulash — qadamma-qadam

### 1. Bot yaratish

1. Telegram'da [@BotFather](https://t.me/BotFather) ni oching → `/newbot`.
2. Bot nomini va username'ini kiriting (masalan `FarmaceftikaBot`).
3. BotFather bergan **token**ni saqlab qo'ying (`1234567890:AA...`). Uni hech kimga yubormang.

### 2. Admin ID va buyurtmalar chati

- Buyurtmalar uchun Telegram **guruh** yarating (yoki shaxsiy chatingizdan foydalaning).
- Botni o'sha guruhga qo'shing.
- Deploy'dan keyin (4-qadam) botga shaxsiy chatda `/id` yozing — sizning **user ID** chiqadi (`ADMIN_IDS`).
- Guruhda `/id@BotUsername` yozing — **guruh ID** chiqadi (`-100...` bilan boshlanadi, `ADMIN_CHAT_ID`).
  > Javob kelmasa: botni guruhda admin qiling yoki BotFather → `/setprivacy` → Disable.

### 3. (Ixtiyoriy) Onlayn to'lov — Click / Payme

1. BotFather → `/mybots` → botingiz → **Payments**.
2. **Click** yoki **Payme** provayderini tanlang va ko'rsatmalarga amal qiling
   (avval test rejimi, keyin merchant shartnomasi bilan live).
3. Berilgan **provider token**ni saqlang (`PAYMENT_PROVIDER_TOKEN`).

### 4. Vercel'ga joylash

```bash
npx vercel deploy --prod --yes --token "$VERCEL_TOKEN"
```

So'ng **Vercel → Project → Settings → Environment Variables** (Production):

| O'zgaruvchi | Qiymat |
|---|---|
| `BOT_TOKEN` | BotFather tokeni |
| `ADMIN_CHAT_ID` | guruh yoki chat ID |
| `ADMIN_IDS` | admin user ID'lar, vergul bilan |
| `PAYMENT_PROVIDER_TOKEN` | (ixtiyoriy) Click/Payme tokeni |

(Ixtiyoriy) **Vercel → Storage → Upstash (Redis)** → loyihaga ulang — admin panelda
saqlash va buyurtmalar tarixi yoqiladi. `KV_REST_API_*` o'zgaruvchilari avtomatik qo'shiladi.

Keyin **qayta deploy** qiling. Build oxirida bot avtomatik sozlanadi:
webhook, pastdagi **"Dorixona"** menyu tugmasi, `/start` va `/id` buyruqlari.

### 5. Tekshirish

1. Botga `/start` yozing → **💊 Dorixonani ochish** tugmasi chiqadi.
2. Mini app ochiladi → mahsulot tanlang → buyurtma bering.
3. Admin guruhiga buyurtma xabari tugmalar bilan keladi:
   `🔵 Tasdiqlash`, `🚚 Yo'lda` / `📦 Tayyor`, `✅ Yakunlandi`, `❌ Bekor qilish`.
   Har bosishda mijozga o'z tilida xabar boradi.
4. Profil → **Admin panel** (faqat `ADMIN_IDS` dagilar uchun ko'rinadi).

### (Ixtiyoriy) BotFather'da Mini App sifatida ro'yxatdan o'tkazish

`t.me/BotUsername/app` ko'rinishidagi to'g'ridan-to'g'ri havola kerak bo'lsa:
BotFather → `/newapp` → botni tanlang → nom, tavsif, rasm (640×360) → URL sifatida Vercel manzilini kiriting.
Asosiy Mini App uchun: `/mybots` → bot → **Bot Settings → Configure Mini App** → URL.

---

## ⚙️ Sozlash

- **Dorixona ma'lumotlari** (nom, telefon, manzil, ish vaqti, yetkazib berish narxi, bepul chegara):
  `shared/config.ts`
- **Mahsulotlar**: `shared/products.ts` (demo ma'lumotlar — o'zingiznikiga almashtiring)
  yoki Redis ulangan bo'lsa — admin panel orqali.
- Mahsulot rasmi: admin panelda `https://` bilan boshlanuvchi URL. Rasm bo'lmasa kategoriya ikonkasi chiziladi.

## 🧑‍💻 Lokal ishga tushirish

```bash
npm install
cp .env.example .env.local   # qiymatlarni to'ldiring
npm run dev:api              # 1-terminal
npm run dev                  # 2-terminal → http://localhost:5173
```

> Ma'lumotlar tanishish uchun berilgan. Dorilarni qo'llashdan oldin shifokor bilan maslahatlashing.
