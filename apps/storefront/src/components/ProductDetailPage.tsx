'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
  ZoomIn,
} from 'lucide-react';
import type { Product } from '@ofs/types';
import {
  CATEGORIES,
  checkDemoPinDelivery,
  formatINR,
  getCloudinaryImageUrl,
  slugifyBrand,
  type PinCheckResult,
} from '@ofs/utils';
import {
  Badge,
  Button,
  Dialog,
  Eyebrow,
  Heading,
  Input,
  PriceDisplay,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@ofs/ui';
import { useStorefront } from './StorefrontProvider';
import { ProductCard } from './ProductCard';

export const ProductDetailPage: React.FC<{
  initialProduct: Product;
  initialAllProducts: Product[];
}> = ({ initialProduct, initialAllProducts }) => {
  const {
    products: liveProducts,
    wishlist,
    toggleWishlist,
    addToCart,
    addManyToCart,
    buyNow,
    openQuickView,
  } = useStorefront();

  const allProducts =
    liveProducts.length > 0 ? liveProducts : initialAllProducts;
  const product =
    allProducts.find((p) => p.id === initialProduct.id) ?? initialProduct;

  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : [product.image];

  const uniqueWeights = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.size))),
    [product.variants]
  );
  const uniqueFlavors = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.flavor))),
    [product.variants]
  );

  const [selectedWeight, setSelectedWeight] = useState<string>(
    product.variants[0]?.size || product.weight
  );
  const [selectedFlavor, setSelectedFlavor] = useState<string>(
    product.variants[0]?.flavor || product.flavour
  );
  const [qty, setQty] = useState<number>(1);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);

  // Interactive image hover zoom & modal zoom
  const [zoomHover, setZoomHover] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // PIN code delivery checker
  const [pinInput, setPinInput] = useState('625009');
  const [pinResult, setPinResult] = useState<PinCheckResult | null>(() =>
    checkDemoPinDelivery('625009', product.variants[0]?.price ?? product.price)
  );

  const safeVariants = useMemo(
    () =>
      Array.isArray(product.variants) && product.variants.length > 0
        ? product.variants
        : [
            {
              sku: product.sku || product.id,
              size: product.weight || 'Standard',
              flavor: product.flavour || 'Original',
              price: Number(product.price) || 0,
              mrp: Number(product.mrp ?? product.price) || 0,
              stock: Number(product.stock) || 0,
              inStock: (Number(product.stock) || 0) > 0,
            },
          ],
    [product]
  );

  // Active variant resolved from Weight + Flavour
  const activeVariant = useMemo(() => {
    return (
      safeVariants.find(
        (v) => v.size === selectedWeight && v.flavor === selectedFlavor
      ) ||
      safeVariants.find((v) => v.size === selectedWeight) ||
      safeVariants.find((v) => v.flavor === selectedFlavor) ||
      safeVariants[0]
    );
  }, [safeVariants, selectedWeight, selectedFlavor]);

  const isOutOfStock = !activeVariant.inStock || activeVariant.stock <= 0;
  const maxQty = Math.max(1, activeVariant.stock);
  const clampedQty = Math.min(qty, maxQty);
  const isWishlisted = wishlist.includes(product.id);

  const discountPct =
    activeVariant.mrp > activeVariant.price
      ? Math.round(
          ((activeVariant.mrp - activeVariant.price) / activeVariant.mrp) * 100
        )
      : 0;

  const categoryObj = CATEGORIES.find((c) => c.id === product.category);
  const activeImg = gallery[activeImageIdx] ?? product.image;

  const handleSelectWeight = (weight: string) => {
    setSelectedWeight(weight);
    const exact = product.variants.find(
      (v) => v.size === weight && v.flavor === selectedFlavor
    );
    if (!exact) {
      const fallback = product.variants.find((v) => v.size === weight);
      if (fallback) setSelectedFlavor(fallback.flavor);
    }
    setQty(1);
  };

  const handleSelectFlavor = (flavor: string) => {
    setSelectedFlavor(flavor);
    const exact = product.variants.find(
      (v) => v.size === selectedWeight && v.flavor === flavor
    );
    if (!exact) {
      const fallback = product.variants.find((v) => v.flavor === flavor);
      if (fallback) setSelectedWeight(fallback.size);
    }
    setQty(1);
  };

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setPinResult(checkDemoPinDelivery(pinInput, activeVariant.price));
  };

  const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
    );
    const y = Math.max(
      0,
      Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)
    );
    setZoomOrigin({ x, y });
  };

  // Frequently Purchased Together suggestions (complementary in-stock items)
  const bundlePartners = useMemo(() => {
    const candidates = allProducts.filter(
      (p) =>
        p.id !== product.id &&
        p.variants[0]?.inStock &&
        p.variants[0]?.stock > 0
    );
    const complementary = candidates.filter(
      (p) => p.category !== product.category
    );
    return (complementary.length >= 2 ? complementary : candidates).slice(0, 2);
  }, [allProducts, product.id, product.category]);

  const [selectedPartners, setSelectedPartners] = useState<string[]>(() =>
    bundlePartners.map((p) => p.id)
  );

  const togglePartner = (id: string) => {
    setSelectedPartners((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const fbtTotal = useMemo(() => {
    const basePrice = isOutOfStock ? 0 : activeVariant.price;
    const baseMrp = isOutOfStock ? 0 : activeVariant.mrp;
    const partnerTotals = bundlePartners
      .filter((p) => selectedPartners.includes(p.id))
      .reduce(
        (acc, p) => ({
          price: acc.price + p.variants[0].price,
          mrp: acc.mrp + p.variants[0].mrp,
        }),
        { price: basePrice, mrp: baseMrp }
      );
    return partnerTotals;
  }, [
    isOutOfStock,
    activeVariant.price,
    activeVariant.mrp,
    bundlePartners,
    selectedPartners,
  ]);

  // Related Products
  const relatedProducts = useMemo(() => {
    const sameCat = allProducts.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const sameGoal = allProducts.filter(
      (p) =>
        p.id !== product.id &&
        p.category !== product.category &&
        p.goal === product.goal
    );
    const others = allProducts.filter(
      (p) =>
        p.id !== product.id &&
        p.category !== product.category &&
        p.goal !== product.goal
    );
    return [...sameCat, ...sameGoal, ...others].slice(0, 4);
  }, [allProducts, product.id, product.category, product.goal]);

  const hasAvailableOptionalDetails = Boolean(
    product.ingredients ||
      product.nutritionFacts ||
      product.allergenInfo ||
      product.manufacturerInfo ||
      product.expiryDetails
  );

  return (
    <div className="bg-white pb-20 md:pb-0">
      {/* Breadcrumb Bar */}
      <div className="bg-[#F5F5F5] border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1.5 text-xs font-semibold text-[#525252]"
          >
            <Link href="/" className="hover:text-[#101010]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/shop" className="hover:text-[#101010]">
              Shop
            </Link>
            {categoryObj && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <Link
                  href={`/category/${categoryObj.slug}`}
                  className="hover:text-[#101010]"
                >
                  {categoryObj.label}
                </Link>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#101010] font-bold truncate max-w-[240px] sm:max-w-md">
              {product.name}
            </span>
          </nav>

          <Badge variant="gold">DEMO CATALOGUE ITEM</Badge>
        </div>
      </div>

      {/* Main Product Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 border-b border-[#E5E5E5]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Large Zoomable Image + Thumbnails */}
          <div className="lg:col-span-6 space-y-4">
            <div
              className="relative aspect-square bg-[#F5F5F5] border border-[#E5E5E5] overflow-hidden cursor-zoom-in"
              onMouseEnter={() => setZoomHover(true)}
              onMouseLeave={() => setZoomHover(false)}
              onMouseMove={handleImageMouseMove}
              onClick={() => setLightboxOpen(true)}
            >
              <img
                src={getCloudinaryImageUrl(activeImg, 1200)}
                alt={product.name}
                style={{
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transform: zoomHover ? 'scale(1.75)' : 'scale(1)',
                }}
                className="w-full h-full object-contain p-6 sm:p-10 transition-transform duration-150 ease-out"
              />

              {/* Badges */}
              <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
                {discountPct > 0 && (
                  <Badge variant="gold">-{discountPct}% OFF</Badge>
                )}
                {product.badge && (
                  <Badge variant={product.badge.tone}>{product.badge.text}</Badge>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(true);
                }}
                aria-label="Open full-screen image zoom"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#101010]/90 text-white text-[10px] font-bold uppercase tracking-wider hover:bg-[#D90429] transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Zoom</span>
              </button>
            </div>

            {/* Image Thumbnails */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`w-20 h-20 shrink-0 bg-[#F5F5F5] border p-2 cursor-pointer transition-colors ${
                    idx === activeImageIdx
                      ? 'border-[#D90429] ring-2 ring-[#D90429]'
                      : 'border-[#E5E5E5] hover:border-[#101010]'
                  }`}
                >
                  <img
                    src={getCloudinaryImageUrl(imgUrl)}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Title, Pricing, Variants, Actions, PIN Checker */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center flex-wrap gap-2.5 mb-2">
                <Link
                  href={`/brand/${slugifyBrand(product.brandName)}`}
                  className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#D90429] hover:underline"
                >
                  {product.brandName}
                </Link>
                <span className="text-neutral-300">·</span>
                <span className="text-xs font-mono text-[#525252]">
                  SKU: {activeVariant.sku}
                </span>
                <span className="text-neutral-300">·</span>
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isOutOfStock
                      ? 'text-[#D90429]'
                      : activeVariant.stock <= 5
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {isOutOfStock
                    ? 'Out of Stock'
                    : activeVariant.stock <= 5
                      ? `Low Stock (${activeVariant.stock} left)`
                      : `In Stock (${activeVariant.stock} units)`}
                </span>
              </div>

              <Heading as="h1" size="xl" className="text-[#101010]">
                {product.name}
              </Heading>

              <p className="mt-2.5 text-sm text-[#525252] leading-relaxed">
                {product.shortDesc}
              </p>
            </div>

            {/* Pricing Block */}
            <div className="p-4 bg-[#F5F5F5] border border-[#E5E5E5]">
              <PriceDisplay
                price={activeVariant.price}
                mrp={activeVariant.mrp}
                size="lg"
              />
              <p className="text-xs text-[#525252] mt-1">
                Illustrative demonstration price in INR · Inclusive of demo tax
                display
              </p>
            </div>

            {/* Weight Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#101010]">
                  Weight / Pack Size:{' '}
                  <span className="text-[#D90429]">{activeVariant.size}</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {uniqueWeights.map((weight) => {
                  const selected = activeVariant.size === weight;
                  const anyInStock = product.variants.some(
                    (v) => v.size === weight && v.inStock && v.stock > 0
                  );
                  return (
                    <button
                      key={weight}
                      type="button"
                      onClick={() => handleSelectWeight(weight)}
                      className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border rounded-[2px] cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#101010] text-white border-[#101010]'
                          : 'bg-white text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
                      } ${!anyInStock ? 'opacity-60 line-through' : ''}`}
                    >
                      {weight}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flavour Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#101010]">
                  Flavour:{' '}
                  <span className="text-[#D90429]">{activeVariant.flavor}</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {uniqueFlavors.map((flavor) => {
                  const selected = activeVariant.flavor === flavor;
                  const matchedForCurrentWeight = product.variants.find(
                    (v) => v.size === activeVariant.size && v.flavor === flavor
                  );
                  const outForWeight =
                    matchedForCurrentWeight &&
                    (!matchedForCurrentWeight.inStock ||
                      matchedForCurrentWeight.stock <= 0);
                  return (
                    <button
                      key={flavor}
                      type="button"
                      onClick={() => handleSelectFlavor(flavor)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border rounded-[2px] cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#101010] text-white border-[#101010]'
                          : 'bg-white text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
                      } ${outForWeight ? 'opacity-60' : ''}`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-[#FFB703]" />}
                      <span>{flavor}</span>
                      {outForWeight && (
                        <span className="text-[10px] uppercase text-[#D90429] font-bold">
                          (OOS)
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Add to Cart + Buy Now + Wishlist */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-[#101010] h-12 bg-white">
                  <button
                    type="button"
                    disabled={isOutOfStock || clampedQty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-full flex items-center justify-center hover:bg-[#F5F5F5] disabled:opacity-40 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-11 text-center text-sm font-bold tabular-nums">
                    {isOutOfStock ? 0 : clampedQty}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || clampedQty >= maxQty}
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    className="w-10 h-full flex items-center justify-center hover:bg-[#F5F5F5] disabled:opacity-40 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  disabled={isOutOfStock}
                  onClick={() => addToCart(product, activeVariant, clampedQty)}
                  className="flex-1 min-w-[180px]"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>
                    {isOutOfStock
                      ? 'Out of Stock'
                      : `Add to Cart — ${formatINR(activeVariant.price * clampedQty)}`}
                  </span>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={isOutOfStock}
                  onClick={() => buyNow(product, activeVariant, clampedQty)}
                  fullWidth
                >
                  <Zap className="w-4 h-4 text-[#FFB703]" />
                  <span>{isOutOfStock ? 'Unavailable' : 'Buy Now'}</span>
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => toggleWishlist(product.id)}
                  fullWidth
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isWishlisted ? 'fill-[#D90429] text-[#D90429]' : ''
                    }`}
                  />
                  <span>
                    {isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
                  </span>
                </Button>
              </div>
            </div>

            {/* PIN Code Delivery Checker */}
            <div className="p-4 sm:p-5 bg-[#F5F5F5] border border-[#E5E5E5] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#101010] inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#D90429]" />
                  <span>Check Delivery & Madurai Pickup</span>
                </p>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-white border border-[#E5E5E5] text-[#525252]">
                  Demo Rules
                </span>
              </div>

              <form onSubmit={handlePinCheck} className="flex gap-2">
                <Input
                  value={pinInput}
                  onChange={(e) =>
                    setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="Enter 6-digit PIN (e.g. 625009)"
                  maxLength={6}
                  className="!h-10 !text-xs bg-white font-mono"
                  aria-label="Delivery PIN code"
                />
                <Button type="submit" variant="secondary" size="sm" className="!h-10">
                  Check PIN
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[#525252]">Try:</span>
                {[
                  { pin: '625009', label: 'Madurai (625009)' },
                  { pin: '600001', label: 'Chennai (600001)' },
                  { pin: '560001', label: 'Bengaluru (560001)' },
                ].map((sample) => (
                  <button
                    key={sample.pin}
                    type="button"
                    onClick={() => {
                      setPinInput(sample.pin);
                      setPinResult(
                        checkDemoPinDelivery(sample.pin, activeVariant.price)
                      );
                    }}
                    className="px-2 py-0.5 bg-white border border-[#E5E5E5] hover:border-[#101010] font-medium cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              {pinResult && (
                <div
                  className={`p-3 border-l-4 bg-white text-xs space-y-1 ${
                    pinResult.serviceable
                      ? 'border-[#101010]'
                      : 'border-[#D90429]'
                  }`}
                >
                  {pinResult.serviceable ? (
                    <>
                      <p className="font-bold text-[#101010] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#D90429]" />
                        <span>
                          {pinResult.zone}: {pinResult.etaText}
                        </span>
                      </p>
                      <p className="text-[#525252]">{pinResult.shippingFeeNote}</p>
                    </>
                  ) : (
                    <p className="font-semibold text-[#D90429] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{pinResult.etaText}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Product Details, Ingredients, Nutrition Facts, Usage, Allergen, Manufacturer & Expiry */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-b border-[#E5E5E5]">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <Eyebrow>Product Information</Eyebrow>
            <Heading as="h2" size="lg" className="text-[#101010] mt-1">
              Specifications & Packaging Details
            </Heading>
          </div>
          <span className="text-xs text-[#525252]">
            Demonstration product record · Retrieved from shared OFS backend
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Description + Usage + Optional Sections */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 bg-white border border-[#E5E5E5]">
              <h3 className="font-heading text-lg font-bold uppercase text-[#101010] mb-2">
                Product Description
              </h3>
              <p className="text-sm text-[#525252] leading-relaxed">
                {product.description}
              </p>
            </div>

            <div className="p-5 bg-[#F5F5F5] border border-[#E5E5E5]">
              <h3 className="font-heading text-lg font-bold uppercase text-[#101010] mb-2">
                Usage Instructions
              </h3>
              <p className="text-sm text-[#101010] leading-relaxed">
                {product.usage}
              </p>
            </div>

            {product.ingredients && (
              <div className="p-5 bg-white border border-[#E5E5E5]">
                <h3 className="font-heading text-lg font-bold uppercase text-[#101010] mb-2">
                  Ingredients
                </h3>
                <p className="text-sm text-[#525252] leading-relaxed">
                  {product.ingredients}
                </p>
              </div>
            )}

            {product.allergenInfo && (
              <div className="p-5 bg-white border border-[#E5E5E5]">
                <h3 className="font-heading text-lg font-bold uppercase text-[#101010] mb-2">
                  Allergen Information
                </h3>
                <p className="text-sm text-[#525252] leading-relaxed">
                  {product.allergenInfo}
                </p>
              </div>
            )}

            {(product.manufacturerInfo || product.expiryDetails) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {product.manufacturerInfo && (
                  <div className="p-5 bg-[#F5F5F5] border border-[#E5E5E5]">
                    <h3 className="font-heading text-base font-bold uppercase text-[#101010] mb-1.5">
                      Manufacturer Information
                    </h3>
                    <p className="text-xs text-[#525252] leading-relaxed">
                      {product.manufacturerInfo}
                    </p>
                  </div>
                )}
                {product.expiryDetails && (
                  <div className="p-5 bg-[#F5F5F5] border border-[#E5E5E5]">
                    <h3 className="font-heading text-base font-bold uppercase text-[#101010] mb-1.5">
                      Expiry & Batch Details
                    </h3>
                    <p className="text-xs text-[#525252] leading-relaxed">
                      {product.expiryDetails}
                    </p>
                    <p className="text-[11px] font-mono text-[#101010] mt-2">
                      Ref: {product.batchCode}
                    </p>
                  </div>
                )}
              </div>
            )}

            {!hasAvailableOptionalDetails && (
              <div className="p-4 bg-[#F5F5F5] border border-[#E5E5E5] text-xs text-[#525252]">
                Additional packaging fields (ingredients, nutrition facts,
                allergen notes, manufacturer, and expiry details) are displayed
                automatically when configured on the product in the Admin Portal.
              </div>
            )}
          </div>

          {/* Right: Nutrition Facts (when available) + Core SKU Specs */}
          <div className="lg:col-span-5 space-y-5">
            {product.nutritionFacts && (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <Heading as="h3" size="sm" className="text-[#101010]">
                    Nutrition Facts — {product.nutritionFacts.servingSize}
                  </Heading>
                </div>
                <Table>
                  <TableHead>
                    <TableRow className="hover:bg-[#101010]">
                      <TableHeaderCell>Component</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Amount
                      </TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {product.nutritionFacts.rows.map((row) => (
                      <TableRow key={row.nutrient}>
                        <TableCell className="font-medium text-xs">
                          {row.nutrient}
                        </TableCell>
                        <TableCell className="text-right font-bold text-xs">
                          {row.amount}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {product.nutritionFacts.note && (
                  <p className="text-[11px] text-[#525252] mt-2">
                    {product.nutritionFacts.note}
                  </p>
                )}
              </div>
            )}

            <div>
              <Heading as="h3" size="sm" className="text-[#101010] mb-2.5">
                Catalog Record Summary
              </Heading>
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="text-xs font-bold uppercase text-[#525252] w-36">
                      Product ID
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {product.id}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-bold uppercase text-[#525252]">
                      Active SKU
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold">
                      {activeVariant.sku}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-bold uppercase text-[#525252]">
                      Brand
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {product.brandName}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-bold uppercase text-[#525252]">
                      Category / Goal
                    </TableCell>
                    <TableCell className="text-xs">
                      {categoryObj?.label ?? product.category} · {product.goal}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-bold uppercase text-[#525252]">
                      Created Date
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {product.createdAt.slice(0, 10)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Purchased Together */}
      {bundlePartners.length > 0 && (
        <section className="bg-[#F5F5F5] py-10 sm:py-14 border-b border-[#E5E5E5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <Eyebrow>Complete Your Stack</Eyebrow>
              <Heading as="h2" size="lg" className="text-[#101010] mt-1">
                Frequently Purchased Together
              </Heading>
            </div>

            <div className="bg-white border-2 border-[#101010] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Current Product Card */}
                <div className="p-3.5 bg-[#F5F5F5] border border-[#101010] flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#D90429] mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>This Item</span>
                  </div>
                  <div className="aspect-square bg-white border border-[#E5E5E5] p-3 mb-3">
                    <img
                      src={getCloudinaryImageUrl(product.image)}
                      alt={product.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold uppercase line-clamp-2">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-[#525252] mt-0.5">
                      {activeVariant.size} · {activeVariant.flavor}
                    </p>
                    <p className="font-heading text-lg font-extrabold text-[#101010] mt-1">
                      {isOutOfStock
                        ? 'Out of Stock'
                        : formatINR(activeVariant.price)}
                    </p>
                  </div>
                </div>

                {/* Partner Products */}
                {bundlePartners.map((partner) => {
                  const v = partner.variants[0];
                  const checked = selectedPartners.includes(partner.id);
                  return (
                    <div
                      key={partner.id}
                      className={`p-3.5 border flex flex-col justify-between transition-colors ${
                        checked
                          ? 'bg-white border-[#101010]'
                          : 'bg-[#F5F5F5]/60 border-[#E5E5E5] opacity-70'
                      }`}
                    >
                      <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#101010] mb-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePartner(partner.id)}
                          className="accent-[#D90429] w-4 h-4"
                        />
                        <span>Add Partner</span>
                      </label>
                      <Link
                        href={`/product/${partner.slug}`}
                        className="block aspect-square bg-[#F5F5F5] border border-[#E5E5E5] p-3 mb-3"
                      >
                        <img
                          src={getCloudinaryImageUrl(partner.image)}
                          alt={partner.name}
                          className="w-full h-full object-contain"
                        />
                      </Link>
                      <div>
                        <Link
                          href={`/product/${partner.slug}`}
                          className="font-heading text-sm font-bold uppercase line-clamp-2 hover:text-[#D90429]"
                        >
                          {partner.name}
                        </Link>
                        <p className="text-[11px] text-[#525252] mt-0.5">
                          {v.size} · {v.flavor}
                        </p>
                        <p className="font-heading text-lg font-extrabold text-[#101010] mt-1">
                          {formatINR(v.price)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bundle Total & CTA */}
              <div className="lg:col-span-4 p-5 bg-[#F5F5F5] border border-[#E5E5E5] space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#525252]">
                    Combined Stack Total (
                    {(isOutOfStock ? 0 : 1) + selectedPartners.length} items)
                  </p>
                  <PriceDisplay
                    price={fbtTotal.price}
                    mrp={fbtTotal.mrp}
                    size="lg"
                    className="mt-1"
                  />
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={
                    (isOutOfStock && selectedPartners.length === 0) ||
                    fbtTotal.price === 0
                  }
                  onClick={() => {
                    const itemsToAdd: {
                      product: Product;
                      variant: Product['variants'][number];
                      qty: number;
                    }[] = [];
                    if (!isOutOfStock) {
                      itemsToAdd.push({
                        product,
                        variant: activeVariant,
                        qty: 1,
                      });
                    }
                    for (const p of bundlePartners) {
                      if (selectedPartners.includes(p.id)) {
                        itemsToAdd.push({
                          product: p,
                          variant: p.variants[0],
                          qty: 1,
                        });
                      }
                    }
                    addManyToCart(itemsToAdd);
                  }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add Selected to Cart</span>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <Eyebrow>More From OFS Madurai</Eyebrow>
              <Heading as="h2" size="lg" className="text-[#101010] mt-1">
                Related Products
              </Heading>
            </div>
            <Link
              href="/shop"
              className="text-xs font-bold uppercase tracking-wider text-[#D90429] hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                isWishlisted={wishlist.includes(rel.id)}
                onToggleWishlist={toggleWishlist}
                onAddToCart={addToCart}
                onQuickView={openQuickView}
              />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Add to Cart Bar on Mobile */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#101010] text-white border-t-2 border-[#D90429] px-4 py-3 flex items-center justify-between gap-3 shadow-2xl">
        <div className="min-w-0">
          <p className="font-heading text-xl font-extrabold leading-none tabular-nums">
            {formatINR(activeVariant.price)}
          </p>
          <p className="text-[10px] text-neutral-300 truncate mt-1">
            {activeVariant.size} · {activeVariant.flavor}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          disabled={isOutOfStock}
          onClick={() => addToCart(product, activeVariant, clampedQty)}
          className="shrink-0 !h-10 !px-5"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
        </Button>
      </div>

      {/* Fullscreen Image Lightbox Zoom */}
      <Dialog
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={product.name}
        subtitle={`${product.brandName} · High-Resolution Preview`}
        maxWidth="xl"
      >
        <div className="p-6 bg-[#F5F5F5] flex flex-col items-center gap-4">
          <div className="w-full max-w-xl aspect-square bg-white border border-[#E5E5E5] p-6">
            <img
              src={getCloudinaryImageUrl(activeImg, 1400)}
              alt={product.name}
              className="w-full h-full object-contain"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-2">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`lb-${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-16 h-16 bg-white border p-1 cursor-pointer ${
                    idx === activeImageIdx
                      ? 'border-[#D90429] ring-1 ring-[#D90429]'
                      : 'border-[#E5E5E5]'
                  }`}
                >
                  <img
                    src={getCloudinaryImageUrl(imgUrl)}
                    alt=""
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
};
