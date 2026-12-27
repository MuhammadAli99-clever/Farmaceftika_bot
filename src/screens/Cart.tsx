import { AlertTriangle, ShoppingCart, Trash2, Truck } from 'lucide-react';
import { STORE } from '../../shared/config';
import { tr } from '../../shared/types';
import { Empty, MainAction, ProductImage, QtyStepper, useMoney } from '../components/ui';
import { useApp } from '../state';
import { confirmDialog } from '../telegram';

export function useCartLines() {
  const { cart, byId } = useApp();
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ p: byId.get(id)!, qty }))
    .filter((l) => l.p);
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
  const hasRx = lines.some((l) => l.p.rx);
  return { lines, subtotal, hasRx };
}

export function Cart() {
  const { t, lang, setQty, clearCart, setTab, push, loading } = useApp();
  const { money } = useMoney();
  const { lines, subtotal, hasRx } = useCartLines();

  if (!lines.length && !loading) {
    return (
      <div className="page">
        <h1 className="h1">{t('tabCart')}</h1>
        <Empty
          icon={ShoppingCart}
          title={t('cartEmpty')}
          hint={t('cartEmptyHint')}
          action={
            <button className="btn btn-primary" onClick={() => setTab('catalog')}>
              {t('goCatalog')}
            </button>
          }
        />
      </div>
    );
  }

  const left = STORE.freeDeliveryFrom - subtotal;
  const progress = Math.min(100, (subtotal / STORE.freeDeliveryFrom) * 100);

  return (
    <div className="page">
      <div className="row-between">
        <h1 className="h1">{t('tabCart')}</h1>
        <button className="link-btn danger" onClick={async () => (await confirmDialog(t('clearCartConfirm'))) && clearCart()}>
          <Trash2 size={16} /> {t('clearCart')}
        </button>
      </div>

      <div className="card delivery-progress">
        <div className="row-gap">
          <Truck size={18} />
          <span>{left > 0 ? t('freeDeliveryLeft', { sum: money(left) }) : t('freeDeliveryOk')}</span>
        </div>
        <div className="bar">
          <i style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="list card">
        {lines.map(({ p, qty }) => (
          <div key={p.id} className="cart-row">
            <div onClick={() => push({ name: 'product', id: p.id })}>
              <ProductImage p={p} size="sm" />
            </div>
            <div className="row-main" onClick={() => push({ name: 'product', id: p.id })}>
              <div className="row-title">
                {p.name} {p.rx && <span className="badge badge-rx inline">Rx</span>}
              </div>
              <div className="row-sub">{tr(p.form, lang)}</div>
              <div className="cart-price">{money(p.price * qty)}</div>
            </div>
            <QtyStepper qty={qty} onChange={(q) => setQty(p.id, q)} size="sm" />
          </div>
        ))}
      </div>

      {hasRx && (
        <div className="note note-warn">
          <AlertTriangle size={18} />
          <span>{t('rxNote')}</span>
        </div>
      )}

      <div className="card summary">
        <div className="sum-row">
          <span>{t('items')}</span>
          <span>{money(subtotal)}</span>
        </div>
        <div className="sum-row total">
          <span>{t('total')}</span>
          <span>{money(subtotal)}</span>
        </div>
        {subtotal < STORE.minOrder && <div className="err small">{t('minOrder', { sum: money(STORE.minOrder) })}</div>}
      </div>

      <MainAction
        text={`${t('checkout')} · ${money(subtotal)}`}
        onClick={() => push({ name: 'checkout' })}
        disabled={subtotal < STORE.minOrder}
      />
    </div>
  );
}
