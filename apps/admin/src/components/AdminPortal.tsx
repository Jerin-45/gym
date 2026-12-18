'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Box,
  Database,
  ExternalLink,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type {
  BatchRecord,
  CategoryId,
  ConsultationRequest,
  DashboardMetrics,
  FitnessGoal,
  Order,
  OrderStatus,
  Product,
} from '@ofs/types';
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from '@ofs/firebase';
import {
  CATEGORIES,
  PARTNER_BRANDS,
  formatINR,
  formatOrderStatusLabel,
  getCloudinaryImageUrl,
} from '@ofs/utils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  Eyebrow,
  FormField,
  Input,
  OFSLogo,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Textarea,
} from '@ofs/ui';

type AdminTab = 'overview' | 'orders' | 'products' | 'batches' | 'consultations';

interface OverviewPayload {
  mode: 'firestore' | 'local-demo-db';
  dbPath: string;
  metrics: DashboardMetrics;
  products: Product[];
  orders: Order[];
  batches: BatchRecord[];
  consultations: ConsultationRequest[];
}

export const AdminPortal: React.FC<{
  initialAuthenticated: boolean;
  initialEmail?: string;
}> = ({ initialAuthenticated, initialEmail }) => {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [adminEmail, setAdminEmail] = useState(
    initialEmail || 'admin@olympiafitness.in'
  );
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('OFS-MADURAI-2026');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create / Edit Product Modal State
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pBrand, setPBrand] = useState('Optimum Nutrition');
  const [pCategory, setPCategory] =
    useState<Exclude<CategoryId, 'all'>>('whey-protein');
  const [pGoal, setPGoal] = useState<FitnessGoal>('Lean Muscle');
  const [pSize, setPSize] = useState('1 kg');
  const [pFlavor, setPFlavor] = useState('Double Rich Chocolate');
  const [pPrice, setPPrice] = useState('2499');
  const [pMrp, setPMrp] = useState('3199');
  const [pPurchaseCost, setPPurchaseCost] = useState('1950');
  const [pStock, setPStock] = useState('15');
  const [pBatch, setPBatch] = useState('DEMO-OFS-NEW');
  const [pImage, setPImage] = useState('/images/whey-isolate.jpg');
  const [pImagesCsv, setPImagesCsv] = useState('/images/whey-isolate.jpg');
  const [pDesc, setPDesc] = useState(
    'Sample demonstration supplement entry for OFS catalog preview.'
  );
  const [pIngredients, setPIngredients] = useState('');
  const [pAllergen, setPAllergen] = useState('');
  const [pManufacturer, setPManufacturer] = useState('');
  const [pExpiry, setPExpiry] = useState('');
  const [pFeatured, setPFeatured] = useState(true);
  const [pPublished, setPPublished] = useState(true);
  const [pBestSeller, setPBestSeller] = useState(false);
  const [pNewArrival, setPNewArrival] = useState(true);
  const [pComboOffer, setPComboOffer] = useState(false);

  // New Batch Form State
  const [bCode, setBCode] = useState('');
  const [bProductName, setBProductName] = useState(
    'Optimum Nutrition Gold Standard Whey (Demo)'
  );
  const [bMfg, setBMfg] = useState('Demo Mfg Date');
  const [bExp, setBExp] = useState('Demo Exp Date');
  const [bStatus, setBStatus] = useState(
    'DEMO RECORD — Illustrative batch lookup response'
  );

  const storefrontUrl =
    process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3000';
  const firebaseEnabled = isFirebaseClientConfigured();

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/overview', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as OverviewPayload;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void fetchOverview();
    }
  }, [authenticated, fetchOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      if (firebaseEnabled && password) {
        const auth = await getFirebaseClientAuth();
        if (!auth) throw new Error('Firebase Auth unavailable');
        const { signInWithEmailAndPassword } = await import('firebase/auth');
        const cred = await signInWithEmailAndPassword(auth, adminEmail, password);
        const idToken = await cred.user.getIdToken();
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        });
        const json = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(json.error || 'Unauthorized');
      } else {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: adminEmail, passcode }),
        });
        const json = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(json.error || 'Invalid passcode');
      }
      setAuthenticated(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/session', { method: 'DELETE' });
    setAuthenticated(false);
    setData(null);
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      notify(`Order #${orderId} updated to ${formatOrderStatusLabel(status)}`);
      void fetchOverview();
    }
  };

  const handleAdjustStock = async (
    product: Product,
    sku: string,
    delta: number
  ) => {
    const updated: Product = {
      ...product,
      variants: product.variants.map((v) =>
        v.sku === sku
          ? {
              ...v,
              stock: Math.max(0, v.stock + delta),
              inStock: Math.max(0, v.stock + delta) > 0,
            }
          : v
      ),
    };
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product: updated }),
    });
    if (res.ok) {
      notify(`Updated stock for ${sku}`);
      void fetchOverview();
    }
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPSku(`DEMO-OFS-${Date.now().toString().slice(-4)}`);
    setPBrand('Optimum Nutrition');
    setPCategory('whey-protein');
    setPGoal('Lean Muscle');
    setPSize('1 kg');
    setPFlavor('Double Rich Chocolate');
    setPPrice('2499');
    setPMrp('3199');
    setPPurchaseCost('1950');
    setPStock('15');
    setPBatch('DEMO-OFS-NEW');
    setPImage('/images/whey-isolate.jpg');
    setPImagesCsv('/images/whey-isolate.jpg');
    setPDesc('Sample demonstration supplement entry for OFS catalog preview.');
    setPIngredients('');
    setPAllergen('');
    setPManufacturer('');
    setPExpiry('');
    setPFeatured(true);
    setPPublished(true);
    setPBestSeller(false);
    setPNewArrival(true);
    setPComboOffer(false);
    setProdModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    const primary = product.variants[0];
    setEditingProduct(product);
    setPName(product.name);
    setPSku(product.sku || primary?.sku || '');
    setPBrand(product.brandName || 'Optimum Nutrition');
    setPCategory(product.category);
    setPGoal(product.goal);
    setPSize(product.weight || primary?.size || '1 kg');
    setPFlavor(product.flavour || primary?.flavor || 'Unflavoured');
    setPPrice(String(product.price ?? primary?.price ?? 999));
    setPMrp(String(product.mrp ?? primary?.mrp ?? 1299));
    setPPurchaseCost(
      String(product.purchaseCost ?? primary?.purchaseCost ?? 700)
    );
    setPStock(String(primary?.stock ?? product.stock ?? 0));
    setPBatch(product.batchCode);
    setPImage(product.image);
    setPImagesCsv((product.images || [product.image]).join(', '));
    setPDesc(product.description);
    setPIngredients(product.ingredients || '');
    setPAllergen(product.allergenInfo || '');
    setPManufacturer(product.manufacturerInfo || '');
    setPExpiry(product.expiryDetails || '');
    setPFeatured(Boolean(product.featured));
    setPPublished(product.published !== false);
    setPBestSeller(Boolean(product.isBestSeller));
    setPNewArrival(Boolean(product.isNewArrival));
    setPComboOffer(Boolean(product.isComboOffer));
    setProdModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;

    const slug = pName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = editingProduct?.id || `${slug}-${Date.now().toString().slice(-4)}`;
    const priceNum = Math.max(100, Number(pPrice) || 1999);
    const mrpNum = Math.max(priceNum, Number(pMrp) || priceNum + 400);
    const costNum = Math.max(0, Number(pPurchaseCost) || 0);
    const stockNum = Math.max(0, Number(pStock) || 0);
    const skuClean =
      pSku.trim() || editingProduct?.sku || `DEMO-${Date.now().toString().slice(-5)}`;
    const imagesList = pImagesCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const primaryImg = pImage.trim() || imagesList[0] || '/images/whey-isolate.jpg';

    const existingVariants = editingProduct?.variants || [];
    const nextVariants =
      existingVariants.length > 0
        ? existingVariants.map((v, idx) =>
            idx === 0
              ? {
                  ...v,
                  sku: skuClean,
                  size: pSize.trim() || v.size,
                  flavor: pFlavor.trim() || v.flavor,
                  price: priceNum,
                  mrp: mrpNum,
                  purchaseCost: costNum,
                  stock: stockNum,
                  inStock: stockNum > 0,
                }
              : v
          )
        : [
            {
              sku: skuClean,
              size: pSize.trim() || '1 kg',
              flavor: pFlavor.trim() || 'Unflavoured',
              price: priceNum,
              mrp: mrpNum,
              purchaseCost: costNum,
              stock: stockNum,
              inStock: stockNum > 0,
            },
          ];

    const payload: Product = {
      id,
      slug: editingProduct?.slug || id,
      sku: skuClean,
      name: pName.trim(),
      brandLine: `${(pBrand.trim() || 'OFS').toUpperCase()} · DEMO`,
      brandName: pBrand.trim() || 'Optimum Nutrition',
      category: pCategory,
      goal: pGoal,
      badge: pComboOffer
        ? { text: 'DEMO · COMBO OFFER', tone: 'gold' }
        : pNewArrival
          ? { text: 'DEMO · NEW ARRIVAL', tone: 'red' }
          : pBestSeller
            ? { text: 'DEMO · BESTSELLER', tone: 'gold' }
            : editingProduct?.badge,
      mrp: mrpNum,
      price: priceNum,
      purchaseCost: costNum,
      stock: nextVariants.reduce((sum, v) => sum + v.stock, 0),
      weight: pSize.trim() || '1 kg',
      flavour: pFlavor.trim() || 'Unflavoured',
      shortDesc: pDesc.trim(),
      description: pDesc.trim(),
      usage:
        editingProduct?.usage ||
        'Illustrative demo catalog item. Refer to official manufacturer packaging for usage directions.',
      ingredients: pIngredients.trim() || undefined,
      allergenInfo: pAllergen.trim() || undefined,
      manufacturerInfo: pManufacturer.trim() || undefined,
      expiryDetails: pExpiry.trim() || undefined,
      nutritionFacts: editingProduct?.nutritionFacts,
      batchCode: pBatch.trim() || 'DEMO-BATCH',
      image: primaryImg,
      images: imagesList.length > 0 ? imagesList : [primaryImg],
      featured: pFeatured,
      published: pPublished,
      isBestSeller: pBestSeller,
      isNewArrival: pNewArrival,
      isComboOffer: pComboOffer,
      isDemoData: true,
      createdAt: editingProduct?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      variants: nextVariants,
    };

    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product: payload }),
    });
    if (res.ok) {
      setProdModalOpen(false);
      notify(
        editingProduct
          ? `Updated ${payload.name} in shared backend!`
          : `Created ${payload.name} — synced to Storefront!`
      );
      void fetchOverview();
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      notify(`Removed ${name}`);
      void fetchOverview();
    }
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bCode.trim() || !bProductName.trim()) return;
    const record: BatchRecord = {
      code: bCode.trim().toUpperCase(),
      productId: 'custom',
      productName: bProductName.trim(),
      mfgDate: bMfg.trim(),
      expDate: bExp.trim(),
      labStatus: bStatus.trim(),
      origin: 'Authorized OFS Madurai Warehouse (231H Kamarajar Salai)',
      verified: true,
    };
    const res = await fetch('/api/batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ record }),
    });
    if (res.ok) {
      setBCode('');
      notify(`Batch ${record.code} registered!`);
      void fetchOverview();
    }
  };

  const handleConsultationStatus = async (
    id: string,
    status: ConsultationRequest['status']
  ) => {
    const res = await fetch('/api/consultations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      notify(`Consultation ${id} marked ${status}`);
      void fetchOverview();
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#101010] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border-2 border-[#101010] shadow-2xl">
          <div className="bg-[#101010] text-white p-6 border-b border-neutral-800">
            <OFSLogo variant="light" portalLabel="Admin Portal" />
            <p className="text-xs text-neutral-400 mt-3">
              Private operations console for Olympia Fitness Solution, Madurai.
            </p>
          </div>
          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <FormField label="Admin Email" htmlFor="adm-email" required>
              <Input
                id="adm-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </FormField>

            {firebaseEnabled ? (
              <FormField label="Firebase Password" htmlFor="adm-pw" required>
                <Input
                  id="adm-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your Firebase password"
                />
              </FormField>
            ) : (
              <FormField
                label="Demo Admin Passcode"
                htmlFor="adm-passcode"
                hint="Default local demo passcode: OFS-MADURAI-2026"
                required
              >
                <Input
                  id="adm-passcode"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                />
              </FormField>
            )}

            {authError && (
              <p className="text-xs font-semibold text-[#D90429]" role="alert">
                {authError}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={authLoading}
            >
              <Lock className="w-4 h-4" />
              <span>{authLoading ? 'Verifying...' : 'Enter Admin Portal'}</span>
            </Button>

            <div className="pt-3 border-t border-[#E5E5E5] flex items-center justify-between text-xs text-[#525252]">
              <span>
                Mode: {firebaseEnabled ? 'Firebase Auth' : 'Local Demo Auth'}
              </span>
              <a
                href={storefrontUrl}
                className="font-bold text-[#101010] hover:text-[#D90429] underline"
              >
                ← Back to Storefront
              </a>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F5] text-[#101010]">
      {/* Top Black Admin Header */}
      <header className="sticky top-0 z-40 bg-[#101010] text-white border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <OFSLogo variant="light" portalLabel="Admin" />
            {data && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/10 text-[10px] font-bold uppercase tracking-wider text-[#FFB703]">
                <Database className="w-3.5 h-3.5" />
                {data.mode === 'firestore'
                  ? 'Cloud Firestore'
                  : 'Shared Local Demo DB'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchOverview()}
              disabled={loading}
              className="!bg-transparent !text-white !border-neutral-700 hover:!border-white"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <a
              href={storefrontUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 bg-[#FFB703] text-[#101010] text-xs font-bold uppercase tracking-[0.08em] rounded-[2px]"
            >
              <span>Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 h-9 px-3 border border-neutral-700 hover:border-[#D90429] text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white rounded-[2px] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* KPI Strip */}
        {data && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#525252]">
                  Total Revenue
                </p>
                <p className="font-heading text-3xl font-extrabold text-[#101010] mt-1 tabular-nums">
                  {formatINR(data.metrics.totalRevenue)}
                </p>
                <p className="text-xs text-[#525252] mt-1">
                  Active non-cancelled orders
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#525252]">
                  Total Orders
                </p>
                <p className="font-heading text-3xl font-extrabold text-[#101010] mt-1 tabular-nums">
                  {data.metrics.totalOrders}
                </p>
                <p className="text-xs text-[#D90429] font-semibold mt-1">
                  {data.metrics.pendingOrders} awaiting dispatch / pickup
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#525252]">
                  Low-Stock SKUs (≤5)
                </p>
                <p className="font-heading text-3xl font-extrabold text-[#D90429] mt-1 tabular-nums flex items-center gap-2">
                  <span>{data.metrics.lowStockSkus}</span>
                  {data.metrics.lowStockSkus > 0 && (
                    <AlertTriangle className="w-5 h-5 text-[#FFB703]" />
                  )}
                </p>
                <p className="text-xs text-[#525252] mt-1">
                  Across {data.products.length} catalog products
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#525252]">
                  Nutrition Desk Leads
                </p>
                <p className="font-heading text-3xl font-extrabold text-[#101010] mt-1 tabular-nums">
                  {data.metrics.totalConsultations}
                </p>
                <p className="text-xs text-[#525252] mt-1">
                  Synced live from Storefront
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'overview', label: 'Analytics Overview', icon: BarChart3 },
            { id: 'orders', label: 'Orders & Fulfillment', icon: ShoppingCart },
            { id: 'products', label: 'Products & Inventory', icon: Package },
            { id: 'batches', label: 'Batch Registry', icon: ShieldCheck },
            { id: 'consultations', label: 'Madurai Leads', icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] border rounded-[2px] whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#101010] text-white border-[#101010]'
                    : 'bg-white text-[#101010] border-[#E5E5E5] hover:border-[#101010]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? 'text-[#FFB703]' : 'text-[#D90429]'}`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Overview Tab (Recharts Analytics) */}
        {data && tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <Eyebrow>Revenue Telemetry</Eyebrow>
                  <CardTitle className="mt-1">Daily Order Revenue (INR)</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.metrics.revenueByDay}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                      <XAxis dataKey="day" stroke="#525252" fontSize={12} />
                      <YAxis stroke="#525252" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#D90429" name="Revenue (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Eyebrow>Category Mix</Eyebrow>
                  <CardTitle className="mt-1">Revenue by Supplement Line</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.metrics.categorySales}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                      <XAxis dataKey="category" stroke="#525252" fontSize={11} />
                      <YAxis stroke="#525252" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#101010" name="Sales (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <Eyebrow>Shared Persistence</Eyebrow>
                  <CardTitle className="mt-1">Active Database Endpoint</CardTitle>
                </div>
                <Badge variant="gold">{data.mode}</Badge>
              </CardHeader>
              <CardContent className="text-xs text-[#525252] space-y-1">
                <p>
                  <strong className="text-[#101010]">Shared DB Path:</strong>{' '}
                  <span className="font-mono">{data.dbPath}</span>
                </p>
                <p>
                  Orders, product stock edits, batch registrations, and consultation
                  leads are shared in real time between Storefront (:3000) and
                  Admin (:3001).
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Orders Tab */}
        {data && tab === 'orders' && (
          <Card>
            <CardHeader>
              <Eyebrow>Fulfillment Queue</Eyebrow>
              <CardTitle className="mt-1">Customer Orders</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table className="border-0">
                <TableHead>
                  <TableRow className="hover:bg-[#101010]">
                    <TableHeaderCell>Order ID</TableHeaderCell>
                    <TableHeaderCell>Customer</TableHeaderCell>
                    <TableHeaderCell>Fulfillment</TableHeaderCell>
                    <TableHeaderCell>Items</TableHeaderCell>
                    <TableHeaderCell>Total</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs font-bold">
                        {order.id}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-xs">
                          {order.customerName}
                        </p>
                        <p className="text-[11px] text-[#525252]">
                          {order.phone}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            order.fulfillment === 'pickup' ? 'gold' : 'grey'
                          }
                        >
                          {order.fulfillment}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {order.items
                          .map((i) => `${i.name.split('—')[0]} ×${i.quantity}`)
                          .join(', ')}
                      </TableCell>
                      <TableCell className="font-heading text-base font-bold">
                        {formatINR(order.total)}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={order.status}
                          onChange={(e) =>
                            void handleOrderStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="!h-9 !text-xs font-semibold min-w-[160px]"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="packed">Packed</option>
                          <option value="ready_for_pickup">
                            Ready for Pickup
                          </option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Products Tab */}
        {data && tab === 'products' && (
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <Eyebrow>Catalog & Stock Control</Eyebrow>
                <CardTitle className="mt-1">
                  OFS Supplement Inventory ({data.products.length})
                </CardTitle>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={openCreateProduct}
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table className="border-0">
                <TableHead>
                  <TableRow className="hover:bg-[#101010]">
                    <TableHeaderCell>Product & SKU</TableHeaderCell>
                    <TableHeaderCell>Brand & Category</TableHeaderCell>
                    <TableHeaderCell>Pricing & Private Cost</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Variants & Stock</TableHeaderCell>
                    <TableHeaderCell className="text-right">Actions</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.products.map((product) => {
                    const cost = product.purchaseCost ?? product.variants[0]?.purchaseCost ?? 0;
                    const margin = product.price - cost;
                    return (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <img
                            src={getCloudinaryImageUrl(product.image)}
                            alt={product.name}
                            className="w-12 h-12 object-contain bg-[#F5F5F5] border border-[#E5E5E5] p-1 shrink-0"
                          />
                          <div>
                            <p className="font-heading text-base font-bold uppercase">
                              {product.name}
                            </p>
                            <p className="text-[11px] font-mono text-[#525252]">
                              SKU: {product.sku} · {product.weight}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs space-y-1">
                        <p className="font-bold text-[#101010]">{product.brandName}</p>
                        <Badge variant="grey">{product.category}</Badge>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums space-y-0.5">
                        <p>
                          Sell: <strong>{formatINR(product.price)}</strong>{' '}
                          <span className="text-[#737373] line-through">
                            {formatINR(product.mrp)}
                          </span>
                        </p>
                        <p className="text-[#D90429] font-semibold">
                          Private Cost: {formatINR(cost)} (Margin +{formatINR(margin)})
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 items-start">
                          <Badge variant={product.published !== false ? 'black' : 'red'}>
                            {product.published !== false ? 'Published' : 'Draft'}
                          </Badge>
                          {product.featured && <Badge variant="gold">Featured</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1.5">
                          {product.variants.map((v) => (
                            <div
                              key={v.sku}
                              className="flex items-center justify-between gap-3 text-xs bg-[#F5F5F5] px-2.5 py-1.5 border border-[#E5E5E5]"
                            >
                              <span className="truncate">
                                <strong>{v.flavor}</strong> ({v.size}) ·{' '}
                                {formatINR(v.price)}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleAdjustStock(product, v.sku, -1)
                                  }
                                  className="w-6 h-6 bg-white border border-neutral-300 font-bold cursor-pointer"
                                >
                                  -
                                </button>
                                <span
                                  className={`min-w-[44px] text-center font-mono font-bold ${
                                    v.stock <= 5 ? 'text-[#D90429]' : ''
                                  }`}
                                >
                                  {v.stock} qty
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleAdjustStock(product, v.sku, 1)
                                  }
                                  className="w-6 h-6 bg-white border border-neutral-300 font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProduct(product)}
                            className="p-2 border border-[#E5E5E5] hover:border-[#101010] hover:bg-[#101010] hover:text-white cursor-pointer"
                            aria-label={`Edit ${product.name}`}
                            title="Edit product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeleteProduct(product.id, product.name)
                            }
                            className="p-2 border border-[#E5E5E5] hover:border-[#D90429] hover:text-[#D90429] cursor-pointer"
                            aria-label={`Delete ${product.name}`}
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Batch Registry Tab */}
        {data && tab === 'batches' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5">
              <CardHeader>
                <Eyebrow>Anti-Counterfeit</Eyebrow>
                <CardTitle className="mt-1">Register Verified Batch</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddBatch} className="space-y-3.5">
                  <FormField label="Batch Code" htmlFor="b-code" required>
                    <Input
                      id="b-code"
                      value={bCode}
                      onChange={(e) => setBCode(e.target.value)}
                      placeholder="OFS-2026-WP09"
                      className="uppercase font-mono"
                    />
                  </FormField>
                  <FormField label="Product Name" htmlFor="b-prod" required>
                    <Input
                      id="b-prod"
                      value={bProductName}
                      onChange={(e) => setBProductName(e.target.value)}
                    />
                  </FormField>
                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="MFG Date" htmlFor="b-mfg">
                      <Input
                        id="b-mfg"
                        value={bMfg}
                        onChange={(e) => setBMfg(e.target.value)}
                      />
                    </FormField>
                    <FormField label="EXP Date" htmlFor="b-exp">
                      <Input
                        id="b-exp"
                        value={bExp}
                        onChange={(e) => setBExp(e.target.value)}
                      />
                    </FormField>
                  </div>
                  <FormField label="Lab Assay Status" htmlFor="b-lab">
                    <Input
                      id="b-lab"
                      value={bStatus}
                      onChange={(e) => setBStatus(e.target.value)}
                    />
                  </FormField>
                  <Button type="submit" variant="primary" fullWidth>
                    <Box className="w-4 h-4" />
                    <span>Save Batch Record</span>
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <Eyebrow>Live Storefront Lookups</Eyebrow>
                <CardTitle className="mt-1">Verified Batch Registry</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table className="border-0">
                  <TableHead>
                    <TableRow className="hover:bg-[#101010]">
                      <TableHeaderCell>Batch Code</TableHeaderCell>
                      <TableHeaderCell>Product</TableHeaderCell>
                      <TableHeaderCell>MFG / EXP</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.batches.map((b) => (
                      <TableRow key={b.code}>
                        <TableCell className="font-mono font-bold text-xs">
                          {b.code}
                        </TableCell>
                        <TableCell className="text-xs">
                          <p className="font-semibold">{b.productName}</p>
                          <p className="text-[#525252]">{b.labStatus}</p>
                        </TableCell>
                        <TableCell className="text-xs">
                          {b.mfgDate} – {b.expDate}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Consultations Tab */}
        {data && tab === 'consultations' && (
          <Card>
            <CardHeader>
              <Eyebrow>Madurai Storefront Desk</Eyebrow>
              <CardTitle className="mt-1">
                Custom Stack Consultation Inquiries
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table className="border-0">
                <TableHead>
                  <TableRow className="hover:bg-[#101010]">
                    <TableHeaderCell>ID</TableHeaderCell>
                    <TableHeaderCell>Customer</TableHeaderCell>
                    <TableHeaderCell>Goal & Notes</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.consultations.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs font-bold">
                        {c.id}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-xs">{c.name}</p>
                        <p className="text-[11px] text-[#525252]">{c.phone}</p>
                      </TableCell>
                      <TableCell className="text-xs">
                        <p className="font-semibold">{c.goal}</p>
                        <p className="text-[#525252]">{c.message || '—'}</p>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={c.status}
                          onChange={(e) =>
                            void handleConsultationStatus(
                              c.id,
                              e.target.value as ConsultationRequest['status']
                            )
                          }
                          className="!h-9 !text-xs font-semibold"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="resolved">Resolved</option>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Create / Edit Product Dialog */}
      <Dialog
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProduct ? `Edit Product — ${editingProduct.sku}` : 'Add New Product'}
        subtitle="Changes sync immediately to the OFS Storefront"
        maxWidth="xl"
      >
        <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <FormField label="Product Name" htmlFor="np-name" required>
                <Input
                  id="np-name"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g., Optimum Nutrition Whey (Demo)"
                />
              </FormField>
            </div>
            <FormField label="SKU" htmlFor="np-sku" required>
              <Input
                id="np-sku"
                value={pSku}
                onChange={(e) => setPSku(e.target.value)}
                className="font-mono uppercase"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Brand" htmlFor="np-brand">
              <Select
                id="np-brand"
                value={pBrand}
                onChange={(e) => setPBrand(e.target.value)}
              >
                {PARTNER_BRANDS.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Category" htmlFor="np-cat">
              <Select
                id="np-cat"
                value={pCategory}
                onChange={(e) =>
                  setPCategory(
                    e.target.value as Exclude<CategoryId, 'all'>
                  )
                }
              >
                {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Goal" htmlFor="np-goal">
              <Select
                id="np-goal"
                value={pGoal}
                onChange={(e) => setPGoal(e.target.value as FitnessGoal)}
              >
                <option value="Lean Muscle">Lean Muscle</option>
                <option value="Strength & Power">Strength & Power</option>
                <option value="Explosive Energy">Explosive Energy</option>
                <option value="Mass & Size">Mass & Size</option>
                <option value="Recovery & Hydration">
                  Recovery & Hydration
                </option>
                <option value="Daily Performance">Daily Performance</option>
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Weight" htmlFor="np-size">
              <Input
                id="np-size"
                value={pSize}
                onChange={(e) => setPSize(e.target.value)}
              />
            </FormField>
            <FormField label="Flavour" htmlFor="np-flavor">
              <Input
                id="np-flavor"
                value={pFlavor}
                onChange={(e) => setPFlavor(e.target.value)}
              />
            </FormField>
            <FormField label="Batch Code" htmlFor="np-batch">
              <Input
                id="np-batch"
                value={pBatch}
                onChange={(e) => setPBatch(e.target.value)}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <FormField label="MRP (₹)" htmlFor="np-mrp">
              <Input
                id="np-mrp"
                type="number"
                value={pMrp}
                onChange={(e) => setPMrp(e.target.value)}
              />
            </FormField>
            <FormField label="Selling Price (₹)" htmlFor="np-price">
              <Input
                id="np-price"
                type="number"
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
              />
            </FormField>
            <FormField
              label="Private Cost (₹)"
              htmlFor="np-cost"
              hint="Hidden from storefront"
            >
              <Input
                id="np-cost"
                type="number"
                value={pPurchaseCost}
                onChange={(e) => setPPurchaseCost(e.target.value)}
              />
            </FormField>
            <FormField label="Stock Qty" htmlFor="np-stock">
              <Input
                id="np-stock"
                type="number"
                value={pStock}
                onChange={(e) => setPStock(e.target.value)}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Primary Image"
              htmlFor="np-img"
              hint="e.g. /images/whey-isolate.jpg"
            >
              <Input
                id="np-img"
                value={pImage}
                onChange={(e) => setPImage(e.target.value)}
              />
            </FormField>
            <FormField
              label="Gallery Images (comma-separated)"
              htmlFor="np-imgs"
            >
              <Input
                id="np-imgs"
                value={pImagesCsv}
                onChange={(e) => setPImagesCsv(e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Product Description" htmlFor="np-desc">
            <Textarea
              id="np-desc"
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Ingredients (Optional)" htmlFor="np-ing">
              <Input
                id="np-ing"
                value={pIngredients}
                onChange={(e) => setPIngredients(e.target.value)}
                placeholder="Optional packaging ingredients note"
              />
            </FormField>
            <FormField label="Allergen Info (Optional)" htmlFor="np-alg">
              <Input
                id="np-alg"
                value={pAllergen}
                onChange={(e) => setPAllergen(e.target.value)}
                placeholder="Optional allergen note"
              />
            </FormField>
            <FormField label="Manufacturer Info (Optional)" htmlFor="np-mfg">
              <Input
                id="np-mfg"
                value={pManufacturer}
                onChange={(e) => setPManufacturer(e.target.value)}
                placeholder="Optional manufacturer details"
              />
            </FormField>
            <FormField label="Expiry Details (Optional)" htmlFor="np-exp">
              <Input
                id="np-exp"
                value={pExpiry}
                onChange={(e) => setPExpiry(e.target.value)}
                placeholder="Optional expiry / shelf-life note"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 bg-[#F5F5F5] border border-[#E5E5E5] text-xs font-semibold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pPublished}
                onChange={(e) => setPPublished(e.target.checked)}
                className="accent-[#D90429]"
              />
              Published
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pFeatured}
                onChange={(e) => setPFeatured(e.target.checked)}
                className="accent-[#D90429]"
              />
              Featured
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pBestSeller}
                onChange={(e) => setPBestSeller(e.target.checked)}
                className="accent-[#D90429]"
              />
              Best Seller
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pNewArrival}
                onChange={(e) => setPNewArrival(e.target.checked)}
                className="accent-[#D90429]"
              />
              New Arrival
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pComboOffer}
                onChange={(e) => setPComboOffer(e.target.checked)}
                className="accent-[#D90429]"
              />
              Combo Offer
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setProdModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingProduct ? 'Save Changes' : 'Publish to Storefront'}
            </Button>
          </div>
        </form>
      </Dialog>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#101010] text-white border-l-4 border-[#D90429] px-4 py-3 text-xs font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
