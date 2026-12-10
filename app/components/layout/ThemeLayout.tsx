import { useEffect, useState } from 'react';
import { fetchSallaCart, subscribeCartUpdated } from '../../lib/salla-cart';
import type { SallaCartState, ThemeLayoutProps } from '../../lib/types';
import { AnnouncementBar } from './AnnouncementBar';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { Header } from './Header';

const INITIAL_CART: SallaCartState = {
  count: 0,
  total: 0,
  sub_total: 0,
  currency: 'ر.س',
  items: [],
};

export function ThemeLayout({ children }: ThemeLayoutProps) {
  const [cart, setCart] = useState<SallaCartState>(INITIAL_CART);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    let mounted = true;

    fetchSallaCart()
      .then((initial) => {
        if (mounted && initial) {
          setCart(initial);
        }
      })
      .catch(() => {
        // Ignore if Salla SDK is not initialized yet
      });

    const unsubscribe = subscribeCartUpdated((updatedCart) => {
      if (mounted) {
        setCart(updatedCart);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return (
    <div className="th-app-shell">
      <a href="#main-content" className="th-sr-only">
        تخطي إلى المحتوى الرئيسي
      </a>

      <AnnouncementBar />
      <Header cartCount={cart.count} onOpenCart={() => setCartOpen(true)} />

      <main id="main-content" className="th-main">
        {children}
      </main>

      <Footer />
      <CartDrawer isOpen={cartOpen} cart={cart} onClose={() => setCartOpen(false)} />
    </div>
  );
}
