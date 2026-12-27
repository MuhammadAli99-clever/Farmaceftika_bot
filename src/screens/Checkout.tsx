import { AlertTriangle, Banknote, CreditCard, Globe, MapPin, Phone, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { STORE } from '../../shared/config';
import { tr, type DeliveryType, type PaymentType } from '../../shared/types';
import { ApiError, api } from '../api';
import { MainAction, PageTitle, Section, Segmented, useMoney } from '../components/ui';
import { load, persist } from '../format';
import type { TKey } from '../i18n';
import { useApp } from '../state';
import { haptic, inTelegram, requestPhone, tg, tgUser } from '../telegram';
import { useCartLines } from './Cart';

interface Saved {
  name: string;
  phone: string;
  address: string;
}

const ERR: Record<string, TKey> = {
  network: 'networkError',
  phone_invalid: 'phoneInvalid',
  address_required: 'addressRequired',
  item_unavailable: 'itemUnavailable',
  min_order: 'minOrder',
  no_init_data: 'openInTelegram',
};

export function Checkout() {
  const { t, lang, features, cart, clearCart, replace, addLocalOrder, toast, reload } = useApp();
  const { money } = useMoney();
  const { lines, subtotal, hasRx } = useCartLines();
  const saved = load<Saved>('contact', { name: '', phone: '', address: '' });

  const [delivery, setDelivery] = useState<DeliveryType>('delivery');
  const [payment, setPayment] = useState<PaymentType>('cash');
  const [name, setName] = useState(saved.name || [tgUser?.first_name, tgUser?.last_name].filter(Boolean).join(' '));
  const [phone, setPhone] = useState(saved.phone || '+998 ');
  const [address, setAddress] = useState(saved.address);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ orderId: string; total: number; link: string } | null>(null);

  const fee = delivery === 'delivery' && subtotal < STORE.freeDeliveryFrom ? STORE.deliveryFee : 0;
  const total = subtotal + fee;

  const payOptions: { v: PaymentType; icon: typeof Banknote; label: TKey; show: boolean }[] = [
    { v: 'cash', icon: Banknote, label: 'payCash', show: true },
    { v: 'card_courier', icon: CreditCard, label: 'payCard', show: delivery === 'delivery' },
    { v: 'online', icon: Globe, label: 'payOnline', show: features.onlinePayment },
  ];
  const effectivePayment = payOptions.find((o) => o.v === payment && o.show) ? payment : 'cash';

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = t('required');
    const d = phone.replace(/\D/g, '');
    if (d.length < 9 || d.length > 15) e.phone = t('phoneInvalid');
    if (delivery === 'delivery' && address.trim().length < 5) e.address = t('addressRequired');
    setErrors(e);
    if (Object.keys(e).length) haptic.error();
    return !Object.keys(e).length;
  };

  const finish = (orderId: string, orderTotal: number, paid: boolean) => {
    addLocalOrder({ id: orderId, total: orderTotal, createdAt: Date.now(), items: lines.length, paid });
    clearCart();
    haptic.success();
    replace({ name: 'success', orderId, total: orderTotal, paid });
  };

  const openInvoice = (p: { orderId: string; total: number; link: string }) => {
    if (!tg) return;
    tg.openInvoice(p.link, (status) => {
      if (status === 'paid') finish(p.orderId, p.total, true);
      else if (status === 'cancelled' || status === 'failed') {
        haptic.warn();
        toast(t('paymentCancelled'), 'error');
      }
    });
  };

  const submit = async () => {
    if (busy) return;
    if (pending) return openInvoice(pending);
    if (!inTelegram) return toast(t('openInTelegram'), 'error');
    if (!validate()) return;
    persist('contact', { name: name.trim(), phone: phone.trim(), address: address.trim() });
    setBusy(true);
    try {
      const r = await api.order({
        lang,
        items: Object.entries(cart).map(([id, qty]) => ({ id, qty })),
        delivery,
        payment: effectivePayment,
        customer: { name, phone, address: delivery === 'delivery' ? address : '', comment },
      });
      if (r.invoiceLink) {
        const p = { orderId: r.orderId, total: r.total, link: r.invoiceLink };
        setPending(p);
        openInvoice(p);
      } else finish(r.orderId, r.total, false);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'error';
      if (code === 'item_unavailable') reload();
      haptic.error();
      toast(t(ERR[code] || 'error', { sum: money(STORE.minOrder) }), 'error');
    } finally {
      setBusy(false);
    }
  };

  const sharePhone = async () => {
    const ph = await requestPhone();
    if (ph) setPhone(ph.startsWith('+') ? ph : `+${ph}`);
  };

  return (
    <div className="page">
      <PageTitle>{t('checkoutTitle')}</PageTitle>

      {!inTelegram && (
        <div className="note note-warn">
          <AlertTriangle size={18} />
          <span>{t('openInTelegram')}</span>
        </div>
      )}

      <Section title={t('howToGet')}>
        <Segmented
          value={delivery}
          onChange={(v) => (haptic.select(), setDelivery(v))}
          options={[
            { value: 'delivery', label: t('delivery') },
            { value: 'pickup', label: t('pickup') },
          ]}
        />
        {delivery === 'pickup' && (
          <div className="card pickup-card">
            <MapPin size={20} />
            <div>
              <b>{STORE.name}</b>
              <div>{tr(STORE.address, lang)}</div>
              <div className="muted small">{tr(STORE.hours, lang)}</div>
            </div>
          </div>
        )}
      </Section>

      <Section title={t('contacts')}>
        <div className="card form">
          <label className={`field ${errors.name ? 'has-err' : ''}`}>
            <span>{t('name')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
            {errors.name && <em>{errors.name}</em>}
          </label>
          <label className={`field ${errors.phone ? 'has-err' : ''}`}>
            <span>{t('phone')}</span>
            <div className="field-row">
              <Phone size={16} className="muted" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
            </div>
            {errors.phone && <em>{errors.phone}</em>}
          </label>
          {inTelegram && tg?.isVersionAtLeast('6.9') && (
            <button className="btn btn-soft btn-sm" onClick={sharePhone}>
              <Smartphone size={16} /> {t('sharePhone')}
            </button>
          )}
          {delivery === 'delivery' && (
            <label className={`field ${errors.address ? 'has-err' : ''}`}>
              <span>{t('address')}</span>
              <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('addressPlaceholder')} maxLength={300} />
              {errors.address && <em>{errors.address}</em>}
            </label>
          )}
          <label className="field">
            <span>{t('comment')}</span>
            <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('commentPlaceholder')} maxLength={500} />
          </label>
        </div>
      </Section>

      <Section title={t('payment')}>
        <div className="list card">
          {payOptions
            .filter((o) => o.show)
            .map(({ v, icon: I, label }) => (
              <label key={v} className="radio-row">
                <I size={20} />
                <span>{t(label)}</span>
                <input type="radio" name="pay" checked={effectivePayment === v} onChange={() => (haptic.select(), setPayment(v))} />
              </label>
            ))}
        </div>
      </Section>

      {hasRx && (
        <div className="note note-warn">
          <AlertTriangle size={18} />
          <span>{t('rxNote')}</span>
        </div>
      )}

      <div className="card summary">
        <div className="sum-row">
          <span>
            {t('items')} ({lines.reduce((s, l) => s + l.qty, 0)})
          </span>
          <span>{money(subtotal)}</span>
        </div>
        {delivery === 'delivery' && (
          <div className="sum-row">
            <span>{t('delivery')}</span>
            <span className={fee ? '' : 'ok'}>{fee ? money(fee) : t('free')}</span>
          </div>
        )}
        <div className="sum-row total">
          <span>{t('total')}</span>
          <span>{money(total)}</span>
        </div>
      </div>

      <MainAction
        text={`${effectivePayment === 'online' ? t('payNow') : t('placeOrder')} · ${money(pending?.total ?? total)}`}
        onClick={submit}
        loading={busy}
        disabled={!lines.length}
      />
    </div>
  );
}
