import { Home as HomeIcon, LayoutGrid, ShoppingCart, User } from 'lucide-react';
import { Toast } from './components/ui';
import { useApp, type Route, type TabName } from './state';
import { useBackButton } from './telegram';
import { Admin } from './screens/Admin';
import { AdminEdit } from './screens/AdminEdit';
import { Cart } from './screens/Cart';
import { Catalog } from './screens/Catalog';
import { Checkout } from './screens/Checkout';
import { Home } from './screens/Home';
import { Orders } from './screens/Orders';
import { Product } from './screens/Product';
import { Profile } from './screens/Profile';
import { Search } from './screens/Search';
import { Success } from './screens/Success';

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'home':
      return <Home />;
    case 'catalog':
      return <Catalog category={route.category} />;
    case 'cart':
      return <Cart />;
    case 'profile':
      return <Profile />;
    case 'search':
      return <Search q={route.q} />;
    case 'product':
      return <Product id={route.id} />;
    case 'checkout':
      return <Checkout />;
    case 'success':
      return <Success orderId={route.orderId} total={route.total} paid={route.paid} />;
    case 'orders':
      return <Orders />;
    case 'admin':
      return <Admin />;
    case 'adminEdit':
      return <AdminEdit id={route.id} />;
  }
}

const TABS: { name: TabName; icon: typeof HomeIcon; label: 'tabHome' | 'tabCatalog' | 'tabCart' | 'tabProfile' }[] = [
  { name: 'home', icon: HomeIcon, label: 'tabHome' },
  { name: 'catalog', icon: LayoutGrid, label: 'tabCatalog' },
  { name: 'cart', icon: ShoppingCart, label: 'tabCart' },
  { name: 'profile', icon: User, label: 'tabProfile' },
];

function TabBar() {
  const { tab, setTab, t, cartCount, depth } = useApp();
  return (
    <nav className="tabbar">
      {TABS.map(({ name, icon: I, label }) => (
        <button
          key={name}
          className={tab === name ? 'active' : ''}
          onClick={() => (tab === name && depth === 1 ? window.scrollTo({ top: 0, behavior: 'smooth' }) : setTab(name))}
        >
          <span className="tab-icon">
            <I size={22} strokeWidth={tab === name ? 2.4 : 2} />
            {name === 'cart' && cartCount > 0 && <i className="tab-badge">{cartCount > 99 ? '99+' : cartCount}</i>}
          </span>
          <span>{t(label)}</span>
        </button>
      ))}
    </nav>
  );
}

const NO_TABBAR = new Set<Route['name']>(['checkout', 'success', 'adminEdit', 'product']);

export default function App() {
  const { route, routeKey, depth, direction, back } = useApp();
  useBackButton(depth > 1 && route.name !== 'success' ? back : null);
  const showTabs = !NO_TABBAR.has(route.name);

  return (
    <div className={`app ${showTabs ? 'with-tabs' : ''}`}>
      <main key={routeKey} className={`screen anim-${direction}`}>
        <Screen route={route} />
      </main>
      {showTabs && <TabBar />}
      <Toast />
    </div>
  );
}
