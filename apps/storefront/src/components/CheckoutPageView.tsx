'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Tag,
  Truck,
  User,
} from 'lucide-react';
import type {
  FulfillmentType,
  Order,
  PaymentMethod,
  SavedAddress,
} from '@ofs/types';
import {
  INDIAN_STATES,
  OFS_BRAND,
  SAMPLE_COUPONS,
  calculateCartTotals,
  checkDemoPinDelivery,
  evaluateCoupon,
  formatINR,
  formatOrderStatusLabel,
  getCloudinaryImageUrl,
  isValidEmail,
  isValidIndianMobile,
  isValidIndianPincode,
  normalizeIndianMobile,
} from '@ofs/utils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Eyebrow,
  FormField,
  Heading,
  Input,
  Select,
} from '@ofs/ui';
import { useStorefront } from './StorefrontProvider';

type CheckoutStep = 1 | 2 | 3 | 4 | 5;

const STEPS: { id: CheckoutStep; label: string; shortLabel: string }[] = [
  { id: 1, label: 'Customer Info', shortLabel: 'Info' },
  { id: 2, label: 'Delivery Address', shortLabel: 'Address' },
  { id: 3, label: 'Order Review', shortLabel: 'Review' },
  { id: 4, label: 'Payment', shortLabel: 'Payment' },
  { id: 5, label: 'Confirmation', shortLabel: 'Done' },
];

const DRAFT_STORAGE_KEY = 'ofs_checkout_draft_v1';

interface CheckoutDraft {
  fullName: string;
  mobile: string;
  email: string;
  fulfillment: FulfillmentType;
  selectedAddressId: string;
  houseNumber: string;
  street: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  paymentMethod: PaymentMethod;
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ofs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export const CheckoutPageView: React.FC = () => {
  const {
    cart,
    cartHydrated,
    promoCode,
    applyPromoCode,
    clearPromoCode,
    customerUser,
    loadingAuth,
    setCustomerUser,
    completeOrder,
    showToast,
  } = useStorefront();

  const [step, setStep] = useState<CheckoutStep>(1);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // Step 1: Customer Information
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');

  // Step 2: Delivery Address
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('delivery');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [houseNumber, setHouseNumber] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Madurai');
  const [state, setState] = useState('Tamil Nadu');
  const [pincode, setPincode] = useState('625009');
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);

  // Step 3/Summary Coupons
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Step 4: Payment & Submission Lock
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  // Step 5: Confirmation
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Hydrate optional draft after returning from login
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<CheckoutDraft>;
      if (d.fullName) setFullName(d.fullName);
      if (d.mobile) setMobile(d.mobile);
      if (d.email) setEmail(d.email);
      if (d.fulfillment) setFulfillment(d.fulfillment);
      if (d.selectedAddressId) setSelectedAddressId(d.selectedAddressId);
      if (d.houseNumber) setHouseNumber(d.houseNumber);
      if (d.street) setStreet(d.street);
      if (d.landmark) setLandmark(d.landmark);
      if (d.city) setCity(d.city);
      if (d.state) setState(d.state);
      if (d.pincode) setPincode(d.pincode);
      if (d.paymentMethod) setPaymentMethod(d.paymentMethod);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Sync draft to sessionStorage so returning from login keeps inputs
  useEffect(() => {
    if (confirmedOrder) return;
    try {
      const draft: CheckoutDraft = {
        fullName,
        mobile,
        email,
        fulfillment,
        selectedAddressId,
        houseNumber,
        street,
        landmark,
        city,
        state,
        pincode,
        paymentMethod,
      };
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
  }, [
    fullName,
    mobile,
    email,
    fulfillment,
    selectedAddressId,
    houseNumber,
    street,
    landmark,
    city,
    state,
    pincode,
    paymentMethod,
    confirmedOrder,
  ]);

  // Autofill from signed-in customer profile & saved default address
  useEffect(() => {
    if (!customerUser) return;
    setFullName((prev) => prev || customerUser.name || '');
    setMobile((prev) => prev || customerUser.phone || '');
    setEmail((prev) => prev || customerUser.email || '');

    if (customerUser.addresses.length > 0 && selectedAddressId === 'new' && !street) {
      const def =
        customerUser.addresses.find((a) => a.isDefault) ??
        customerUser.addresses[0];
      if (def) {
        applySavedAddress(def);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerUser]);

  // Reset idempotency key if cart/promo/fulfillment changes before confirmation
  const cartSignature = useMemo(
    () =>
      JSON.stringify({
        items: cart.map((i) => [i.sku, i.quantity]),
        promoCode,
        fulfillment,
      }),
    [cart, promoCode, fulfillment]
  );
  useEffect(() => {
    if (!confirmedOrder && !submitting) {
      idempotencyKeyRef.current = makeIdempotencyKey();
    }
  }, [cartSignature, confirmedOrder, submitting]);

  const applySavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    if (addr.recipientName) setFullName(addr.recipientName);
    if (addr.phone) setMobile(addr.phone);
    if (addr.houseNumber) {
      setHouseNumber(addr.houseNumber);
      setStreet(addr.street || addr.line1 || '');
    } else {
      const parts = (addr.line1 || '').split(',').map((s) => s.trim());
      setHouseNumber(parts[0] || '');
      setStreet(parts.slice(1).join(', ') || addr.line1 || '');
    }
    setLandmark(addr.landmark || '');
    setCity(addr.city || 'Madurai');
    setState(addr.state || 'Tamil Nadu');
    setPincode(addr.pincode || '625009');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.houseNumber;
      delete next.street;
      delete next.city;
      delete next.state;
      delete next.pincode;
      return next;
    });
  };

  const handleSelectNewAddress = () => {
    setSelectedAddressId('new');
    setHouseNumber('');
    setStreet('');
    setLandmark('');
    setCity('Madurai');
    setState('Tamil Nadu');
    setPincode('625009');
  };

  const totals = calculateCartTotals(cart, promoCode, fulfillment);
  const couponStatus = evaluateCoupon(promoCode, totals.subtotal);
  const pinPreview = useMemo(
    () => checkDemoPinDelivery(pincode, Math.max(0, totals.subtotal - totals.discountAmount)),
    [pincode, totals.subtotal, totals.discountAmount]
  );

  const validateStep1 = (): boolean => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (minimum 2 characters).';
    }
    if (!isValidIndianMobile(mobile)) {
      next.mobile =
        'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    if (!isValidEmail(email)) {
      next.email = 'Enter a valid email address for order receipts.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = (): boolean => {
    if (fulfillment === 'pickup') {
      setErrors({});
      return true;
    }
    const next: Record<string, string> = {};
    if (!houseNumber.trim()) {
      next.houseNumber = 'House / Flat / Door number is required.';
    }
    if (!street.trim()) {
      next.street = 'Street / Road / Locality is required.';
    }
    if (!city.trim()) {
      next.city = 'City / Town is required.';
    }
    if (!state.trim()) {
      next.state = 'Please select your state.';
    }
    if (!isValidIndianPincode(pincode)) {
      next.pincode = 'Enter a valid 6-digit Indian PIN code (e.g., 625009).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goToStep = (target: CheckoutStep) => {
    if (confirmedOrder) return;
    if (target <= step) {
      setErrors({});
      setStep(target);
      return;
    }
    if (target >= 2 && !validateStep1()) return;
    if (target >= 3 && !validateStep2()) return;
    setErrors({});
    setStep(target);
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
  };

  const persistNewAddressIfChecked = async () => {
    if (
      !customerUser ||
      fulfillment !== 'delivery' ||
      selectedAddressId !== 'new' ||
      !saveAddressToProfile
    ) {
      return;
    }
    const combinedLine1 = [
      houseNumber.trim(),
      street.trim(),
      landmark.trim() ? `Near ${landmark.trim()}` : '',
    ]
      .filter(Boolean)
      .join(', ');

    const newAddr: SavedAddress = {
      id: `addr-${Date.now().toString(36)}`,
      label: customerUser.addresses.length === 0 ? 'Primary' : 'Saved Address',
      recipientName: fullName.trim(),
      phone: normalizeIndianMobile(mobile),
      houseNumber: houseNumber.trim(),
      street: street.trim(),
      landmark: landmark.trim() || undefined,
      line1: combinedLine1,
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
      isDefault: customerUser.addresses.length === 0,
    };

    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizeIndianMobile(mobile),
          addresses: [...customerUser.addresses, newAddr],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { customer: typeof customerUser };
        setCustomerUser(json.customer);
      }
    } catch {
      // non-blocking address save failure
    }
  };

  const submitOrderToServer = async (extra?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  }) => {
    const combinedAddress = [
      houseNumber.trim(),
      street.trim(),
      landmark.trim() ? `Near ${landmark.trim()}` : '',
    ]
      .filter(Boolean)
      .join(', ');

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey: idempotencyKeyRef.current,
        customerName: fullName.trim(),
        phone: normalizeIndianMobile(mobile),
        email: email.trim().toLowerCase(),
        fulfillment,
        houseNumber: fulfillment === 'delivery' ? houseNumber.trim() : undefined,
        street: fulfillment === 'delivery' ? street.trim() : undefined,
        landmark: fulfillment === 'delivery' ? landmark.trim() || undefined : undefined,
        address: fulfillment === 'delivery' ? combinedAddress : undefined,
        city: fulfillment === 'delivery' ? city.trim() : undefined,
        state: fulfillment === 'delivery' ? state.trim() : undefined,
        pincode: fulfillment === 'delivery' ? pincode.trim() : undefined,
        paymentMethod,
        paymentStatus:
          paymentMethod === 'cod'
            ? fulfillment === 'pickup'
              ? 'pay_at_store'
              : 'pending'
            : 'paid',
        razorpayOrderId: extra?.razorpayOrderId,
        razorpayPaymentId: extra?.razorpayPaymentId,
        promoCode: promoCode || undefined,
        items: cart.map((item) => ({
          productId: item.productId,
          sku: item.sku,
          quantity: item.quantity,
        })),
      }),
    });

    const data = (await res.json()) as { order?: Order; error?: string };
    if (!res.ok || !data.order) {
      throw new Error(data.error || 'Unable to confirm order.');
    }

    await persistNewAddressIfChecked();
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setConfirmedOrder(data.order);
    setStep(5);
    completeOrder(data.order);
  };

  const handlePlaceOrder = async () => {
    if (submitLockRef.current || submitting || confirmedOrder) return;
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }
    if (!customerUser) {
      setSubmitError('Please sign in to place your order.');
      return;
    }
    if (cart.length === 0) {
      setSubmitError('Your shopping bag is empty.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError('');

    try {
      if (paymentMethod === 'razorpay') {
        const rzpInit = await fetch('/api/razorpay/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            promoCode: promoCode || undefined,
            fulfillment,
            items: cart.map((i) => ({
              productId: i.productId,
              sku: i.sku,
              quantity: i.quantity,
            })),
          }),
        });
        const rzpData = (await rzpInit.json()) as {
          mode?: 'live' | 'demo';
          keyId?: string | null;
          order?: { id: string; amount: number; currency: string };
          error?: string;
        };
        if (!rzpInit.ok || !rzpData.order) {
          throw new Error(
            rzpData.error || 'Could not initialize payment gateway.'
          );
        }

        if (rzpData.mode === 'live' && rzpData.keyId && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: rzpData.keyId,
            amount: rzpData.order.amount,
            currency: rzpData.order.currency,
            name: OFS_BRAND.name,
            description: 'Sports Nutrition Order — Madurai',
            order_id: rzpData.order.id,
            prefill: {
              name: fullName.trim(),
              contact: normalizeIndianMobile(mobile),
              email: email.trim(),
            },
            theme: { color: '#D90429' },
            modal: {
              ondismiss: () => {
                submitLockRef.current = false;
                setSubmitting(false);
              },
            },
            handler: async (resp: { razorpay_payment_id?: string }) => {
              try {
                await submitOrderToServer({
                  razorpayOrderId: rzpData.order!.id,
                  razorpayPaymentId: resp.razorpay_payment_id,
                });
              } catch (err) {
                setSubmitError(
                  err instanceof Error ? err.message : 'Order creation failed.'
                );
              } finally {
                submitLockRef.current = false;
                setSubmitting(false);
              }
            },
          });
          rzp.open();
          return;
        }

        await submitOrderToServer({
          razorpayOrderId: rzpData.order.id,
          razorpayPaymentId: `pay_demo_${Date.now()}`,
        });
      } else {
        await submitOrderToServer();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout error';
      setSubmitError(msg);
      showToast(msg);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  if (!cartHydrated) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-14 bg-[#F5F5F5] border border-[#E5E5E5] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 h-96 bg-[#F5F5F5] border border-[#E5E5E5] animate-pulse" />
          <div className="lg:col-span-4 h-80 bg-[#F5F5F5] border border-[#E5E5E5] animate-pulse" />
        </div>
      </div>
    );
  }

  if (cart.length === 0 && !confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
        <div className="w-16 h-16 bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7 text-[#525252]" />
        </div>
        <Eyebrow>Olympia Fitness Solution · Checkout</Eyebrow>
        <Heading as="h1" size="xl">
          Your Supplement Bag Is Empty
        </Heading>
        <p className="text-sm text-[#525252] max-w-md mx-auto">
          Add whey protein, creatine, pre-workout, or wellness supplements to
          begin checkout. Free shipping applies automatically above{' '}
          {formatINR(OFS_BRAND.freeShippingThreshold)}.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/shop"
            className="inline-flex items-center justify-center h-11 px-6 bg-[#D90429] hover:bg-[#b50322] text-white text-xs font-bold uppercase tracking-wider rounded-[2px]"
          >
            Shop Supplements
          </Link>
          <Link
            href="/cart"
            className="inline-flex items-center justify-center h-11 px-6 border border-[#101010] text-xs font-bold uppercase tracking-wider text-[#101010] hover:bg-[#101010] hover:text-white transition-colors rounded-[2px]"
          >
            View Cart & Wishlist
          </Link>
        </div>
      </div>
    );
  }

  const displayItems = confirmedOrder ? confirmedOrder.items : cart;
  const displayTotals = confirmedOrder
    ? {
        subtotal: confirmedOrder.subtotal,
        discountAmount: confirmedOrder.discountAmount,
        shippingFee: confirmedOrder.shippingFee,
        total: confirmedOrder.total,
        totalItems: confirmedOrder.items.reduce((s, i) => s + i.quantity, 0),
      }
    : totals;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-28 lg:pb-12">
      {/* Top Breadcrumb & Security Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E5E5E5]">
        <div>
          <nav className="text-xs text-[#525252] flex items-center gap-2 mb-1.5">
            <Link href="/" className="hover:text-[#101010]">
              Home
            </Link>
            <span>/</span>
            <Link href="/cart" className="hover:text-[#101010]">
              Cart
            </Link>
            <span>/</span>
            <span className="font-semibold text-[#101010]">Checkout</span>
          </nav>
          <Heading as="h1" size="xl">
            {confirmedOrder ? 'Order Confirmed' : 'Secure Checkout'}
          </Heading>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-2 bg-[#F5F5F5] border border-[#E5E5E5] text-xs font-semibold text-[#101010] self-start sm:self-auto">
          <Lock className="w-3.5 h-3.5 text-[#D90429]" />
          <span>Trusted Server-Verified Pricing</span>
        </div>
      </div>

      {/* 5-Step Progress Stepper */}
      <div className="mt-6 mb-7">
        <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
          {STEPS.map((s) => {
            const isCompleted = step > s.id || Boolean(confirmedOrder && s.id <= 5);
            const isCurrent = step === s.id;
            const clickable = !confirmedOrder && s.id < step;

            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && goToStep(s.id)}
                  className={`w-full p-2 sm:p-3 border text-left transition-colors ${
                    isCurrent
                      ? 'border-[#D90429] bg-[#101010] text-white'
                      : isCompleted
                        ? 'border-[#101010] bg-[#F5F5F5] text-[#101010] hover:bg-neutral-200 cursor-pointer'
                        : 'border-[#E5E5E5] bg-white text-[#737373]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`w-5 h-5 text-[11px] font-bold flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-[#D90429] text-white'
                          : isCompleted
                            ? 'bg-[#101010] text-white'
                            : 'bg-[#F5F5F5] text-[#525252]'
                      }`}
                    >
                      {isCompleted && !isCurrent ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        s.id
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">
                    <span className="sm:hidden">{s.shortLabel}</span>
                    <span className="hidden sm:inline">{s.label}</span>
                  </p>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Mobile Collapsible Order Summary Accordion */}
      {!confirmedOrder && (
        <div className="lg:hidden mb-6 border border-[#101010] bg-[#F5F5F5]">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((o) => !o)}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#101010]">
              <ShoppingBag className="w-4 h-4 text-[#D90429]" />
              <span>
                {mobileSummaryOpen ? 'Hide' : 'Show'} Order Summary (
                {displayTotals.totalItems} item
                {displayTotals.totalItems === 1 ? '' : 's'})
              </span>
              {mobileSummaryOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </div>
            <span className="font-heading text-xl font-bold text-[#101010] tabular-nums">
              {formatINR(displayTotals.total)}
            </span>
          </button>

          {mobileSummaryOpen && (
            <div className="px-4 pb-4 pt-2 border-t border-[#E5E5E5] bg-white space-y-3">
              <div className="divide-y divide-[#E5E5E5]">
                {displayItems.map((item) => (
                  <div
                    key={item.sku}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getCloudinaryImageUrl(item.image)}
                        alt={item.name}
                        className="w-11 h-11 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#101010] truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#525252]">
                          {item.size} · {item.flavor} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#101010] tabular-nums shrink-0">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-[#E5E5E5] space-y-1 text-xs tabular-nums">
                <div className="flex justify-between text-[#525252]">
                  <span>Subtotal</span>
                  <span>{formatINR(displayTotals.subtotal)}</span>
                </div>
                {displayTotals.discountAmount > 0 && (
                  <div className="flex justify-between text-[#D90429] font-semibold">
                    <span>Discount</span>
                    <span>-{formatINR(displayTotals.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#525252]">
                  <span>Shipping</span>
                  <span>
                    {displayTotals.shippingFee === 0
                      ? 'FREE'
                      : formatINR(displayTotals.shippingFee)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Step Flow Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* STEP 1: CUSTOMER INFORMATION */}
          {step === 1 && (
            <Card>
              <CardContent className="p-5 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-4 border-b border-[#E5E5E5] pb-4">
                  <div className="flex items-center gap-2.5">
                    <User className="w-5 h-5 text-[#D90429]" />
                    <div>
                      <Eyebrow>Step 1 of 5</Eyebrow>
                      <Heading as="h2" size="lg">
                        Customer Information
                      </Heading>
                    </div>
                  </div>
                  {!loadingAuth && !customerUser && (
                    <Link
                      href="/login?next=/checkout"
                      className="text-xs font-bold uppercase tracking-wider text-[#D90429] hover:underline shrink-0"
                    >
                      Sign In for Saved Addresses →
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <FormField
                      label="Full Name"
                      htmlFor="chk-fullname"
                      required
                      error={errors.fullName}
                    >
                      <Input
                        id="chk-fullname"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Arjun Karthik"
                        hasError={Boolean(errors.fullName)}
                      />
                    </FormField>
                  </div>

                  <FormField
                    label="Mobile Number (India)"
                    htmlFor="chk-mobile"
                    required
                    error={errors.mobile}
                    hint="10-digit number starting with 6–9 (e.g., 9876543210)"
                  >
                    <Input
                      id="chk-mobile"
                      type="tel"
                      inputMode="numeric"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="9876543210"
                      hasError={Boolean(errors.mobile)}
                    />
                  </FormField>

                  <FormField
                    label="Email Address"
                    htmlFor="chk-email"
                    required
                    error={errors.email}
                    hint="Order confirmation & updates"
                  >
                    <Input
                      id="chk-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      hasError={Boolean(errors.email)}
                    />
                  </FormField>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={() => goToStep(2)}
                    className="w-full sm:w-auto"
                  >
                    <span>Continue to Delivery Address</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* STEP 2: DELIVERY ADDRESS */}
          {step === 2 && (
            <Card>
              <CardContent className="p-5 sm:p-7 space-y-6">
                <div className="flex items-center gap-2.5 border-b border-[#E5E5E5] pb-4">
                  <MapPin className="w-5 h-5 text-[#D90429]" />
                  <div>
                    <Eyebrow>Step 2 of 5</Eyebrow>
                    <Heading as="h2" size="lg">
                      Delivery Address
                    </Heading>
                  </div>
                </div>

                {/* Fulfillment Option */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillment('delivery')}
                    className={`p-4 border text-left transition-colors cursor-pointer ${
                      fulfillment === 'delivery'
                        ? 'border-[#101010] bg-[#101010] text-white'
                        : 'border-[#E5E5E5] bg-white hover:border-[#101010]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Truck className="w-5 h-5 text-[#D90429]" />
                      <Badge variant="gold">
                        FREE ABOVE {formatINR(OFS_BRAND.freeShippingThreshold)}
                      </Badge>
                    </div>
                    <p className="font-heading text-lg font-bold uppercase mt-2">
                      Doorstep Delivery
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        fulfillment === 'delivery'
                          ? 'text-neutral-300'
                          : 'text-[#525252]'
                      }`}
                    >
                      Standard {formatINR(OFS_BRAND.standardShippingFee)} ·
                      Free over {formatINR(OFS_BRAND.freeShippingThreshold)}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFulfillment('pickup')}
                    className={`p-4 border text-left transition-colors cursor-pointer ${
                      fulfillment === 'pickup'
                        ? 'border-[#101010] bg-[#101010] text-white'
                        : 'border-[#E5E5E5] bg-white hover:border-[#101010]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Store className="w-5 h-5 text-[#FFB703]" />
                      <Badge variant="black">FREE PICKUP</Badge>
                    </div>
                    <p className="font-heading text-lg font-bold uppercase mt-2">
                      Madurai Store Pickup
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        fulfillment === 'pickup'
                          ? 'text-neutral-300'
                          : 'text-[#525252]'
                      }`}
                    >
                      231H Kamarajar Salai, Madurai – 625009
                    </p>
                  </button>
                </div>

                {fulfillment === 'delivery' ? (
                  <div className="space-y-5">
                    {/* Saved Delivery Addresses */}
                    {customerUser && customerUser.addresses.length > 0 && (
                      <div className="space-y-2.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#101010]">
                          Select a Saved Delivery Address
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {customerUser.addresses.map((addr) => {
                            const selected = selectedAddressId === addr.id;
                            return (
                              <button
                                key={addr.id}
                                type="button"
                                onClick={() => applySavedAddress(addr)}
                                className={`p-3.5 border text-left transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-[#D90429] bg-[#F5F5F5] ring-1 ring-[#D90429]'
                                    : 'border-[#E5E5E5] bg-white hover:border-[#101010]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-[#101010]">
                                    {addr.label}
                                  </span>
                                  {addr.isDefault && (
                                    <Badge variant="gold">Default</Badge>
                                  )}
                                </div>
                                <p className="text-xs font-semibold text-[#101010] mt-1">
                                  {addr.recipientName}
                                </p>
                                <p className="text-xs text-[#525252] mt-0.5">
                                  {addr.line1}, {addr.city}
                                  {addr.state ? `, ${addr.state}` : ''} –{' '}
                                  {addr.pincode}
                                </p>
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={handleSelectNewAddress}
                            className={`p-3.5 border border-dashed text-left transition-colors cursor-pointer flex flex-col justify-center ${
                              selectedAddressId === 'new'
                                ? 'border-[#D90429] bg-[#F5F5F5]'
                                : 'border-[#E5E5E5] bg-white hover:border-[#101010]'
                            }`}
                          >
                            <span className="text-xs font-bold uppercase tracking-wider text-[#D90429]">
                              + Enter New Address
                            </span>
                            <span className="text-xs text-[#525252] mt-0.5">
                              Deliver to another home, office, or gym
                            </span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Detailed Delivery Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        label="House / Flat / Door No."
                        htmlFor="chk-house"
                        required
                        error={errors.houseNumber}
                      >
                        <Input
                          id="chk-house"
                          value={houseNumber}
                          onChange={(e) => setHouseNumber(e.target.value)}
                          placeholder="e.g., Flat 3B / No. 42"
                          hasError={Boolean(errors.houseNumber)}
                        />
                      </FormField>

                      <FormField
                        label="Street / Road / Locality"
                        htmlFor="chk-street"
                        required
                        error={errors.street}
                      >
                        <Input
                          id="chk-street"
                          value={street}
                          onChange={(e) => setStreet(e.target.value)}
                          placeholder="e.g., Kamarajar Salai, KK Nagar"
                          hasError={Boolean(errors.street)}
                        />
                      </FormField>

                      <div className="sm:col-span-2">
                        <FormField
                          label="Landmark (Optional)"
                          htmlFor="chk-landmark"
                        >
                          <Input
                            id="chk-landmark"
                            value={landmark}
                            onChange={(e) => setLandmark(e.target.value)}
                            placeholder="e.g., Near Rajeswari Rice City"
                          />
                        </FormField>
                      </div>

                      <FormField
                        label="City / Town"
                        htmlFor="chk-city"
                        required
                        error={errors.city}
                      >
                        <Input
                          id="chk-city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Madurai"
                          hasError={Boolean(errors.city)}
                        />
                      </FormField>

                      <FormField
                        label="State"
                        htmlFor="chk-state"
                        required
                        error={errors.state}
                      >
                        <Select
                          id="chk-state"
                          value={state}
                          onChange={(e) => setState(e.target.value)}
                        >
                          {INDIAN_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </Select>
                      </FormField>

                      <div className="sm:col-span-2">
                        <FormField
                          label="PIN Code (India)"
                          htmlFor="chk-pincode"
                          required
                          error={errors.pincode}
                        >
                          <Input
                            id="chk-pincode"
                            inputMode="numeric"
                            maxLength={6}
                            value={pincode}
                            onChange={(e) =>
                              setPincode(
                                e.target.value.replace(/\D/g, '').slice(0, 6)
                              )
                            }
                            placeholder="625009"
                            hasError={Boolean(errors.pincode)}
                          />
                        </FormField>
                      </div>
                    </div>

                    {pincode.length === 6 && pinPreview.valid && (
                      <div className="p-3 bg-[#F5F5F5] border-l-4 border-[#101010] text-xs">
                        <p className="font-bold text-[#101010]">
                          {pinPreview.zone}: {pinPreview.etaText}
                        </p>
                        <p className="text-[#525252] mt-0.5">
                          {pinPreview.shippingFeeNote}
                        </p>
                      </div>
                    )}

                    {customerUser && selectedAddressId === 'new' && (
                      <label className="flex items-center gap-2.5 text-xs font-medium text-[#101010] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saveAddressToProfile}
                          onChange={(e) =>
                            setSaveAddressToProfile(e.target.checked)
                          }
                          className="w-4 h-4 accent-[#D90429]"
                        />
                        <span>
                          Save this delivery address to my OFS account for faster
                          future checkout
                        </span>
                      </label>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-[#F5F5F5] border-l-4 border-[#D90429] text-sm space-y-1">
                    <p className="font-bold text-[#101010]">
                      Collect at {OFS_BRAND.name} Flagship Store
                    </p>
                    <p className="text-xs text-[#525252]">
                      {OFS_BRAND.address} · {OFS_BRAND.hours}
                    </p>
                  </div>
                )}

                <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => goToStep(1)}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={() => goToStep(3)}
                  >
                    <span>Continue to Order Review</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* STEP 3: ORDER REVIEW */}
          {step === 3 && (
            <Card>
              <CardContent className="p-5 sm:p-7 space-y-6">
                <div className="flex items-center gap-2.5 border-b border-[#E5E5E5] pb-4">
                  <Package className="w-5 h-5 text-[#D90429]" />
                  <div>
                    <Eyebrow>Step 3 of 5</Eyebrow>
                    <Heading as="h2" size="lg">
                      Review Your Order
                    </Heading>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-[#F5F5F5] border border-[#E5E5E5] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
                        Customer Info
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-xs font-bold text-[#D90429] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-sm font-bold text-[#101010]">{fullName}</p>
                    <p className="text-xs text-[#525252]">
                      +91 {normalizeIndianMobile(mobile)}
                    </p>
                    <p className="text-xs text-[#525252]">{email}</p>
                  </div>

                  <div className="p-4 bg-[#F5F5F5] border border-[#E5E5E5] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
                        {fulfillment === 'pickup'
                          ? 'Store Pickup'
                          : 'Delivery Address'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="text-xs font-bold text-[#D90429] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {fulfillment === 'pickup' ? (
                      <>
                        <p className="text-sm font-bold text-[#101010]">
                          Madurai Flagship Store
                        </p>
                        <p className="text-xs text-[#525252]">
                          {OFS_BRAND.address}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-bold text-[#101010]">
                          {houseNumber}, {street}
                        </p>
                        {landmark && (
                          <p className="text-xs text-[#525252]">
                            Landmark: {landmark}
                          </p>
                        )}
                        <p className="text-xs text-[#525252]">
                          {city}, {state} – {pincode}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {/* Items Review */}
                <div className="border border-[#E5E5E5] divide-y divide-[#E5E5E5]">
                  {cart.map((item) => (
                    <div
                      key={item.sku}
                      className="p-3.5 sm:p-4 flex items-center justify-between gap-4 bg-white"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={getCloudinaryImageUrl(item.image)}
                          alt={item.name}
                          className="w-14 h-14 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-1 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-heading text-base font-bold uppercase text-[#101010] leading-tight">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#525252] mt-0.5">
                            {item.size} · {item.flavor} · Qty {item.quantity} ×{' '}
                            {formatINR(item.price)}
                          </p>
                        </div>
                      </div>
                      <span className="font-heading text-lg font-bold text-[#101010] tabular-nums shrink-0">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => goToStep(2)}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={() => goToStep(4)}
                  >
                    <span>Proceed to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* STEP 4: PAYMENT */}
          {step === 4 && (
            <Card>
              <CardContent className="p-5 sm:p-7 space-y-6">
                <div className="flex items-center gap-2.5 border-b border-[#E5E5E5] pb-4">
                  <CreditCard className="w-5 h-5 text-[#D90429]" />
                  <div>
                    <Eyebrow>Step 4 of 5</Eyebrow>
                    <Heading as="h2" size="lg">
                      Payment Method
                    </Heading>
                  </div>
                </div>

                {!loadingAuth && !customerUser && (
                  <div className="p-5 bg-[#F5F5F5] border-2 border-[#D90429] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D90429]">
                      <Lock className="w-4 h-4" />
                      <span>Sign In Required to Complete Order</span>
                    </div>
                    <p className="text-sm text-[#101010]">
                      Your supplement bag and delivery form details are saved.
                      Sign in or register to place and track your order.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Link
                        href="/login?next=/checkout"
                        className="inline-flex items-center justify-center h-10 px-5 bg-[#D90429] hover:bg-[#b50322] text-white text-xs font-bold uppercase tracking-wider rounded-[2px]"
                      >
                        Sign In & Continue Checkout
                      </Link>
                      <Link
                        href="/register?next=/checkout"
                        className="inline-flex items-center justify-center h-10 px-5 border border-[#101010] bg-white text-xs font-bold uppercase tracking-wider text-[#101010] rounded-[2px]"
                      >
                        Create New Account
                      </Link>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <label
                    className={`p-4 border flex items-start gap-3.5 cursor-pointer transition-colors ${
                      paymentMethod === 'upi'
                        ? 'border-[#101010] bg-[#F5F5F5]'
                        : 'border-[#E5E5E5] bg-white hover:border-[#101010]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'upi'}
                      onChange={() => setPaymentMethod('upi')}
                      className="mt-1 accent-[#D90429]"
                    />
                    <Smartphone className="w-5 h-5 text-[#D90429] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#101010]">
                        UPI Instant Demo Pay (GPay / PhonePe / BHIM)
                      </p>
                      <p className="text-xs text-[#525252] mt-0.5">
                        Simulated instant confirmation in local demonstration mode.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`p-4 border flex items-start gap-3.5 cursor-pointer transition-colors ${
                      paymentMethod === 'razorpay'
                        ? 'border-[#101010] bg-[#F5F5F5]'
                        : 'border-[#E5E5E5] bg-white hover:border-[#101010]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      className="mt-1 accent-[#D90429]"
                    />
                    <CreditCard className="w-5 h-5 text-[#D90429] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#101010]">
                        Razorpay Gateway (Cards / NetBanking / Demo Mode)
                      </p>
                      <p className="text-xs text-[#525252] mt-0.5">
                        Uses Razorpay demo test flow when live keys are unconfigured.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`p-4 border flex items-start gap-3.5 cursor-pointer transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[#101010] bg-[#F5F5F5]'
                        : 'border-[#E5E5E5] bg-white hover:border-[#101010]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 accent-[#D90429]"
                    />
                    <Truck className="w-5 h-5 text-[#101010] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#101010]">
                        {fulfillment === 'pickup'
                          ? 'Pay at Madurai Store Counter'
                          : 'Cash on Delivery (COD)'}
                      </p>
                      <p className="text-xs text-[#525252] mt-0.5">
                        {fulfillment === 'pickup'
                          ? 'Pay via Cash or UPI when collecting at 231H Kamarajar Salai.'
                          : 'Pay via Cash or UPI on delivery arrival.'}
                      </p>
                    </div>
                  </label>
                </div>

                {submitError && (
                  <div className="p-3.5 bg-[#D90429]/10 border border-[#D90429] text-xs font-semibold text-[#D90429]">
                    {submitError}
                  </div>
                )}

                <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={submitting}
                    onClick={() => goToStep(3)}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={submitting || !customerUser}
                    onClick={handlePlaceOrder}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {submitting
                        ? 'Confirming Order...'
                        : `Confirm & Pay ${formatINR(totals.total)}`}
                    </span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* STEP 5: CONFIRMATION */}
          {step === 5 && confirmedOrder && (
            <Card className="border-2 border-[#101010]">
              <CardContent className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E5E5]">
                  <div className="flex items-start gap-3.5">
                    <CheckCircle2 className="w-9 h-9 text-[#D90429] shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#525252]">
                        Order Reference #{confirmedOrder.id}
                      </p>
                      <Heading as="h2" size="lg">
                        Thank You, {confirmedOrder.customerName}
                      </Heading>
                      <p className="text-xs text-[#525252] mt-1">
                        {confirmedOrder.fulfillment === 'pickup'
                          ? `Ready for counter pickup at ${OFS_BRAND.address}`
                          : `Dispatching to ${confirmedOrder.address}, ${confirmedOrder.city}${confirmedOrder.state ? `, ${confirmedOrder.state}` : ''} – ${confirmedOrder.pincode}`}
                      </p>
                    </div>
                  </div>
                  <Badge variant="gold">
                    {formatOrderStatusLabel(confirmedOrder.status)}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-[#F5F5F5] p-4 border border-[#E5E5E5]">
                  <div>
                    <p className="font-bold uppercase tracking-wider text-[#737373]">
                      Customer Contact
                    </p>
                    <p className="font-semibold text-[#101010] mt-1">
                      +91 {confirmedOrder.phone}
                    </p>
                    <p className="text-[#525252]">{confirmedOrder.email}</p>
                  </div>
                  <div>
                    <p className="font-bold uppercase tracking-wider text-[#737373]">
                      Payment Method
                    </p>
                    <p className="font-semibold text-[#101010] mt-1 uppercase">
                      {confirmedOrder.paymentMethod}
                    </p>
                    <p className="text-[#525252] uppercase">
                      Status: {confirmedOrder.paymentStatus.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold uppercase tracking-wider text-[#737373]">
                      Server Total
                    </p>
                    <p className="font-heading text-xl font-bold text-[#101010] mt-0.5">
                      {formatINR(confirmedOrder.total)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/account"
                    className="inline-flex items-center justify-center h-11 px-6 bg-[#101010] hover:bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors"
                  >
                    Track Order in My Account
                  </Link>
                  <Link
                    href="/shop"
                    className="inline-flex items-center justify-center h-11 px-6 border border-[#101010] bg-white hover:bg-[#F5F5F5] text-[#101010] text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors"
                  >
                    Continue Shopping
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sticky Desktop Order Summary Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <Card>
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
                <div>
                  <Eyebrow>Order Summary</Eyebrow>
                  <h2 className="font-heading text-2xl font-bold uppercase text-[#101010]">
                    {displayTotals.totalItems} Item
                    {displayTotals.totalItems === 1 ? '' : 's'}
                  </h2>
                </div>
                {!confirmedOrder && (
                  <Link
                    href="/cart"
                    className="text-xs font-bold uppercase tracking-wider text-[#D90429] hover:underline"
                  >
                    Edit Cart
                  </Link>
                )}
              </div>

              <div className="divide-y divide-[#E5E5E5] max-h-72 overflow-y-auto pr-1">
                {displayItems.map((item) => (
                  <div
                    key={item.sku}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={getCloudinaryImageUrl(item.image)}
                        alt={item.name}
                        className="w-12 h-12 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#101010] truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#525252]">
                          {item.size} · {item.flavor} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#101010] tabular-nums shrink-0">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {!confirmedOrder && (
                <div className="pt-3 border-t border-[#E5E5E5] space-y-2">
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code"
                      className="!h-9 !text-xs uppercase flex-1"
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      className="!h-9"
                    >
                      Apply
                    </Button>
                  </form>
                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_COUPONS.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          const res = applyPromoCode(c.code);
                          setCouponMsg({ ok: res.ok, text: res.message });
                        }}
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                          promoCode === c.code
                            ? 'bg-[#101010] text-white border-[#101010]'
                            : 'bg-[#F5F5F5] text-[#101010] border-[#E5E5E5]'
                        }`}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                  {promoCode && (
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#FFB703]/20 border border-[#FFB703] text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Tag className="w-3 h-3" />
                        {couponStatus.valid
                          ? `${promoCode} active`
                          : couponStatus.message}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          clearPromoCode();
                          setCouponMsg(null);
                        }}
                        className="underline font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  {couponMsg && !promoCode && (
                    <p
                      className={`text-xs font-medium ${
                        couponMsg.ok ? 'text-[#101010]' : 'text-[#D90429]'
                      }`}
                    >
                      {couponMsg.text}
                    </p>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-[#E5E5E5] space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-[#525252]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#101010]">
                    {formatINR(displayTotals.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#525252]">
                  <span>Discounts</span>
                  <span
                    className={
                      displayTotals.discountAmount > 0
                        ? 'font-semibold text-[#D90429]'
                        : ''
                    }
                  >
                    -{formatINR(displayTotals.discountAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-[#525252]">
                  <span>
                    Shipping (
                    {fulfillment === 'pickup'
                      ? 'Store Pickup'
                      : `Free > ${formatINR(OFS_BRAND.freeShippingThreshold)}`}
                    )
                  </span>
                  <span className="font-semibold text-[#101010]">
                    {displayTotals.shippingFee === 0
                      ? 'FREE'
                      : formatINR(displayTotals.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-3 border-t border-[#101010]">
                  <span className="font-heading text-xl font-bold uppercase text-[#101010]">
                    Final Total
                  </span>
                  <span className="font-heading text-3xl font-bold text-[#101010]">
                    {formatINR(displayTotals.total)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
};
