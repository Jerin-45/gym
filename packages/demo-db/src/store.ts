import fs from 'node:fs';
import path from 'node:path';
import type {
  BatchRecord,
  ConsultationRequest,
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

export function resolveDemoDbPath(): string {
  if (process.env.OFS_DEMO_DB_PATH && process.env.OFS_DEMO_DB_PATH.trim()) {
    return path.resolve(process.env.OFS_DEMO_DB_PATH.trim());
  }
  if (process.env.VERCEL) {
    return '/tmp/.ofs-data/db.json';
  }
  const root = findMonorepoRoot(process.cwd());
  return path.join(root, '.ofs-data', 'db.json');
}

function readLocalDb(): DemoDatabase {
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
    // Upgrade v1 seed transparently if older schema exists
    if (!parsed.version || parsed.version < 2) {
      const upgraded = createSeedDatabase();
      fs.writeFileSync(dbPath, JSON.stringify(upgraded, null, 2), 'utf8');
      return upgraded;
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeLocalDb(db: DemoDatabase): void {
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

export function stripPrivateProductFields(product: Product): Product {
  return {
    ...product,
    purchaseCost: undefined,
    variants: product.variants.map((v) => ({
      ...v,
      purchaseCost: undefined,
    })),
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
      return seed.products;
    }
    return snap.docs.map((d) => d.data() as Product);
  }
  return readLocalDb().products;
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

export async function createOrder(
  input: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<Order> {
  const now = new Date().toISOString();
  const order: Order = {
    ...input,
    id: `OFS-${Math.floor(100000 + Math.random() * 900000)}`,
    createdAt: now,
    updatedAt: now,
    status: input.paymentStatus === 'paid' ? 'confirmed' : 'pending',
  };

  const firestore = getAdminFirestore();
  if (firestore) {
    await firestore.collection('orders').doc(order.id).set(order);
    return order;
  }

  const db = readLocalDb();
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

  writeLocalDb(db);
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
    if (!db.orders.some((o) => o.id === seedOrder.id)) {
      db.orders.push(structuredClone(seedOrder));
      ordersSeeded += 1;
    }
  }

  let consultationsSeeded = 0;
  for (const seedConsult of SEED_CONSULTATIONS) {
    if (!db.consultations.some((c) => c.id === seedConsult.id)) {
      db.consultations.push(structuredClone(seedConsult));
      consultationsSeeded += 1;
    }
  }

  db.version = 2;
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
