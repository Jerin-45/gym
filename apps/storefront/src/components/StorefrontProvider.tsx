'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { MessageCircle, X } from 'lucide-react';
import type { CartItem, Order, Product, ProductVariant } from '@ofs/types';
import { calculatePromoRate, getWhatsAppHref } from '@ofs/utils';
import {
  AccountDialog,
  BatchVerifierDialog,
  CartDrawer,
  CheckoutDialog,
  ProductDetailDialog,
  WhatsAppFallbackDialog,
  WishlistDialog,
} from './Dialogs';

interface CustomerUser {
  name: string;
  email?: string;
  phone?: string;
}

interface StorefrontContextValue {
  products: Product[];
  loadingProducts: boolean;
  productsError: string | null;
  refreshProducts: () => Promise<void>;
  cart: CartItem[];
  totalCartItems: number;
  wishlist: string[];
  customerUser: CustomerUser | null;
  setCustomerUser: (u: CustomerUser | null) => void;
  addToCart: (product: Product, variant: ProductVariant, qty?: number) => void;
  toggleWishlist: (productId: string) => void;
  openQuickView: (product: Product) => void;
  openCart: () => void;
  openWishlist: () => void;
  openAccount: () => void;
  openBatchVerifier: () => void;
  openWhatsAppFallback: () => void;
  showToast: (msg: string) => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export const StorefrontProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(['demo-on-whey-1kg']);
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null);
  const [promoCode, setPromoCode] = useState('');

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [whatsappFallbackOpen, setWhatsappFallbackOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const whatsappHref = getWhatsAppHref();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const refreshProducts = useCallback(async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Failed to fetch catalog (${res.status})`);
      }
      const data = (await res.json()) as { products: Product[] };
      setProducts(data.products ?? []);
    } catch (err) {
      setProductsError(
        err instanceof Error
          ? err.message
          : 'Unable to load supplements from the shared backend.'
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    void refreshProducts();
    const onFocus = () => {
      void refreshProducts();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshProducts]);

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const addToCart = useCallback(
    (product: Product, variant: ProductVariant, qty = 1) => {
      if (!variant.inStock) {
        showToast('This variant is currently out of stock.');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.sku === variant.sku);
        if (existing) {
          return prev.map((i) =>
            i.sku === variant.sku ? { ...i, quantity: i.quantity + qty } : i
          );
        }
        return [
          ...prev,
          {
            sku: variant.sku,
            productId: product.id,
            name: product.name,
            image: product.image,
            size: variant.size,
            flavor: variant.flavor,
            price: variant.price,
            mrp: variant.mrp,
            quantity: qty,
          },
        ];
      });
      showToast(`Added ${product.name} (${variant.flavor}) to bag.`);
      setCartOpen(true);
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const p = products.find((item) => item.id === productId);
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(
          exists
            ? `Removed ${p?.name ?? 'item'} from wishlist.`
            : `Saved ${p?.name ?? 'item'} to wishlist.`
        );
        return exists
          ? prev.filter((id) => id !== productId)
          : [...prev, productId];
      });
    },
    [products, showToast]
  );

  const handleUpdateQty = (sku: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.sku !== sku));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.sku === sku ? { ...i, quantity: qty } : i))
    );
  };

  const handleApplyPromo = (code: string) => {
    const rate = calculatePromoRate(code);
    if (rate > 0) {
      const clean = code.trim().toUpperCase();
      setPromoCode(clean);
      return {
        ok: true,
        message: `${clean} applied (${Math.round(rate * 100)}% off).`,
      };
    }
    return {
      ok: false,
      message: 'Invalid code. Try OFS10 (10% off) or MADURAI5 (5% off).',
    };
  };

  const handleOrderCreated = (order: Order) => {
    setCart([]);
    setPromoCode('');
    showToast(`Order #${order.id} confirmed!`);
    void refreshProducts();
  };

  return (
    <StorefrontContext.Provider
      value={{
        products,
        loadingProducts,
        productsError,
        refreshProducts,
        cart,
        totalCartItems,
        wishlist,
        customerUser,
        setCustomerUser,
        addToCart,
        toggleWishlist,
        openQuickView: (p) => setSelectedProduct(p),
        openCart: () => setCartOpen(true),
        openWishlist: () => setWishlistOpen(true),
        openAccount: () => setAccountOpen(true),
        openBatchVerifier: () => setBatchModalOpen(true),
        openWhatsAppFallback: () => setWhatsappFallbackOpen(true),
        showToast,
      }}
    >
      {children}

      {/* Configurable Floating WhatsApp Contact Button */}
      {whatsappHref ? (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat with Olympia Fitness Solution on WhatsApp"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 h-12 px-4 bg-[#101010] hover:bg-[#D90429] text-white border-2 border-[#FFB703] shadow-xl transition-colors rounded-[2px]"
        >
          <MessageCircle className="w-5 h-5 text-[#FFB703]" />
          <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider">
            WhatsApp Us
          </span>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setWhatsappFallbackOpen(true)}
          aria-label="WhatsApp and store contact"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 h-12 px-4 bg-[#101010] hover:bg-[#D90429] text-white border-2 border-[#FFB703] shadow-xl transition-colors rounded-[2px] cursor-pointer"
        >
          <MessageCircle className="w-5 h-5 text-[#FFB703]" />
          <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider">
            Contact OFS
          </span>
        </button>
      )}

      {/* Global Dialogs & Cart Drawer */}
      <ProductDetailDialog
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        promoCode={promoCode}
        onUpdateQty={handleUpdateQty}
        onRemove={(sku) =>
          setCart((prev) => prev.filter((i) => i.sku !== sku))
        }
        onApplyPromo={handleApplyPromo}
        onClearPromo={() => setPromoCode('')}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        promoCode={promoCode}
        onOrderCreated={handleOrderCreated}
      />

      <BatchVerifierDialog
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
      />

      <WishlistDialog
        open={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        products={products}
        wishlistIds={wishlist}
        onToggleWishlist={toggleWishlist}
        onAddToCart={addToCart}
        onQuickView={(p) => setSelectedProduct(p)}
      />

      <AccountDialog
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        customerUser={customerUser}
        onSetCustomerUser={setCustomerUser}
      />

      <WhatsAppFallbackDialog
        open={whatsappFallbackOpen}
        onClose={() => setWhatsappFallbackOpen(false)}
        onGoToContact={() => {
          window.location.href = '/#store-location';
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 right-5 z-50 max-w-sm bg-[#101010] text-white border-l-4 border-[#D90429] px-4 py-3 text-xs font-semibold shadow-xl flex items-center justify-between gap-3"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-neutral-400 hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </StorefrontContext.Provider>
  );
};

export function useStorefront(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error('useStorefront must be used inside StorefrontProvider');
  }
  return ctx;
}
