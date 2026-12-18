import fs from 'node:fs';
import path from 'node:path';
import type {
  BatchRecord,
  CartItem,
  ConsultationRequest,
  CustomerProfile,
  DashboardMetrics,
  DemoDatabase,
  Order,
  OrderStatus,
  Product,
} from '@ofs/types';
import { getAdminFirestore, isFirebaseAdminConfigured } from '@ofs/firebase/server';
import {
  SEED_BATCHES,
  SEED_CONSULTATIONS,
  SEED_CUSTOMERS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  createSeedDatabase,
} from './seed';

function findMonorepoRoot(startDir: string): string {
  let current = path.resolve(startDir);
  for (let i = 0; i < 6; i += 1) {
    const pkgPath = path.join(current, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
          workspaces?: unknown;
        };
        if (Array.isArray(pkg.workspaces)) {
          return current;
        }
      } catch {
        // continue walking
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.resolve(startDir);
}

function assertLocalFilesystemAllowed(): void {
  if (process.env.VERCEL) {
    throw new Error(
      'Local filesystem storage is disabled on Vercel. Configure shared Firebase Admin SDK credentials (FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY) for both apps.'
    );
  }
}

export function resolveDemoDbPath(): string {
  if (process.env.OFS_DEMO_DB_PATH && process.env.OFS_DEMO_DB_PATH.trim()) {
    return path.resolve(process.env.OFS_DEMO_DB_PATH.trim());
  }
  const root = findMonorepoRoot(process.cwd());
  return path.join(root, '.ofs-data', 'db.json');
}

function readLocalDb(): DemoDatabase {
  assertLocalFilesystemAllowed();
  const dbPath = resolveDemoDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(dbPath)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(raw) as DemoDatabase;
    // Upgrade v1/v2 seed transparently if older schema exists
    if (!parsed.version || parsed.version < 2) {
      const upgraded = createSeedDatabase();
      fs.writeFileSync(dbPath, JSON.stringify(upgraded, null, 2), 'utf8');
      return upgraded;
    }
    if (!Array.isArray(parsed.customers)) {
      parsed.customers = structuredClone(SEED_CUSTOMERS);
      parsed.version = 3;
      fs.writeFileSync(dbPath, JSON.stringify(parsed, null, 2), 'utf8');
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeLocalDb(db: DemoDatabase): void {
  assertLocalFilesystemAllowed();
  const dbPath = resolveDemoDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  db.updatedAt = new Date().toISOString();
  const tempPath = `${dbPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, dbPath);
}

export function getPersistenceMode(): 'firestore' | 'local-demo-db' {
  return isFirebaseAdminConfigured() ? 'firestore' : 'local-demo-db';
}

export function normalizeProductRecord(product: Product): Product {
  const safeImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images.filter(Boolean)
      : product.image
        ? [product.image]
        : ['/images/whey-isolate.jpg'];
  const primaryImage = product.image || safeImages[0] || '/images/whey-isolate.jpg';
  const rawVariants = Array.isArray(product.variants) ? product.variants : [];
  const safeVariants =
    rawVariants.length > 0
      ? rawVariants.map((v) => ({
          ...v,
          sku: v.sku || product.sku || product.id.toUpperCase(),
          size: v.size || product.weight || 'Standard',
          flavor: v.flavor || product.flavour || 'Original',
          price: Number(v.price ?? product.price) || 0,
          mrp: Number(v.mrp ?? product.mrp ?? v.price ?? product.price) || 0,
          stock: Math.max(0, Number(v.stock) || 0),
          inStock: Boolean(v.inStock && (Number(v.stock) || 0) > 0),
        }))
      : [
          {
            sku: product.sku || product.id.toUpperCase(),
            size: product.weight || 'Standard',
            flavor: product.flavour || 'Original',
            price: Number(product.price) || 0,
            mrp: Number(product.mrp ?? product.price) || 0,
            purchaseCost: product.purchaseCost,
            stock: Math.max(0, Number(product.stock) || 0),
            inStock: Math.max(0, Number(product.stock) || 0) > 0,
          },
        ];

  return {
    ...product,
    image: primaryImage,
    images: safeImages,
    variants: safeVariants,
    createdAt: product.createdAt || new Date(0).toISOString(),
    updatedAt: product.updatedAt || product.createdAt || new Date(0).toISOString(),
  };
}

export function stripPrivateProductFields(product: Product): Product {
  const normalized = normalizeProductRecord(product);
  const { purchaseCost: _ignoredCost, variants, ...rest } = normalized;
  return {
    ...rest,
    variants: variants.map(({ purchaseCost: _ignoredVariantCost, ...v }) => v),
  };
}

/**
 * Full product list for Admin Portal (includes unpublished drafts & private purchaseCost).
 */
export async function listProducts(): Promise<Product[]> {
  const firestore = getAdminFirestore();
  if (firestore) {
    const snap = await firestore.collection('products').get();
    if (snap.empty) {
      const seed = createSeedDatabase();
      const batch = firestore.batch();
      for (const product of seed.products) {
        batch.set(firestore.collection('products').doc(product.id), product);
      }
      await batch.commit();
      return seed.products.map(normalizeProductRecord);
    }
    return snap.docs.map((d) => normalizeProductRecord(d.data() as Product));
  }
  return readLocalDb().products.map(normalizeProductRecord);
}

/**
 * Public Storefront product list (only published === true, private purchaseCost stripped).
 */
export async function listPublicProducts(): Promise<Product[]> {
  const all = await listProducts();
  return all
    .filter((p) => p.published !== false)
    .map(stripPrivateProductFields);
}

export async function upsertProduct(product: Product): Promise<Product> {
  const now = new Date().toISOString();
  const primaryVariant = product.variants[0];
  const normalizedVariants =
    product.variants.length > 0
      ? product.variants.map((v) => ({
          ...v,
          inStock: v.stock > 0,
        }))
      : [
          {
            sku: product.sku,
            size: product.weight,
            flavor: product.flavour,
            price: product.price,
            mrp: product.mrp,
            purchaseCost: product.purchaseCost,
            stock: product.stock,
            inStock: product.stock > 0,
          },
        ];

  const totalStock = normalizedVariants.reduce((sum, v) => sum + v.stock, 0);

  const nextProduct: Product = {
    ...product,
    sku: product.sku || primaryVariant?.sku || product.id.toUpperCase(),
    mrp: Number(product.mrp) || primaryVariant?.mrp || product.price,
    price: Number(product.price) || primaryVariant?.price || 0,
    stock: totalStock,
    weight: product.weight || primaryVariant?.size || 'Standard',
    flavour: product.flavour || primaryVariant?.flavor || 'Unflavoured',
    images:
      product.images && product.images.length > 0
        ? product.images
        : [product.image],
    createdAt: product.createdAt || now,
    updatedAt: now,
    variants: normalizedVariants,
  };

  const firestore = getAdminFirestore();
  if (firestore) {
    await firestore.collection('products').doc(nextProduct.id).set(nextProduct);
    return nextProduct;
  }

  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.id === nextProduct.id);
  if (idx >= 0) {
    db.products[idx] = nextProduct;
  } else {
    db.products.unshift(nextProduct);
  }
  writeLocalDb(db);
  return nextProduct;
}

export async function deleteProduct(productId: string): Promise<boolean> {
  const firestore = getAdminFirestore();
  if (firestore) {
    await firestore.collection('products').doc(productId).delete();
    return true;
  }

  const db = readLocalDb();
  const before = db.products.length;
  db.products = db.products.filter((p) => p.id !== productId);
  if (db.products.length !== before) {
    writeLocalDb(db);
    return true;
  }
  return false;
}

export async function listOrders(): Promise<Order[]> {
  const firestore = getAdminFirestore();
  if (firestore) {
    const snap = await firestore
      .collection('orders')
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => d.data() as Order);
  }
  return [...readLocalDb().orders].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientStockError';
  }
}

export class InvalidOrderItemError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidOrderItemError';
  }
}

export async function resolveTrustedOrderItems(
  rawItems: Pick<CartItem, 'productId' | 'sku' | 'quantity'>[]
): Promise<CartItem[]> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new InvalidOrderItemError('At least one product item is required.');
  }

  const products = await listProducts();
  const bySku = new Map<string, CartItem>();

  for (const raw of rawItems) {
    if (!raw || !raw.productId || !raw.sku) {
      throw new InvalidOrderItemError('Invalid item identifier in order.');
    }
    const qty = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(qty) || qty < 1) {
      throw new InvalidOrderItemError('Item quantity must be at least 1.');
    }

    const product = products.find(
      (p) => p.id === raw.productId && p.published !== false
    );
    if (!product) {
      throw new InvalidOrderItemError(
        `Product "${raw.productId}" is unavailable.`
      );
    }

    const variant = product.variants.find((v) => v.sku === raw.sku);
    if (!variant) {
      throw new InvalidOrderItemError(
        `Selected variant "${raw.sku}" for "${product.name}" was not found.`
      );
    }

    const prev = bySku.get(variant.sku);
    bySku.set(variant.sku, {
      sku: variant.sku,
      productId: product.id,
      name: product.name,
      image: product.image || product.images[0] || '/images/whey-isolate.jpg',
      size: variant.size,
      flavor: variant.flavor,
      price: variant.price,
      mrp: variant.mrp,
      quantity: (prev ? prev.quantity : 0) + qty,
    });
  }

  return Array.from(bySku.values());
}

const inFlightOrderCreations = new Map<
  string,
  Promise<{ order: Order; duplicate: boolean }>
>();

async function findExistingIdempotentOrder(
  idempotencyKey: string,
  customerId?: string
): Promise<Order | null> {
  const firestore = getAdminFirestore();
  if (firestore) {
    const snap = await firestore
      .collection('orders')
      .where('idempotencyKey', '==', idempotencyKey)
      .limit(5)
      .get();
    if (snap.empty) return null;
    const matched = snap.docs
      .map((d) => d.data() as Order)
      .find((o) => !customerId || o.customerId === customerId);
    return matched ?? null;
  }

  const db = readLocalDb();
  return (
    db.orders.find(
      (o) =>
        o.idempotencyKey === idempotencyKey &&
        (!customerId || o.customerId === customerId)
    ) ?? null
  );
}

export async function createIdempotentOrder(
  input: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<{ order: Order; duplicate: boolean }> {
  const cleanKey = input.idempotencyKey?.trim();
  const lockKey = cleanKey
    ? `${input.customerId || 'guest'}:${cleanKey}`
    : '';

  if (lockKey) {
    const inFlight = inFlightOrderCreations.get(lockKey);
    if (inFlight) {
      const result = await inFlight;
      return { order: result.order, duplicate: true };
    }
  }

  const task = (async (): Promise<{ order: Order; duplicate: boolean }> => {
    if (cleanKey) {
      const existing = await findExistingIdempotentOrder(
        cleanKey,
        input.customerId
      );
      if (existing) {
        return { order: existing, duplicate: true };
      }
    }

    const now = new Date().toISOString();
    const order: Order = {
      ...input,
      ...(cleanKey ? { idempotencyKey: cleanKey } : {}),
      id: `OFS-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: now,
      updatedAt: now,
      status: input.paymentStatus === 'paid' ? 'confirmed' : 'pending',
    };

    const firestore = getAdminFirestore();
    if (firestore) {
      const batch = firestore.batch();
      const productDocUpdates: { prod: Product; newStock: number }[] = [];
      for (const item of order.items) {
        const prodRef = firestore.collection('products').doc(item.productId);
        const prodSnap = await prodRef.get();
        if (!prodSnap.exists) {
          throw new InsufficientStockError(
            `Product "${item.name}" is no longer available.`
          );
        }
        const prod = normalizeProductRecord(prodSnap.data() as Product);
        const variant = prod.variants.find((v) => v.sku === item.sku);
        if (!variant || !variant.inStock || variant.stock < item.quantity) {
          const avail = variant?.inStock ? variant.stock : 0;
          throw new InsufficientStockError(
            `Only ${avail} unit(s) available for ${item.name} (${item.size} - ${item.flavor}).`
          );
        }
        const updatedVariants = prod.variants.map((v) => {
          if (v.sku !== item.sku) return v;
          const remaining = Math.max(0, v.stock - item.quantity);
          return { ...v, stock: remaining, inStock: remaining > 0 };
        });
        const totalStock = updatedVariants.reduce((s, v) => s + v.stock, 0);
        productDocUpdates.push({
          prod: {
            ...prod,
            variants: updatedVariants,
            stock: totalStock,
            updatedAt: now,
          },
          newStock: totalStock,
        });
      }
      batch.set(firestore.collection('orders').doc(order.id), order);
      for (const entry of productDocUpdates) {
        batch.set(
          firestore.collection('products').doc(entry.prod.id),
          entry.prod
        );
      }
      if (order.customerId) {
        const custRef = firestore.collection('customers').doc(order.customerId);
        const custSnap = await custRef.get();
        if (custSnap.exists) {
          batch.set(custRef, { cart: [], updatedAt: now }, { merge: true });
        }
      }
      await batch.commit();
      return { order, duplicate: false };
    }

    const db = readLocalDb();
    for (const item of order.items) {
      const rawProd = db.products.find((p) => p.id === item.productId);
      if (!rawProd || rawProd.published === false) {
        throw new InsufficientStockError(
          `Product "${item.name}" is no longer available.`
        );
      }
      const prod = normalizeProductRecord(rawProd);
      const variant = prod.variants.find((v) => v.sku === item.sku);
      if (!variant || !variant.inStock || variant.stock < item.quantity) {
        const avail = variant?.inStock ? variant.stock : 0;
        throw new InsufficientStockError(
          `Only ${avail} unit(s) available for ${item.name} (${item.size} - ${item.flavor}).`
        );
      }
    }

    db.orders.unshift(order);

    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (!prod) continue;
      const variant = prod.variants.find((v) => v.sku === item.sku);
      if (variant) {
        variant.stock = Math.max(0, variant.stock - item.quantity);
        variant.inStock = variant.stock > 0;
      }
      prod.stock = prod.variants.reduce((sum, v) => sum + v.stock, 0);
      prod.updatedAt = now;
    }

    if (order.customerId && db.customers) {
      const cust = db.customers.find((c) => c.uid === order.customerId);
      if (cust) {
        cust.cart = [];
        cust.updatedAt = now;
      }
    }

    writeLocalDb(db);
    return { order, duplicate: false };
  })();

  if (lockKey) {
    inFlightOrderCreations.set(lockKey, task);
  }

  try {
    return await task;
  } finally {
    if (lockKey) {
      inFlightOrderCreations.delete(lockKey);
    }
  }
}

export async function createOrder(
  input: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<Order> {
  const { order } = await createIdempotentOrder(input);
  return order;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<Order | null> {
  const now = new Date().toISOString();
  const firestore = getAdminFirestore();
  if (firestore) {
    const ref = firestore.collection('orders').doc(orderId);
    const snap = await ref.get();
    if (!snap.exists) return null;
    const updated = { ...(snap.data() as Order), status, updatedAt: now };
    await ref.set(updated);
    return updated;
  }

  const db = readLocalDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return null;
  order.status = status;
  order.updatedAt = now;
  writeLocalDb(db);
  return order;
}

export async function listBatches(): Promise<BatchRecord[]> {
  const firestore = getAdminFirestore();
  if (firestore) {
    const snap = await firestore.collection('batches').get();
    if (snap.empty) {
      const batch = firestore.batch();
      for (const rec of SEED_BATCHES) {
        batch.set(firestore.collection('batches').doc(rec.code), rec);
      }
      await batch.commit();
      return SEED_BATCHES;
    }
    return snap.docs.map((d) => d.data() as BatchRecord);
  }
  return readLocalDb().batches;
}

export async function verifyBatchCode(code: string): Promise<BatchRecord | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const batches = await listBatches();
  return batches.find((b) => b.code.toUpperCase() === normalized) ?? null;
}

export async function addBatchRecord(record: BatchRecord): Promise<BatchRecord> {
  const normalized: BatchRecord = {
    ...record,
    code: record.code.trim().toUpperCase(),
  };

  const firestore = getAdminFirestore();
  if (firestore) {
    await firestore.collection('batches').doc(normalized.code).set(normalized);
    return normalized;
  }

  const db = readLocalDb();
  const idx = db.batches.findIndex(
    (b) => b.code.toUpperCase() === normalized.code
  );
  if (idx >= 0) {
    db.batches[idx] = normalized;
  } else {
    db.batches.unshift(normalized);
  }
  writeLocalDb(db);
  return normalized;
}

export async function listConsultations(): Promise<ConsultationRequest[]> {
  const firestore = getAdminFirestore();
  if (firestore) {
    const snap = await firestore
      .collection('consultations')
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => d.data() as ConsultationRequest);
  }
  return [...readLocalDb().consultations].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function createConsultation(
  input: Omit<ConsultationRequest, 'id' | 'createdAt' | 'status'>
): Promise<ConsultationRequest> {
  const entry: ConsultationRequest = {
    ...input,
    id: `CON-${Math.floor(100 + Math.random() * 900)}`,
    createdAt: new Date().toISOString(),
    status: 'new',
  };

  const firestore = getAdminFirestore();
  if (firestore) {
    await firestore.collection('consultations').doc(entry.id).set(entry);
    return entry;
  }

  const db = readLocalDb();
  db.consultations.unshift(entry);
  writeLocalDb(db);
  return entry;
}

export async function updateConsultationStatus(
  id: string,
  status: ConsultationRequest['status']
): Promise<ConsultationRequest | null> {
  const firestore = getAdminFirestore();
  if (firestore) {
    const ref = firestore.collection('consultations').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;
    const updated = { ...(snap.data() as ConsultationRequest), status };
    await ref.set(updated);
    return updated;
  }

  const db = readLocalDb();
  const item = db.consultations.find((c) => c.id === id);
  if (!item) return null;
  item.status = status;
  writeLocalDb(db);
  return item;
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const [products, orders, consultations] = await Promise.all([
    listProducts(),
    listOrders(),
    listConsultations(),
  ]);

  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = orders.filter(
    (o) =>
      o.status === 'pending' ||
      o.status === 'confirmed' ||
      o.status === 'packed'
  ).length;

  const lowStockSkus = products.reduce(
    (count, p) => count + p.variants.filter((v) => v.stock <= 5).length,
    0
  );

  const dayMap = new Map<string, { revenue: number; orders: number }>();
  for (const order of activeOrders) {
    const day = order.createdAt.slice(5, 10);
    const prev = dayMap.get(day) ?? { revenue: 0, orders: 0 };
    dayMap.set(day, {
      revenue: prev.revenue + order.total,
      orders: prev.orders + 1,
    });
  }
  const revenueByDay = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, val]) => ({ day, ...val }));

  const productCategoryMap = new Map<string, string>(
    products.map((p) => [p.id, p.category])
  );
  const catMap = new Map<string, { revenue: number; units: number }>();
  for (const order of activeOrders) {
    for (const item of order.items) {
      const cat = productCategoryMap.get(item.productId) ?? 'other';
      const prev = catMap.get(cat) ?? { revenue: 0, units: 0 };
      catMap.set(cat, {
        revenue: prev.revenue + item.price * item.quantity,
        units: prev.units + item.quantity,
      });
    }
  }
  const categorySales = Array.from(catMap.entries()).map(([category, val]) => ({
    category: category.replace('-', ' ').toUpperCase(),
    ...val,
  }));

  return {
    totalRevenue,
    totalOrders: orders.length,
    pendingOrders,
    lowStockSkus,
    totalConsultations: consultations.length,
    revenueByDay,
    categorySales,
  };
}

function stripDemoPassword(profile: CustomerProfile): CustomerProfile {
  const { demoPassword: _ignored, ...safe } = profile;
  return safe;
}

export async function getOrCreateCustomerProfile(input: {
  uid: string;
  email: string;
  name?: string;
  phone?: string;
}): Promise<CustomerProfile> {
  const cleanEmail = input.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const firestore = getAdminFirestore();

  if (firestore) {
    const ref = firestore.collection('customers').doc(input.uid);
    const snap = await ref.get();
    if (snap.exists) {
      return stripDemoPassword(snap.data() as CustomerProfile);
    }
    const created: CustomerProfile = {
      uid: input.uid,
      name: input.name?.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      phone: input.phone?.trim() || '',
      addresses: [],
      createdAt: now,
      updatedAt: now,
    };
    await ref.set(created);
    return stripDemoPassword(created);
  }

  const db = readLocalDb();
  const customers = db.customers ?? [];
  const existing = customers.find(
    (c) => c.uid === input.uid || c.email.toLowerCase() === cleanEmail
  );
  if (existing) return stripDemoPassword(existing);

  const created: CustomerProfile = {
    uid: input.uid,
    name: input.name?.trim() || cleanEmail.split('@')[0],
    email: cleanEmail,
    phone: input.phone?.trim() || '',
    addresses: [],
    createdAt: now,
    updatedAt: now,
  };
  db.customers = [...customers, created];
  writeLocalDb(db);
  return stripDemoPassword(created);
}

export async function updateCustomerProfile(
  uid: string,
  patch: Partial<Pick<CustomerProfile, 'name' | 'phone' | 'addresses'>>
): Promise<CustomerProfile | null> {
  const now = new Date().toISOString();
  const firestore = getAdminFirestore();

  if (firestore) {
    const ref = firestore.collection('customers').doc(uid);
    const snap = await ref.get();
    if (!snap.exists) return null;
    const prev = snap.data() as CustomerProfile;
    const next: CustomerProfile = {
      ...prev,
      ...patch,
      updatedAt: now,
    };
    await ref.set(next);
    return stripDemoPassword(next);
  }

  const db = readLocalDb();
  const customers = db.customers ?? [];
  const idx = customers.findIndex((c) => c.uid === uid);
  if (idx < 0) return null;
  const next: CustomerProfile = {
    ...customers[idx],
    ...patch,
    updatedAt: now,
  };
  customers[idx] = next;
  db.customers = customers;
  writeLocalDb(db);
  return stripDemoPassword(next);
}

export async function authenticateDemoCustomer(
  email: string,
  password: string
): Promise<CustomerProfile | null> {
  const cleanEmail = email.trim().toLowerCase();
  const firestore = getAdminFirestore();
  if (firestore) {
    const snap = await firestore
      .collection('customers')
      .where('email', '==', cleanEmail)
      .limit(1)
      .get();
    if (!snap.empty) {
      const found = snap.docs[0].data() as CustomerProfile;
      if (found.demoPassword && found.demoPassword === password) {
        return stripDemoPassword(found);
      }
      return null;
    }
    const seedCust = SEED_CUSTOMERS.find(
      (c) => c.email.toLowerCase() === cleanEmail
    );
    if (seedCust && seedCust.demoPassword === password) {
      await firestore.collection('customers').doc(seedCust.uid).set(seedCust);
      return stripDemoPassword(seedCust);
    }
    return null;
  }

  const db = readLocalDb();
  const customers = db.customers ?? [];
  const found = customers.find((c) => c.email.toLowerCase() === cleanEmail);
  if (!found || !found.demoPassword || found.demoPassword !== password) {
    return null;
  }
  return stripDemoPassword(found);
}

export async function registerDemoCustomer(input: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<{ ok: true; customer: CustomerProfile } | { ok: false; error: string }> {
  const cleanEmail = input.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const firestore = getAdminFirestore();

  if (firestore) {
    const existingSnap = await firestore
      .collection('customers')
      .where('email', '==', cleanEmail)
      .limit(1)
      .get();
    if (!existingSnap.empty) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const created: CustomerProfile = {
      uid: `demo-cust-${Date.now().toString(36)}`,
      name: input.name.trim(),
      email: cleanEmail,
      phone: input.phone?.trim() || '',
      demoPassword: input.password,
      addresses: [],
      createdAt: now,
      updatedAt: now,
    };
    await firestore.collection('customers').doc(created.uid).set(created);
    return { ok: true, customer: stripDemoPassword(created) };
  }

  const db = readLocalDb();
  const customers = db.customers ?? [];
  if (customers.some((c) => c.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }
  const created: CustomerProfile = {
    uid: `demo-cust-${Date.now().toString(36)}`,
    name: input.name.trim(),
    email: cleanEmail,
    phone: input.phone?.trim() || '',
    demoPassword: input.password,
    addresses: [],
    createdAt: now,
    updatedAt: now,
  };
  db.customers = [...customers, created];
  writeLocalDb(db);
  return { ok: true, customer: stripDemoPassword(created) };
}

export async function resetDemoCustomerPassword(
  email: string,
  newPassword: string
): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase();
  const firestore = getAdminFirestore();
  if (firestore) {
    const snap = await firestore
      .collection('customers')
      .where('email', '==', cleanEmail)
      .limit(1)
      .get();
    if (snap.empty) return false;
    await snap.docs[0].ref.set(
      { demoPassword: newPassword, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return true;
  }

  const db = readLocalDb();
  const customers = db.customers ?? [];
  const idx = customers.findIndex((c) => c.email.toLowerCase() === cleanEmail);
  if (idx < 0) return false;
  customers[idx] = {
    ...customers[idx],
    demoPassword: newPassword,
    updatedAt: new Date().toISOString(),
  };
  db.customers = customers;
  writeLocalDb(db);
  return true;
}

export async function listCustomerOrders(
  uid: string,
  email: string
): Promise<Order[]> {
  const cleanEmail = email.trim().toLowerCase();
  const all = await listOrders();
  return all.filter(
    (o) =>
      o.customerId === uid ||
      (o.email && o.email.trim().toLowerCase() === cleanEmail)
  );
}

function validateAndClampCartItems(
  rawItems: CartItem[],
  products: Product[]
): { items: CartItem[]; warnings: string[] } {
  const warnings: string[] = [];
  const mergedMap = new Map<string, CartItem>();

  for (const item of rawItems) {
    if (!item || !item.productId || !item.sku) continue;
    const qtyRequested = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const prod = products.find((p) => p.id === item.productId && p.published !== false);
    if (!prod) {
      warnings.push(`${item.name || 'A product'} is no longer available and was removed.`);
      continue;
    }
    const variant =
      prod.variants.find((v) => v.sku === item.sku) ||
      prod.variants.find((v) => v.inStock && v.stock > 0);
    if (!variant || !variant.inStock || variant.stock <= 0) {
      warnings.push(`${prod.name} (${item.size || prod.weight}) is currently out of stock and was removed.`);
      continue;
    }

    const existing = mergedMap.get(variant.sku);
    const combinedQty = (existing ? existing.quantity : 0) + qtyRequested;
    const clampedQty = Math.min(combinedQty, variant.stock);
    if (combinedQty > variant.stock) {
      warnings.push(
        `Adjusted ${prod.name} (${variant.size} - ${variant.flavor}) quantity to ${variant.stock} due to available stock.`
      );
    }

    mergedMap.set(variant.sku, {
      sku: variant.sku,
      productId: prod.id,
      name: prod.name,
      image: prod.image || prod.images[0] || item.image || '',
      size: variant.size,
      flavor: variant.flavor,
      price: variant.price,
      mrp: variant.mrp,
      quantity: clampedQty,
    });
  }

  return { items: Array.from(mergedMap.values()), warnings };
}

async function listCatalogProductsForCart(): Promise<Product[]> {
  return listProducts();
}

export async function validateAndClampCart(
  rawItems: CartItem[]
): Promise<{ items: CartItem[]; warnings: string[] }> {
  const products = await listCatalogProductsForCart();
  return validateAndClampCartItems(rawItems, products);
}

export async function getGuestCart(guestId: string): Promise<{ items: CartItem[]; warnings: string[] }> {
  if (!guestId) return { items: [], warnings: [] };
  const firestore = getAdminFirestore();
  const products = await listCatalogProductsForCart();

  if (firestore) {
    const snap = await firestore.collection('guestCarts').doc(guestId).get();
    const raw = snap.exists ? ((snap.data() as { items?: CartItem[] }).items ?? []) : [];
    return validateAndClampCartItems(raw, products);
  }

  const db = readLocalDb();
  const raw = db.guestCarts?.[guestId] ?? [];
  return validateAndClampCartItems(raw, products);
}

export async function saveGuestCart(
  guestId: string,
  rawItems: CartItem[]
): Promise<{ items: CartItem[]; warnings: string[] }> {
  const products = await listCatalogProductsForCart();
  const validated = validateAndClampCartItems(rawItems, products);
  const firestore = getAdminFirestore();

  if (firestore) {
    await firestore
      .collection('guestCarts')
      .doc(guestId)
      .set({ items: validated.items, updatedAt: new Date().toISOString() });
    return validated;
  }

  const db = readLocalDb();
  db.guestCarts = db.guestCarts ?? {};
  if (validated.items.length === 0) {
    delete db.guestCarts[guestId];
  } else {
    db.guestCarts[guestId] = validated.items;
  }
  writeLocalDb(db);
  return validated;
}

export async function getCustomerCartState(
  uid: string
): Promise<{ cart: CartItem[]; wishlist: string[]; warnings: string[] }> {
  const products = await listCatalogProductsForCart();
  const firestore = getAdminFirestore();

  if (firestore) {
    const snap = await firestore.collection('customers').doc(uid).get();
    const data = snap.exists ? (snap.data() as CustomerProfile) : null;
    const validated = validateAndClampCartItems(data?.cart ?? [], products);
    const wishlist = Array.isArray(data?.wishlist)
      ? data.wishlist.filter((id) => products.some((p) => p.id === id && p.published !== false))
      : [];
    return { cart: validated.items, wishlist, warnings: validated.warnings };
  }

  const db = readLocalDb();
  const customer = (db.customers ?? []).find((c) => c.uid === uid);
  const validated = validateAndClampCartItems(customer?.cart ?? [], products);
  const wishlist = Array.isArray(customer?.wishlist)
    ? customer.wishlist.filter((id) => products.some((p) => p.id === id && p.published !== false))
    : [];
  return { cart: validated.items, wishlist, warnings: validated.warnings };
}

export async function saveCustomerCartState(
  uid: string,
  patch: { cart?: CartItem[]; wishlist?: string[] }
): Promise<{ cart: CartItem[]; wishlist: string[]; warnings: string[] }> {
  const now = new Date().toISOString();
  const products = await listCatalogProductsForCart();
  const firestore = getAdminFirestore();

  if (firestore) {
    const ref = firestore.collection('customers').doc(uid);
    const snap = await ref.get();
    const prev = snap.exists ? (snap.data() as CustomerProfile) : null;
    const nextRawCart = patch.cart !== undefined ? patch.cart : (prev?.cart ?? []);
    const validated = validateAndClampCartItems(nextRawCart, products);
    const nextWishlist = Array.from(
      new Set(
        (patch.wishlist !== undefined ? patch.wishlist : (prev?.wishlist ?? [])).filter((id) =>
          products.some((p) => p.id === id)
        )
      )
    );
    await ref.set(
      { cart: validated.items, wishlist: nextWishlist, updatedAt: now },
      { merge: true }
    );
    return { cart: validated.items, wishlist: nextWishlist, warnings: validated.warnings };
  }

  const db = readLocalDb();
  const customers = db.customers ?? [];
  const idx = customers.findIndex((c) => c.uid === uid);
  if (idx < 0) {
    const validated = validateAndClampCartItems(patch.cart ?? [], products);
    return { cart: validated.items, wishlist: patch.wishlist ?? [], warnings: validated.warnings };
  }
  const prev = customers[idx];
  const nextRawCart = patch.cart !== undefined ? patch.cart : (prev.cart ?? []);
  const validated = validateAndClampCartItems(nextRawCart, products);
  const nextWishlist = Array.from(
    new Set(
      (patch.wishlist !== undefined ? patch.wishlist : (prev.wishlist ?? [])).filter((id) =>
        products.some((p) => p.id === id)
      )
    )
  );
  customers[idx] = {
    ...prev,
    cart: validated.items,
    wishlist: nextWishlist,
    updatedAt: now,
  };
  db.customers = customers;
  writeLocalDb(db);
  return { cart: validated.items, wishlist: nextWishlist, warnings: validated.warnings };
}

export async function mergeGuestCartWithCustomer(
  guestId: string | undefined,
  uid: string
): Promise<{ cart: CartItem[]; wishlist: string[]; warnings: string[] }> {
  if (!guestId) {
    return getCustomerCartState(uid);
  }
  const guest = await getGuestCart(guestId);
  const current = await getCustomerCartState(uid);
  if (guest.items.length === 0) {
    return {
      cart: current.cart,
      wishlist: current.wishlist,
      warnings: current.warnings,
    };
  }
  // Combine guest cart items with existing customer cart items; validateAndClampCartItems
  // aggregates quantities per SKU and clamps cleanly to variant.stock.
  const combined = [...current.cart, ...guest.items];
  const saved = await saveCustomerCartState(uid, { cart: combined });
  await saveGuestCart(guestId, []);
  return {
    cart: saved.cart,
    wishlist: saved.wishlist,
    warnings: Array.from(new Set([...guest.warnings, ...saved.warnings])),
  };
}

/**
 * Idempotent seed routine safe to run multiple times without creating duplicate products,
 * batches, orders, or consultations. Preserves custom products added in Admin.
 */
export async function seedDemoDatabase(): Promise<{
  mode: 'firestore' | 'local-demo-db';
  target: string;
  productsUpserted: number;
  totalProducts: number;
  batchesUpserted: number;
  ordersSeeded: number;
  consultationsSeeded: number;
}> {
  const firestore = getAdminFirestore();
  if (firestore) {
    const batch = firestore.batch();
    for (const prod of SEED_PRODUCTS) {
      batch.set(firestore.collection('products').doc(prod.id), prod, {
        merge: true,
      });
    }
    for (const rec of SEED_BATCHES) {
      batch.set(firestore.collection('batches').doc(rec.code), rec, {
        merge: true,
      });
    }
    for (const order of SEED_ORDERS) {
      batch.set(firestore.collection('orders').doc(order.id), order, {
        merge: true,
      });
    }
    for (const c of SEED_CONSULTATIONS) {
      batch.set(firestore.collection('consultations').doc(c.id), c, {
        merge: true,
      });
    }
    for (const cust of SEED_CUSTOMERS) {
      batch.set(firestore.collection('customers').doc(cust.uid), cust, {
        merge: true,
      });
    }
    await batch.commit();
    const snap = await firestore.collection('products').get();
    return {
      mode: 'firestore',
      target: `Firestore (${process.env.FIREBASE_ADMIN_PROJECT_ID})`,
      productsUpserted: SEED_PRODUCTS.length,
      totalProducts: snap.size,
      batchesUpserted: SEED_BATCHES.length,
      ordersSeeded: SEED_ORDERS.length,
      consultationsSeeded: SEED_CONSULTATIONS.length,
    };
  }

  const db = readLocalDb();
  let productsUpserted = 0;
  for (const seedProd of SEED_PRODUCTS) {
    const idx = db.products.findIndex((p) => p.id === seedProd.id);
    if (idx >= 0) {
      db.products[idx] = structuredClone(seedProd);
    } else {
      db.products.push(structuredClone(seedProd));
    }
    productsUpserted += 1;
  }

  let batchesUpserted = 0;
  for (const seedBatch of SEED_BATCHES) {
    const idx = db.batches.findIndex((b) => b.code === seedBatch.code);
    if (idx >= 0) {
      db.batches[idx] = structuredClone(seedBatch);
    } else {
      db.batches.push(structuredClone(seedBatch));
    }
    batchesUpserted += 1;
  }

  let ordersSeeded = 0;
  for (const seedOrder of SEED_ORDERS) {
    const idx = db.orders.findIndex((o) => o.id === seedOrder.id);
    if (idx < 0) {
      db.orders.push(structuredClone(seedOrder));
      ordersSeeded += 1;
    } else if (!db.orders[idx].customerId && seedOrder.customerId) {
      db.orders[idx].customerId = seedOrder.customerId;
      db.orders[idx].email = seedOrder.email;
    }
  }

  let consultationsSeeded = 0;
  for (const seedConsult of SEED_CONSULTATIONS) {
    if (!db.consultations.some((c) => c.id === seedConsult.id)) {
      db.consultations.push(structuredClone(seedConsult));
      consultationsSeeded += 1;
    }
  }

  const existingCustomers = db.customers ?? [];
  for (const cust of SEED_CUSTOMERS) {
    if (!existingCustomers.some((c) => c.uid === cust.uid)) {
      existingCustomers.push(structuredClone(cust));
    }
  }
  db.customers = existingCustomers;

  db.version = 3;
  writeLocalDb(db);

  return {
    mode: 'local-demo-db',
    target: resolveDemoDbPath(),
    productsUpserted,
    totalProducts: db.products.length,
    batchesUpserted,
    ordersSeeded,
    consultationsSeeded,
  };
}
