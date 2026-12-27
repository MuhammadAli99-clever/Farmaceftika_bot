import { Clock, ListOrdered, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { STORE } from '../../shared/config';
import { LANGS, tr, type Lang } from '../../shared/types';
import { Cell, Section, Segmented } from '../components/ui';
import { LANG_FLAG } from '../i18n';
import { useApp } from '../state';
import { tg, tgUser } from '../telegram';

export function Profile() {
  const { t, lang, setLang, push, admin, localOrders } = useApp();
  const fullName = [tgUser?.first_name, tgUser?.last_name].filter(Boolean).join(' ');
  const tel = STORE.phone.replace(/[^\d+]/g, '');

  return (
    <div className="page">
      <div className="profile-card">
        {tgUser?.photo_url ? <img className="avatar avatar-lg" src={tgUser.photo_url} alt="" /> : <div className="avatar avatar-lg">{(fullName || '?').slice(0, 1)}</div>}
        <div>
          <div className="profile-name">{fullName || t('helloGuest')}</div>
          {tgUser?.username && <div className="muted">@{tgUser.username}</div>}
        </div>
      </div>

      <Section title={t('language')}>
        <Segmented<Lang>
          value={lang}
          onChange={setLang}
          options={LANGS.map((l) => ({ value: l, label: `${LANG_FLAG[l]} ${l.toUpperCase()}` }))}
        />
      </Section>

      <Section>
        <div className="list card">
          <Cell icon={ListOrdered} iconColor="#3b82f6" title={t('myOrders')} after={localOrders.length || undefined} onClick={() => push({ name: 'orders' })} />
          {admin.isAdmin && <Cell icon={ShieldCheck} iconColor="#8b5cf6" title={t('adminPanel')} onClick={() => push({ name: 'admin' })} />}
        </div>
      </Section>

      <Section title={t('aboutStore')}>
        <div className="list card">
          <Cell icon={MapPin} iconColor="#10b981" title={STORE.name} subtitle={tr(STORE.address, lang)} />
          <Cell icon={Clock} iconColor="#f59e0b" title={t('workHours')} subtitle={tr(STORE.hours, lang)} />
          <Cell
            icon={Phone}
            iconColor="#ef4444"
            title={t('callUs')}
            subtitle={STORE.phone}
            onClick={() => (tg ? tg.openLink(`tel:${tel}`) : (window.location.href = `tel:${tel}`))}
          />
        </div>
      </Section>

      <p className="disclaimer">{t('disclaimer')}</p>
    </div>
  );
}
