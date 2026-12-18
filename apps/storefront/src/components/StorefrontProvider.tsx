'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle, X } from 'lucide-react';
import type {
  CartItem,
  CustomerProfile,
  Order,
  Product,
  ProductVariant,
} from '@ofs/types';
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from '@ofs/firebase';
import { evaluateCoupon, getWhatsAppHref } from '@ofs/utils';
import {
  BatchVerifierDialog,
  CartDrawer,
  CheckoutDialog,
  ProductDetailDialog,
  WhatsAppFallbackDialog,
  WishlistDialog,
} from './Dialogs';

interface StorefrontContextValue {
  products: Product[];
  loadingProducts: boolean;
  productsError: string | null;
  refreshProducts: () => Promise<void>;
  cart: CartItem[];
  cartHydrated: boolean;
  totalCartItems: number;
  wishlist: string[];
  promoCode: string;
  customerUser: CustomerProfile | null;
  loadingAuth: boolean;
  authMode: 'firebase' | 'demo';
  refreshSession: () => Promise<void>;
  logoutCustomer: () => Promise<void>;
  setCustomerUser: (u: CustomerProfile | null) => void;
  addToCart: (product: Product, variant: ProductVariant, qty?: number) => void;
  addManyToCart: (
    entries: { product: Product; variant: ProductVariant; qty?: number }[]
  ) => void;
  buyNow: (product: Product, variant: ProductVariant, qty?: number) => void;
  updateCartQty: (sku: string, qty: number) => void;
  changeCartVariant: (
    oldSku: string,
    newVariant: ProductVariant,
    product: Product
  ) => void;
  removeFromCart: (sku: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  moveToWishlist: (item: CartItem) => void;
  moveToCart: (product: Product, variant?: ProductVariant, qty?: number) => void;
  applyPromoCode: (code: string) => { ok: boolean; message: string };
  clearPromoCode: () => void;
  completeOrder: (order: Order) => void;
  openQuickView: (product: Product) => void;
  openCart: () => void;
  openWishlist: () => void;
  openCheckout: () => void;
  openBatchVerifier: () => void;
  openWhatsAppFallback: () => void;
  showToast: (msg: string) => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export const StorefrontProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const cartRef = React.useRef<CartItem[]>([]);
  const wishlistRef = React.useRef<string[]>([]);
  const toastTimerRef = React.useRef<number | null>(null);
  const [customerUser, setCustomerUser] = useState<CustomerProfile | null>(
    null
  );
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  const [authMode, setAuthMode] = useState<'firebase' | 'demo'>(
    isFirebaseClientConfigured() ? 'firebase' : 'demo'
  );
  const [promoCode, setPromoCode] = useState('');

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [whatsappFallbackOpen, setWhatsappFallbackOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const whatsappHref = getWhatsAppHref();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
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

  const refreshSession = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated: boolean;
          mode?: 'firebase' | 'demo';
          customer: CustomerProfile | null;
        };
        setCustomerUser(data.authenticated ? data.customer : null);
        if (data.mode) setAuthMode(data.mode);
      } else {
        setCustomerUser(null);
      }
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  const applyCartState = useCallback(
    (nextCart: CartItem[], nextWishlist?: string[]) => {
      cartRef.current = nextCart;
      setCart(nextCart);
      if (nextWishlist !== undefined) {
        wishlistRef.current = nextWishlist;
        setWishlist(nextWishlist);
      }
    },
    []
  );

  const persistCartState = useCallback(
    async (patch: { cart?: CartItem[]; wishlist?: string[] }) => {
      try {
        const res = await fetch('/api/cart', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          cart?: CartItem[];
          wishlist?: string[];
          warnings?: string[];
        };
        if (Array.isArray(data.cart) && Array.isArray(data.wishlist)) {
          applyCartState(data.cart, data.wishlist);
        }
        if (data.warnings?.length) {
          showToast(data.warnings[0]);
        }
      } catch {
        // retain optimistic UI state on transient error
      }
    },
    [applyCartState, showToast]
  );

  const hydrateCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        cart?: CartItem[];
        wishlist?: string[];
        warnings?: string[];
      };
      applyCartState(data.cart ?? [], data.wishlist ?? []);
      setCartHydrated(true);
      if (data.warnings?.length) {
        showToast(data.warnings[0]);
      }
    } catch {
      setCartHydrated(true);
    }
  }, [applyCartState, showToast]);

  const logoutCustomer = useCallback(async () => {
    if (isFirebaseClientConfigured()) {
      const auth = await getFirebaseClientAuth();
      if (auth) {
        const { signOut } = await import('firebase/auth');
        await signOut(auth);
      }
    }
    await fetch('/api/auth/session', { method: 'DELETE' });
    setCustomerUser(null);
    await hydrateCart();
    showToast('Signed out of your OFS account.');
  }, [hydrateCart, showToast]);

  useEffect(() => {
    void refreshProducts();
    void refreshSession();
    void hydrateCart();
    const onFocus = () => {
      void refreshProducts();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [hydrateCart, refreshProducts, refreshSession]);

  useEffect(() => {
    if (!loadingAuth) {
      void hydrateCart();
    }
  }, [customerUser?.uid, loadingAuth, hydrateCart]);

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const findLiveVariant = useCallback(
    (productId: string, sku: string) => {
      const prod = products.find((p) => p.id === productId);
      const variant = prod?.variants.find((v) => v.sku === sku);
      return { prod, variant };
    },
    [products]
  );

  const addToCart = useCallback(
    (product: Product, variant: ProductVariant, qty = 1) => {
      if (!variant.inStock || variant.stock <= 0) {
        showToast('This variant is currently out of stock.');
        return;
      }
      const prev = cartRef.current;
      const existing = prev.find((i) => i.sku === variant.sku);
      const requested = (existing ? existing.quantity : 0) + Math.max(1, qty);
      if (requested > variant.stock) {
        const clamped = variant.stock;
        const nextCart = existing
          ? prev.map((i) =>
              i.sku === variant.sku ? { ...i, quantity: clamped } : i
            )
          : [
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
                quantity: clamped,
              },
            ];
        applyCartState(nextCart);
        void persistCartState({ cart: nextCart });
        showToast(
          `Only ${variant.stock} unit(s) available for ${product.name} (${variant.flavor}).`
        );
        setCartOpen(true);
        return;
      }

      const nextCart = existing
        ? prev.map((i) =>
            i.sku === variant.sku ? { ...i, quantity: requested } : i
          )
        : [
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
              quantity: requested,
            },
          ];
      applyCartState(nextCart);
      void persistCartState({ cart: nextCart });
      showToast(`Added ${product.name} (${variant.flavor}) to bag.`);
      setCartOpen(true);
    },
    [applyCartState, persistCartState, showToast]
  );

  const addManyToCart = useCallback(
    (entries: { product: Product; variant: ProductVariant; qty?: number }[]) => {
      const valid = entries.filter(
        (e) => e.variant.inStock && e.variant.stock > 0
      );
      if (valid.length === 0) {
        showToast('No in-stock items selected.');
        return;
      }
      let next = [...cartRef.current];
      let clampedAny = false;
      for (const { product, variant, qty = 1 } of valid) {
        const existing = next.find((i) => i.sku === variant.sku);
        const requested = (existing ? existing.quantity : 0) + Math.max(1, qty);
        const finalQty = Math.min(requested, variant.stock);
        if (requested > variant.stock) clampedAny = true;
        if (existing) {
          next = next.map((i) =>
            i.sku === variant.sku ? { ...i, quantity: finalQty } : i
          );
        } else {
          next.push({
            sku: variant.sku,
            productId: product.id,
            name: product.name,
            image: product.image,
            size: variant.size,
            flavor: variant.flavor,
            price: variant.price,
            mrp: variant.mrp,
            quantity: finalQty,
          });
        }
      }
      applyCartState(next);
      void persistCartState({ cart: next });
      showToast(
        clampedAny
          ? `Added available stock (${valid.length} item(s)) to your bag.`
          : `Added ${valid.length} item(s) to your supplement bag.`
      );
      setCartOpen(true);
    },
    [applyCartState, persistCartState, showToast]
  );

  const buyNow = useCallback(
    (product: Product, variant: ProductVariant, qty = 1) => {
      if (!variant.inStock || variant.stock <= 0) {
        showToast('This variant is currently out of stock.');
        return;
      }
      const prev = cartRef.current;
      const existing = prev.find((i) => i.sku === variant.sku);
      const requested = (existing ? existing.quantity : 0) + Math.max(1, qty);
      const finalQty = Math.min(requested, variant.stock);
      const nextCart = existing
        ? prev.map((i) =>
            i.sku === variant.sku ? { ...i, quantity: finalQty } : i
          )
        : [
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
              quantity: finalQty,
            },
          ];
      applyCartState(nextCart);
      void persistCartState({ cart: nextCart });
      if (requested > variant.stock) {
        showToast(
          `Quantity capped at ${variant.stock} unit(s) available in stock.`
        );
      }
      setCartOpen(false);
      router.push('/checkout');
    },
    [applyCartState, persistCartState, router, showToast]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const p = products.find((item) => item.id === productId);
      const prev = wishlistRef.current;
      const exists = prev.includes(productId);
      const nextWishlist = exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      applyCartState(cartRef.current, nextWishlist);
      void persistCartState({ wishlist: nextWishlist });
      showToast(
        exists
          ? `Removed ${p?.name ?? 'item'} from wishlist.`
          : `Saved ${p?.name ?? 'item'} to wishlist.`
      );
    },
    [applyCartState, persistCartState, products, showToast]
  );

  const handleUpdateQty = useCallback(
    (sku: string, qty: number) => {
      const prev = cartRef.current;
      const target = prev.find((i) => i.sku === sku);
      if (!target) return;

      if (qty <= 0) {
        const nextCart = prev.filter((i) => i.sku !== sku);
        applyCartState(nextCart);
        void persistCartState({ cart: nextCart });
        showToast(`Removed ${target.name} from bag.`);
        return;
      }

      const { variant } = findLiveVariant(target.productId, sku);
      const maxStock = variant ? (variant.inStock ? variant.stock : 0) : qty;
      if (variant && qty > maxStock) {
        const clamped = Math.max(0, maxStock);
        const nextCart =
          clamped === 0
            ? prev.filter((i) => i.sku !== sku)
            : prev.map((i) =>
                i.sku === sku ? { ...i, quantity: clamped } : i
              );
        applyCartState(nextCart);
        void persistCartState({ cart: nextCart });
        showToast(
          clamped === 0
            ? `${target.name} is now out of stock and was removed.`
            : `Maximum ${clamped} unit(s) available for ${target.name} (${target.flavor}).`
        );
        return;
      }

      const nextCart = prev.map((i) =>
        i.sku === sku ? { ...i, quantity: qty } : i
      );
      applyCartState(nextCart);
      void persistCartState({ cart: nextCart });
    },
    [applyCartState, findLiveVariant, persistCartState, showToast]
  );

  const removeFromCart = useCallback(
    (sku: string) => {
      const prev = cartRef.current;
      const target = prev.find((i) => i.sku === sku);
      const nextCart = prev.filter((i) => i.sku !== sku);
      applyCartState(nextCart);
      void persistCartState({ cart: nextCart });
      if (target) {
        showToast(`Removed ${target.name} from bag.`);
      }
    },
    [applyCartState, persistCartState, showToast]
  );

  const clearCart = useCallback(() => {
    applyCartState([]);
    setPromoCode('');
    void fetch('/api/cart', { method: 'DELETE' });
    showToast('Cleared all items from your bag.');
  }, [applyCartState, showToast]);

  const changeCartVariant = useCallback(
    (oldSku: string, newVariant: ProductVariant, product: Product) => {
      if (!newVariant.inStock || newVariant.stock <= 0) {
        showToast(
          `${product.name} (${newVariant.size} · ${newVariant.flavor}) is out of stock.`
        );
        return;
      }
      if (oldSku === newVariant.sku) return;

      const prev = cartRef.current;
      const oldItem = prev.find((i) => i.sku === oldSku);
      if (!oldItem) return;

      const existingNew = prev.find((i) => i.sku === newVariant.sku);
      const desiredQty = oldItem.quantity + (existingNew?.quantity ?? 0);
      const finalQty = Math.min(desiredQty, newVariant.stock);

      const updatedItem: CartItem = {
        sku: newVariant.sku,
        productId: product.id,
        name: product.name,
        image: product.image,
        size: newVariant.size,
        flavor: newVariant.flavor,
        price: newVariant.price,
        mrp: newVariant.mrp,
        quantity: finalQty,
      };

      const nextCart = prev
        .filter((i) => i.sku !== oldSku && i.sku !== newVariant.sku)
        .concat(updatedItem);

      applyCartState(nextCart);
      void persistCartState({ cart: nextCart });
      showToast(
        desiredQty > newVariant.stock
          ? `Switched variant to ${newVariant.size} · ${newVariant.flavor} (capped at ${finalQty} in stock).`
          : `Updated variant to ${newVariant.size} · ${newVariant.flavor}.`
      );
    },
    [applyCartState, persistCartState, showToast]
  );

  const moveToWishlist = useCallback(
    (item: CartItem) => {
      const nextCart = cartRef.current.filter((i) => i.sku !== item.sku);
      const nextWishlist = Array.from(
        new Set([...wishlistRef.current, item.productId])
      );
      applyCartState(nextCart, nextWishlist);
      void persistCartState({ cart: nextCart, wishlist: nextWishlist });
      showToast(`Moved ${item.name} to wishlist.`);
    },
    [applyCartState, persistCartState, showToast]
  );

  const moveToCart = useCallback(
    (product: Product, variant?: ProductVariant, qty = 1) => {
      const targetVariant =
        variant ||
        product.variants.find((v) => v.inStock && v.stock > 0) ||
        product.variants[0];
      if (!targetVariant || !targetVariant.inStock || targetVariant.stock <= 0) {
        showToast(`${product.name} is currently out of stock.`);
        return;
      }
      const prevCart = cartRef.current;
      const existing = prevCart.find((i) => i.sku === targetVariant.sku);
      const desiredQty = (existing ? existing.quantity : 0) + Math.max(1, qty);
      const finalQty = Math.min(desiredQty, targetVariant.stock);

      const nextCart = existing
        ? prevCart.map((i) =>
            i.sku === targetVariant.sku ? { ...i, quantity: finalQty } : i
          )
        : [
            ...prevCart,
            {
              sku: targetVariant.sku,
              productId: product.id,
              name: product.name,
              image: product.image,
              size: targetVariant.size,
              flavor: targetVariant.flavor,
              price: targetVariant.price,
              mrp: targetVariant.mrp,
              quantity: finalQty,
            },
          ];
      const nextWishlist = wishlistRef.current.filter((id) => id !== product.id);
      applyCartState(nextCart, nextWishlist);
      void persistCartState({ cart: nextCart, wishlist: nextWishlist });
      showToast(
        desiredQty > targetVariant.stock
          ? `Moved ${product.name} to bag (max ${finalQty} in stock).`
          : `Moved ${product.name} (${targetVariant.flavor}) to bag.`
      );
    },
    [applyCartState, persistCartState, showToast]
  );

  const handleApplyPromo = useCallback(
    (code: string) => {
      const subtotal = cartRef.current.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const res = evaluateCoupon(code, subtotal);
      if (res.valid) {
        setPromoCode(res.normalizedCode);
        showToast(res.message);
        return { ok: true, message: res.message };
      }
      return {
        ok: false,
        message:
          res.message || 'Invalid coupon. Try OFS10, FIRST100, or GYMCOMBO.',
      };
    },
    [showToast]
  );

  const clearPromoCode = useCallback(() => {
    setPromoCode('');
    showToast('Coupon removed.');
  }, [showToast]);

  const handleOrderCreated = (order: Order) => {
    applyCartState([]);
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
        cartHydrated,
        totalCartItems,
        wishlist,
        promoCode,
        customerUser,
        loadingAuth,
        authMode,
        refreshSession,
        logoutCustomer,
        setCustomerUser,
        addToCart,
        addManyToCart,
        buyNow,
        updateCartQty: handleUpdateQty,
        changeCartVariant,
        removeFromCart,
        clearCart,
        toggleWishlist,
        moveToWishlist,
        moveToCart,
        applyPromoCode: handleApplyPromo,
        clearPromoCode,
        completeOrder: handleOrderCreated,
        openQuickView: (p) => setSelectedProduct(p),
        openCart: () => setCartOpen(true),
        openWishlist: () => setWishlistOpen(true),
        openCheckout: () => {
          setCartOpen(false);
          router.push('/checkout');
        },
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
          className="fixed bottom-20 md:bottom-5 right-4 md:right-5 z-40 inline-flex items-center gap-2.5 h-12 px-4 bg-[#101010] hover:bg-[#D90429] text-white border-2 border-[#FFB703] shadow-xl transition-colors rounded-[2px]"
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
          className="fixed bottom-20 md:bottom-5 right-4 md:right-5 z-40 inline-flex items-center gap-2.5 h-12 px-4 bg-[#101010] hover:bg-[#D90429] text-white border-2 border-[#FFB703] shadow-xl transition-colors rounded-[2px] cursor-pointer"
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
        products={products}
        promoCode={promoCode}
        onUpdateQty={handleUpdateQty}
        onChangeVariant={changeCartVariant}
        onRemove={removeFromCart}
        onMoveToWishlist={moveToWishlist}
        onApplyPromo={handleApplyPromo}
        onClearPromo={clearPromoCode}
        onCheckout={() => {
          setCartOpen(false);
          router.push('/checkout');
        }}
      />

      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        promoCode={promoCode}
        customerUser={customerUser}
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
        onMoveToCart={moveToCart}
        onQuickView={(p) => setSelectedProduct(p)}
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
