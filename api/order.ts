import { STORE } from '../shared/config';
import { LANGS, type DeliveryType, type Lang, type Order, type PaymentType } from '../shared/types';
import { loadProducts } from './_lib/catalog';
import { env } from './_lib/env';
import { body, handler, HttpError, requireMethod, str } from './_lib/http';
import { verifyInitData } from './_lib/initData';
import { customerConfirmText, money, newOrderId, saveOrder, sendAdminOrder } from './_lib/orders';
import { tg, tgSafe } from './_lib/telegram';

interface OrderBody {
  initData: string;
  lang?: string;
  items?: { id: string; qty: number }[];
  delivery?: DeliveryType;
  payment?: PaymentType;
  customer?: { name?: string; phone?: string; address?: string; comment?: string };
}

export default handler(async (req) => {
  requireMethod(req, 'POST');
  const b = body<OrderBody>(req);
  const user = verifyInitData(b.initData);
  const lang: Lang = LANGS.includes(b.lang as Lang) ? (b.lang as Lang) : 'uz';

  if (!env.adminChatId) throw new HttpError(503, 'admin_not_configured', 'ADMIN_CHAT_ID is not set');

  // --- Mahsulotlar (narxlar faqat serverda hisoblanadi) ---
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50) throw new HttpError(400, 'empty_cart');
  const products = await loadProducts();
  const items = b.items.map((it) => {
    const p = products.find((x) => x.id === it?.id);
    const qty = Math.floor(Number(it?.qty));
    if (!p || !p.inStock) throw new HttpError(409, 'item_unavailable', String(it?.id));
    if (!(qty >= 1 && qty <= 99)) throw new HttpError(400, 'bad_qty');
    return { id: p.id, name: p.name, price: p.price, qty, rx: p.rx };
  });

  // --- Mijoz ma'lumotlari ---
  const delivery: DeliveryType = b.delivery === 'pickup' ? 'pickup' : 'delivery';
  const payment: PaymentType = (['cash', 'card_courier', 'online'] as const).includes(b.payment as PaymentType)
    ? (b.payment as PaymentType)
    : 'cash';
  const name = str(b.customer?.name, 80);
  const phone = str(b.customer?.phone, 32);
  const address = str(b.customer?.address, 300);
  const comment = str(b.customer?.comment, 500);
  const digits = phone.replace(/\D/g, '');
  if (!name) throw new HttpError(400, 'name_required');
  if (digits.length < 9 || digits.length > 15) throw new HttpError(400, 'phone_invalid');
  if (delivery === 'delivery' && address.length < 5) throw new HttpError(400, 'address_required');
  if (payment === 'online' && !env.paymentToken) throw new HttpError(400, 'payment_unavailable');
  if (payment === 'card_courier' && delivery === 'pickup') throw new HttpError(400, 'bad_payment');

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  if (subtotal < STORE.minOrder) throw new HttpError(400, 'min_order');
  const deliveryFee = delivery === 'delivery' && subtotal < STORE.freeDeliveryFrom ? STORE.deliveryFee : 0;

  const order: Order = {
    id: newOrderId(),
    createdAt: Date.now(),
    userId: user.id,
    userName: [user.first_name, user.last_name].filter(Boolean).join(' '),
    username: user.username,
    lang,
    items: items.map(({ rx: _rx, ...it }) => it),
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    delivery,
    payment,
    paid: false,
    hasRx: items.some((it) => it.rx),
    customer: { name, phone, address: delivery === 'delivery' ? address : undefined, comment: comment || undefined },
    status: payment === 'online' ? 'pending_payment' : 'new',
  };

  order.adminMessageId = await sendAdminOrder(order);
  await saveOrder(order);

  if (payment === 'online') {
    const prices = [{ label: lang === 'ru' ? 'Товары' : lang === 'en' ? 'Items' : 'Mahsulotlar', amount: subtotal * 100 }];
    if (deliveryFee)
      prices.push({ label: lang === 'ru' ? 'Доставка' : lang === 'en' ? 'Delivery' : 'Yetkazib berish', amount: deliveryFee * 100 });
    const description = order.items
      .map((it) => `${it.name} ×${it.qty}`)
      .join(', ')
      .slice(0, 250);
    try {
      const invoiceLink = await tg<string>('createInvoiceLink', {
        title: `${STORE.name} #${order.id}`,
        description,
        payload: `${order.id}|${order.adminMessageId || 0}|${user.id}|${lang}`,
        provider_token: env.paymentToken,
        currency: STORE.currency,
        prices,
      });
      return { ok: true, orderId: order.id, total: order.total, invoiceLink };
    } catch (e) {
      console.error(e);
      throw new HttpError(502, 'payment_failed', `${money(order.total)}: ${String((e as Error).message)}`);
    }
  }

  await tgSafe('sendMessage', { chat_id: user.id, text: customerConfirmText(order), parse_mode: 'HTML' });
  return { ok: true, orderId: order.id, total: order.total };
});
