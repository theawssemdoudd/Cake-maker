import { useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CakeStudio } from './components/CakeStudio';
import { Header } from './components/Header';
import { Storefront } from './components/Storefront';
import {
  DEFAULT_CAKE_CONFIG,
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
  calculateCakePrice,
  describeCakeSummary,
} from './data/catalog';
import type {
  AppView,
  CakeConfig,
  CartItem,
  OrderRecord,
  ReadyCake,
  SavedDesign,
} from './types/cake';

const STORAGE_CART = 'dar_ganache_cart_v1';
const STORAGE_SAVED = 'dar_ganache_saved_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [view, setView] = useState<AppView>('home');
  const [cakeConfig, setCakeConfig] = useState<CakeConfig>({ ...DEFAULT_CAKE_CONFIG });
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(STORAGE_CART, []));
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>(() =>
    readStorage<SavedDesign[]>(STORAGE_SAVED, []),
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    } catch {
      // Ignore quota errors on large snapshot thumbnails
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED, JSON.stringify(savedDesigns));
    } catch {
      // Ignore quota errors
    }
  }, [savedDesigns]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const handleNavigate = (nextView: AppView, sectionId?: string) => {
    setView(nextView);
    if (nextView === 'home' && sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenStudio = (initialConfig?: CakeConfig) => {
    if (initialConfig) {
      setCakeConfig({ ...initialConfig, toppings: [...initialConfig.toppings] });
    }
    setView('studio');
    window.scrollTo({ top: 0 });
  };

  const handleAddReadyCake = (cake: ReadyCake) => {
    setCart((prev) => {
      const existing = prev.find((i) => !i.isCustom && i.readyCakeId === cake.id);
      if (existing) {
        return prev.map((i) => (i.id === existing.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          id: `ready-${cake.id}-${Date.now()}`,
          isCustom: false,
          readyCakeId: cake.id,
          name: cake.name,
          subtitle: `${cake.categoryLabel} · تكفي ${cake.servings}`,
          unitPrice: cake.price,
          quantity: 1,
          thumbnail: cake.image,
        },
      ];
    });
    showToast(`تمت إضافة «${cake.name}» إلى السلة`);
  };

  const handleAddCustomCake = (config: CakeConfig, thumbnail: string | null) => {
    const unitPrice = calculateCakePrice(config);
    const subtitle = describeCakeSummary(config);
    setCart((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        isCustom: true,
        name: 'كعكة مصممة خصيصاً',
        subtitle,
        unitPrice,
        quantity: 1,
        thumbnail,
        config: { ...config, toppings: [...config.toppings] },
      },
    ]);
    setCartOpen(true);
    showToast('تمت إضافة تصميمك ثلاثي الأبعاد إلى السلة');
  };

  const handleSaveDesign = (config: CakeConfig, thumbnail: string | null) => {
    const price = calculateCakePrice(config);
    const entry: SavedDesign = {
      id: `save-${Date.now()}`,
      name: config.inscription.trim() || describeCakeSummary(config).split('·')[0].trim(),
      createdAt: new Date().toISOString(),
      price,
      config: { ...config, toppings: [...config.toppings] },
      thumbnail,
    };
    setSavedDesigns((prev) => [entry, ...prev].slice(0, 12));
    showToast('تم حفظ التصميم للرجوع إليه لاحقاً');
  };

  const handleDeleteSaved = (id: string) => {
    setSavedDesigns((prev) => prev.filter((d) => d.id !== id));
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePlaceOrder = (
    details: Omit<
      OrderRecord,
      'orderNumber' | 'createdAt' | 'items' | 'subtotal' | 'deliveryFee' | 'total'
    >,
  ) => {
    const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
    const record: OrderRecord = {
      ...details,
      orderNumber: `DG-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      items: cart,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
    };
    setLastOrder(record);
    setCart([]);
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F8F8F9] text-[#17141A]">
      <Header
        view={view}
        cartCount={cartCount}
        onNavigate={handleNavigate}
        onOpenCart={() => setCartOpen(true)}
      />

      {view === 'home' ? (
        <Storefront onOpenStudio={handleOpenStudio} onAddReadyCake={handleAddReadyCake} />
      ) : (
        <CakeStudio
          config={cakeConfig}
          savedDesigns={savedDesigns}
          onChange={setCakeConfig}
          onAddToCart={handleAddCustomCake}
          onSaveDesign={handleSaveDesign}
          onDeleteSaved={handleDeleteSaved}
        />
      )}

      <CartDrawer
        open={cartOpen}
        items={cart}
        lastOrder={lastOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onResetOrder={() => setLastOrder(null)}
      />

      {/* Quiet non-intrusive toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-[#17141A] px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-md whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
