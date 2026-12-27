import { AlertTriangle, ArrowDownRight, BadgeCheck, ChevronDown, CircleSlash, FlaskConical, Info } from 'lucide-react';
import { useMemo } from 'react';
import { CATEGORIES } from '../../shared/config';
import { tr, type Product as P } from '../../shared/types';
import { Empty, Price, ProductImage, QtyStepper, Section, MainAction, useMoney } from '../components/ui';
import { useApp } from '../state';
import { haptic } from '../telegram';

const INFO: { key: keyof P & ('description' | 'indications' | 'dosage' | 'contraindications' | 'sideEffects' | 'storage') }[] = [
  { key: 'description' },
  { key: 'indications' },
  { key: 'dosage' },
  { key: 'contraindications' },
  { key: 'sideEffects' },
  { key: 'storage' },
];

export function Product({ id }: { id: string }) {
  const { t, lang, byId, products, cart, setQty, push, setTab } = useApp();
  const { money } = useMoney();
  const p = byId.get(id);

  const analogs = useMemo(() => {
    if (!p) return [];
    const subst = p.substance?.toLowerCase();
    const explicit = new Set(p.analogs || []);
    return products
      .filter((x) => x.id !== p.id && ((subst && x.substance?.toLowerCase() === subst) || explicit.has(x.id) || x.analogs?.includes(p.id)))
      .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.price - b.price);
  }, [p, products]);

  const qty = p ? cart[p.id] || 0 : 0;

  const main = !p
    ? null
    : qty > 0
      ? { text: `${t('tabCart')} · ${money(Object.entries(cart).reduce((s, [i, q]) => s + (byId.get(i)?.price || 0) * q, 0))}`, onClick: () => setTab('cart') }
      : { text: `${t('addToCart')} · ${money(p.price)}`, onClick: () => (setQty(p.id, 1), haptic.success()) };

  if (!p) return <Empty icon={CircleSlash} title={t('nothingFound')} />;
  const cat = CATEGORIES.find((c) => c.id === p.category);
  const discount = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

  return (
    <div className="page product-page">
      <div className="product-hero">
        <ProductImage p={p} size="lg" />
        <div className="badges">
          {discount ? <span className="badge badge-sale">−{discount}%</span> : null}
        </div>
      </div>

      <div className="product-head">
        <div className="tags">
          {cat && (
            <button className="tag" onClick={() => setTab('catalog', { category: cat.id })}>
              {tr(cat.name, lang)}
            </button>
          )}
          <span className={`tag ${p.rx ? 'tag-rx' : 'tag-otc'}`}>{p.rx ? t('rx') : t('otc')}</span>
          <span className={`tag ${p.inStock ? 'tag-ok' : 'tag-out'}`}>{p.inStock ? t('inStock') : t('outOfStock')}</span>
        </div>
        <h1 className="product-name">{p.name}</h1>
        <div className="muted">{tr(p.form, lang)}</div>
        <div className="product-price-row">
          <Price value={p.price} old={p.oldPrice} />
          {p.inStock && qty > 0 && <QtyStepper qty={qty} onChange={(q) => setQty(p.id, q)} />}
        </div>
      </div>

      {p.rx && (
        <div className="note note-warn">
          <AlertTriangle size={18} />
          <span>{t('rxNote')}</span>
        </div>
      )}

      <div className="card facts">
        {p.substance && (
          <div className="fact" onClick={() => push({ name: 'search', q: p.substance })}>
            <FlaskConical size={18} />
            <div>
              <span className="muted small">{t('substance')}</span>
              <b className="link">{p.substance}</b>
            </div>
          </div>
        )}
        {p.manufacturer && (
          <div className="fact">
            <BadgeCheck size={18} />
            <div>
              <span className="muted small">{t('manufacturer')}</span>
              <b>
                {p.manufacturer}
                {p.country ? `, ${tr(p.country, lang)}` : ''}
              </b>
            </div>
          </div>
        )}
      </div>

      <div className="card accordion">
        {INFO.filter(({ key }) => tr(p[key], lang)).map(({ key }, i) => (
          <details key={key} open={i < 2} onToggle={() => haptic.select()}>
            <summary>
              {t(key)}
              <ChevronDown size={18} className="chev" />
            </summary>
            <p>{tr(p[key], lang)}</p>
          </details>
        ))}
      </div>

      {analogs.length > 0 && (
        <Section title={t('analogs')}>
          <p className="muted small section-hint">{t('analogsHint')}</p>
          <div className="list card">
            {analogs.map((a) => {
              const diff = p.price - a.price;
              return (
                <div key={a.id} className="row-item" onClick={() => push({ name: 'product', id: a.id })}>
                  <ProductImage p={a} size="sm" />
                  <div className="row-main">
                    <div className="row-title">{a.name}</div>
                    <div className="row-sub">{tr(a.form, lang)}</div>
                  </div>
                  <div className="row-after col">
                    {a.inStock ? <Price value={a.price} /> : <span className="muted small">{t('outOfStock')}</span>}
                    {a.inStock && diff > 0 && (
                      <span className="saving">
                        <ArrowDownRight size={12} /> {money(diff)} {t('cheaper')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      <div className="note note-info">
        <Info size={18} />
        <span>{t('disclaimer')}</span>
      </div>

      {main && <MainAction text={main.text} onClick={main.onClick} visible={p.inStock} />}
    </div>
  );
}
