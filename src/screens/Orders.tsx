import { ListOrdered } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Order } from '../../shared/types';
import { api } from '../api';
import { Empty, PageTitle, useMoney } from '../components/ui';
import { dateTime } from '../format';
import type { TKey } from '../i18n';
import { useApp } from '../state';
import { inTelegram } from '../telegram';

export function StatusTag({ status, paid }: { status: Order['status']; paid?: boolean }) {
  const { t } = useApp();
  return (
    <span className="tags">
      <span className={`tag st-${status}`}>{t(`status_${status}` as TKey)}</span>
      {paid && <span className="tag tag-ok">{t('paid')}</span>}
    </span>
  );
}

export function Orders() {
  const { t, lang, localOrders } = useApp();
  const { money } = useMoney();
  const [remote, setRemote] = useState<Order[] | null>(null);

  useEffect(() => {
    if (!inTelegram) return;
    api
      .myOrders()
      .then((r) => r.storage && setRemote(r.orders))
      .catch(() => {});
  }, []);

  const rows = remote
    ? remote.map((o) => ({ id: o.id, total: o.total, createdAt: o.createdAt, items: o.items.length, status: o.status, paid: o.paid }))
    : localOrders.map((o) => ({ ...o, status: undefined as Order['status'] | undefined }));

  return (
    <div className="page">
      <PageTitle sub={remote ? undefined : t('ordersLocalHint')}>{t('myOrders')}</PageTitle>
      {rows.length ? (
        <div className="list card">
          {rows.map((o) => (
            <div key={o.id} className="row-item">
              <div className="order-num">#{o.id}</div>
              <div className="row-main">
                <div className="row-title">{money(o.total)}</div>
                <div className="row-sub">
                  {dateTime(o.createdAt, lang)} · {o.items} {t('qty')}
                </div>
              </div>
              <div className="row-after">{o.status ? <StatusTag status={o.status} paid={o.paid} /> : o.paid ? <span className="tag tag-ok">{t('paid')}</span> : null}</div>
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={ListOrdered} title={t('noOrders')} />
      )}
    </div>
  );
}
