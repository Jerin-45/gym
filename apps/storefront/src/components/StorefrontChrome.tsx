'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Heart,
  Instagram,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  OFS_BRAND,
  PARTNER_BRANDS,
  formatINR,
  getCloudinaryImageUrl,
  slugifyBrand,
} from '@ofs/utils';
import { Button, Drawer, OFSLogo } from '@ofs/ui';
import { useStorefront } from './StorefrontProvider';

export const StorefrontHeader: React.FC<{ initialSearchQuery?: string }> = ({
  initialSearchQuery = '',
}) => {
  const router = useRouter();
  const {
    products,
    totalCartItems,
    wishlist,
    customerUser,
    openCart,
    openWishlist,
    openBatchVerifier,
  } = useStorefront();

  const [query, setQuery] = useState(initialSearchQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { products: [], categories: [], brands: [] };
    return {
      products: products
        .filter((p) =>
          `${p.name} ${p.brandName ?? ''} ${p.shortDesc}`
            .toLowerCase()
            .includes(q)
        )
        .slice(0, 4),
      categories: CATEGORIES.filter(
        (c) => c.id !== 'all' && c.label.toLowerCase().includes(q)
      ).slice(0, 3),
      brands: PARTNER_BRANDS.filter((b) =>
        b.name.toLowerCase().includes(q)
      ).slice(0, 3),
    };
  }, [query, products]);

  const hasSuggestions =
    suggestions.products.length > 0 ||
    suggestions.categories.length > 0 ||
    suggestions.brands.length > 0;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    setMobileSearchOpen(false);
    const clean = query.trim();
    router.push(clean ? `/search?q=${encodeURIComponent(clean)}` : '/shop');
  };

  return (
    <>
      {/* 1. Promotional Announcement Bar */}
      <div className="bg-[#FFB703] text-[#101010] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 truncate">
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              DEMO CATALOGUE · ILLUSTRATIVE SAMPLE PRODUCTS & PRICING · CODE:{' '}
              <strong className="underline">OFS10</strong>
            </span>
          </div>
          <Link
            href="/category/combo-offers"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 bg-[#101010] text-white hover:bg-[#D90429] transition-colors shrink-0"
          >
            <span>Explore Offers</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* 2. Black Sticky Navigation */}
      <header className="sticky top-0 z-40 w-full bg-[#101010] text-white border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-white hover:text-[#FFB703] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link href="/" className="shrink-0">
              <OFSLogo variant="light" />
            </Link>
          </div>

          {/* Primary Shop Links */}
          <nav
            className="hidden lg:flex items-center gap-5"
            aria-label="Primary navigation"
          >
            <Link
              href="/shop"
              className="py-2 text-xs font-bold uppercase tracking-[0.11em] text-[#FFB703] hover:text-white transition-colors whitespace-nowrap"
            >
              Shop All
            </Link>
            <Link
              href="/category/whey-protein"
              className="py-2 text-xs font-bold uppercase tracking-[0.11em] text-neutral-200 hover:text-[#FFB703] transition-colors whitespace-nowrap"
            >
              Whey Protein
            </Link>
            <Link
              href="/category/creatine"
              className="py-2 text-xs font-bold uppercase tracking-[0.11em] text-neutral-200 hover:text-[#FFB703] transition-colors whitespace-nowrap"
            >
              Creatine
            </Link>
            <Link
              href="/category/pre-workout"
              className="py-2 text-xs font-bold uppercase tracking-[0.11em] text-neutral-200 hover:text-[#FFB703] transition-colors whitespace-nowrap"
            >
              Pre-Workout
            </Link>
            <Link
              href="/category/combo-offers"
              className="py-2 text-xs font-bold uppercase tracking-[0.11em] text-neutral-200 hover:text-[#FFB703] transition-colors whitespace-nowrap"
            >
              Combo Offers
            </Link>
            <Link
              href="/brand/optimum-nutrition"
              className="py-2 text-xs font-bold uppercase tracking-[0.11em] text-neutral-200 hover:text-[#FFB703] transition-colors whitespace-nowrap"
            >
              Brands
            </Link>
            <Link
              href="/#store-location"
              className="py-2 text-xs font-bold uppercase tracking-[0.11em] text-neutral-200 hover:text-[#FFB703] transition-colors whitespace-nowrap"
            >
              Madurai Store
            </Link>
          </nav>

          {/* Search with Live Suggestions + Account + Wishlist + Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="hidden xl:block relative w-60">
              <form onSubmit={handleSearchSubmit}>
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() =>
                    window.setTimeout(() => setSearchFocused(false), 180)
                  }
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search whey, creatine, brand..."
                  aria-label="Search supplements"
                  className="w-full h-9 pl-9 pr-3 bg-neutral-900 text-white placeholder:text-neutral-400 text-xs border border-neutral-700 rounded-[2px] focus:outline-none focus:border-white"
                />
              </form>

              {searchFocused && query.trim().length > 0 && (
                <div className="absolute right-0 mt-1.5 w-80 bg-white text-[#101010] border-2 border-[#101010] shadow-2xl z-50">
                  {hasSuggestions ? (
                    <div className="divide-y divide-[#E5E5E5]">
                      {suggestions.categories.length > 0 && (
                        <div className="p-2.5 bg-[#F5F5F5]">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#525252] mb-1.5">
                            Categories
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {suggestions.categories.map((cat) => (
                              <Link
                                key={cat.id}
                                href={`/category/${cat.slug}`}
                                className="px-2 py-1 bg-white border border-[#E5E5E5] text-[11px] font-bold hover:border-[#101010]"
                              >
                                {cat.label}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                      {suggestions.brands.length > 0 && (
                        <div className="p-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#525252] mb-1.5">
                            Brands
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {suggestions.brands.map((b) => (
                              <Link
                                key={b.id}
                                href={`/brand/${slugifyBrand(b.name)}`}
                                className="px-2 py-1 bg-[#F5F5F5] border border-[#E5E5E5] text-[11px] font-bold hover:border-[#101010]"
                              >
                                {b.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                      {suggestions.products.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${p.slug}`}
                          onMouseDown={() => router.push(`/product/${p.slug}`)}
                          className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-[#F5F5F5]"
                        >
                          <img
                            src={getCloudinaryImageUrl(p.image)}
                            alt={p.name}
                            className="w-10 h-10 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-0.5 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-[#D90429] font-semibold">
                              {formatINR(p.variants[0].price)}
                            </p>
                          </div>
                        </Link>
                      ))}
                      <Link
                        href={`/search?q=${encodeURIComponent(query.trim())}`}
                        className="block p-2.5 text-center text-xs font-bold uppercase tracking-wider bg-[#101010] text-white hover:bg-[#D90429]"
                      >
                        View All Results for &ldquo;{query.trim()}&rdquo; →
                      </Link>
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-[#525252]">
                      No matches for &ldquo;{query.trim()}&rdquo;. Press Enter
                      to search full catalog.
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className="xl:hidden p-2 text-neutral-200 hover:text-white cursor-pointer"
              aria-label="Toggle search"
            >
              {mobileSearchOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </button>

            <Link
              href={customerUser ? '/account' : '/login'}
              className="inline-flex items-center gap-1.5 p-2 sm:px-2.5 text-neutral-200 hover:text-white"
              aria-label="Customer account"
            >
              <User className="w-5 h-5" />
              <span className="hidden md:inline text-xs font-bold uppercase tracking-wider">
                {customerUser ? customerUser.name.split(' ')[0] : 'Sign In'}
              </span>
            </Link>

            <button
              type="button"
              onClick={openWishlist}
              className="relative p-2 text-neutral-200 hover:text-white cursor-pointer"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center bg-[#FFB703] text-[#101010] text-[10px] font-extrabold rounded-[2px]">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex items-center gap-2 h-9 sm:h-10 px-3 sm:px-4 bg-[#D90429] hover:bg-[#B00320] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
              aria-label={`Shopping cart (${totalCartItems} items)`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="min-w-[20px] h-5 px-1 flex items-center justify-center bg-[#101010] text-white text-[11px] font-extrabold tabular-nums">
                {totalCartItems}
              </span>
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="xl:hidden px-4 pb-3 bg-[#101010] border-t border-neutral-800">
            <form onSubmit={handleSearchSubmit} className="relative mt-2 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search whey, creatine, brand..."
                  className="w-full h-10 pl-9 pr-3 bg-neutral-900 text-white placeholder:text-neutral-400 text-sm border border-neutral-700 rounded-[2px] focus:outline-none focus:border-white"
                />
              </div>
              <Button type="submit" variant="primary" size="sm" className="!h-10">
                Search
              </Button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Drawer */}
      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="OFS Catalogue"
        subtitle="Olympia Fitness Solution · Madurai"
        side="left"
      >
        <div className="p-5 space-y-5">
          <div className="flex flex-col divide-y divide-[#E5E5E5] border border-[#E5E5E5]">
            <Link
              href="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="px-4 py-3 text-xs font-bold uppercase tracking-wider bg-[#101010] text-[#FFB703]"
            >
              Shop Full Catalogue →
            </Link>
            {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#101010] hover:bg-[#F5F5F5]"
              >
                {cat.label}
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href={customerUser ? '/account' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center gap-2 h-9 px-3.5 bg-[#101010] text-white text-xs font-bold uppercase tracking-[0.08em] rounded-[2px]"
            >
              <User className="w-3.5 h-3.5" />
              <span>{customerUser ? 'Account' : 'Sign In'}</span>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMobileMenuOpen(false);
                openWishlist();
              }}
            >
              <Heart className="w-3.5 h-3.5 text-[#D90429]" />
              <span>Wishlist ({wishlist.length})</span>
            </Button>
          </div>

          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={() => {
              setMobileMenuOpen(false);
              openBatchVerifier();
            }}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify Product Batch</span>
          </Button>
        </div>
      </Drawer>
    </>
  );
};

export const StorefrontFooter: React.FC = () => {
  const { openBatchVerifier } = useStorefront();

  return (
    <footer className="bg-[#101010] text-white border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-4 space-y-4">
            <OFSLogo variant="light" showTagline />
            <p className="text-xs text-neutral-400 leading-relaxed max-w-sm">
              Authorized sports nutrition destination in Madurai delivering 100%
              authentic whey protein, creatine, pre-workouts, fish oil, and
              training accessories.
            </p>
            <a
              href={OFS_BRAND.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFB703] hover:text-white transition-colors"
            >
              <Instagram className="w-4 h-4" />
              <span>@{OFS_BRAND.instagram}</span>
            </a>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB703] mb-4">
              Shop Categories
            </p>
            <ul className="space-y-2 text-xs text-neutral-300">
              {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="hover:text-white hover:underline"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB703] mb-4">
              Customer Links
            </p>
            <ul className="space-y-2.5 text-xs text-neutral-300">
              <li>
                <Link href="/shop" className="hover:text-white hover:underline">
                  Full Shop Catalogue
                </Link>
              </li>
              <li>
                <Link
                  href="/category/combo-offers"
                  className="hover:text-white hover:underline"
                >
                  Combo Offers
                </Link>
              </li>
              <li>
                <Link
                  href="/search"
                  className="hover:text-white hover:underline"
                >
                  Search Supplements
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openBatchVerifier}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  Verify Batch Code
                </button>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="hover:text-white hover:underline"
                >
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link
                  href="/account"
                  className="hover:text-white hover:underline"
                >
                  My Account & Orders
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB703]">
              Madurai Flagship Store
            </p>
            <div className="flex items-start gap-2.5 text-xs text-neutral-300 leading-relaxed">
              <MapPin className="w-4 h-4 text-[#D90429] shrink-0 mt-0.5" />
              <span>{OFS_BRAND.address}</span>
            </div>
            <p className="text-xs text-neutral-400">{OFS_BRAND.hours}</p>
            {OFS_BRAND.phone && (
              <p className="text-xs text-neutral-300 font-semibold">
                {OFS_BRAND.phone}
              </p>
            )}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-400">
          <p>
            © {new Date().getFullYear()} Olympia Fitness Solution (OFS),
            Madurai. All rights reserved.
          </p>
          <p className="uppercase tracking-wider">{OFS_BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
};
