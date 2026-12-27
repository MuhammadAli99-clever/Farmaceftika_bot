import { Clock, SearchX, X, Search as SearchIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES } from '../../shared/config';
import type { I18n, Product } from '../../shared/types';
import { Empty, Price, ProductImage } from '../components/ui';
import { load, norm, persist } from '../format';
import { useApp } from '../state';

const QUICK: Record<string, string[]> = {
  uz: ['Isitma', "Yo'tal", 'Allergiya', 'Vitamin', "Bosh og'rig'i", 'Diareya'],
  ru: ['Температура', 'Кашель', 'Аллергия', 'Витамин', 'Головная боль', 'Диарея'],
  en: ['Fever', 'Cough', 'Allergy', 'Vitamin', 'Headache', 'Diarrhoea'],
};

const all = (x?: I18n) => (x ? [x.uz, x.ru, x.en].filter(Boolean).join(' ') : '');

function haystack(p: Product): { strong: string; weak: string } {
  const cat = CATEGORIES.find((c) => c.id === p.category);
  return {
    strong: norm(`${p.name} ${p.substance || ''}`),
    weak: norm(`${all(p.indications)} ${all(p.description)} ${all(cat?.name)} ${p.manufacturer || ''}`),
  };
}

export function Search({ q: initial = '' }: { q?: string }) {
  const { t, lang, products, push } = useApp();
  const [q, setQ] = useState(initial);
  const [recent, setRecent] = useState<string[]>(() => load('recent', []));
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!initial) setTimeout(() => input.current?.focus(), 250);
  }, [initial]);

  const index = useMemo(() => products.map((p) => ({ p, h: haystack(p) })), [products]);

  const results = useMemo(() => {
    const words = norm(q).split(/\s+/).filter((w) => w.length > 0);
    if (!words.length) return [];
    return index
      .map(({ p, h }) => {
        let score = 0;
        for (const w of words) {
          if (h.strong.includes(w)) score += h.strong.startsWith(w) ? 4 : 3;
          else if (h.weak.includes(w)) score += 1;
          else return null;
        }
        return { p, score: score + (p.inStock ? 0.5 : 0) };
      })
      .filter((x): x is { p: Product; score: number } => !!x)
      .sort((a, b) => b.score - a.score || a.p.price - b.p.price)
      .map((x) => x.p);
  }, [q, index]);

  const remember = (term: string) => {
    const v = term.trim();
    if (v.length < 2) return;
    const next = [v, ...recent.filter((r) => r.toLowerCase() !== v.toLowerCase())].slice(0, 6);
    setRecent(next);
    persist('recent', next);
  };

  const open = (p: Product) => {
    remember(q);
    push({ name: 'product', id: p.id });
  };

  return (
    <div className="page">
      <div className="search-bar">
        <SearchIcon size={18} />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (remember(q), input.current?.blur())}
          placeholder={t('searchPlaceholder')}
          enterKeyHint="search"
          autoComplete="off"
        />
        {q && (
          <button className="icon-btn-sm" onClick={() => (setQ(''), input.current?.focus())} aria-label={t('close')}>
            <X size={16} />
          </button>
        )}
      </div>

      {!q.trim() ? (
        <>
          {recent.length > 0 && (
            <div className="section">
              <div className="section-head">
                <h2>{t('recent')}</h2>
              </div>
              <div className="list">
                {recent.map((r) => (
                  <button key={r} className="recent-row" onClick={() => setQ(r)}>
                    <Clock size={16} /> {r}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="section">
            <div className="section-head">
              <h2>{t('quickSearch')}</h2>
            </div>
            <div className="chips wrap">
              {QUICK[lang].map((w) => (
                <button key={w} className="chip" onClick={() => setQ(w)}>
                  {w}
                </button>
              ))}
            </div>
          </div>
        </>
      ) : results.length ? (
        <>
          <div className="muted small count">{t('found', { n: results.length })}</div>
          <div className="list card">
            {results.map((p) => (
              <div key={p.id} className="row-item" onClick={() => open(p)}>
                <ProductImage p={p} size="sm" />
                <div className="row-main">
                  <div className="row-title">
                    {p.name} {p.rx && <span className="badge badge-rx inline">Rx</span>}
                  </div>
                  <div className="row-sub">{p.substance || p.form[lang] || p.form.uz}</div>
                </div>
                <div className="row-after">
                  {p.inStock ? <Price value={p.price} /> : <span className="muted small">{t('outOfStock')}</span>}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <Empty icon={SearchX} title={t('nothingFound')} hint={t('nothingFoundHint')} />
      )}
    </div>
  );
}
