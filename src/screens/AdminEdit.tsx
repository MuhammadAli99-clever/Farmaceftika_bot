import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES } from '../../shared/config';
import { LANGS, tr, type I18n, type Lang, type Product } from '../../shared/types';
import { api } from '../api';
import { MainAction, PageTitle, Section, Segmented } from '../components/ui';
import type { TKey } from '../i18n';
import { useApp } from '../state';
import { confirmDialog, haptic } from '../telegram';

const TEXT_FIELDS: (keyof Product & TKey)[] = ['description', 'indications', 'dosage', 'contraindications', 'sideEffects', 'storage'];

const blank = (): Product => ({
  id: '',
  name: '',
  category: CATEGORIES[0].id,
  form: { uz: '' },
  price: 0,
  rx: false,
  inStock: true,
});

export function AdminEdit({ id }: { id?: string }) {
  const { t, lang, byId, setProducts, back, toast, admin } = useApp();
  const [p, setP] = useState<Product>(() => (id && byId.get(id) ? structuredClone(byId.get(id)!) : blank()));
  const [tl, setTl] = useState<Lang>('uz');
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const setText = (k: keyof Product, v: string) =>
    setP((x) => ({ ...x, [k]: { ...((x[k] as I18n) || { uz: '' }), [tl]: v } }));
  const getText = (k: keyof Product) => ((p[k] as I18n | undefined)?.[tl] as string) || '';

  const save = async () => {
    if (!admin.storage) return toast(t('storageOff'), 'error');
    if (!p.name.trim()) return toast(`${t('name')}: ${t('required')}`, 'error');
    setBusy(true);
    try {
      const r = await api.upsert(p);
      setProducts(r.products);
      haptic.success();
      toast(t('saved'));
      back();
    } catch {
      toast(t('error'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirmDialog(t('deleteConfirm')))) return;
    try {
      const r = await api.remove(p.id);
      setProducts(r.products);
      toast(t('deleted'));
      back();
    } catch {
      toast(t('error'), 'error');
    }
  };

  return (
    <div className="page">
      <PageTitle>{id ? t('editProduct') : t('addProduct')}</PageTitle>

      <div className="card form">
        <label className="field">
          <span>{t('name')}</span>
          <input value={p.name} onChange={(e) => set('name', e.target.value)} maxLength={120} />
        </label>
        <label className="field">
          <span>{t('substance')}</span>
          <input value={p.substance || ''} onChange={(e) => set('substance', e.target.value)} placeholder="Paracetamol" maxLength={120} />
        </label>
        <label className="field">
          <span>{t('category')}</span>
          <select value={p.category} onChange={(e) => set('category', e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {tr(c.name, lang)}
              </option>
            ))}
          </select>
        </label>
        <div className="field-2">
          <label className="field">
            <span>{t('price')}</span>
            <input type="number" inputMode="numeric" value={p.price || ''} onChange={(e) => set('price', Number(e.target.value))} />
          </label>
          <label className="field">
            <span>{t('oldPrice')}</span>
            <input type="number" inputMode="numeric" value={p.oldPrice || ''} onChange={(e) => set('oldPrice', Number(e.target.value) || undefined)} />
          </label>
        </div>
        <label className="field">
          <span>{t('manufacturer')}</span>
          <input value={p.manufacturer || ''} onChange={(e) => set('manufacturer', e.target.value)} maxLength={120} />
        </label>
        <label className="field">
          <span>{t('image')}</span>
          <input value={p.image || ''} onChange={(e) => set('image', e.target.value)} type="url" inputMode="url" placeholder="https://" />
        </label>
        <div className="checks">
          <label className="check">
            <input type="checkbox" checked={p.inStock} onChange={(e) => set('inStock', e.target.checked)} /> {t('inStock')}
          </label>
          <label className="check">
            <input type="checkbox" checked={p.rx} onChange={(e) => set('rx', e.target.checked)} /> {t('rx')}
          </label>
          <label className="check">
            <input type="checkbox" checked={!!p.popular} onChange={(e) => set('popular', e.target.checked)} /> {t('popularFlag')}
          </label>
        </div>
      </div>

      <Section title={t('translationsFor')}>
        <Segmented<Lang> value={tl} onChange={setTl} options={LANGS.map((l) => ({ value: l, label: l.toUpperCase() }))} />
        <div className="card form">
          <label className="field">
            <span>{t('form')}</span>
            <input value={getText('form')} onChange={(e) => setText('form', e.target.value)} placeholder="Tabletka 500 mg, №10" />
          </label>
          {TEXT_FIELDS.map((k) => (
            <label key={k} className="field">
              <span>{t(k)}</span>
              <textarea rows={2} value={getText(k)} onChange={(e) => setText(k, e.target.value)} />
            </label>
          ))}
        </div>
      </Section>

      {id && (
        <button className="btn btn-danger btn-block" onClick={remove}>
          <Trash2 size={18} /> {t('delete')}
        </button>
      )}

      <MainAction text={t('save')} onClick={save} loading={busy} />
    </div>
  );
}
