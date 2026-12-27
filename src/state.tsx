import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CatalogResponse, Lang, Product } from '../shared/types';
import { LANGS } from '../shared/types';
import { api } from './api';
import { load, persist } from './format';
import { translate, type TKey } from './i18n';
import { haptic, inTelegram, tg, tgUser } from './telegram';

// ---------------- Navigatsiya ----------------

export type TabName = 'home' | 'catalog' | 'cart' | 'profile';
export type Route =
  | { name: 'home' }
  | { name: 'catalog'; category?: string }
  | { name: 'cart' }
  | { name: 'profile' }
  | { name: 'search'; q?: string }
  | { name: 'product'; id: string }
  | { name: 'checkout' }
  | { name: 'success'; orderId: string; total: number; paid?: boolean }
  | { name: 'orders' }
  | { name: 'admin' }
  | { name: 'adminEdit'; id?: string };

type Entry = { route: Route; key: number; scroll: number };

export interface LocalOrder {
  id: string;
  total: number;
  createdAt: number;
  items: number;
  paid?: boolean;
}

interface Ctx {
  lang: Lang;
  setLang(l: Lang): void;
  t(key: TKey, vars?: Record<string, string | number>): string;

  products: Product[];
  setProducts(p: Product[]): void;
  features: CatalogResponse['features'];
  loading: boolean;
  loadError: boolean;
  reload(): void;
  byId: Map<string, Product>;

  cart: Record<string, number>;
  cartCount: number;
  setQty(id: string, qty: number): void;
  clearCart(): void;

  admin: { isAdmin: boolean; storage: boolean };
  localOrders: LocalOrder[];
  addLocalOrder(o: LocalOrder): void;

  route: Route;
  routeKey: number;
  depth: number;
  direction: 'forward' | 'back' | 'none';
  tab: TabName;
  push(r: Route): void;
  replace(r: Route): void;
  back(): void;
  setTab(t: TabName, params?: Partial<Extract<Route, { name: TabName }>>): void;

  toast(msg: string, kind?: 'ok' | 'error'): void;
  toastMsg: { text: string; kind: 'ok' | 'error'; id: number } | null;
}

const AppContext = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppContext);

function initialLang(): Lang {
  const saved = load<Lang | null>('lang', null);
  if (saved && LANGS.includes(saved)) return saved;
  const code = tgUser?.language_code || navigator.language || 'uz';
  if (code.startsWith('ru')) return 'ru';
  if (code.startsWith('en')) return 'en';
  return 'uz';
}

let keySeq = 1;

export function AppProvider({ children }: { children: ReactNode }) {
  // --- til ---
  const [lang, setLangState] = useState<Lang>(initialLang);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    persist('lang', l);
    document.documentElement.lang = l;
    haptic.select();
  }, []);
  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);

  // --- katalog ---
  const [products, setProducts] = useState<Product[]>([]);
  const [features, setFeatures] = useState<CatalogResponse['features']>({ onlinePayment: false, storage: false, bot: false });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    api
      .catalog()
      .then((d) => {
        setProducts(d.products);
        setFeatures(d.features);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);
  useEffect(reload, [reload]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // --- admin ---
  const [admin, setAdmin] = useState({ isAdmin: false, storage: false });
  useEffect(() => {
    if (!inTelegram) return;
    api.me().then((r) => setAdmin({ isAdmin: r.isAdmin, storage: r.storage })).catch(() => {});
  }, []);

  // --- savat ---
  const [cart, setCart] = useState<Record<string, number>>(() => load('cart', {}));
  useEffect(() => persist('cart', cart), [cart]);
  // Katalog yuklangach, mavjud bo'lmagan mahsulotlarni savatdan olib tashlaymiz
  useEffect(() => {
    if (!products.length) return;
    setCart((c) => {
      const next = Object.fromEntries(Object.entries(c).filter(([id]) => byId.get(id)?.inStock));
      return Object.keys(next).length === Object.keys(c).length ? c : next;
    });
  }, [products, byId]);
  const setQty = useCallback((id: string, qty: number) => {
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(qty, 99);
      return next;
    });
    haptic.tap();
  }, []);
  const clearCart = useCallback(() => setCart({}), []);
  const cartCount = useMemo(() => Object.values(cart).reduce((a, b) => a + b, 0), [cart]);

  useEffect(() => {
    if (!tg || !inTelegram) return;
    if (cartCount > 0) tg.enableClosingConfirmation();
    else tg.disableClosingConfirmation();
  }, [cartCount]);

  // --- mahalliy buyurtmalar ---
  const [localOrders, setLocalOrders] = useState<LocalOrder[]>(() => load('orders', []));
  const addLocalOrder = useCallback((o: LocalOrder) => {
    setLocalOrders((prev) => {
      const next = [o, ...prev.filter((x) => x.id !== o.id)].slice(0, 50);
      persist('orders', next);
      return next;
    });
  }, []);

  // --- navigatsiya ---
  const [stack, setStack] = useState<Entry[]>([{ route: { name: 'home' }, key: 0, scroll: 0 }]);
  const [direction, setDirection] = useState<'forward' | 'back' | 'none'>('none');
  const restoreScroll = useRef<number | null>(null);

  const push = useCallback((r: Route) => {
    setDirection('forward');
    setStack((s) => {
      const copy = [...s];
      copy[copy.length - 1] = { ...copy[copy.length - 1], scroll: window.scrollY };
      return [...copy, { route: r, key: keySeq++, scroll: 0 }];
    });
    restoreScroll.current = 0;
  }, []);
  const replace = useCallback((r: Route) => {
    setDirection('none');
    setStack((s) => [...s.slice(0, -1), { route: r, key: keySeq++, scroll: 0 }]);
    restoreScroll.current = 0;
  }, []);
  const back = useCallback(() => {
    setDirection('back');
    setStack((s) => {
      if (s.length <= 1) return s;
      restoreScroll.current = s[s.length - 2].scroll;
      return s.slice(0, -1);
    });
  }, []);
  const setTab = useCallback((name: TabName, params?: object) => {
    setDirection('none');
    haptic.select();
    setStack([{ route: { name, ...(params || {}) } as Route, key: keySeq++, scroll: 0 }]);
    restoreScroll.current = 0;
  }, []);

  useLayoutEffect(() => {
    if (restoreScroll.current !== null) {
      window.scrollTo(0, restoreScroll.current);
      restoreScroll.current = null;
    }
  }, [stack]);

  // --- toast ---
  const [toastMsg, setToastMsg] = useState<Ctx['toastMsg']>(null);
  const toastTimer = useRef<number>();
  const toast = useCallback((text: string, kind: 'ok' | 'error' = 'ok') => {
    window.clearTimeout(toastTimer.current);
    setToastMsg({ text, kind, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const top = stack[stack.length - 1];
  const value: Ctx = {
    lang,
    setLang,
    t,
    products,
    setProducts,
    features,
    loading,
    loadError,
    reload,
    byId,
    cart,
    cartCount,
    setQty,
    clearCart,
    admin,
    localOrders,
    addLocalOrder,
    route: top.route,
    routeKey: top.key,
    depth: stack.length,
    direction,
    tab: stack[0].route.name as TabName,
    push,
    replace,
    back,
    setTab,
    toast,
    toastMsg,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
