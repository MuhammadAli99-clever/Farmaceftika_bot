import { Database, Inbox, Plus, Search as SearchIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Order, OrderStatus, Product } from '../../shared/types';
import { api } from '../api';
import { Empty, PageTitle, ProductImage, Segmented, useMoney } from '../components/ui';
import { dateTime, norm } from '../format';
import type { TKey } from '../i18n';
import { useApp } from '../state';
import { haptic } from '../telegram';
import { StatusTag } from './Orders';

const STATUSES: OrderStatus[] = ['new', 'confirmed', 'delivering', 'ready', 'done', 'cancelled'];

export function Admin() {
  const { t, admin } = useApp();
  const [tab, setTab] = useState<'products' | 'orders'>('products');
  return (
    <div className="page">
      <PageTitle>{t('adminPanel')}</PageTitle>
      {!admin.storage && (
        <div className="note note-info">
          <Database size={18} />
          <span>{t('storageOff')}</span>
        </div>
      )}
      <Segmented
        value={tab}
        onChange={(v) => (haptic.select(), setTab(v))}
        options={[
          { value: 'products', label: t('products') },
          { value: 'orders', label: t('orders') },
        ]}
      />
      {tab === 'products' ? <AdminProducts /> : <AdminOrders />}
    </div>
  );
}

function AdminProducts() {
  const { t, lang, products, setProducts, push, admin, toast } = useApp();
  const { money } = useMoney();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const w = norm(q);
    return w ? products.filter((p) => norm(`${p.name} ${p.substance || ''}`).includes(w)) : products;
  }, [products, q]);

  const toggleStock = async (p: Product) => {
    if (!admin.storage) return toast(t('storageOff'), 'error');
    haptic.select();
    const next = { ...p, inStock: !p.inStock };
    setProducts(products.map((x) => (x.id === p.id ? next : x)));
    try {
      const r = await api.upsert(next);
      setProducts(r.products);
    } catch {
      setProducts(products);
      toast(t('error'), 'error');
    }
  };

  return (
    <>
      <div className="search-bar compact">
        <SearchIcon size={16} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPlaceholder')} />
      </div>
      <div className="list card admin-list">
        {list.map((p) => (
          <div key={p.id} className="row-item" onClick={() => push({ name: 'adminEdit', id: p.id })}>
            <ProductImage p={p} size="sm" />
            <div className="row-main">
              <div className="row-title">{p.name}</div>
              <div className="row-sub">
                {money(p.price)} · {p.form[lang] || p.form.uz}
              </div>
            </div>
            <label className="switch" onClick={(e) => e.stopPropagation()}>
              <input type="checkbox" checked={p.inStock} onChange={() => toggleStock(p)} />
              <i />
            </label>
          </div>
        ))}
      </div>
      <button className="fab" onClick={() => push({ name: 'adminEdit' })} aria-label={t('addProduct')}>
        <Plus size={26} />
      </button>
    </>
  );
}

function AdminOrders() {
  const { t, lang, toast } = useApp();
  const { money } = useMoney();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [storage, setStorage] = useState(true);

  useEffect(() => {
    api
      .adminOrders()
      .then((r) => (setOrders(r.orders), setStorage(r.storage)))
      .catch(() => (setOrders([]), toast(t('error'), 'error')));
  }, [t, toast]);

  const change = async (o: Order, status: OrderStatus) => {
    try {
      const r = await api.setStatus(o.id, status);
      setOrders((prev) => prev?.map((x) => (x.id === o.id ? r.order : x)) || null);
      haptic.success();
    } catch {
      toast(t('error'), 'error');
    }
  };

  if (!orders) return <div className="center-pad"><span className="spinner dark" /></div>;
  if (!storage) return <Empty icon={Inbox} title={t('orders')} hint={t('storageOff')} />;
  if (!orders.length) return <Empty icon={Inbox} title={t('noOrders')} />;

  return (
    <div className="orders-admin">
      {orders.map((o) => (
        <div key={o.id} className="card order-card">
          <div className="row-between">
            <b>#{o.id}</b>
            <StatusTag status={o.status} paid={o.paid} />
          </div>
          <div className="muted small">
            {dateTime(o.createdAt, lang)} · {o.customer.name} · {o.customer.phone}
          </div>
          <div className="small">{o.delivery === 'delivery' ? `🚚 ${o.customer.address}` : `🏪 ${t('pickup')}`}</div>
          <ul className="order-items">
            {o.items.map((it) => (
              <li key={it.id}>
                {it.name} × {it.qty}
              </li>
            ))}
          </ul>
          <div className="row-between">
            <b>{money(o.total)}</b>
            <select className="select-sm" value={o.status} onChange={(e) => change(o, e.target.value as OrderStatus)}>
              {o.status === 'pending_payment' && <option value="pending_payment">{t('status_pending_payment')}</option>}
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status_${s}` as TKey)}
                </option>
              ))}
            </select>
          </div>
        </div>
      ))}
    </div>
  );
}
