export type CategoryId =
  | 'all'
  | 'whey-protein'
  | 'creatine'
  | 'mass-gainer'
  | 'pre-workout'
  | 'bcaa-eaa'
  | 'vitamins-minerals'
  | 'fish-oil'
  | 'gym-accessories'
  | 'combo-offers';

export type FitnessGoal =
  | 'Lean Muscle'
  | 'Strength & Power'
  | 'Explosive Energy'
  | 'Mass & Size'
  | 'Recovery & Hydration'
  | 'Daily Performance';

export interface ProductVariant {
  sku: string;
  size: string;
  flavor: string;
  price: number;
  mrp: number;
  purchaseCost?: number;
  stock: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  brandLine: string;
  brandName: string;
  category: Exclude<CategoryId, 'all'>;
  goal: FitnessGoal;
  badge?: {
    text: string;
    tone: 'gold' | 'red' | 'black';
  };
  mrp: number;
  price: number;
  purchaseCost?: number;
  stock: number;
  weight: string;
  flavour: string;
  shortDesc: string;
  description: string;
  usage: string;
  batchCode: string;
  image: string;
  images: string[];
  featured: boolean;
  published: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isComboOffer?: boolean;
  isDemoData: boolean;
  variants: ProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  sku: string;
  productId: string;
  name: string;
  image: string;
  size: string;
  flavor: string;
  price: number;
  mrp: number;
  quantity: number;
}

export type FulfillmentType = 'delivery' | 'pickup';
export type PaymentMethod = 'razorpay' | 'upi' | 'cod';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'ready_for_pickup'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: string;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  phone: string;
  email?: string;
  fulfillment: FulfillmentType;
  address?: string;
  city?: string;
  pincode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'pending' | 'pay_at_store';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  promoCode?: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  items: CartItem[];
}

export interface BatchRecord {
  code: string;
  productId: string;
  productName: string;
  mfgDate: string;
  expDate: string;
  labStatus: string;
  origin: string;
  verified: boolean;
}

export interface ConsultationRequest {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  goal: string;
  message: string;
  status: 'new' | 'contacted' | 'resolved';
}

export interface DemoDatabase {
  version: number;
  updatedAt: string;
  products: Product[];
  orders: Order[];
  batches: BatchRecord[];
  consultations: ConsultationRequest[];
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockSkus: number;
  totalConsultations: number;
  revenueByDay: { day: string; revenue: number; orders: number }[];
  categorySales: { category: string; revenue: number; units: number }[];
}
