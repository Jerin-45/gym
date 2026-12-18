'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Heart,
  Instagram,
  Lock,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import type {
  BatchRecord,
  CartItem,
  CustomerProfile,
  FulfillmentType,
  Order,
  PaymentMethod,
  Product,
  ProductVariant,
} from '@ofs/types';
import {
  OFS_BRAND,
  calculateCartTotals,
  formatINR,
  getCloudinaryImageUrl,
} from '@ofs/utils';
import {
  Badge,
  Button,
  Dialog,
  Drawer,
  FormField,
  Heading,
  Input,
  PriceDisplay,
  RadioGroup,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@ofs/ui';

/* ---------------- Product Detail Dialog ---------------- */
export const ProductDetailDialog: React.FC<{
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variant: ProductVariant, qty: number) => void;
}> = ({ product, onClose, onAddToCart }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setSelectedIdx(0);
    setActiveImageIdx(0);
    setQty(1);
  }, [product?.id]);

  if (!product) return null;
  const variant = product.variants[selectedIdx] ?? product.variants[0];
  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : [product.image];
  const activeImg = gallery[activeImageIdx] ?? product.image;

  return (
    <Dialog
      open={Boolean(product)}
      onClose={onClose}
      title={product.name}
      subtitle={`${product.brandName} · ${product.goal} · Demonstration Item`}
      maxWidth="2xl"
    >
      <div className="p-5 sm:p-7 space-y-8">
        <div className="px-4 py-2.5 bg-[#FFB703]/25 border border-[#FFB703] text-xs font-semibold text-[#101010]">
          <strong>Demonstration Data Notice:</strong> This product, pricing, and
          stock quantity are sample catalog entries for client demonstration.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="aspect-square bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center p-6 relative">
              <img
                src={getCloudinaryImageUrl(activeImg)}
                alt={product.name}
                className="w-full h-full object-contain"
              />
              {product.badge && (
                <div className="absolute top-3 left-3">
                  <Badge variant={product.badge.tone}>
                    {product.badge.text}
                  </Badge>
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-2">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-16 h-16 bg-[#F5F5F5] border p-1 cursor-pointer ${
                      idx === activeImageIdx
                        ? 'border-[#D90429] ring-1 ring-[#D90429]'
                        : 'border-[#E5E5E5]'
                    }`}
                  >
                    <img
                      src={getCloudinaryImageUrl(imgUrl)}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="p-3 bg-[#F5F5F5] border border-[#E5E5E5] text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[#525252]">
                  Demo SKU
                </span>
                <span className="font-mono font-bold text-[#101010]">
                  {variant.sku}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[#525252]">
                  Demo Batch Ref
                </span>
                <span className="font-mono text-[#101010]">
                  {product.batchCode}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge variant="black">{product.brandName}</Badge>
              <Badge variant="grey">{product.category}</Badge>
              <span className="text-xs font-mono text-[#737373]">
                ID: {product.id}
              </span>
            </div>

            <div className="mt-3">
              <PriceDisplay price={variant.price} mrp={variant.mrp} size="lg" />
              <p className="text-xs text-[#525252] mt-1">
                Weight: <strong>{variant.size}</strong> · Flavour:{' '}
                <strong>{variant.flavor}</strong> · Demo Stock:{' '}
                <strong>{variant.stock} units</strong>
              </p>
            </div>

            <p className="mt-4 text-sm text-[#101010] leading-relaxed">
              {product.description}
            </p>

            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#101010] mb-2">
                Select Weight & Flavour
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.variants.map((v, idx) => {
                  const selected = idx === selectedIdx;
                  return (
                    <button
                      key={v.sku}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`p-3 text-left border rounded-[2px] transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#101010] bg-[#101010] text-white'
                          : 'border-[#E5E5E5] bg-white text-[#101010] hover:border-[#101010]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide">
                          {v.flavor}
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#FFB703]" />}
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          selected ? 'text-neutral-300' : 'text-[#525252]'
                        }`}
                      >
                        {v.size} · {formatINR(v.price)}{' '}
                        {!v.inStock && '· Out of Stock'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-[#101010] h-12 bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-full flex items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={!variant.inStock}
                className="flex-1 min-w-[200px]"
                onClick={() => {
                  onAddToCart(product, variant, qty);
                  onClose();
                }}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {variant.inStock
                    ? `Add to Cart — ${formatINR(variant.price * qty)}`
                    : 'Currently Out of Stock'}
                </span>
              </Button>
            </div>

            <div className="mt-3">
              <Link
                href={`/product/${product.slug}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D90429] hover:underline"
              >
                <span>Open Full Product Details & PIN Checker →</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-[#E5E5E5] grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <Heading as="h3" size="sm" className="text-[#101010] mb-3">
              Catalog Specifications (Demo Entry)
            </Heading>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-bold text-xs uppercase text-[#525252] w-40">
                    Brand
                  </TableCell>
                  <TableCell className="font-semibold">
                    {product.brandName}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-bold text-xs uppercase text-[#525252]">
                    Category / Goal
                  </TableCell>
                  <TableCell>
                    {product.category} · {product.goal}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-bold text-xs uppercase text-[#525252]">
                    Weight & Flavour
                  </TableCell>
                  <TableCell>
                    {variant.size} · {variant.flavor}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-bold text-xs uppercase text-[#525252]">
                    Catalog Created
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {product.createdAt.slice(0, 10)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <div className="lg:col-span-5 bg-[#F5F5F5] border border-[#E5E5E5] p-5 space-y-3">
            <Heading as="h3" size="sm" className="text-[#101010]">
              Demonstration Usage Note
            </Heading>
            <p className="text-sm text-[#101010] leading-relaxed">
              {product.usage}
            </p>
            <p className="text-xs text-[#525252] pt-2 border-t border-[#E5E5E5]">
              Pickup & consultation available at {OFS_BRAND.address}.
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
};

/* ---------------- Cart Drawer ---------------- */
export const CartDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  promoCode: string;
  onUpdateQty: (sku: string, qty: number) => void;
  onChangeVariant: (
    oldSku: string,
    newVariant: ProductVariant,
    product: Product
  ) => void;
  onRemove: (sku: string) => void;
  onMoveToWishlist: (item: CartItem) => void;
  onApplyPromo: (code: string) => { ok: boolean; message: string };
  onClearPromo: () => void;
  onCheckout: () => void;
}> = ({
  open,
  onClose,
  cart,
  products,
  promoCode,
  onUpdateQty,
  onChangeVariant,
  onRemove,
  onMoveToWishlist,
  onApplyPromo,
  onClearPromo,
  onCheckout,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const totals = calculateCartTotals(cart, promoCode, 'delivery');
  const amountRemaining = Math.max(
    0,
    OFS_BRAND.freeShippingThreshold - (totals.subtotal - totals.discountAmount)
  );
  const progressPct = Math.min(
    100,
    Math.round(
      ((totals.subtotal - totals.discountAmount) /
        OFS_BRAND.freeShippingThreshold) *
        100
    )
  );

  const handlePromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onApplyPromo(codeInput);
    setPromoMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCodeInput('');
  };

  const quickApplyCoupon = (code: string) => {
    const res = onApplyPromo(code);
    setPromoMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCodeInput('');
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Your Supplement Bag"
      subtitle="Olympia Fitness Solution · Madurai"
      side="right"
    >
      <div className="px-5 py-3 bg-[#F5F5F5] border-b border-[#E5E5E5]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#101010]">
          <Truck className="w-4 h-4 text-[#D90429] shrink-0" />
          {amountRemaining === 0 && totals.subtotal > 0 ? (
            <span>Unlocked FREE Same-Day Madurai / Standard Delivery!</span>
          ) : (
            <span>
              Add{' '}
              <strong className="text-[#D90429]">
                {formatINR(amountRemaining)}
              </strong>{' '}
              more for FREE shipping
            </span>
          )}
        </div>
        <div className="mt-2 h-1.5 w-full bg-neutral-300 overflow-hidden">
          <div
            className="h-full bg-[#D90429] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-14 h-14 bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center mb-4">
            <ShoppingBag className="w-6 h-6 text-[#525252]" />
          </div>
          <p className="font-heading text-2xl font-bold uppercase text-[#101010]">
            Your Bag Is Empty
          </p>
          <p className="text-sm text-[#525252] mt-1 max-w-xs">
            Explore lab-tested whey isolates, micronized creatine, and workout
            stacks.
          </p>
          <div className="mt-5">
            <Button variant="primary" size="md" onClick={onClose}>
              Browse Supplements
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 divide-y divide-[#E5E5E5] px-5">
            {cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              const liveVariant = product?.variants.find(
                (v) => v.sku === item.sku
              );
              const maxStock = liveVariant
                ? liveVariant.inStock
                  ? liveVariant.stock
                  : 0
                : item.quantity;
              const atMaxStock = liveVariant ? item.quantity >= maxStock : false;

              return (
                <div key={item.sku} className="py-4 flex gap-3.5">
                  <img
                    src={getCloudinaryImageUrl(item.image)}
                    alt={item.name}
                    className="w-16 h-16 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-heading text-base font-bold uppercase leading-tight text-[#101010]">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-[#525252] mt-0.5">
                          Unit Price: <strong className="text-[#101010]">{formatINR(item.price)}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.sku)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#737373] hover:text-[#D90429] p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {product && product.variants.length > 1 ? (
                      <div className="mt-2">
                        <select
                          aria-label={`Select variant for ${item.name}`}
                          value={item.sku}
                          onChange={(e) => {
                            const nextV = product.variants.find(
                              (v) => v.sku === e.target.value
                            );
                            if (nextV) onChangeVariant(item.sku, nextV, product);
                          }}
                          className="w-full h-8 px-2 text-xs bg-[#F5F5F5] border border-[#E5E5E5] text-[#101010] focus:border-[#101010] focus:outline-none"
                        >
                          {product.variants.map((v) => (
                            <option
                              key={v.sku}
                              value={v.sku}
                              disabled={!v.inStock || v.stock <= 0}
                            >
                              {v.size} · {v.flavor} — {formatINR(v.price)}
                              {!v.inStock || v.stock <= 0 ? ' (Out of stock)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <p className="text-xs text-[#525252] mt-0.5">
                        {item.size} · {item.flavor}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#E5E5E5] h-8 bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.sku, item.quantity - 1)}
                          className="w-7 h-full flex items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={atMaxStock}
                          onClick={() => onUpdateQty(item.sku, item.quantity + 1)}
                          className="w-7 h-full flex items-center justify-center hover:bg-[#F5F5F5] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-heading text-lg font-bold text-[#101010] tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <button
                        type="button"
                        onClick={() => onMoveToWishlist(item)}
                        className="inline-flex items-center gap-1 font-semibold text-[#525252] hover:text-[#D90429] cursor-pointer"
                      >
                        <Heart className="w-3 h-3" />
                        <span>Save to Wishlist</span>
                      </button>
                      {liveVariant && (
                        <span
                          className={
                            liveVariant.stock <= 5
                              ? 'font-semibold text-[#D90429]'
                              : 'text-[#737373]'
                          }
                        >
                          {liveVariant.stock <= 5
                            ? `Only ${liveVariant.stock} left`
                            : `${liveVariant.stock} in stock`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-5 bg-[#F5F5F5] border-t border-[#E5E5E5] space-y-3.5 shrink-0">
            <form onSubmit={handlePromo} className="flex gap-2">
              <Input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Coupon code (OFS10, FIRST100, GYMCOMBO)"
                className="!h-10 !text-xs uppercase flex-1"
              />
              <Button type="submit" variant="secondary" size="sm" className="!h-10">
                Apply
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold uppercase tracking-wider text-[#525252]">
                Sample Coupons:
              </span>
              {(['OFS10', 'FIRST100', 'GYMCOMBO'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => quickApplyCoupon(code)}
                  className="px-2 py-0.5 font-mono font-bold bg-white border border-[#E5E5E5] hover:border-[#101010] text-[#101010] cursor-pointer"
                >
                  {code}
                </button>
              ))}
            </div>

            {promoCode && (
              <div className="flex items-center justify-between px-3 py-1.5 bg-[#FFB703]/25 border border-[#FFB703] text-xs font-semibold text-[#101010]">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  Code {promoCode} active
                </span>
                <button
                  type="button"
                  onClick={onClearPromo}
                  className="underline font-bold cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            {promoMsg && !promoCode && (
              <p
                className={`text-xs font-medium ${
                  promoMsg.ok ? 'text-[#101010]' : 'text-[#D90429]'
                }`}
              >
                {promoMsg.text}
              </p>
            )}

            <div className="space-y-1.5 text-sm tabular-nums pt-1">
              <div className="flex justify-between text-[#525252]">
                <span>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[#D90429] font-semibold">
                  <span>Promo Discount ({promoCode})</span>
                  <span>-{formatINR(totals.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#525252]">
                <span>Delivery (Free Pickup at Madurai Store)</span>
                <span>
                  {totals.shippingFee === 0
                    ? 'FREE'
                    : formatINR(totals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#101010] pt-2 border-t border-neutral-300">
                <span className="font-heading uppercase tracking-wide text-lg">
                  Total Payable
                </span>
                <span className="font-heading text-xl">
                  {formatINR(totals.total)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Button variant="primary" size="lg" fullWidth onClick={onCheckout}>
                Proceed to Checkout
              </Button>
              <a
                href="/cart"
                onClick={onClose}
                className="w-full h-10 inline-flex items-center justify-center border border-[#101010] bg-white text-[#101010] hover:bg-[#101010] hover:text-white text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors"
              >
                View Full Shopping Cart
              </a>
            </div>
          </div>
        </>
      )}
    </Drawer>
  );
};

/* ---------------- Checkout Dialog ---------------- */
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export const CheckoutDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  promoCode: string;
  customerUser: CustomerProfile | null;
  onOrderCreated: (order: Order) => void;
}> = ({ open, onClose, cart, promoCode, customerUser, onOrderCreated }) => {
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Madurai');
  const [pincode, setPincode] = useState('625009');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!customerUser) return;
    setFullName((prev) => prev || customerUser.name || '');
    setEmail(customerUser.email || '');
    setPhone((prev) => prev || customerUser.phone || '');
    const defAddr =
      customerUser.addresses.find((a) => a.isDefault) ??
      customerUser.addresses[0];
    if (defAddr) {
      setAddress((prev) => prev || defAddr.line1);
      setCity(defAddr.city || 'Madurai');
      setPincode(defAddr.pincode || '625009');
      if (defAddr.phone) setPhone((prev) => prev || defAddr.phone);
      if (defAddr.recipientName) {
        setFullName((prev) => prev || defAddr.recipientName);
      }
    }
  }, [customerUser, open]);

  const totals = calculateCartTotals(cart, promoCode, fulfillment);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Full name is required.';
    if (!/^\d{10}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      next.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (fulfillment === 'delivery') {
      if (!address.trim()) next.address = 'Delivery street address is required.';
      if (!/^\d{6}$/.test(pincode.trim())) {
        next.pincode = 'Enter a valid 6-digit pincode.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const persistOrder = async (extra?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  }) => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: fullName,
        phone,
        email,
        fulfillment,
        address,
        city,
        pincode,
        paymentMethod,
        paymentStatus:
          paymentMethod === 'cod'
            ? fulfillment === 'pickup'
              ? 'pay_at_store'
              : 'pending'
            : 'paid',
        razorpayOrderId: extra?.razorpayOrderId,
        razorpayPaymentId: extra?.razorpayPaymentId,
        promoCode,
        items: cart,
      }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error || 'Unable to save order');
    }
    const data = (await res.json()) as { order: Order };
    setConfirmedOrder(data.order);
    onOrderCreated(data.order);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || cart.length === 0) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      if (paymentMethod === 'razorpay') {
        const rzpInit = await fetch('/api/razorpay/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: totals.total }),
        });
        const rzpData = (await rzpInit.json()) as {
          mode: 'live' | 'demo';
          keyId: string | null;
          order: { id: string; amount: number; currency: string };
        };

        if (rzpData.mode === 'live' && rzpData.keyId && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: rzpData.keyId,
            amount: rzpData.order.amount,
            currency: rzpData.order.currency,
            name: OFS_BRAND.name,
            description: 'Sports Nutrition Order — Madurai',
            order_id: rzpData.order.id,
            prefill: { name: fullName, contact: phone, email },
            theme: { color: '#D90429' },
            handler: async (resp: { razorpay_payment_id?: string }) => {
              await persistOrder({
                razorpayOrderId: rzpData.order.id,
                razorpayPaymentId: resp.razorpay_payment_id,
              });
              setSubmitting(false);
            },
          });
          rzp.open();
          return;
        }

        await persistOrder({
          razorpayOrderId: rzpData.order.id,
          razorpayPaymentId: `pay_demo_${Date.now()}`,
        });
      } else {
        await persistOrder();
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Checkout error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setErrors({});
    setSubmitError('');
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={confirmedOrder ? 'Order Confirmed & Synced' : 'Secure Checkout'}
      subtitle="Olympia Fitness Solution · Shared Live Backend"
      maxWidth="2xl"
    >
      {confirmedOrder ? (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="p-5 bg-[#F5F5F5] border-2 border-[#101010] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-8 h-8 text-[#D90429] shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#525252]">
                  Order Reference #{confirmedOrder.id}
                </p>
                <Heading as="h3" size="md" className="text-[#101010]">
                  Thank You, {confirmedOrder.customerName}
                </Heading>
                <p className="text-xs text-[#525252] mt-1">
                  {confirmedOrder.fulfillment === 'pickup'
                    ? `Ready in 30 minutes at ${OFS_BRAND.address}.`
                    : 'Our Madurai fulfillment team is packing your batch-verified order.'}
                </p>
              </div>
            </div>
            <Badge variant="gold">
              {confirmedOrder.fulfillment === 'pickup'
                ? 'Store Pickup'
                : 'Express Dispatch'}
            </Badge>
          </div>

          <Table>
            <TableHead>
              <TableRow className="hover:bg-[#101010]">
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Variant</TableHeaderCell>
                <TableHeaderCell>Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Amount</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {confirmedOrder.items.map((item) => (
                <TableRow key={item.sku}>
                  <TableCell className="font-semibold">{item.name}</TableCell>
                  <TableCell className="text-xs text-[#525252]">
                    {item.size} · {item.flavor}
                  </TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell className="text-right font-bold">
                    {formatINR(item.price * item.quantity)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-[#F5F5F5]">
                <TableCell colSpan={3} className="font-bold uppercase text-xs">
                  Order Total
                </TableCell>
                <TableCell className="text-right font-heading text-xl font-extrabold">
                  {formatINR(confirmedOrder.total)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <div className="flex justify-between items-center gap-3">
            <Link
              href="/account"
              onClick={handleClose}
              className="text-xs font-bold uppercase tracking-wider text-[#D90429] hover:underline"
            >
              Track in My Account →
            </Link>
            <Button variant="primary" size="md" onClick={handleClose}>
              Continue Shopping
            </Button>
          </div>
        </div>
      ) : !customerUser ? (
        <div className="p-6 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 bg-[#101010] text-[#FFB703] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <Heading as="h3" size="lg" className="text-[#101010]">
              Sign In Required Before Placing Order
            </Heading>
            <p className="text-sm text-[#525252] max-w-md mx-auto mt-2">
              Your cart items are preserved. Sign in or create an OFS Athlete
              account to protect your order history, delivery tracking, and
              saved addresses.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/login?next=/shop"
              onClick={handleClose}
              className="inline-flex items-center justify-center h-11 px-6 bg-[#D90429] hover:bg-[#B00320] text-white text-xs font-bold uppercase tracking-[0.08em] rounded-[2px]"
            >
              Sign In to Checkout
            </Link>
            <Link
              href="/register?next=/shop"
              onClick={handleClose}
              className="inline-flex items-center justify-center h-11 px-6 border border-[#101010] text-[#101010] hover:bg-[#101010] hover:text-white text-xs font-bold uppercase tracking-[0.08em] rounded-[2px]"
            >
              Create Account
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7"
        >
          <div className="lg:col-span-7 space-y-6">
            <div>
              <Heading as="h3" size="sm" className="text-[#101010] mb-3">
                1. Fulfillment Method
              </Heading>
              <RadioGroup
                name="fulfillment"
                value={fulfillment}
                onChange={(val) => setFulfillment(val as FulfillmentType)}
                options={[
                  {
                    value: 'delivery',
                    label: 'Home / Gym Delivery (Madurai & Pan-India)',
                    description:
                      'Same-day dispatch within Madurai city limits. 2–4 days pan-India.',
                    badge: totals.shippingFee === 0 ? 'FREE' : '₹149',
                  },
                  {
                    value: 'pickup',
                    label: 'Store Pickup — 231H Kamarajar Salai, Madurai',
                    description:
                      'Near Rajeswari Rice City. Ready in 30 minutes with live open-seal check.',
                    badge: 'FREE PICKUP',
                  },
                ]}
              />
            </div>

            <div className="space-y-4">
              <Heading as="h3" size="sm" className="text-[#101010]">
                2. Customer Details
              </Heading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="Full Name"
                  htmlFor="co-name"
                  required
                  error={errors.fullName}
                >
                  <Input
                    id="co-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    hasError={Boolean(errors.fullName)}
                    placeholder="Athlete Name"
                  />
                </FormField>
                <FormField
                  label="Mobile Number"
                  htmlFor="co-phone"
                  required
                  error={errors.phone}
                >
                  <Input
                    id="co-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    hasError={Boolean(errors.phone)}
                    placeholder="10-digit mobile"
                  />
                </FormField>
              </div>
              <FormField label="Email (Receipt)" htmlFor="co-email">
                <Input
                  id="co-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </FormField>

              {fulfillment === 'delivery' ? (
                <div className="space-y-4">
                  {customerUser.addresses.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252] mb-1.5">
                        Saved Addresses
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {customerUser.addresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setAddress(addr.line1);
                              setCity(addr.city);
                              setPincode(addr.pincode);
                              if (addr.phone) setPhone(addr.phone);
                              if (addr.recipientName) setFullName(addr.recipientName);
                            }}
                            className={`px-3 py-1.5 text-xs font-semibold border rounded-[2px] cursor-pointer ${
                              address === addr.line1
                                ? 'bg-[#101010] text-white border-[#101010]'
                                : 'bg-[#F5F5F5] text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
                            }`}
                          >
                            {addr.label} ({addr.pincode})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <FormField
                    label="Delivery Address"
                    htmlFor="co-addr"
                    required
                    error={errors.address}
                  >
                    <Input
                      id="co-addr"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      hasError={Boolean(errors.address)}
                      placeholder="House/Flat No., Street, Landmark"
                    />
                  </FormField>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="City / District" htmlFor="co-city">
                      <Select
                        id="co-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      >
                        <option value="Madurai">Madurai (Same-Day)</option>
                        <option value="Chennai">Chennai</option>
                        <option value="Coimbatore">Coimbatore</option>
                        <option value="Trichy">Tiruchirappalli</option>
                        <option value="Other">Other Indian City</option>
                      </Select>
                    </FormField>
                    <FormField
                      label="Pincode"
                      htmlFor="co-pin"
                      required
                      error={errors.pincode}
                    >
                      <Input
                        id="co-pin"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        hasError={Boolean(errors.pincode)}
                        maxLength={6}
                      />
                    </FormField>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[#F5F5F5] border border-[#101010] text-xs space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[#101010] inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#D90429]" />
                    Pickup Counter
                  </p>
                  <p className="text-[#101010] font-medium">{OFS_BRAND.address}</p>
                  <p className="text-[#525252]">{OFS_BRAND.hours}</p>
                </div>
              )}
            </div>

            <div>
              <Heading as="h3" size="sm" className="text-[#101010] mb-3">
                3. Payment Mode
              </Heading>
              <RadioGroup
                name="payment"
                value={paymentMethod}
                onChange={(val) => setPaymentMethod(val as PaymentMethod)}
                options={[
                  {
                    value: 'razorpay',
                    label: 'Razorpay (UPI / Cards / NetBanking)',
                    description:
                      'Live Razorpay checkout when configured; instant demo settlement otherwise.',
                    badge: 'RECOMMENDED',
                  },
                  {
                    value: 'upi',
                    label: 'Direct UPI QR / GPay',
                  },
                  {
                    value: 'cod',
                    label:
                      fulfillment === 'pickup'
                        ? 'Pay at Madurai Store Counter'
                        : 'Cash / UPI on Delivery',
                  },
                ]}
              />
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-[#101010] bg-[#F5F5F5] p-5 space-y-4">
              <Heading as="h3" size="sm" className="text-[#101010]">
                Order Summary ({cart.length} SKUs)
              </Heading>
              <div className="divide-y divide-[#E5E5E5] bg-white border border-[#E5E5E5] px-3.5 max-h-60 overflow-y-auto">
                {cart.map((item) => (
                  <div
                    key={item.sku}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#101010] truncate">
                        {item.name}
                      </p>
                      <p className="text-[#525252]">
                        {item.flavor} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-bold tabular-nums shrink-0">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 text-sm tabular-nums">
                <div className="flex justify-between text-[#525252]">
                  <span>Items Subtotal</span>
                  <span>{formatINR(totals.subtotal)}</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-[#D90429] font-semibold">
                    <span>Promo ({promoCode})</span>
                    <span>-{formatINR(totals.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#525252]">
                  <span>
                    {fulfillment === 'pickup' ? 'Store Pickup' : 'Delivery Fee'}
                  </span>
                  <span>
                    {totals.shippingFee === 0
                      ? 'FREE'
                      : formatINR(totals.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-[#101010] pt-2.5 border-t border-neutral-300">
                  <span className="font-heading text-lg uppercase">
                    Order Total
                  </span>
                  <span className="font-heading text-2xl">
                    {formatINR(totals.total)}
                  </span>
                </div>
              </div>

              {submitError && (
                <p className="text-xs font-semibold text-[#D90429]" role="alert">
                  {submitError}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={submitting}
              >
                {submitting
                  ? 'Processing Order...'
                  : `Place Order — ${formatINR(totals.total)}`}
              </Button>
            </div>
          </div>
        </form>
      )}
    </Dialog>
  );
};

/* ---------------- Batch Verifier Dialog ---------------- */
const SAMPLE_CODES = ['DEMO-ON-001', 'DEMO-MB-002', 'DEMO-FU-010'];

export const BatchVerifierDialog: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const [batchCode, setBatchCode] = useState('DEMO-ON-001');
  const [record, setRecord] = useState<BatchRecord | null>(null);
  const [searched, setSearched] = useState('');
  const [loading, setLoading] = useState(false);

  const verify = async (code: string) => {
    const clean = code.trim().toUpperCase();
    setSearched(clean);
    if (!clean) {
      setRecord(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/batches?code=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as { record: BatchRecord | null };
      setRecord(data.record);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void verify(batchCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Batch Lookup (Demo)"
      subtitle="Olympia Fitness Solution · Demonstration Tool"
      maxWidth="lg"
    >
      <div className="p-5 sm:p-7 space-y-6">
        <p className="text-sm text-[#525252]">
          Demonstration batch lookup synced with our shared backend. Sample
          codes below are illustrative demonstration records.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verify(batchCode);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="flex-1">
            <FormField label="Batch Number" htmlFor="batch-input">
              <Input
                id="batch-input"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="e.g., OFS-2026-WP01"
                className="uppercase font-mono"
              />
            </FormField>
          </div>
          <div className="sm:self-end">
            <Button type="submit" variant="primary" size="md" disabled={loading}>
              <Search className="w-4 h-4" />
              <span>{loading ? 'Checking...' : 'Verify Batch'}</span>
            </Button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-[#525252]">
            Sample Verified Codes:
          </span>
          {SAMPLE_CODES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setBatchCode(code);
                void verify(code);
              }}
              className="px-2 py-1 font-mono font-semibold bg-[#F5F5F5] border border-[#E5E5E5] hover:border-[#101010] cursor-pointer"
            >
              {code}
            </button>
          ))}
        </div>

        {record ? (
          <div className="space-y-4">
            <div className="p-4 bg-[#F5F5F5] border-l-4 border-[#101010] flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#D90429] shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#101010]">
                  Authentic Batch Confirmed — {record.code}
                </p>
                <p className="text-xs text-[#525252]">{record.labStatus}</p>
              </div>
            </div>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-bold text-xs uppercase tracking-wider text-[#525252] w-40">
                    Product Name
                  </TableCell>
                  <TableCell className="font-semibold">
                    {record.productName}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-bold text-xs uppercase tracking-wider text-[#525252]">
                    MFG / EXP
                  </TableCell>
                  <TableCell>
                    {record.mfgDate} — {record.expDate}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-bold text-xs uppercase tracking-wider text-[#525252]">
                    Distribution Origin
                  </TableCell>
                  <TableCell>{record.origin}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        ) : searched ? (
          <div className="p-4 bg-[#F5F5F5] border-l-4 border-[#D90429] flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-[#D90429] shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#101010]">
                Batch Code Not Found ({searched})
              </p>
              <p className="text-xs text-[#525252] mt-1">
                Verify spelling or contact our Madurai store team at{' '}
                {OFS_BRAND.address} or @{OFS_BRAND.instagram} before breaking
                the lid seal.
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
};

/* ---------------- Wishlist Dialog ---------------- */
export const WishlistDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onMoveToCart: (product: Product, variant?: ProductVariant, qty?: number) => void;
  onQuickView: (product: Product) => void;
}> = ({
  open,
  onClose,
  products,
  wishlistIds,
  onToggleWishlist,
  onMoveToCart,
  onQuickView,
}) => {
  const saved = products.filter((p) => wishlistIds.includes(p.id));
  const [selectedSkuByProduct, setSelectedSkuByProduct] = useState<
    Record<string, string>
  >({});

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Saved Supplements"
      subtitle="Olympia Fitness Solution · Wishlist"
      maxWidth="lg"
    >
      <div className="p-5 sm:p-6">
        {saved.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <Heart className="w-8 h-8 text-[#737373] mx-auto" />
            <p className="font-heading text-xl font-bold uppercase text-[#101010]">
              Your Wishlist Is Empty
            </p>
            <p className="text-sm text-[#525252]">
              Click the heart icon on any supplement card to bookmark it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E5E5] border border-[#E5E5E5]">
            {saved.map((product) => {
              const chosenSku = selectedSkuByProduct[product.id];
              const v =
                product.variants.find((item) => item.sku === chosenSku) ||
                product.variants.find((item) => item.inStock && item.stock > 0) ||
                product.variants[0];
              const canMove = Boolean(v && v.inStock && v.stock > 0);

              return (
                <div
                  key={product.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={getCloudinaryImageUrl(product.image)}
                      alt={product.name}
                      className="w-16 h-16 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-1 shrink-0"
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onQuickView(product);
                        }}
                        className="font-heading text-lg font-bold uppercase text-[#101010] hover:text-[#D90429] text-left cursor-pointer"
                      >
                        {product.name}
                      </button>
                      {product.variants.length > 1 ? (
                        <select
                          aria-label={`Select variant for ${product.name}`}
                          value={v.sku}
                          onChange={(e) =>
                            setSelectedSkuByProduct((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="mt-1 block h-8 px-2 text-xs bg-[#F5F5F5] border border-[#E5E5E5] text-[#101010]"
                        >
                          {product.variants.map((variant) => (
                            <option
                              key={variant.sku}
                              value={variant.sku}
                              disabled={!variant.inStock || variant.stock <= 0}
                            >
                              {variant.size} · {variant.flavor} —{' '}
                              {formatINR(variant.price)}
                              {!variant.inStock || variant.stock <= 0
                                ? ' (Out of stock)'
                                : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p className="text-xs text-[#525252]">
                          {v.size} · {v.flavor}
                        </p>
                      )}
                      <p className="font-heading text-lg font-bold text-[#101010] mt-0.5">
                        {formatINR(v.price)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!canMove}
                      onClick={() => {
                        onMoveToCart(product, v, 1);
                      }}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{canMove ? 'Move to Cart' : 'Out of Stock'}</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      className="p-2 border border-[#E5E5E5] hover:border-[#D90429] hover:text-[#D90429] cursor-pointer"
                      aria-label={`Remove ${product.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Dialog>
  );
};

/* ---------------- WhatsApp Fallback Dialog (when number isn't configured) ---------------- */
export const WhatsAppFallbackDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onGoToContact: () => void;
}> = ({ open, onClose, onGoToContact }) => (
  <Dialog
    open={open}
    onClose={onClose}
    title="WhatsApp & Store Contact"
    subtitle="Olympia Fitness Solution · Madurai"
    maxWidth="md"
  >
    <div className="p-6 space-y-4 text-sm text-[#525252]">
      <p>
        Direct WhatsApp chat activates automatically once{' '}
        <code className="px-1.5 py-0.5 bg-[#F5F5F5] border border-[#E5E5E5] text-[#101010] text-xs">
          NEXT_PUBLIC_WHATSAPP_NUMBER
        </code>{' '}
        is configured in your environment.
      </p>
      <p>
        In the meantime, you can submit a free supplement stack inquiry at our
        Madurai consultation desk or message us on Instagram.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            onClose();
            onGoToContact();
          }}
        >
          Send Store Inquiry
        </Button>
        <a
          href={OFS_BRAND.instagramUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 h-9 px-3.5 border border-[#101010] text-[#101010] text-xs font-bold uppercase tracking-wider rounded-[2px] hover:bg-[#101010] hover:text-white transition-colors"
        >
          <Instagram className="w-4 h-4 text-[#D90429]" />
          <span>@{OFS_BRAND.instagram}</span>
        </a>
      </div>
    </div>
  </Dialog>
);
