import { Check, ListOrdered } from 'lucide-react';
import { MainAction, useMoney } from '../components/ui';
import { useApp } from '../state';

export function Success({ orderId, total, paid }: { orderId: string; total: number; paid?: boolean }) {
  const { t, setTab, push } = useApp();
  const { money } = useMoney();
  return (
    <div className="page success">
      <div className="success-badge">
        <Check size={44} strokeWidth={3} />
      </div>
      <h1>{t('orderPlaced')}</h1>
      <p className="muted">{t('orderPlacedHint')}</p>
      <div className="card success-card">
        <div className="sum-row">
          <span className="muted">{t('orderNumber')}</span>
          <b>#{orderId}</b>
        </div>
        <div className="sum-row">
          <span className="muted">{t('total')}</span>
          <b>
            {money(total)} {paid && <span className="tag tag-ok">{t('paid')}</span>}
          </b>
        </div>
      </div>
      <button className="btn btn-soft" onClick={() => (setTab('profile'), push({ name: 'orders' }))}>
        <ListOrdered size={18} /> {t('myOrders')}
      </button>
      <MainAction text={t('backHome')} onClick={() => setTab('home')} />
    </div>
  );
}
