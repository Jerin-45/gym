'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ChevronRight,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { CategoryId, Product } from '@ofs/types';
import {
  CATEGORIES,
  PARTNER_BRANDS,
  formatINR,
  getCloudinaryImageUrl,
} from '@ofs/utils';
import {
  Badge,
  Button,
  Drawer,
  Eyebrow,
  Heading,
  Input,
  Select,
} from '@ofs/ui';
import { useStorefront } from './StorefrontProvider';
import { ProductCard } from './ProductCard';

export type CatalogueSortOption =
  | 'popularity'
  | 'price-asc'
  | 'price-desc'
  | 'newest'
  | 'discount';

interface CatalogueBrowserProps {
  title: string;
  eyebrow: string;
  subtitle?: string;
  breadcrumbLabel: string;
  initialCategory?: CategoryId;
  initialBrand?: string;
  initialSearchQuery?: string;
  showSearchHero?: boolean;
}

const getMaxDiscountPct = (p: Product): number =>
  Math.max(
    0,
    ...p.variants.map((v) =>
      v.mrp > v.price ? Math.round(((v.mrp - v.price) / v.mrp) * 100) : 0
    )
  );

export const CatalogueBrowser: React.FC<CatalogueBrowserProps> = ({
  title,
  eyebrow,
  subtitle,
  breadcrumbLabel,
  initialCategory = 'all',
  initialBrand = 'All Brands',
  initialSearchQuery = '',
  showSearchHero = false,
}) => {
  const {
    products,
    loadingProducts,
    productsError,
    refreshProducts,
    wishlist,
    toggleWishlist,
    addToCart,
    openQuickView,
  } = useStorefront();

  const [category, setCategory] = useState<CategoryId>(initialCategory);
  const [brand, setBrand] = useState<string>(initialBrand);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [selectedWeight, setSelectedWeight] = useState<string>('All Weights');
  const [selectedFlavor, setSelectedFlavor] = useState<string>('All Flavours');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [sortBy, setSortBy] = useState<CatalogueSortOption>('popularity');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery);
  const [suggestOpen, setSuggestOpen] = useState<boolean>(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setBrand(initialBrand);
  }, [initialBrand]);

  useEffect(() => {
    setSearchQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  // Dynamically derive available weights, flavours, and brands from backend products
  const { availableWeights, availableFlavors, availableBrands } = useMemo(() => {
    const weights = new Set<string>();
    const flavors = new Set<string>();
    const brands = new Set<string>(PARTNER_BRANDS.map((b) => b.name));

    for (const p of products) {
      if (p.brandName) brands.add(p.brandName);
      for (const v of p.variants) {
        if (v.size) weights.add(v.size);
        if (v.flavor) flavors.add(v.flavor);
      }
    }
    return {
      availableWeights: Array.from(weights),
      availableFlavors: Array.from(flavors),
      availableBrands: Array.from(brands),
    };
  }, [products]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) =>
        `${p.name} ${p.brandName ?? ''} ${p.category} ${p.shortDesc}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (brand !== 'All Brands' && (p.brandName || 'OFS Pro Series') !== brand) {
        return false;
      }

      if (q) {
        const hay = `${p.name} ${p.brandName ?? ''} ${p.brandLine} ${p.shortDesc} ${p.goal} ${p.category} ${p.variants
          .map((v) => `${v.size} ${v.flavor}`)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (inStockOnly && !p.variants.some((v) => v.inStock && v.stock > 0)) {
        return false;
      }

      if (selectedWeight !== 'All Weights') {
        if (!p.variants.some((v) => v.size === selectedWeight)) return false;
      }

      if (selectedFlavor !== 'All Flavours') {
        if (!p.variants.some((v) => v.flavor === selectedFlavor)) return false;
      }

      if (minP !== null || maxP !== null) {
        const matchesPrice = p.variants.some((v) => {
          if (minP !== null && v.price < minP) return false;
          if (maxP !== null && v.price > maxP) return false;
          return true;
        });
        if (!matchesPrice) return false;
      }

      if (minDiscount > 0 && getMaxDiscountPct(p) < minDiscount) {
        return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.variants[0].price - b.variants[0].price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.variants[0].price - a.variants[0].price);
        break;
      case 'newest':
        sorted.sort(
          (a, b) =>
            Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)) ||
            b.updatedAt.localeCompare(a.updatedAt)
        );
        break;
      case 'discount':
        sorted.sort((a, b) => getMaxDiscountPct(b) - getMaxDiscountPct(a));
        break;
      case 'popularity':
      default:
        sorted.sort(
          (a, b) =>
            Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) ||
            Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
            b.createdAt.localeCompare(a.createdAt)
        );
        break;
    }

    return sorted;
  }, [
    products,
    category,
    brand,
    searchQuery,
    inStockOnly,
    selectedWeight,
    selectedFlavor,
    minPrice,
    maxPrice,
    minDiscount,
    sortBy,
  ]);

  const activeFilterCount = [
    category !== 'all',
    brand !== 'All Brands',
    Boolean(minPrice || maxPrice),
    selectedWeight !== 'All Weights',
    selectedFlavor !== 'All Flavours',
    inStockOnly,
    minDiscount > 0,
    searchQuery.trim() !== '',
  ].filter(Boolean).length;

  const resetFilters = () => {
    setCategory('all');
    setBrand('All Brands');
    setMinPrice('');
    setMaxPrice('');
    setSelectedWeight('All Weights');
    setSelectedFlavor('All Flavours');
    setInStockOnly(false);
    setMinDiscount(0);
    setSearchQuery('');
  };

  const FilterControls = (
    <div className="space-y-6">
      {/* Category Filter */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010] mb-2.5">
          Category
        </p>
        <div className="flex flex-col gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-2 text-left text-xs font-semibold border rounded-[2px] transition-colors cursor-pointer flex items-center justify-between ${
                category === cat.id
                  ? 'bg-[#101010] text-white border-[#101010]'
                  : 'bg-white text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
              }`}
            >
              <span>{cat.label}</span>
              <span className="text-[10px] opacity-75">
                {cat.id === 'all'
                  ? products.length
                  : products.filter((p) => p.category === cat.id).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Brand Filter */}
      <div className="pt-4 border-t border-[#E5E5E5]">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010] mb-2.5">
          Brand
        </p>
        <Select
          aria-label="Filter by brand"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="!h-10 !text-xs font-semibold"
        >
          <option value="All Brands">All Authorized Brands</option>
          {availableBrands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </Select>
      </div>

      {/* Price Range Filter */}
      <div className="pt-4 border-t border-[#E5E5E5]">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010] mb-2.5">
          Price Range (₹)
        </p>
        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <Input
            type="number"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="!h-9 !text-xs"
            aria-label="Minimum price"
          />
          <Input
            type="number"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="!h-9 !text-xs"
            aria-label="Maximum price"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Under ₹1,500', min: '', max: '1500' },
            { label: '₹1,500–₹3,500', min: '1500', max: '3500' },
            { label: '₹3,500–₹6,000', min: '3500', max: '6000' },
            { label: '₹6,000+', min: '6000', max: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setMinPrice(preset.min);
                setMaxPrice(preset.max);
              }}
              className={`px-2 py-1 text-[10px] font-bold uppercase border rounded-[2px] cursor-pointer ${
                minPrice === preset.min && maxPrice === preset.max
                  ? 'bg-[#101010] text-white border-[#101010]'
                  : 'bg-[#F5F5F5] text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Weight Filter */}
      <div className="pt-4 border-t border-[#E5E5E5]">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010] mb-2.5">
          Weight / Pack Size
        </p>
        <Select
          aria-label="Filter by weight"
          value={selectedWeight}
          onChange={(e) => setSelectedWeight(e.target.value)}
          className="!h-10 !text-xs font-semibold"
        >
          <option value="All Weights">All Pack Sizes</option>
          {availableWeights.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </Select>
      </div>

      {/* Flavour Filter */}
      <div className="pt-4 border-t border-[#E5E5E5]">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010] mb-2.5">
          Flavour
        </p>
        <Select
          aria-label="Filter by flavour"
          value={selectedFlavor}
          onChange={(e) => setSelectedFlavor(e.target.value)}
          className="!h-10 !text-xs font-semibold"
        >
          <option value="All Flavours">All Flavours</option>
          {availableFlavors.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
      </div>

      {/* Discount Filter */}
      <div className="pt-4 border-t border-[#E5E5E5]">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010] mb-2.5">
          Minimum Discount
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { label: 'All Items', val: 0 },
            { label: '15%+ Off', val: 15 },
            { label: '20%+ Off', val: 20 },
            { label: '30%+ Off', val: 30 },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => setMinDiscount(opt.val)}
              className={`px-2.5 py-2 text-[11px] font-bold uppercase border rounded-[2px] cursor-pointer ${
                minDiscount === opt.val
                  ? 'bg-[#FFB703] text-[#101010] border-[#101010]'
                  : 'bg-white text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Availability */}
      <div className="pt-4 border-t border-[#E5E5E5]">
        <label className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-[#101010] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-[#D90429] w-4 h-4"
          />
          <span>In Stock Only</span>
        </label>
      </div>

      {activeFilterCount > 0 && (
        <Button
          variant="outline"
          size="sm"
          fullWidth
          onClick={resetFilters}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters ({activeFilterCount})</span>
        </Button>
      )}
    </div>
  );

  return (
    <div className="bg-white min-h-[70vh]">
      {/* Breadcrumb + Header Banner */}
      <div className="bg-[#F5F5F5] border-b border-[#E5E5E5]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#525252] mb-3"
          >
            <Link href="/" className="hover:text-[#101010]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/shop" className="hover:text-[#101010]">
              Catalogue
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#101010] font-bold">{breadcrumbLabel}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <Eyebrow>{eyebrow}</Eyebrow>
              <Heading as="h1" size="xl" className="text-[#101010] mt-1">
                {title}
              </Heading>
              {subtitle && (
                <p className="text-sm text-[#525252] mt-2 max-w-2xl">
                  {subtitle}
                </p>
              )}
            </div>

            {showSearchHero && (
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-[#525252] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSuggestOpen(true)}
                  onBlur={() =>
                    window.setTimeout(() => setSuggestOpen(false), 180)
                  }
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search whey, creatine, brand, flavour..."
                  className="!pl-10 bg-white"
                  aria-label="Catalogue search"
                />
                {suggestOpen && searchSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border-2 border-[#101010] shadow-2xl z-30 divide-y divide-[#E5E5E5]">
                    {searchSuggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={() => {
                          setSearchQuery(item.name);
                          setSuggestOpen(false);
                        }}
                        className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-[#F5F5F5] cursor-pointer"
                      >
                        <img
                          src={getCloudinaryImageUrl(item.image)}
                          alt={item.name}
                          className="w-9 h-9 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#D90429] font-semibold">
                            {formatINR(item.variants[0].price)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content: Desktop Sidebar + 4-Col Desktop / 2-Col Mobile Grid */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Desktop Left Filter Sidebar */}
          <aside
            className="hidden lg:block w-64 shrink-0 border border-[#E5E5E5] bg-[#F5F5F5]/60 p-5"
            aria-label="Product filters"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5E5E5]">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[#101010]">
                <SlidersHorizontal className="w-4 h-4 text-[#D90429]" />
                <span>Filters</span>
              </span>
              {activeFilterCount > 0 && (
                <Badge variant="red">{activeFilterCount}</Badge>
              )}
            </div>
            {FilterControls}
          </aside>

          {/* Right Product Area */}
          <div className="flex-1 min-w-0 w-full">
            <div className="mb-4 px-4 py-2.5 bg-[#101010] text-white text-xs flex flex-wrap items-center justify-between gap-2 border-l-4 border-[#FFB703]">
              <span>
                <strong className="text-[#FFB703] uppercase tracking-wider">
                  Demo Catalogue:
                </strong>{' '}
                Sample products, brands, and INR pricing (₹349–₹4,999) shown for
                client demonstration.
              </span>
              <span className="text-[11px] text-neutral-300">
                Editable via Admin Portal
              </span>
            </div>
            {/* Toolbar: Mobile Filter Trigger + Active Chips + Sort */}
            <div className="p-3.5 bg-[#F5F5F5] border border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2.5 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden"
                >
                  <Filter className="w-3.5 h-3.5 text-[#FFB703]" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 bg-[#D90429] text-white text-[10px]">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>

                {!showSearchHero && (
                  <div className="relative w-48 sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Quick filter by keyword..."
                      className="w-full h-9 pl-8 pr-2.5 text-xs bg-white border border-neutral-300 rounded-[2px] focus:outline-none focus:border-[#101010]"
                    />
                  </div>
                )}

                <span className="text-xs font-semibold text-[#525252] tabular-nums">
                  {loadingProducts
                    ? 'Loading catalog...'
                    : `${filteredProducts.length} products`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="cat-sort"
                  className="text-[11px] font-bold uppercase tracking-wider text-[#525252] hidden sm:inline"
                >
                  Sort:
                </label>
                <Select
                  id="cat-sort"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as CatalogueSortOption)
                  }
                  className="!w-auto !h-9 !text-xs font-semibold"
                >
                  <option value="popularity">Popularity</option>
                  <option value="newest">Newest Products</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="discount">Highest Discount</option>
                </Select>
              </div>
            </div>

            {/* Loading Skeletons */}
            {loadingProducts && products.length === 0 ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="border border-[#E5E5E5] bg-white animate-pulse flex flex-col"
                  >
                    <div className="aspect-square bg-[#F5F5F5] border-b border-[#E5E5E5]" />
                    <div className="p-3 sm:p-4 space-y-2.5">
                      <div className="h-3 w-20 bg-[#E5E5E5]" />
                      <div className="h-5 w-full bg-[#E5E5E5]" />
                      <div className="h-4 w-2/3 bg-[#F5F5F5]" />
                      <div className="h-8 w-full bg-[#F5F5F5]" />
                      <div className="h-6 w-24 bg-[#E5E5E5] mt-2" />
                      <div className="h-9 w-full bg-[#E5E5E5]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : productsError ? (
              /* Error Handling State */
              <div className="py-14 px-6 text-center bg-[#F5F5F5] border-2 border-[#D90429] space-y-4">
                <AlertTriangle className="w-10 h-10 text-[#D90429] mx-auto" />
                <Heading as="h2" size="md">
                  Unable to Load Product Catalogue
                </Heading>
                <p className="text-sm text-[#525252] max-w-md mx-auto">
                  {productsError}
                </p>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => void refreshProducts()}
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retry Connection</span>
                </Button>
              </div>
            ) : filteredProducts.length === 0 ? (
              /* Empty State */
              <div className="py-16 px-6 text-center bg-[#F5F5F5] border border-[#E5E5E5] space-y-4">
                <Heading as="h2" size="md">
                  No Supplements Match Your Filters
                </Heading>
                <p className="text-sm text-[#525252] max-w-md mx-auto">
                  Try clearing one or more active filters (category, brand,
                  weight, flavour, price, or discount) to view available OFS
                  stock.
                </p>
                <Button variant="primary" size="md" onClick={resetFilters}>
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset All Filters</span>
                </Button>
              </div>
            ) : (
              /* 4-Col Desktop / 2-Col Mobile Product Grid */
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlist.includes(product.id)}
                    onToggleWishlist={toggleWishlist}
                    onAddToCart={addToCart}
                    onQuickView={openQuickView}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <Drawer
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Supplements"
        subtitle={`${filteredProducts.length} matching products`}
        side="left"
      >
        <div className="p-5 pb-24">{FilterControls}</div>
        <div className="sticky bottom-0 p-4 bg-white border-t border-[#E5E5E5]">
          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={() => setMobileFiltersOpen(false)}
          >
            Show {filteredProducts.length} Products
          </Button>
        </div>
      </Drawer>
    </div>
  );
};
