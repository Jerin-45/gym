'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Dumbbell,
  ExternalLink,
  Flame,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Target,
  Truck,
  Zap,
} from 'lucide-react';
import type { FitnessGoal, Product } from '@ofs/types';
import {
  CATEGORIES,
  FITNESS_GOALS,
  OFS_BRAND,
  PARTNER_BRANDS,
  formatINR,
  getCloudinaryImageUrl,
  getWhatsAppHref,
  slugifyBrand,
} from '@ofs/utils';
import {
  Badge,
  Button,
  Eyebrow,
  FormField,
  Heading,
  Input,
  MotionReveal,
  PriceDisplay,
  Select,
  Textarea,
} from '@ofs/ui';
import { StorefrontHeader, StorefrontFooter } from './StorefrontChrome';
import { useStorefront } from './StorefrontProvider';
import { ProductCard } from './ProductCard';

const INSTAGRAM_POSTS = [
  {
    id: 'ig-1',
    image: '/images/hero-athlete.jpg',
    caption: 'Morning barbell work fueled by OFS Isolate Pro · Madurai',
    tag: 'TRAINING',
  },
  {
    id: 'ig-2',
    image: '/images/whey-isolate.jpg',
    caption: 'Whey Isolate & Protein demo showcase at 231H Kamarajar Salai',
    tag: 'WHEY PROTEIN',
  },
  {
    id: 'ig-3',
    image: '/images/pre-workout.jpg',
    caption: 'Pre-workout training formulas featured in our Madurai store',
    tag: 'PRE-WORKOUT',
  },
  {
    id: 'ig-4',
    image: '/images/creatine-mono.jpg',
    caption: 'Micronized creatine monohydrate showcase for strength athletes',
    tag: 'CREATINE',
  },
  {
    id: 'ig-5',
    image: '/images/mass-gainer.jpg',
    caption: 'Clean complex oat & whey surplus calories for hardgainers',
    tag: 'MASS GAIN',
  },
  {
    id: 'ig-6',
    image: '/images/gym-accessories.jpg',
    caption: 'Matte black 700ml shakers & wrist wraps ready at store',
    tag: 'ACCESSORIES',
  },
];

const GOAL_ICONS: Record<FitnessGoal, React.ComponentType<{ className?: string }>> = {
  'Lean Muscle': Dumbbell,
  'Strength & Power': Award,
  'Explosive Energy': Zap,
  'Mass & Size': Flame,
  'Recovery & Hydration': Sparkles,
  'Daily Performance': Target,
};

export const StorefrontApp: React.FC<{ initialProducts: Product[] }> = ({
  initialProducts,
}) => {
  const {
    products: liveProducts,
    loadingProducts,
    refreshProducts,
    wishlist,
    toggleWishlist,
    addToCart,
    openQuickView,
    openBatchVerifier,
    showToast,
  } = useStorefront();

  // Prefer live fetched products from /api/products once loaded; fallback to SSR initialProducts during hydration
  const products = liveProducts.length > 0 ? liveProducts : initialProducts;

  const [selectedGoal, setSelectedGoal] = useState<'All Goals' | FitnessGoal>(
    'All Goals'
  );
  const [consultName, setConsultName] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultGoal, setConsultGoal] = useState('Lean Muscle & Whey Advice');
  const [consultMsg, setConsultMsg] = useState('');
  const [consultError, setConsultError] = useState('');
  const [consultSubmitting, setConsultSubmitting] = useState(false);
  const [consultDone, setConsultDone] = useState(false);

  const whatsappHref = getWhatsAppHref();

  const bestSellers = useMemo(() => {
    const filtered =
      selectedGoal === 'All Goals'
        ? products
        : products.filter((p) => p.goal === selectedGoal);
    return [...filtered]
      .sort(
        (a, b) =>
          Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) ||
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      )
      .slice(0, 8);
  }, [products, selectedGoal]);

  const comboProducts = useMemo(
    () =>
      products.filter((p) => p.isComboOffer || p.category === 'combo-offers'),
    [products]
  );

  const newArrivalProducts = useMemo(
    () => products.filter((p) => p.isNewArrival).slice(0, 4),
    [products]
  );

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultName.trim() || consultPhone.trim().length < 10) {
      setConsultError('Enter your name and a valid 10-digit mobile number.');
      return;
    }
    setConsultError('');
    setConsultSubmitting(true);
    try {
      const res = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: consultName,
          phone: consultPhone,
          goal: consultGoal,
          message: consultMsg,
        }),
      });
      if (!res.ok) throw new Error('Submission failed');
      setConsultDone(true);
      showToast('Your consultation request has been sent to OFS Madurai.');
    } catch {
      setConsultError('Could not submit right now. Please try again.');
    } finally {
      setConsultSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      {/* 1. Announcement Bar + 2. Sticky Black Navigation */}
      <StorefrontHeader />

      <main className="flex-1">
        {/* 3. PREMIUM HERO BANNER FEATURING SPORTS NUTRITION PRODUCTS */}
        <section
          id="top"
          className="relative bg-[#101010] text-white border-b border-neutral-800 overflow-hidden"
        >
          <div className="absolute inset-0">
            <img
              src="/images/hero-athlete.jpg"
              alt="Athlete training at Olympia Fitness Solution Madurai"
              className="w-full h-full object-cover object-center opacity-35 lg:opacity-45"
            />
            <div className="absolute inset-0 bg-[#101010]/70" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="lg:col-span-7"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FFB703] text-[#101010] text-[11px] font-extrabold uppercase tracking-[0.14em] mb-5">
                  <span>OLYMPIA FITNESS SOLUTION · MADURAI</span>
                </div>

                <Heading as="h1" size="hero" className="text-white">
                  FUEL YOUR MUSCLE.
                  <br />
                  <span className="text-[#D90429]">UNLOCK YOUR POTENTIAL.</span>
                </Heading>

                <p className="mt-5 text-base sm:text-lg text-neutral-200 max-w-xl leading-relaxed">
                  Explore our demonstration sports nutrition storefront for{' '}
                  <strong className="text-white font-semibold">
                    Olympia Fitness Solution (OFS), Madurai
                  </strong>
                  . Illustrative sample products & pricing across 9 departments.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/shop"
                    className="inline-flex items-center justify-center gap-2 h-12 px-7 text-sm font-bold uppercase tracking-[0.08em] rounded-[2px] bg-[#D90429] text-white border border-[#D90429] hover:bg-[#B00320] transition-colors"
                  >
                    <span>Shop Supplements</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => scrollToSection('special-combos')}
                    className="!bg-transparent !text-white !border-white hover:!bg-white hover:!text-[#101010]"
                  >
                    <span>Explore Offers</span>
                  </Button>
                </div>

                <div className="mt-10 pt-7 border-t border-white/15 grid grid-cols-3 gap-6 max-w-lg">
                  <div>
                    <p className="font-heading text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                      {products.length}+
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-neutral-300 mt-0.5">
                      Demo Catalog SKUs
                    </p>
                  </div>
                  <div>
                    <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#FFB703] tabular-nums">
                      ₹349–₹4,999
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-neutral-300 mt-0.5">
                      Illustrative Demo Pricing
                    </p>
                  </div>
                  <div>
                    <p className="font-heading text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                      9 CATS
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-neutral-300 mt-0.5">
                      Madurai Storefront
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
                className="lg:col-span-5"
              >
                <div className="grid grid-cols-2 gap-3 bg-white/5 p-3 border border-white/15">
                  {[
                    {
                      id: 'demo-on-whey-1kg',
                      title: 'Optimum Nutrition Whey',
                      sub: 'Demo · Whey Protein',
                      image: '/images/whey-isolate.jpg',
                      tag: 'DEMO · BESTSELLER',
                    },
                    {
                      id: 'demo-fastup-pre-300g',
                      title: 'Fast&Up Pre-Workout',
                      sub: 'Demo · Pre-Workout',
                      image: '/images/pre-workout.jpg',
                      tag: 'DEMO · NEW',
                    },
                    {
                      id: 'demo-on-creatine-250g',
                      title: 'ON Creatine 250g',
                      sub: 'Demo · Creatine',
                      image: '/images/creatine-mono.jpg',
                      tag: 'DEMO · STRENGTH',
                    },
                    {
                      id: 'demo-mp-shaker-wraps',
                      title: 'MyProtein Shaker Kit',
                      sub: 'Demo · Gym Gear',
                      image: '/images/gym-accessories.jpg',
                      tag: 'DEMO · ₹349',
                    },
                  ].map((item) => {
                    const matched = products.find((p) => p.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => matched && openQuickView(matched)}
                        className="group text-left bg-white text-[#101010] border border-[#E5E5E5] hover:border-[#D90429] transition-colors cursor-pointer overflow-hidden"
                      >
                        <div className="relative aspect-square bg-[#F5F5F5] p-3 overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-[#101010] text-[#FFB703] text-[9px] font-bold uppercase tracking-wider">
                            {item.tag}
                          </span>
                        </div>
                        <div className="p-2.5 border-t border-[#E5E5E5]">
                          <p className="font-heading text-sm font-bold uppercase truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#525252] truncate">
                            {item.sub}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 4. SHOP BY CATEGORY (All 9 Categories) */}
        <MotionReveal>
          <section
            id="shop-by-category"
            className="bg-white py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <Eyebrow>9 Specialized Departments</Eyebrow>
                  <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                    Shop by Category
                  </Heading>
                </div>
                <Link
                  href="/shop"
                  className="text-xs font-bold uppercase tracking-[0.12em] text-[#D90429] hover:underline self-start sm:self-auto"
                >
                  Open Full Catalogue →
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
                  const count = products.filter(
                    (p) => p.category === cat.id
                  ).length;
                  return (
                    <Link
                      key={cat.id}
                      href={`/category/${cat.slug}`}
                      className="group text-left bg-white border border-[#E5E5E5] hover:border-[#101010] transition-colors flex flex-col"
                    >
                      <div className="aspect-square bg-[#F5F5F5] p-4 border-b border-[#E5E5E5] overflow-hidden">
                        <img
                          src={cat.image}
                          alt={cat.label}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="font-heading text-lg font-bold uppercase text-[#101010] group-hover:text-[#D90429] transition-colors leading-tight">
                            {cat.label}
                          </p>
                          <p className="text-[11px] text-[#525252] mt-1 line-clamp-2">
                            {cat.shortDesc}
                          </p>
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#101010] mt-2.5">
                          {count} {count === 1 ? 'Product' : 'Products'} →
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        </MotionReveal>

        {/* 5. BEST-SELLING SUPPLEMENTS (4 cols desktop / 2 cols mobile) */}
        <MotionReveal>
          <section
            id="best-sellers"
            className="bg-white py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E5E5]">
                <div>
                  <Eyebrow>Athlete Favorites · Live Madurai Stock</Eyebrow>
                  <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                    Best-Selling Supplements
                  </Heading>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedGoal !== 'All Goals' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedGoal('All Goals')}
                    >
                      Clear Goal ({selectedGoal})
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void refreshProducts()}
                    disabled={loadingProducts}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingProducts ? 'animate-spin' : ''}`}
                    />
                    <span>Sync Stock</span>
                  </Button>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#101010] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] hover:bg-[#D90429] transition-colors"
                  >
                    <span>Shop All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {bestSellers.map((product) => (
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
            </div>
          </section>
        </MotionReveal>

        {/* 6. SPECIAL COMBO OFFERS */}
        <MotionReveal>
          <section
            id="special-combos"
            className="bg-[#F5F5F5] py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                  <Eyebrow>Curated Stacks · Maximum Savings</Eyebrow>
                  <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                    Special Combo Offers
                  </Heading>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#101010] text-white text-xs font-bold uppercase tracking-wider">
                    <span>Extra 10% Off Code</span>
                    <span className="px-1.5 py-0.5 bg-[#FFB703] text-[#101010]">
                      OFS10
                    </span>
                  </div>
                  <Link
                    href="/category/combo-offers"
                    className="text-xs font-bold uppercase tracking-wider text-[#D90429] hover:underline"
                  >
                    View All Combos →
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {comboProducts.map((combo) => {
                  const v = combo.variants[0];
                  const savings = Math.max(0, v.mrp - v.price);
                  return (
                    <article
                      key={combo.id}
                      className="flex flex-col bg-white border-2 border-[#101010] hover:border-[#D90429] transition-colors"
                    >
                      <div className="relative aspect-[4/3] bg-[#F5F5F5] border-b border-[#E5E5E5] p-6 overflow-hidden">
                        <img
                          src={getCloudinaryImageUrl(combo.image)}
                          alt={combo.name}
                          className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-3 left-3 flex gap-1.5">
                          <Badge variant="gold">
                            SAVE {formatINR(savings)}
                          </Badge>
                          <Badge variant="red">COMBO STACK</Badge>
                        </div>
                      </div>
                      <div className="flex-1 flex flex-col p-5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D90429]">
                          {combo.brandLine} · {combo.goal}
                        </span>
                        <h3 className="font-heading text-2xl font-bold uppercase text-[#101010] mt-1 leading-tight">
                          {combo.name}
                        </h3>
                        <p className="text-xs text-[#525252] mt-2 leading-relaxed">
                          {combo.shortDesc}
                        </p>
                        <div className="mt-auto pt-4">
                          <PriceDisplay
                            price={v.price}
                            mrp={v.mrp}
                            size="md"
                          />
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={!v.inStock}
                              onClick={() => addToCart(combo, v, 1)}
                            >
                              Add Bundle
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openQuickView(combo)}
                            >
                              View Contents
                            </Button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        </MotionReveal>

        {/* 7. SHOP BY FITNESS GOAL */}
        <MotionReveal>
          <section
            id="shop-by-goal"
            className="bg-white py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-8">
                <Eyebrow>Goal-Driven Protocols</Eyebrow>
                <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                  Shop by Fitness Goal
                </Heading>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {FITNESS_GOALS.map((item) => {
                  const Icon = GOAL_ICONS[item.goal];
                  const active = selectedGoal === item.goal;
                  return (
                    <button
                      key={item.goal}
                      type="button"
                      onClick={() => {
                        setSelectedGoal(item.goal);
                        scrollToSection('best-sellers');
                      }}
                      className={`group text-left p-6 border transition-colors cursor-pointer flex items-start gap-4 ${
                        active
                          ? 'bg-[#101010] text-white border-[#101010]'
                          : 'bg-[#F5F5F5] text-[#101010] border-[#E5E5E5] hover:bg-[#101010] hover:text-white hover:border-[#101010]'
                      }`}
                    >
                      <div className="w-11 h-11 bg-[#D90429] text-white flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-heading text-xl font-bold uppercase tracking-wide">
                            {item.goal}
                          </h3>
                          <ArrowRight className="w-4 h-4 text-[#FFB703] shrink-0 group-hover:translate-x-1 transition-transform" />
                        </div>
                        <p className="text-xs opacity-80 mt-1">
                          {item.subtitle}
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFB703] mt-3">
                          Stack: {item.protocol}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </MotionReveal>

        {/* 8. NEW ARRIVALS (4 cols desktop / 2 cols mobile) */}
        <MotionReveal>
          <section
            id="new-arrivals"
            className="bg-white py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <Eyebrow>Latest Clinical Formulations & Gear</Eyebrow>
                  <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                    New Arrivals
                  </Heading>
                </div>
                <Badge variant="red">FRESH MADURAI BATCHES</Badge>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {newArrivalProducts.map((product) => (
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
            </div>
          </section>
        </MotionReveal>

        {/* 9. SHOP BY BRAND */}
        <MotionReveal>
          <section
            id="shop-by-brand"
            className="bg-[#F5F5F5] py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <Eyebrow>100% Authorized Distributors</Eyebrow>
                  <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                    Shop by Brand
                  </Heading>
                </div>
                <Link
                  href="/shop"
                  className="text-xs font-bold uppercase tracking-[0.12em] text-[#D90429] hover:underline self-start sm:self-auto"
                >
                  Browse All Brands →
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {PARTNER_BRANDS.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/brand/${slugifyBrand(brand.name)}`}
                    className="p-5 text-left bg-white text-[#101010] border border-[#E5E5E5] hover:border-[#101010] transition-colors flex flex-col justify-between min-h-[140px]"
                  >
                    <div>
                      <span className="inline-block px-1.5 py-0.5 bg-[#FFB703] text-[#101010] text-[9px] font-extrabold uppercase tracking-wider mb-2">
                        AUTHORIZED
                      </span>
                      <h3 className="font-heading text-xl font-extrabold uppercase leading-tight">
                        {brand.name}
                      </h3>
                      <p className="text-[11px] text-[#525252] mt-1">
                        {brand.specialty}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#D90429] mt-3">
                      View Brand Page →
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </MotionReveal>

        {/* 10. ABOUT OLYMPIA FITNESS SOLUTION */}
        <MotionReveal>
          <section
            id="about-ofs"
            className="bg-white py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <Eyebrow>Madurai’s Trusted Performance Nutrition Hub</Eyebrow>
                <Heading as="h2" size="xl" className="text-[#101010]">
                  About Olympia Fitness Solution
                </Heading>
                <p className="text-sm sm:text-base text-[#525252] leading-relaxed">
                  Founded to eliminate counterfeit supplements and guesswork in
                  South Tamil Nadu,{' '}
                  <strong className="text-[#101010]">
                    Olympia Fitness Solution (OFS)
                  </strong>{' '}
                  supplies athletes, bodybuilders, and everyday lifters with
                  100% genuine, batch-traceable sports nutrition.
                </p>
                <p className="text-sm sm:text-base text-[#525252] leading-relaxed">
                  Visit our flagship outlet at 231H, Kamarajar Salai, Madurai
                  for supplement selection, pickup orders, and personalized
                  training-goal advice. (Products currently shown on this site
                  are demonstration sample listings.)
                </p>

                <div className="pt-2 flex flex-wrap gap-3">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={openBatchVerifier}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Open Demo Batch Lookup</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => scrollToSection('store-location')}
                  >
                    Visit Madurai Flagship
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    title: 'Demo Catalogue Ready',
                    desc: '17 illustrative sample SKUs across 9 categories & 7 brands, fully editable from the OFS Admin Portal.',
                    icon: ShieldCheck,
                  },
                  {
                    title: 'Illustrative INR Pricing',
                    desc: 'Sample prices range from ₹349 to ₹4,999 with MRP discounts and private cost tracking in Admin.',
                    icon: Award,
                  },
                  {
                    title: 'Madurai Pickup & Delivery',
                    desc: 'Designed for local Madurai Click & Collect at Kamarajar Salai and pan-India dispatch.',
                    icon: Truck,
                  },
                  {
                    title: 'Goal-Based Discovery',
                    desc: 'Filter easily by category, brand, weight, flavour, price range, discount, and stock status.',
                    icon: Dumbbell,
                  },
                ].map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="p-5 bg-[#F5F5F5] border border-[#E5E5E5]"
                    >
                      <div className="w-9 h-9 bg-[#101010] text-[#FFB703] flex items-center justify-center mb-3">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-heading text-lg font-bold uppercase text-[#101010]">
                        {pillar.title}
                      </h3>
                      <p className="text-xs text-[#525252] mt-1.5 leading-relaxed">
                        {pillar.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </MotionReveal>

        {/* 11. INSTAGRAM GALLERY */}
        <MotionReveal>
          <section
            id="instagram-gallery"
            className="bg-[#F5F5F5] py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <Eyebrow>Madurai Training Community</Eyebrow>
                  <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                    Follow @{OFS_BRAND.instagram}
                  </Heading>
                </div>
                <a
                  href={OFS_BRAND.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 bg-[#101010] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] hover:bg-[#D90429] transition-colors self-start sm:self-auto"
                >
                  <Instagram className="w-4 h-4 text-[#FFB703]" />
                  <span>Open Instagram</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {INSTAGRAM_POSTS.map((post) => (
                  <a
                    key={post.id}
                    href={OFS_BRAND.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative aspect-square bg-[#101010] border border-[#E5E5E5] overflow-hidden block"
                  >
                    <img
                      src={post.image}
                      alt={post.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-[#101010]/75 opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-between text-white">
                      <span className="self-start px-1.5 py-0.5 bg-[#FFB703] text-[#101010] text-[9px] font-extrabold uppercase tracking-wider">
                        {post.tag}
                      </span>
                      <div>
                        <p className="text-[11px] leading-snug">
                          {post.caption}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFB703] mt-1.5 inline-flex items-center gap-1">
                          <Instagram className="w-3 h-3" />@{OFS_BRAND.instagram}
                        </p>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </section>
        </MotionReveal>

        {/* 12. STORE LOCATION AND CONTACT INFORMATION */}
        <MotionReveal>
          <section
            id="store-location"
            className="bg-white py-12 sm:py-16 border-b border-[#E5E5E5]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <Eyebrow>Flagship Retail & Pickup Hub</Eyebrow>
                  <Heading as="h2" size="xl" className="text-[#101010] mt-1">
                    Store Location & Contact
                  </Heading>
                  <p className="mt-3 text-sm sm:text-base text-[#525252] leading-relaxed">
                    Visit our Madurai store for same-day Click & Collect
                    pickups, open-seal authenticity checks, and customized
                    supplement recommendations.
                  </p>
                </div>

                <div className="border border-[#101010] bg-[#F5F5F5] p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 bg-[#D90429] text-white flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em]">
                        Madurai Flagship Address
                      </p>
                      <p className="text-sm font-semibold mt-0.5">
                        {OFS_BRAND.address}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E5E5E5]">
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                      <div className="text-xs">
                        <p className="font-bold uppercase text-[#525252]">
                          Opening Hours
                        </p>
                        <p className="font-semibold">{OFS_BRAND.hours}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      {OFS_BRAND.phone ? (
                        <>
                          <Phone className="w-4 h-4 mt-0.5 shrink-0" />
                          <div className="text-xs">
                            <p className="font-bold uppercase text-[#525252]">
                              Store Desk
                            </p>
                            <p className="font-semibold">{OFS_BRAND.phone}</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <Instagram className="w-4 h-4 mt-0.5 shrink-0 text-[#D90429]" />
                          <div className="text-xs">
                            <p className="font-bold uppercase text-[#525252]">
                              Direct DM & Support
                            </p>
                            <p className="font-semibold">
                              @{OFS_BRAND.instagram}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E5E5E5] flex flex-wrap gap-3">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        OFS_BRAND.address
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 h-10 px-4 bg-[#101010] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] hover:bg-neutral-800 transition-colors"
                    >
                      <Store className="w-4 h-4 text-[#FFB703]" />
                      <span>Directions on Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 h-10 px-4 bg-[#D90429] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] hover:bg-[#B00320] transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 border-2 border-[#101010] bg-white p-6 sm:p-8">
                <div className="pb-5 border-b border-[#E5E5E5]">
                  <span className="inline-block px-2 py-0.5 bg-[#FFB703] text-[#101010] text-[10px] font-bold uppercase tracking-[0.14em] mb-2">
                    Free Madurai Nutrition Desk
                  </span>
                  <Heading as="h3" size="lg">
                    Request a Supplement Recommendation
                  </Heading>
                </div>

                {consultDone ? (
                  <div className="py-10 text-center space-y-4">
                    <CheckCircle2 className="w-12 h-12 text-[#D90429] mx-auto" />
                    <Heading as="h4" size="md">
                      Inquiry Received
                    </Heading>
                    <p className="text-sm text-[#525252]">
                      Thank you, {consultName}. Our Madurai team will reach out
                      to {consultPhone} with your {consultGoal.toLowerCase()}{' '}
                      guide.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setConsultDone(false);
                        setConsultName('');
                        setConsultPhone('');
                        setConsultMsg('');
                      }}
                    >
                      Send Another Inquiry
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleConsultSubmit}
                    className="mt-5 space-y-4"
                    noValidate
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="Full Name" htmlFor="c-name" required>
                        <Input
                          id="c-name"
                          value={consultName}
                          onChange={(e) => setConsultName(e.target.value)}
                          placeholder="Your full name"
                        />
                      </FormField>
                      <FormField
                        label="Mobile / WhatsApp"
                        htmlFor="c-phone"
                        required
                      >
                        <Input
                          id="c-phone"
                          type="tel"
                          value={consultPhone}
                          onChange={(e) => setConsultPhone(e.target.value)}
                          placeholder="10-digit mobile number"
                        />
                      </FormField>
                    </div>
                    <FormField label="Primary Goal" htmlFor="c-goal">
                      <Select
                        id="c-goal"
                        value={consultGoal}
                        onChange={(e) => setConsultGoal(e.target.value)}
                      >
                        <option value="Lean Muscle & Whey Advice">
                          Lean Muscle & Whey Protein Advice
                        </option>
                        <option value="Strength & Creatine Protocol">
                          Strength & Creatine Protocol
                        </option>
                        <option value="Clean Weight & Mass Gain">
                          Clean Weight & Mass Gain
                        </option>
                        <option value="Bulk Gym / Trainer Order">
                          Bulk Gym / Trainer Order (Madurai)
                        </option>
                      </Select>
                    </FormField>
                    <FormField label="Questions / Routine" htmlFor="c-msg">
                      <Textarea
                        id="c-msg"
                        rows={3}
                        value={consultMsg}
                        onChange={(e) => setConsultMsg(e.target.value)}
                        placeholder="Workout timing, budget, or flavor preferences..."
                      />
                    </FormField>
                    {consultError && (
                      <p className="text-xs font-semibold text-[#D90429]">
                        {consultError}
                      </p>
                    )}
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={consultSubmitting}
                    >
                      {consultSubmitting
                        ? 'Submitting...'
                        : 'Get Free Stack Advice'}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </section>
        </MotionReveal>
      </main>

      {/* 13. Professional Footer */}
      <StorefrontFooter />
    </div>
  );
};
