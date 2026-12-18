'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import type { CustomerProfile, Order, SavedAddress } from '@ofs/types';
import {
  formatINR,
  formatOrderStatusLabel,
  getCloudinaryImageUrl,
} from '@ofs/utils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Eyebrow,
  FormField,
  Heading,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@ofs/ui';
import { useStorefront } from './StorefrontProvider';

type AccountTab = 'profile' | 'addresses' | 'orders' | 'wishlist' | 'tracking';

const TRACKING_STEPS_DELIVERY = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
] as const;

const TRACKING_STEPS_PICKUP = [
  'pending',
  'confirmed',
  'packed',
  'ready_for_pickup',
  'delivered',
] as const;

export const AccountDashboard: React.FC<{
  initialCustomer: CustomerProfile;
  initialOrders: Order[];
  authMode: 'firebase' | 'demo';
}> = ({ initialCustomer, initialOrders, authMode }) => {
  const router = useRouter();
  const {
    products,
    wishlist,
    toggleWishlist,
    moveToCart,
    logoutCustomer,
    setCustomerUser,
    showToast,
  } = useStorefront();
  const [wishlistSkuMap, setWishlistSkuMap] = useState<Record<string, string>>(
    {}
  );

  const [tab, setTab] = useState<AccountTab>('orders');
  const [customer, setCustomer] = useState<CustomerProfile>(initialCustomer);
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  // Profile form state
  const [name, setName] = useState(initialCustomer.name);
  const [phone, setPhone] = useState(initialCustomer.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address form state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState(initialCustomer.name);
  const [addrPhone, setAddrPhone] = useState(initialCustomer.phone || '');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('Madurai');
  const [addrPin, setAddrPin] = useState('625009');
  const [addrError, setAddrError] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  // Order Tracking state
  const [trackedOrderId, setTrackedOrderId] = useState<string>(
    initialOrders[0]?.id || ''
  );
  const [trackQuery, setTrackQuery] = useState(initialOrders[0]?.id || '');
  const [trackError, setTrackError] = useState('');

  const savedWishlistProducts = products.filter((p) => wishlist.includes(p.id));
  const trackedOrder = orders.find(
    (o) => o.id.toUpperCase() === trackedOrderId.trim().toUpperCase()
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });
      if (res.ok) {
        const data = (await res.json()) as { customer: CustomerProfile };
        setCustomer(data.customer);
        setCustomerUser(data.customer);
        showToast('Profile updated.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const persistAddresses = async (nextAddresses: SavedAddress[]) => {
    setSavingAddr(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addresses: nextAddresses }),
      });
      if (res.ok) {
        const data = (await res.json()) as { customer: CustomerProfile };
        setCustomer(data.customer);
        setCustomerUser(data.customer);
      }
    } finally {
      setSavingAddr(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError('');
    if (!addrRecipient.trim() || !addrLine1.trim() || !/^\d{6}$/.test(addrPin)) {
      setAddrError('Enter recipient name, street address, and a 6-digit PIN code.');
      return;
    }
    const newAddr: SavedAddress = {
      id: `addr-${Date.now().toString(36)}`,
      label: addrLabel.trim() || 'Saved Address',
      recipientName: addrRecipient.trim(),
      phone: addrPhone.trim(),
      line1: addrLine1.trim(),
      city: addrCity.trim() || 'Madurai',
      pincode: addrPin.trim(),
      isDefault: customer.addresses.length === 0,
    };
    await persistAddresses([...customer.addresses, newAddr]);
    setAddrLine1('');
    showToast('Saved new delivery address.');
  };

  const handleDeleteAddress = async (id: string) => {
    const filtered = customer.addresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    await persistAddresses(filtered);
    showToast('Removed address.');
  };

  const handleSetDefaultAddress = async (id: string) => {
    const next = customer.addresses.map((a) => ({
      ...a,
      isDefault: a.id === id,
    }));
    await persistAddresses(next);
    showToast('Updated default delivery address.');
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    const q = trackQuery.trim().toUpperCase();
    if (!q) return;
    const res = await fetch(`/api/orders?orderId=${encodeURIComponent(q)}`);
    if (res.ok) {
      const data = (await res.json()) as { orders: Order[] };
      if (data.orders.length > 0) {
        setTrackedOrderId(data.orders[0].id);
        setOrders((prev) =>
          prev.some((o) => o.id === data.orders[0].id)
            ? prev
            : [data.orders[0], ...prev]
        );
      } else {
        setTrackError(
          `No order #${q} found under your account (${customer.email}).`
        );
      }
    }
  };

  const handleLogout = async () => {
    await logoutCustomer();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="bg-[#F5F5F5] min-h-[75vh] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Account Header */}
        <div className="bg-[#101010] text-white p-6 sm:p-8 border-2 border-[#101010] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-[#D90429] text-white flex items-center justify-center shrink-0">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Eyebrow className="text-[#FFB703]">My Athlete Account</Eyebrow>
                <Badge variant={authMode === 'firebase' ? 'red' : 'gold'}>
                  {authMode === 'firebase' ? 'FIREBASE AUTH' : 'DEMO AUTH'}
                </Badge>
              </div>
              <Heading as="h1" size="lg" className="text-white mt-0.5">
                {customer.name}
              </Heading>
              <p className="text-xs text-neutral-300 mt-1">
                {customer.email}
                {customer.phone ? ` · ${customer.phone}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 h-10 px-4 bg-white text-[#101010] text-xs font-bold uppercase tracking-wider rounded-[2px] hover:bg-[#FFB703]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Continue Shopping</span>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleLogout()}
              className="!bg-transparent !text-white !border-neutral-600 hover:!border-[#D90429] hover:!bg-[#D90429]"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </Button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'orders', label: `Order History (${orders.length})`, icon: Package },
            { id: 'tracking', label: 'Order Tracking', icon: Truck },
            { id: 'addresses', label: `Saved Addresses (${customer.addresses.length})`, icon: MapPin },
            { id: 'wishlist', label: `Wishlist (${savedWishlistProducts.length})`, icon: Heart },
            { id: 'profile', label: 'Profile Info', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AccountTab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] border rounded-[2px] whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#101010] text-white border-[#101010]'
                    : 'bg-white text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    active ? 'text-[#FFB703]' : 'text-[#D90429]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* 1. Order History */}
        {tab === 'orders' && (
          <Card>
            <CardHeader>
              <Eyebrow>Private Order Records</Eyebrow>
              <CardTitle className="mt-1">Your Order History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {orders.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <Package className="w-8 h-8 text-[#737373] mx-auto" />
                  <p className="font-heading text-xl font-bold uppercase">
                    No Orders Yet
                  </p>
                  <p className="text-sm text-[#525252]">
                    Orders placed using your account appear here automatically.
                  </p>
                  <Link
                    href="/shop"
                    className="inline-flex items-center justify-center h-10 px-5 bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider rounded-[2px]"
                  >
                    Browse Supplements
                  </Link>
                </div>
              ) : (
                <Table className="border-0">
                  <TableHead>
                    <TableRow className="hover:bg-[#101010]">
                      <TableHeaderCell>Order ID</TableHeaderCell>
                      <TableHeaderCell>Date</TableHeaderCell>
                      <TableHeaderCell>Items</TableHeaderCell>
                      <TableHeaderCell>Fulfillment</TableHeaderCell>
                      <TableHeaderCell>Total</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Track
                      </TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-xs font-bold">
                          {order.id}
                        </TableCell>
                        <TableCell className="text-xs text-[#525252]">
                          {order.createdAt.slice(0, 10)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {order.items
                            .map((i) => `${i.name} ×${i.quantity}`)
                            .join(', ')}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              order.fulfillment === 'pickup' ? 'gold' : 'grey'
                            }
                          >
                            {order.fulfillment}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-heading text-base font-bold">
                          {formatINR(order.total)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="black">
                            {formatOrderStatusLabel(order.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setTrackedOrderId(order.id);
                              setTrackQuery(order.id);
                              setTab('tracking');
                            }}
                          >
                            Track
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {/* 2. Order Tracking */}
        {tab === 'tracking' && (
          <Card>
            <CardHeader>
              <Eyebrow>Live Fulfillment Timeline</Eyebrow>
              <CardTitle className="mt-1">Track Your Order</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <form
                onSubmit={handleTrackSubmit}
                className="flex flex-col sm:flex-row gap-3 max-w-lg"
              >
                <Input
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Enter your Order ID (e.g. OFS-DEMO-101)"
                  className="font-mono uppercase"
                />
                <Button type="submit" variant="primary" size="md">
                  <Search className="w-4 h-4" />
                  <span>Track Order</span>
                </Button>
              </form>

              {trackError && (
                <p className="text-xs font-semibold text-[#D90429]" role="alert">
                  {trackError}
                </p>
              )}

              {trackedOrder ? (
                <div className="p-5 bg-[#F5F5F5] border border-[#E5E5E5] space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono font-bold text-[#D90429]">
                        ORDER #{trackedOrder.id}
                      </p>
                      <p className="text-sm font-semibold text-[#101010] mt-0.5">
                        {trackedOrder.fulfillment === 'pickup'
                          ? 'Store Pickup — 231H Kamarajar Salai, Madurai'
                          : `Delivery to ${trackedOrder.address || ''}, ${trackedOrder.city || ''} ${trackedOrder.pincode || ''}`}
                      </p>
                    </div>
                    <Badge variant="gold">
                      {formatOrderStatusLabel(trackedOrder.status)}
                    </Badge>
                  </div>

                  {trackedOrder.status === 'cancelled' ? (
                    <div className="p-4 bg-white border-l-4 border-[#D90429] text-sm font-semibold text-[#D90429]">
                      This order was cancelled.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      {(trackedOrder.fulfillment === 'pickup'
                        ? TRACKING_STEPS_PICKUP
                        : TRACKING_STEPS_DELIVERY
                      ).map((step, idx, arr) => {
                        const currentIdx = arr.indexOf(
                          trackedOrder.status as never
                        );
                        const completed = currentIdx >= idx;
                        return (
                          <div
                            key={step}
                            className={`p-3 border ${
                              completed
                                ? 'bg-[#101010] text-white border-[#101010]'
                                : 'bg-white text-[#737373] border-[#E5E5E5]'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-mono">
                                0{idx + 1}
                              </span>
                              {completed && (
                                <CheckCircle2 className="w-4 h-4 text-[#FFB703]" />
                              )}
                            </div>
                            <p className="text-xs font-bold uppercase tracking-wider">
                              {formatOrderStatusLabel(step)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#525252]">
                  Select an order from Order History or enter one of your own
                  Order IDs above to view its live status.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* 3. Saved Addresses */}
        {tab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5">
              <CardHeader>
                <Eyebrow>Fast Checkout</Eyebrow>
                <CardTitle className="mt-1">Add Delivery Address</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddAddress} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="Label" htmlFor="ad-lbl">
                      <Input
                        id="ad-lbl"
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        placeholder="Home / Gym"
                      />
                    </FormField>
                    <FormField label="Recipient" htmlFor="ad-rec" required>
                      <Input
                        id="ad-rec"
                        value={addrRecipient}
                        onChange={(e) => setAddrRecipient(e.target.value)}
                      />
                    </FormField>
                  </div>
                  <FormField label="Mobile" htmlFor="ad-ph">
                    <Input
                      id="ad-ph"
                      type="tel"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Street Address" htmlFor="ad-line" required>
                    <Input
                      id="ad-line"
                      value={addrLine1}
                      onChange={(e) => setAddrLine1(e.target.value)}
                      placeholder="House/Flat, Street, Landmark"
                    />
                  </FormField>
                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="City" htmlFor="ad-city">
                      <Input
                        id="ad-city"
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                      />
                    </FormField>
                    <FormField label="PIN Code" htmlFor="ad-pin" required>
                      <Input
                        id="ad-pin"
                        maxLength={6}
                        value={addrPin}
                        onChange={(e) =>
                          setAddrPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                      />
                    </FormField>
                  </div>
                  {addrError && (
                    <p className="text-xs font-semibold text-[#D90429]">
                      {addrError}
                    </p>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    disabled={savingAddr}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{savingAddr ? 'Saving...' : 'Save Address'}</span>
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <Eyebrow>Saved Locations</Eyebrow>
                <CardTitle className="mt-1">Your Address Book</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {customer.addresses.length === 0 ? (
                  <p className="text-sm text-[#525252]">
                    No saved addresses yet. Add one on the left for faster
                    checkout.
                  </p>
                ) : (
                  customer.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-4 border border-[#E5E5E5] bg-[#F5F5F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="text-xs space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold uppercase tracking-wider text-[#101010]">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <Badge variant="gold">DEFAULT</Badge>
                          )}
                        </div>
                        <p className="font-semibold text-[#101010]">
                          {addr.recipientName}
                          {addr.phone ? ` · ${addr.phone}` : ''}
                        </p>
                        <p className="text-[#525252]">
                          {addr.line1}, {addr.city} – {addr.pincode}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!addr.isDefault && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void handleSetDefaultAddress(addr.id)
                            }
                          >
                            Set Default
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteAddress(addr.id)}
                          aria-label={`Delete ${addr.label}`}
                          className="p-2 bg-white border border-[#E5E5E5] hover:border-[#D90429] hover:text-[#D90429] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* 4. Wishlist */}
        {tab === 'wishlist' && (
          <Card>
            <CardHeader>
              <Eyebrow>Bookmarked Items</Eyebrow>
              <CardTitle className="mt-1">Your Saved Wishlist</CardTitle>
            </CardHeader>
            <CardContent>
              {savedWishlistProducts.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <Heart className="w-8 h-8 text-[#737373] mx-auto" />
                  <p className="font-heading text-xl font-bold uppercase">
                    Your Wishlist Is Empty
                  </p>
                  <Link
                    href="/shop"
                    className="inline-flex items-center justify-center h-10 px-5 bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider rounded-[2px]"
                  >
                    Explore Catalogue
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedWishlistProducts.map((product) => {
                    const chosenSku = wishlistSkuMap[product.id];
                    const v =
                      product.variants.find((item) => item.sku === chosenSku) ||
                      product.variants.find((item) => item.inStock && item.stock > 0) ||
                      product.variants[0];
                    const canMove = Boolean(v && v.inStock && v.stock > 0);
                    return (
                      <div
                        key={product.id}
                        className="p-4 border border-[#E5E5E5] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={getCloudinaryImageUrl(product.image)}
                            alt={product.name}
                            className="w-16 h-16 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-1 shrink-0"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/product/${product.slug}`}
                              className="font-heading text-base font-bold uppercase text-[#101010] hover:text-[#D90429] block truncate"
                            >
                              {product.name}
                            </Link>
                            {product.variants.length > 1 ? (
                              <select
                                aria-label={`Select variant for ${product.name}`}
                                value={v.sku}
                                onChange={(e) =>
                                  setWishlistSkuMap((prev) => ({
                                    ...prev,
                                    [product.id]: e.target.value,
                                  }))
                                }
                                className="mt-1 h-8 px-2 text-xs bg-[#F5F5F5] border border-[#E5E5E5] text-[#101010]"
                              >
                                {product.variants.map((variant) => (
                                  <option
                                    key={variant.sku}
                                    value={variant.sku}
                                    disabled={!variant.inStock || variant.stock <= 0}
                                  >
                                    {variant.size} · {variant.flavor} —{' '}
                                    {formatINR(variant.price)}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <p className="text-xs text-[#525252]">
                                {v.size} · {v.flavor}
                              </p>
                            )}
                            <p className="font-heading text-lg font-bold mt-0.5">
                              {formatINR(v.price)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!canMove}
                            onClick={() => moveToCart(product, v, 1)}
                          >
                            {canMove ? 'Move to Cart' : 'Out of Stock'}
                          </Button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            aria-label={`Remove ${product.name}`}
                            className="p-2 border border-[#E5E5E5] hover:border-[#D90429] hover:text-[#D90429] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 5. Profile Information */}
        {tab === 'profile' && (
          <Card className="max-w-xl">
            <CardHeader>
              <Eyebrow>Account Settings</Eyebrow>
              <CardTitle className="mt-1">Profile Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <FormField label="Full Name" htmlFor="prof-name" required>
                  <Input
                    id="prof-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </FormField>
                <FormField
                  label="Email Address"
                  htmlFor="prof-email"
                  hint="Primary account identifier"
                >
                  <Input
                    id="prof-email"
                    value={customer.email}
                    disabled
                    className="bg-[#F5F5F5]"
                  />
                </FormField>
                <FormField label="Mobile Number" htmlFor="prof-phone">
                  <Input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                  />
                </FormField>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
