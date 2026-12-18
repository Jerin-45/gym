#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const jiti = createJiti(import.meta.url, {
  alias: {
    '@ofs/types': path.join(rootDir, 'packages/types/src/index.ts'),
    '@ofs/utils': path.join(rootDir, 'packages/utils/src/index.ts'),
    '@ofs/firebase/server': path.join(rootDir, 'packages/firebase/src/server.ts'),
    '@ofs/firebase': path.join(rootDir, 'packages/firebase/src/index.ts'),
    '@ofs/demo-db': path.join(rootDir, 'packages/demo-db/src/index.ts'),
  },
});

async function main() {
  const { seedDemoDatabase } = await jiti.import(
    path.join(rootDir, 'packages/demo-db/src/store.ts')
  );

  const summary = await seedDemoDatabase();
  console.log('');
  console.log('Olympia Fitness Solution (OFS) — Idempotent Demo Seed Complete');
  console.log(`  Persistence Mode     : ${summary.mode}`);
  console.log(`  Target               : ${summary.target}`);
  console.log(`  Products Upserted    : ${summary.productsUpserted}`);
  console.log(`  Total Products in DB : ${summary.totalProducts}`);
  console.log(`  Batches Upserted     : ${summary.batchesUpserted}`);
  console.log(`  Orders Seeded (new)  : ${summary.ordersSeeded}`);
  console.log(`  Consultations (new)  : ${summary.consultationsSeeded}`);
  console.log('');
}

main().catch((err) => {
  console.error('[seed] Failed to seed OFS demo database:', err);
  process.exit(1);
});
