import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { CartItem, CategoryId, FitnessGoal } from '@ofs/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CONFIGURED_FREE_SHIPPING_THRESHOLD = Number(
  process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD
);
const CONFIGURED_STANDARD_SHIPPING_FEE = Number(
  process.env.NEXT_PUBLIC_STANDARD_SHIPPING_FEE
);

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
  freeShippingThreshold:
    Number.isFinite(CONFIGURED_FREE_SHIPPING_THRESHOLD) &&
    CONFIGURED_FREE_SHIPPING_THRESHOLD >= 0
      ? CONFIGURED_FREE_SHIPPING_THRESHOLD
      : 1999,
  standardShippingFee:
    Number.isFinite(CONFIGURED_STANDARD_SHIPPING_FEE) &&
    CONFIGURED_STANDARD_SHIPPING_FEE >= 0
      ? CONFIGURED_STANDARD_SHIPPING_FEE
      : 79,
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

export const SAMPLE_COUPONS = [
  {
    code: 'OFS10',
    description: '10% off your order',
    minSubtotal: 0,
  },
  {
    code: 'FIRST100',
    description: 'Flat ₹100 off on orders ₹500+',
    minSubtotal: 500,
  },
  {
    code: 'GYMCOMBO',
    description: '15% off on orders ₹2,500+',
    minSubtotal: 2500,
  },
] as const;

export function evaluateCoupon(
  code: string | undefined,
  subtotal: number
): {
  valid: boolean;
  normalizedCode: string;
  discountAmount: number;
  message: string;
} {
  const normalized = (code || '').trim().toUpperCase();
  if (!normalized) {
    return { valid: false, normalizedCode: '', discountAmount: 0, message: '' };
  }
  if (normalized === 'OFS10') {
    const discountAmount = Math.round(subtotal * 0.1);
    return {
      valid: true,
      normalizedCode: 'OFS10',
      discountAmount,
      message: 'OFS10 applied: 10% instant discount.',
    };
  }
  if (normalized === 'FIRST100') {
    if (subtotal < 500) {
      return {
        valid: false,
        normalizedCode: '',
        discountAmount: 0,
        message: 'FIRST100 requires a minimum subtotal of ₹500.',
      };
    }
    return {
      valid: true,
      normalizedCode: 'FIRST100',
      discountAmount: Math.min(100, subtotal),
      message: 'FIRST100 applied: Flat ₹100 discount.',
    };
  }
  if (normalized === 'GYMCOMBO') {
    if (subtotal < 2500) {
      return {
        valid: false,
        normalizedCode: '',
        discountAmount: 0,
        message: 'GYMCOMBO requires a minimum subtotal of ₹2,500.',
      };
    }
    const discountAmount = Math.round(subtotal * 0.15);
    return {
      valid: true,
      normalizedCode: 'GYMCOMBO',
      discountAmount,
      message: 'GYMCOMBO applied: 15% stack savings.',
    };
  }
  return {
    valid: false,
    normalizedCode: '',
    discountAmount: 0,
    message: 'Invalid coupon. Try OFS10, FIRST100, or GYMCOMBO.',
  };
}

export function calculatePromoRate(code?: string): number {
  const normalized = (code || '').trim().toUpperCase();
  if (normalized === 'OFS10') return 0.1;
  if (normalized === 'GYMCOMBO') return 0.15;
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
  const coupon = evaluateCoupon(promoCode, subtotal);
  const discountAmount = coupon.valid ? coupon.discountAmount : 0;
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
    promoRate: subtotal > 0 ? discountAmount / subtotal : 0,
    discountAmount,
    shippingFee,
    total,
    totalItems,
    couponMessage: coupon.message,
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

export const DEMO_SHIPPING_RULES = {
  maduraiPrefix: '625',
  tamilNaduPrefixes: ['60', '61', '62', '63', '64'],
  freeThreshold: OFS_BRAND.freeShippingThreshold,
  standardFee: OFS_BRAND.standardShippingFee,
  maduraiEta: 'Same-Day / Next-Day Madurai Delivery (Demo Rule)',
  tamilNaduEta: '1–2 Business Days across Tamil Nadu (Demo Rule)',
  panIndiaEta: '3–5 Business Days Pan-India (Demo Rule)',
  storePickupEta: 'Ready in 30 mins at 231H Kamarajar Salai, Madurai (Demo Rule)',
} as const;

export interface PinCheckResult {
  valid: boolean;
  serviceable: boolean;
  zone: 'Madurai Local' | 'Tamil Nadu' | 'Pan-India' | 'Invalid';
  etaText: string;
  shippingFeeNote: string;
  pickupAvailable: boolean;
}

export function checkDemoPinDelivery(
  pinInput: string,
  itemPrice = 0
): PinCheckResult {
  const pin = pinInput.replace(/\D/g, '').slice(0, 6);
  if (pin.length !== 6 || pin.startsWith('0') || pin === '999999') {
    return {
      valid: false,
      serviceable: false,
      zone: 'Invalid',
      etaText: 'Enter a valid 6-digit Indian PIN code (e.g., 625009).',
      shippingFeeNote: '',
      pickupAvailable: false,
    };
  }

  const qualifiesFree = itemPrice >= DEMO_SHIPPING_RULES.freeThreshold;
  const feeText = qualifiesFree
    ? `FREE delivery (above ${formatINR(DEMO_SHIPPING_RULES.freeThreshold)})`
    : `${formatINR(DEMO_SHIPPING_RULES.standardFee)} standard shipping (FREE above ${formatINR(DEMO_SHIPPING_RULES.freeThreshold)})`;

  if (pin.startsWith(DEMO_SHIPPING_RULES.maduraiPrefix)) {
    return {
      valid: true,
      serviceable: true,
      zone: 'Madurai Local',
      etaText: DEMO_SHIPPING_RULES.maduraiEta,
      shippingFeeNote: `${feeText} · ${DEMO_SHIPPING_RULES.storePickupEta}`,
      pickupAvailable: true,
    };
  }

  if (
    DEMO_SHIPPING_RULES.tamilNaduPrefixes.some((prefix) =>
      pin.startsWith(prefix)
    )
  ) {
    return {
      valid: true,
      serviceable: true,
      zone: 'Tamil Nadu',
      etaText: DEMO_SHIPPING_RULES.tamilNaduEta,
      shippingFeeNote: feeText,
      pickupAvailable: false,
    };
  }

  return {
    valid: true,
    serviceable: true,
    zone: 'Pan-India',
    etaText: DEMO_SHIPPING_RULES.panIndiaEta,
    shippingFeeNote: feeText,
    pickupAvailable: false,
  };
}

export function formatOrderStatusLabel(status: string): string {
  return status.replace(/_/g, ' ').toUpperCase();
}

export function normalizeIndianMobile(input: string): string {
  const digits = (input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(input: string): boolean {
  const normalized = normalizeIndianMobile(input);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function isValidIndianPincode(input: string): boolean {
  const clean = (input || '').trim();
  return /^[1-9]\d{5}$/.test(clean) && clean !== '999999';
}

export function isValidEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((input || '').trim());
}

export const INDIAN_STATES = [
  'Tamil Nadu',
  'Kerala',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Delhi',
  'Gujarat',
  'Rajasthan',
  'Uttar Pradesh',
  'West Bengal',
  'Madhya Pradesh',
  'Punjab',
  'Haryana',
  'Bihar',
  'Odisha',
  'Assam',
  'Jharkhand',
  'Chhattisgarh',
  'Uttarakhand',
  'Himachal Pradesh',
  'Goa',
  'Puducherry',
  'Chandigarh',
  'Jammu and Kashmir',
] as const;
