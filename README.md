# Olympia Fitness Solution (OFS) — Madurai E-Commerce Monorepo

> **Fuel Your Muscle. Elevate Your Performance.**  
> 231H, Kamarajar Salai, Near Rajeswari Rice City, Madurai, India – 625009 · Instagram: `@olympia_fitness_store`

## Architecture Overview

This repository is an npm workspaces Next.js App Router monorepo with two independently deployable applications and five shared workspace packages:

```text
.
├── apps/
│   ├── storefront/          # Customer e-commerce web app (default: http://localhost:3000)
│   └── admin/               # Private operations & analytics portal (default: http://localhost:3001)
├── packages/
│   ├── ui/                  # Shared Shadcn-aligned UI primitives, Framer Motion & OFS Design System
│   ├── types/               # Shared TypeScript domain interfaces (Product, Order, Batch, Consultation)
│   ├── utils/               # Currency, cart math, Cloudinary URLs, OFS brand constants
│   ├── firebase/            # Firebase Client SDK + Firebase Admin SDK configuration
│   └── demo-db/             # Unified persistence adapter (Cloud Firestore OR shared local demo DB)
├── scripts/
│   └── dev.mjs              # Concurrent dev launcher with port collision detection & custom ports
├── .env.example
└── .gitignore
```

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **Styling & UI**: Tailwind CSS v4, Shadcn UI / Radix Dialog, Lucide React, Framer Motion
- **Typography**: `Barlow Condensed` (headings) + `Inter` (body)
- **Brand Palette**: Primary Black `#101010`, Power Red `#D90429`, White `#FFFFFF`, Light Grey `#F5F5F5`, Offer Gold `#FFB703`
- **Backend & Services**: Firebase Authentication, Cloud Firestore, Firebase Admin SDK, Cloudinary, Razorpay, Recharts
- **Hosting**: Vercel (independent projects for `apps/storefront` and `apps/admin`)

---

## Quick Start (Local Development)

1. **Install dependencies** from the monorepo root:
   ```bash
   npm install
   ```

2. **Configure environment variables** (optional for local demo mode):
   ```bash
   cp .env.example .env.local
   ```

3. **Seed the demonstration product catalogue** (idempotent — safe to run multiple times):
   ```bash
   npm run seed
   ```
   Seeds 17 illustrative demonstration products across 9 categories and 7 brands (`Optimum Nutrition`, `MuscleBlaze`, `MyProtein`, `Dymatize`, `GNC`, `Fast&Up`, `Venky's Nutrition`) with prices between ₹349 and ₹4,999, private `purchaseCost` (visible only in Admin), and sample offers, new arrivals, best sellers, and combo products.

4. **Start both applications concurrently**:
   ```bash
   npm run dev
   ```
   - Customer Storefront: `http://localhost:3000`
   - Private Admin Portal: `http://localhost:3001`

### Custom Ports & Occupied Port Handling
`scripts/dev.mjs` automatically checks if `3000` or `3001` are occupied and falls back to the next available port while updating `NEXT_PUBLIC_STOREFRONT_URL` and `NEXT_PUBLIC_ADMIN_URL` automatically.

You can also specify custom ports via CLI flags or environment variables:
```bash
node scripts/dev.mjs --storefront-port=4000 --admin-port=4001
```
or:
```bash
STOREFRONT_PORT=4000 ADMIN_PORT=4001 npm run dev
```

---

## Shared Persistent Local Demo Backend (Zero Firebase Credentials Required)

When `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, and `FIREBASE_ADMIN_PRIVATE_KEY` are not set, `@ofs/demo-db` automatically uses a **single shared persistent JSON database** stored at `<repo-root>/.ofs-data/db.json` (configurable via `OFS_DEMO_DB_PATH`).

- Both `apps/storefront` (`:3000`) and `apps/admin` (`:3001`) read and write to the **exact same backend file** via Next.js Route Handlers (no separate `localStorage` databases).
- Placing an order or submitting a Madurai nutrition consultation in **Storefront** immediately decrements inventory stock and shows up in **Admin**.
- Adding products, adjusting stock, updating order statuses, or registering batch codes in **Admin** immediately reflects in **Storefront**.

### Demo Admin Credentials
When Firebase Authentication is not configured:
- **Email**: `admin@olympiafitness.in`
- **Passcode**: `OFS-MADURAI-2026` (overridable via `ADMIN_DEMO_PASSCODE`)

---

## Production Setup (Firebase, Cloudinary, Razorpay)

Populate `.env.local` (or Vercel project environment variables) using `.env.example`:
1. **Firebase + Firestore**: Set `NEXT_PUBLIC_FIREBASE_*` and `FIREBASE_ADMIN_*` to switch `@ofs/demo-db` seamlessly from the local file store to Cloud Firestore and enable Firebase Auth allowlist verification (`NEXT_PUBLIC_ADMIN_EMAILS`).
2. **Cloudinary**: Set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for signed image uploads and automatic image delivery (`getCloudinaryImageUrl`).
3. **Razorpay**: Set `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to activate live Razorpay Checkout in `apps/storefront` (`/api/razorpay/order`).

---

## Verification Commands

```bash
# TypeScript check across all packages and both apps
npm run typecheck

# Production build for both apps
npm run build

# Individual builds
npm run build:storefront
npm run build:admin
```

---

## Independent Vercel Deployment

> **Note on GitHub Pages**: This repository is a Next.js App Router monorepo with Server-Side Rendering and Route Handlers (`/api/*`). Static GitHub Pages renders `README.md` instead of executing Next.js servers. Deploy `apps/storefront` and `apps/admin` as two independent Vercel projects pointing to a **shared Firebase project (Cloud Firestore + Firebase Auth)** — local `.ofs-data/db.json` storage is disabled on Vercel.

Create two separate Vercel projects connected to this repository:

1. **Storefront Project (`apps/storefront`)**
   - **Root Directory**: `apps/storefront`
   - **Install Command**: `cd ../.. && npm install` (defined in `apps/storefront/vercel.json`)
   - **Build Command**: `cd ../.. && npm run build:storefront` (defined in `apps/storefront/vercel.json`)
   - **Output Directory**: `.next` (default)
   - **Env Template**: See `apps/storefront/.env.example` (uses shared `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_ADMIN_*`, `CUSTOMER_SESSION_SECRET`, and optional Razorpay Test Mode `rzp_test_*`).

2. **Admin Portal Project (`apps/admin`)**
   - **Root Directory**: `apps/admin`
   - **Install Command**: `cd ../.. && npm install` (defined in `apps/admin/vercel.json`)
   - **Build Command**: `cd ../.. && npm run build:admin` (defined in `apps/admin/vercel.json`)
   - **Output Directory**: `.next` (default)
   - **Env Template**: See `apps/admin/.env.example` (uses the **same** `NEXT_PUBLIC_FIREBASE_*` and `FIREBASE_ADMIN_*` credentials as Storefront, plus `NEXT_PUBLIC_ADMIN_EMAILS`, `ADMIN_DEMO_PASSCODE`, and `CLOUDINARY_*`).

### Seeding the Shared Firebase Firestore Demo Database
Once `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, and `FIREBASE_ADMIN_PRIVATE_KEY` are set locally in `.env.local`, run `npm run seed` from the root to populate the shared Cloud Firestore collections (`products`, `batches`, `orders`, `consultations`, `customers`). Both Vercel apps will read and write to that shared Firestore database automatically.
