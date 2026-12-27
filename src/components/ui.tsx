import { Minus, Plus, ShoppingBag, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Product } from '../../shared/types';
import { money as fmt } from '../format';
import { useApp } from '../state';
import { inTelegram, useMainButton } from '../telegram';
import { CategoryIcon, categoryColor } from './Icon';

export function ProductImage({ p, size = 'md' }: { p: Product; size?: 'sm' | 'md' | 'lg' }) {
  const [broken, setBroken] = useState(false);
  const color = categoryColor(p.category);
  const iconSize = size === 'lg' ? 64 : size === 'md' ? 36 : 22;
  return (
    <div className={`pimg pimg-${size}`} style={{ '--c': color } as React.CSSProperties}>
      {p.image && !broken ? (
        <img src={p.image} alt={p.name} loading="lazy" onError={() => setBroken(true)} />
      ) : (
        <span className="pimg-icon">
          <CategoryIcon id={p.category} size={iconSize} />
        </span>
      )}
    </div>
  );
}

export function QtyStepper({ qty, onChange, size = 'md' }: { qty: number; onChange(q: number): void; size?: 'sm' | 'md' }) {
  return (
    <div className={`stepper stepper-${size}`} onClick={(e) => e.stopPropagation()}>
      <button aria-label="-" onClick={() => onChange(qty - 1)}>
        <Minus size={size === 'sm' ? 16 : 18} />
      </button>
      <span>{qty}</span>
      <button aria-label="+" onClick={() => onChange(qty + 1)} disabled={qty >= 99}>
        <Plus size={size === 'sm' ? 16 : 18} />
      </button>
    </div>
  );
}

export function Price({ value, old }: { value: number; old?: number }) {
  const { money } = useMoney();
  return (
    <span className="price">
      <b>{money(value)}</b>
      {old && old > value ? <s>{money(old)}</s> : null}
    </span>
  );
}

export function useMoney() {
  const { lang } = useApp();
  return { money: (n: number) => fmt(n, lang) };
}

export function ProductCard({ p }: { p: Product }) {
  const { push, cart, setQty, t, toast } = useApp();
  const qty = cart[p.id] || 0;
  const discount = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return (
    <div className={`pcard ${p.inStock ? '' : 'is-out'}`} onClick={() => push({ name: 'product', id: p.id })}>
      <div className="pcard-media">
        <ProductImage p={p} />
        <div className="badges">
          {discount ? <span className="badge badge-sale">−{discount}%</span> : null}
          {p.rx ? <span className="badge badge-rx">Rx</span> : null}
        </div>
      </div>
      <div className="pcard-body">
        <div className="pcard-name">{p.name}</div>
        <div className="pcard-form">{useFormText(p)}</div>
        <div className="pcard-foot">
          {p.inStock ? <Price value={p.price} old={p.oldPrice} /> : <span className="muted small">{t('outOfStock')}</span>}
        </div>
        {p.inStock &&
          (qty ? (
            <QtyStepper qty={qty} onChange={(q) => setQty(p.id, q)} size="sm" />
          ) : (
            <button
              className="btn btn-soft btn-sm btn-block"
              onClick={(e) => {
                e.stopPropagation();
                setQty(p.id, 1);
                toast(t('added'));
              }}
            >
              <ShoppingBag size={16} /> {t('addShort')}
            </button>
          ))}
      </div>
    </div>
  );
}

function useFormText(p: Product) {
  const { lang } = useApp();
  return p.form[lang] || p.form.uz;
}

export function ProductGrid({ items }: { items: Product[] }) {
  return (
    <div className="grid">
      {items.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}

export function SkeletonGrid({ n = 4 }: { n?: number }) {
  return (
    <div className="grid">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="pcard skeleton-card">
          <div className="sk sk-img" />
          <div className="pcard-body">
            <div className="sk sk-line" />
            <div className="sk sk-line short" />
            <div className="sk sk-btn" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Section({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`section ${className}`}>
      {(title || action) && (
        <div className="section-head">
          {title ? <h2>{title}</h2> : <span />}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Cell({
  icon: I, title, subtitle, after, onClick, danger, iconColor,
}: {
  icon?: LucideIcon; title: ReactNode; subtitle?: ReactNode; after?: ReactNode; onClick?: () => void; danger?: boolean; iconColor?: string;
}) {
  return (
    <div className={`cell ${onClick ? 'cell-tap' : ''} ${danger ? 'cell-danger' : ''}`} onClick={onClick}>
      {I && (
        <span className="cell-icon" style={iconColor ? { background: iconColor } : undefined}>
          <I size={18} />
        </span>
      )}
      <div className="cell-main">
        <div className="cell-title">{title}</div>
        {subtitle && <div className="cell-sub">{subtitle}</div>}
      </div>
      {after && <div className="cell-after">{after}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange(v: T): void }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className="segmented" style={{ '--n': options.length, '--i': idx } as React.CSSProperties}>
      <span className="segmented-thumb" />
      {options.map((o) => (
        <button key={o.value} className={o.value === value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon: I, title, hint, action }: { icon: LucideIcon; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <I size={36} />
      </div>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  );
}

/** Telegram MainButton; brauzerda — sahifa pastidagi tugma. */
export function MainAction(props: { text: string; onClick: () => void; disabled?: boolean; loading?: boolean; visible?: boolean }) {
  useMainButton(props);
  if (inTelegram || props.visible === false) return null;
  return (
    <>
      <div className="mainaction-spacer" />
      <div className="mainaction">
        <button className="btn btn-primary btn-lg btn-block" onClick={props.onClick} disabled={props.disabled || props.loading}>
          {props.loading ? <span className="spinner" /> : props.text}
        </button>
      </div>
    </>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="page-title">
      <h1>{children}</h1>
      {sub && <p>{sub}</p>}
    </div>
  );
}

export function Toast() {
  const { toastMsg } = useApp();
  if (!toastMsg) return null;
  return (
    <div key={toastMsg.id} className={`toast toast-${toastMsg.kind}`}>
      {toastMsg.text}
    </div>
  );
}
