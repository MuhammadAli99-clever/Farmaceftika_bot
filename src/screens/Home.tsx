import { ChevronRight, Languages, Search, Truck, BookOpen } from 'lucide-react';
import { CATEGORIES, STORE } from '../../shared/config';
import { LANGS, tr } from '../../shared/types';
import { CategoryIcon } from '../components/Icon';
import { Empty, ProductGrid, Section, SkeletonGrid, useMoney } from '../components/ui';
import { useApp } from '../state';
import { tgUser } from '../telegram';
import { WifiOff } from 'lucide-react';

export function Home() {
  const { t, lang, setLang, products, loading, loadError, reload, push, setTab } = useApp();
  const { money } = useMoney();
  const popular = products.filter((p) => p.popular && p.inStock).slice(0, 8);
  const nextLang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];

  return (
    <div className="page">
      <header className="home-head">
        <div className="avatar">{(tgUser?.first_name || STORE.name).slice(0, 1).toUpperCase()}</div>
        <div className="home-hello">
          <div className="home-hello-title">{tgUser ? `${t('hello')}, ${tgUser.first_name}!` : `${t('helloGuest')}!`}</div>
          <div className="muted small">{t('subtitle')}</div>
        </div>
        <button className="chip-btn" onClick={() => setLang(nextLang)} aria-label={t('language')}>
          <Languages size={16} /> {lang.toUpperCase()}
        </button>
      </header>

      <button className="search-fake" onClick={() => push({ name: 'search' })}>
        <Search size={18} />
        <span>{t('searchPlaceholder')}</span>
      </button>

      <div className="promo-row">
        <div className="promo promo-green" onClick={() => setTab('catalog')}>
          <Truck size={26} />
          <div>
            <b>{t('promoTitle')}</b>
            <span>{t('promoText', { sum: money(STORE.freeDeliveryFrom) })}</span>
          </div>
        </div>
        <div className="promo promo-blue" onClick={() => push({ name: 'search' })}>
          <BookOpen size={26} />
          <div>
            <b>{t('promoTitle2')}</b>
            <span>{t('promoText2')}</span>
          </div>
        </div>
      </div>

      <Section
        title={t('categories')}
        action={
          <button className="link-btn" onClick={() => setTab('catalog')}>
            {t('seeAll')} <ChevronRight size={16} />
          </button>
        }
      >
        <div className="cat-scroll">
          {CATEGORIES.map((c) => (
            <button key={c.id} className="cat-tile" onClick={() => setTab('catalog', { category: c.id })}>
              <span className="cat-icon" style={{ '--c': c.color } as React.CSSProperties}>
                <CategoryIcon id={c.id} />
              </span>
              <span className="cat-name">{tr(c.name, lang)}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title={t('popular')}>
        {loading ? (
          <SkeletonGrid n={4} />
        ) : loadError ? (
          <Empty
            icon={WifiOff}
            title={t('networkError')}
            action={
              <button className="btn btn-soft" onClick={reload}>
                {t('retry')}
              </button>
            }
          />
        ) : (
          <ProductGrid items={popular} />
        )}
      </Section>

      <p className="disclaimer">{t('disclaimer')}</p>
    </div>
  );
}
