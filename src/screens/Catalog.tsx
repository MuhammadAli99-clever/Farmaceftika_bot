import { PackageSearch, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORIES } from '../../shared/config';
import { tr } from '../../shared/types';
import { CategoryIcon } from '../components/Icon';
import { Empty, ProductGrid, SkeletonGrid } from '../components/ui';
import { useApp } from '../state';
import { haptic } from '../telegram';

type Sort = 'popular' | 'cheap' | 'expensive' | 'name';

export function Catalog({ category }: { category?: string }) {
  const { t, lang, products, loading, push, replace } = useApp();
  const [onlyOtc, setOnlyOtc] = useState(false);
  const [onlyStock, setOnlyStock] = useState(false);
  const [sort, setSort] = useState<Sort>('popular');

  const items = useMemo(() => {
    let list = products.filter(
      (p) => (!category || p.category === category) && (!onlyOtc || !p.rx) && (!onlyStock || p.inStock),
    );
    const cmp: Record<Sort, (a: typeof list[0], b: typeof list[0]) => number> = {
      popular: (a, b) => Number(b.inStock) - Number(a.inStock) || Number(!!b.popular) - Number(!!a.popular),
      cheap: (a, b) => a.price - b.price,
      expensive: (a, b) => b.price - a.price,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    list = [...list].sort(cmp[sort]);
    return list;
  }, [products, category, onlyOtc, onlyStock, sort]);

  const pick = (id?: string) => {
    haptic.select();
    replace({ name: 'catalog', category: id });
  };

  return (
    <div className="page">
      <div className="catalog-head">
        <div className="row-between">
          <h1 className="h1">{category ? tr(CATEGORIES.find((c) => c.id === category)?.name, lang) : t('tabCatalog')}</h1>
          <button className="icon-btn" onClick={() => push({ name: 'search' })} aria-label="search">
            <Search size={20} />
          </button>
        </div>
        <div className="chips">
          <button className={`chip ${!category ? 'active' : ''}`} onClick={() => pick(undefined)}>
            {t('all')}
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className={`chip ${category === c.id ? 'active' : ''}`} onClick={() => pick(c.id)}>
              <CategoryIcon id={c.id} size={15} /> {tr(c.name, lang)}
            </button>
          ))}
        </div>
        <div className="filters">
          <button className={`toggle ${onlyOtc ? 'on' : ''}`} onClick={() => (haptic.select(), setOnlyOtc(!onlyOtc))}>
            {t('onlyOtc')}
          </button>
          <button className={`toggle ${onlyStock ? 'on' : ''}`} onClick={() => (haptic.select(), setOnlyStock(!onlyStock))}>
            {t('onlyInStock')}
          </button>
          <select className="select-sm" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('sort')}>
            <option value="popular">{t('sortPopular')}</option>
            <option value="cheap">{t('sortCheap')}</option>
            <option value="expensive">{t('sortExpensive')}</option>
            <option value="name">{t('sortName')}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <SkeletonGrid n={6} />
      ) : items.length ? (
        <>
          <div className="muted small count">{t('found', { n: items.length })}</div>
          <ProductGrid items={items} />
        </>
      ) : (
        <Empty icon={PackageSearch} title={t('nothingFound')} />
      )}
    </div>
  );
}
