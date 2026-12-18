import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { CartItem, CategoryId, FitnessGoal } from '@ofs/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const OFS_BRAND = {
  name: 'Olympia Fitness Solution',
  shortName: 'OFS',
  tagline: 'Fuel Your Muscle. Elevate Your Performance.',
  instagram: 'olympia_fitness_store',
  instagramUrl: 'https://instagram.com/olympia_fitness_store',
  address:
    '231H, Kamarajar Salai, Near Rajeswari Rice City, Madurai, India – 625009',
  city: 'Madurai',
  pincode: '625009',
  phone: process.env.NEXT_PUBLIC_STORE_PHONE || '',
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '',
  whatsappMessage:
    process.env.NEXT_PUBLIC_WHATSAPP_DEFAULT_MESSAGE ||
    'Hi Olympia Fitness Solution (OFS) Madurai, I would like supplement guidance.',
  email: 'support@olympiafitness.in',
  hours: 'Mon – Sun: 9:30 AM – 9:30 PM',
  freeShippingThreshold: 2499,
  standardShippingFee: 149,
} as const;

export function getWhatsAppHref(customMessage?: string): string | null {
  const digits = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(
    /\D/g,
    ''
  );
  if (!digits) return null;
  const text = encodeURIComponent(customMessage || OFS_BRAND.whatsappMessage);
  return `https://wa.me/${digits}?text=${text}`;
}

export const CATEGORIES: {
  id: CategoryId;
  slug: string;
  label: string;
  shortDesc: string;
  image: string;
}[] = [
  {
    id: 'all',
    slug: 'all',
    label: 'All Products',
    shortDesc: 'Complete OFS lineup',
    image: '/images/whey-isolate.jpg',
  },
  {
    id: 'whey-protein',
    slug: 'whey-protein',
    label: 'Whey Protein',
    shortDesc: 'Whey isolate & concentrate demo lineup',
    image: '/images/whey-isolate.jpg',
  },
  {
    id: 'creatine',
    slug: 'creatine',
    label: 'Creatine',
    shortDesc: 'Micronized creatine monohydrate demo SKUs',
    image: '/images/creatine-mono.jpg',
  },
  {
    id: 'mass-gainer',
    slug: 'mass-gainer',
    label: 'Mass Gainers',
    shortDesc: 'High-calorie protein & carb demo blends',
    image: '/images/mass-gainer.jpg',
  },
  {
    id: 'pre-workout',
    slug: 'pre-workout',
    label: 'Pre-Workout',
    shortDesc: 'Pre-training energy & focus demo formulas',
    image: '/images/pre-workout.jpg',
  },
  {
    id: 'bcaa-eaa',
    slug: 'bcaa-eaa',
    label: 'BCAA and EAA',
    shortDesc: 'Intra-workout amino & hydration demo blends',
    image: '/images/bcaa-recovery.jpg',
  },
  {
    id: 'vitamins-minerals',
    slug: 'vitamins-minerals',
    label: 'Vitamins and Minerals',
    shortDesc: 'Daily micronutrient & mineral demo packs',
    image: '/images/multivitamin-omega.jpg',
  },
  {
    id: 'fish-oil',
    slug: 'fish-oil',
    label: 'Fish Oil',
    shortDesc: 'Omega-3 softgel demonstration products',
    image: '/images/multivitamin-omega.jpg',
  },
  {
    id: 'gym-accessories',
    slug: 'gym-accessories',
    label: 'Gym Accessories',
    shortDesc: 'Shakers, lifting wraps & training gear',
    image: '/images/gym-accessories.jpg',
  },
  {
    id: 'combo-offers',
    slug: 'combo-offers',
    label: 'Combo Offers',
    shortDesc: 'Curated stacks with maximum bundle savings',
    image: '/images/whey-isolate.jpg',
  },
];

export function slugifyBrand(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const FITNESS_GOALS: {
  goal: FitnessGoal;
  subtitle: string;
  protocol: string;
}[] = [
  {
    goal: 'Lean Muscle',
    subtitle: 'Post-training whey protein & daily amino support',
    protocol: 'Whey Protein + Creatine',
  },
  {
    goal: 'Strength & Power',
    subtitle: 'Resistance training strength & power stack',
    protocol: 'Creatine + Pre-Workout',
  },
  {
    goal: 'Explosive Energy',
    subtitle: 'Pre-session focus and gym-floor readiness',
    protocol: 'Pre-Workout Formulas',
  },
  {
    goal: 'Mass & Size',
    subtitle: 'Calorie-dense shakes for bulk nutrition',
    protocol: 'Mass Gainer Blends',
  },
  {
    goal: 'Recovery & Hydration',
    subtitle: 'Intra-workout amino acids and electrolyte mixes',
    protocol: 'BCAA / EAA + Electrolytes',
  },
  {
    goal: 'Daily Performance',
    subtitle: 'Everyday foundational micronutrients & omega oils',
    protocol: 'Multivitamins + Fish Oil',
  },
];

export const PARTNER_BRANDS: {
  id: string;
  name: string;
  origin: string;
  specialty: string;
}[] = [
  {
    id: 'Optimum Nutrition',
    name: 'Optimum Nutrition',
    origin: 'Illustrative Demo Brand',
    specialty: 'Whey Protein & Creatine',
  },
  {
    id: 'MuscleBlaze',
    name: 'MuscleBlaze',
    origin: 'Illustrative Demo Brand',
    specialty: 'Isolate, Mass Gainer & Pre-Workout',
  },
  {
    id: 'MyProtein',
    name: 'MyProtein',
    origin: 'Illustrative Demo Brand',
    specialty: 'Impact Whey, BCAAs & Combos',
  },
  {
    id: 'Dymatize',
    name: 'Dymatize',
    origin: 'Illustrative Demo Brand',
    specialty: 'Hydrolyzed Whey & Recovery',
  },
  {
    id: 'GNC',
    name: 'GNC',
    origin: 'Illustrative Demo Brand',
    specialty: 'Multivitamins & Triple Fish Oil',
  },
  {
    id: 'Fast&Up',
    name: 'Fast&Up',
    origin: 'Illustrative Demo Brand',
    specialty: 'Hydration, Electrolytes & EAA',
  },
  {
    id: "Venky's Nutrition",
    name: "Venky's Nutrition",
    origin: 'Illustrative Demo Brand',
    specialty: 'Whey, Mass Gainer & Combos',
  },
];

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function calculatePromoRate(code?: string): number {
  const normalized = (code || '').trim().toUpperCase();
  if (normalized === 'OFS10') return 0.1;
  if (normalized === 'MADURAI5') return 0.05;
  return 0;
}

export function calculateCartTotals(
  items: CartItem[],
  promoCode?: string,
  fulfillment: 'delivery' | 'pickup' = 'delivery'
) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const promoRate = calculatePromoRate(promoCode);
  const discountAmount = Math.round(subtotal * promoRate);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    subtotal === 0 ||
    fulfillment === 'pickup' ||
    discountedSubtotal >= OFS_BRAND.freeShippingThreshold
      ? 0
      : OFS_BRAND.standardShippingFee;
  const total = discountedSubtotal + shippingFee;
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    subtotal,
    promoRate,
    discountAmount,
    shippingFee,
    total,
    totalItems,
  };
}

export function getCloudinaryImageUrl(
  publicIdOrUrl: string,
  width = 800
): string {
  if (!publicIdOrUrl) return '/images/whey-isolate.jpg';
  if (
    publicIdOrUrl.startsWith('/') ||
    publicIdOrUrl.startsWith('http://') ||
    publicIdOrUrl.startsWith('https://')
  ) {
    return publicIdOrUrl;
  }
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return publicIdOrUrl;
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,w_${width}/${publicIdOrUrl}`;
}

export function formatOrderStatusLabel(status: string): string {
  return status.replace(/_/g, ' ').toUpperCase();
}
