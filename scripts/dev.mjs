#!/usr/bin/env node
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = fs.realpathSync.native
  ? fs.realpathSync.native(path.resolve(__dirname, '..'))
  : path.resolve(__dirname, '..');

function parseCliArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--storefront-port=')) {
      result.storefrontPort = Number(arg.split('=')[1]);
    } else if (arg === '--storefront-port' && argv[i + 1]) {
      result.storefrontPort = Number(argv[++i]);
    } else if (arg.startsWith('--admin-port=')) {
      result.adminPort = Number(arg.split('=')[1]);
    } else if (arg === '--admin-port' && argv[i + 1]) {
      result.adminPort = Number(argv[++i]);
    }
  }
  return result;
}

function canBind(listenOptions) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on('error', () => resolve(false));
    server.listen(listenOptions, () => {
      server.close(() => resolve(true));
    });
  });
}

async function isPortAvailable(port) {
  // Next.js binds without a hostname (dual-stack `::` on Windows), so check both `::` and `127.0.0.1`.
  const dualStackOk = await canBind({ port });
  if (!dualStackOk) return false;
  return canBind({ port, host: '127.0.0.1' });
}

async function resolvePort(preferredPort, excludePorts = new Set()) {
  let port = Number.isInteger(preferredPort) && preferredPort > 0 ? preferredPort : 3000;
  for (let offset = 0; offset < 50; offset += 1) {
    const candidate = port + offset;
    if (!excludePorts.has(candidate) && (await isPortAvailable(candidate))) {
      return candidate;
    }
  }
  throw new Error(`Unable to find an available port near ${preferredPort}`);
}

function prefixStream(stream, prefix, colorCode, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`\x1b[${colorCode}m[${prefix}]\x1b[0m ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`\x1b[${colorCode}m[${prefix}]\x1b[0m ${buffer}\n`);
    }
  });
}

async function main() {
  const cli = parseCliArgs(process.argv.slice(2));
  const requestedStorefront =
    cli.storefrontPort || Number(process.env.STOREFRONT_PORT) || 3000;
  const requestedAdmin =
    cli.adminPort || Number(process.env.ADMIN_PORT) || 3001;

  const usedPorts = new Set();
  const storefrontPort = await resolvePort(requestedStorefront, usedPorts);
  usedPorts.add(storefrontPort);

  const adminPort = await resolvePort(requestedAdmin, usedPorts);
  usedPorts.add(adminPort);

  if (storefrontPort !== requestedStorefront) {
    console.warn(
      `\x1b[33m[dev]\x1b[0m Storefront port ${requestedStorefront} is occupied; using port ${storefrontPort} instead.`
    );
  }
  if (adminPort !== requestedAdmin) {
    console.warn(
      `\x1b[33m[dev]\x1b[0m Admin port ${requestedAdmin} is occupied; using port ${adminPort} instead.`
    );
  }

  const storefrontUrl = `http://localhost:${storefrontPort}`;
  const adminUrl = `http://localhost:${adminPort}`;
  const demoDbPath =
    process.env.OFS_DEMO_DB_PATH || path.join(rootDir, '.ofs-data', 'db.json');

  console.log('');
  console.log('\x1b[1mOlympia Fitness Solution (OFS) — Monorepo Dev Server\x1b[0m');
  console.log(`  Storefront : \x1b[36m${storefrontUrl}\x1b[0m`);
  console.log(`  Admin      : \x1b[31m${adminUrl}\x1b[0m`);
  console.log(`  Demo DB    : ${demoDbPath}`);
  console.log('');

  const sharedEnv = {
    ...process.env,
    OFS_DEMO_DB_PATH: demoDbPath,
    NEXT_PUBLIC_STOREFRONT_URL: storefrontUrl,
    NEXT_PUBLIC_ADMIN_URL: adminUrl,
  };

  const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');

  const spawnApp = (appName, appDir, port, colorCode) => {
    const appCwd = path.join(rootDir, appDir);
    const nextCacheDir = path.join(appCwd, '.next');
    // Prevent Next.js 15 server/manifest mismatch when switching from `next build` to `next dev`.
    if (fs.existsSync(path.join(nextCacheDir, 'BUILD_ID'))) {
      fs.rmSync(nextCacheDir, { recursive: true, force: true });
    }
    const child = spawn(
      process.execPath,
      [nextBin, 'dev', '--port', String(port)],
      {
        cwd: appCwd,
        env: { ...sharedEnv, PORT: String(port) },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    prefixStream(child.stdout, appName, colorCode, process.stdout);
    prefixStream(child.stderr, appName, colorCode, process.stderr);
    return child;
  };

  const storefrontProc = spawnApp('storefront', 'apps/storefront', storefrontPort, '36');
  const adminProc = spawnApp('admin', 'apps/admin', adminPort, '31');

  const shutdown = (signal) => {
    console.log(`\n\x1b[33m[dev]\x1b[0m Shutting down (${signal})...`);
    storefrontProc.kill(signal);
    adminProc.kill(signal);
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  const handleExit = (name) => (code) => {
    if (code !== 0 && code !== null) {
      console.error(`\x1b[31m[${name}]\x1b[0m exited with code ${code}`);
    }
  };

  storefrontProc.on('exit', handleExit('storefront'));
  adminProc.on('exit', handleExit('admin'));
}

main().catch((err) => {
  console.error('[dev] Failed to start applications:', err);
  process.exit(1);
});
