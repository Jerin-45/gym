'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { Product, ProductVariant } from '@ofs/types';
import { formatINR, getCloudinaryImageUrl } from '@ofs/utils';
import { Badge, Button } from '@ofs/ui';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variant: ProductVariant, qty?: number) => void;
  onQuickView: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const variant = variants[selectedIdx] ??
    variants[0] ?? {
      sku: product.sku || product.id,
      size: product.weight || 'Standard',
      flavor: product.flavour || 'Original',
      price: Number(product.price) || 0,
      mrp: Number(product.mrp ?? product.price) || 0,
      stock: Number(product.stock) || 0,
      inStock: (Number(product.stock) || 0) > 0,
    };

  const discountPct =
    variant.mrp > variant.price
      ? Math.round(((variant.mrp - variant.price) / variant.mrp) * 100)
      : 0;

  const stockLabel = !variant.inStock || variant.stock <= 0
    ? 'Out of Stock'
    : variant.stock <= 5
      ? `Low Stock (${variant.stock})`
      : 'In Stock';

  return (
    <article className="group h-full flex flex-col bg-white border border-[#E5E5E5] hover:border-[#101010] transition-colors duration-150">
      {/* Consistent Square Studio Image Frame */}
      <div className="relative aspect-square w-full bg-[#F5F5F5] border-b border-[#E5E5E5] overflow-hidden shrink-0">
        <Link
          href={`/product/${product.slug}`}
          className="w-full h-full block"
          aria-label={`View ${product.name}`}
        >
          <img
            src={getCloudinaryImageUrl(product.image)}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain p-3 sm:p-5 transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Top-Left Discount & Merchandising Badges */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-col gap-1">
          {discountPct > 0 && (
            <Badge variant="gold">-{discountPct}% OFF</Badge>
          )}
          {product.badge && (
            <Badge variant={product.badge.tone} className="hidden sm:inline-flex">
              {product.badge.text}
            </Badge>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center border transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-[#D90429] border-[#D90429] text-white'
              : 'bg-white border-[#E5E5E5] text-[#101010] hover:border-[#101010]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Consistent Card Body */}
      <div className="flex-1 flex flex-col p-3 sm:p-4">
        {/* Brand Name + Stock Availability */}
        <div className="flex items-center justify-between gap-1.5 mb-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D90429] truncate">
            {product.brandName || product.brandLine}
          </span>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
              !variant.inStock || variant.stock <= 0
                ? 'text-[#D90429]'
                : variant.stock <= 5
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {stockLabel}
          </span>
        </div>

        {/* Product Name (fixed 2-line min-height for row alignment) */}
        <h3 className="font-heading text-base sm:text-xl font-bold uppercase tracking-wide text-[#101010] leading-tight line-clamp-2 min-h-[2.4rem] sm:min-h-[3rem]">
          <Link
            href={`/product/${product.slug}`}
            className="text-left hover:text-[#D90429] transition-colors"
          >
            {product.name}
          </Link>
        </h3>

        {/* Weight & Variant Selector */}
        <div className="mt-2.5">
          <p className="text-[11px] font-semibold text-[#525252] truncate mb-1">
            Weight: <span className="text-[#101010]">{variant.size}</span>
          </p>
          {product.variants.length > 1 ? (
            <select
              aria-label={`Select weight and flavor for ${product.name}`}
              value={selectedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="w-full h-8 px-2 text-[11px] font-medium bg-[#F5F5F5] text-[#101010] border border-[#E5E5E5] rounded-[2px] focus:outline-none focus:border-[#101010] cursor-pointer truncate"
            >
              {product.variants.map((v, idx) => (
                <option key={v.sku} value={idx}>
                  {v.size} · {v.flavor}
                </option>
              ))}
            </select>
          ) : (
            <div className="h-8 px-2 flex items-center text-[11px] font-medium bg-[#F5F5F5] text-[#525252] border border-[#E5E5E5] rounded-[2px] truncate">
              {variant.flavor}
            </div>
          )}
        </div>

        {/* Price Block + Actions anchored to bottom */}
        <div className="mt-auto pt-3">
          <div className="flex items-baseline flex-wrap gap-1.5 tabular-nums">
            <span className="font-heading text-xl sm:text-2xl font-extrabold text-[#101010]">
              {formatINR(variant.price)}
            </span>
            {variant.mrp > variant.price && (
              <span className="text-xs text-[#737373] line-through">
                {formatINR(variant.mrp)}
              </span>
            )}
            {discountPct > 0 && (
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-[#FFB703] text-[#101010]">
                {discountPct}% OFF
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-col sm:grid sm:grid-cols-[1fr_auto] gap-1.5 sm:gap-2">
            <Button
              variant="primary"
              size="sm"
              fullWidth
              disabled={!variant.inStock}
              onClick={() => onAddToCart(product, variant, 1)}
              className="!h-9 !text-[11px]"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {variant.inStock ? 'Add to Cart' : 'Out of Stock'}
              </span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onQuickView(product)}
              className="!h-9 !px-2.5 !text-[11px]"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden lg:inline">Quick View</span>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
};
