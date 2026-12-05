import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function collectFiles(dir: string, baseDir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, baseDir));
    } else if (entry.isFile() && entry.name !== 'sw.js' && !entry.name.startsWith('.')) {
      const rel = path.relative(baseDir, full).split(path.sep).join('/');
      results.push(`./${rel}`);
    }
  }
  return results;
}

function offlineServiceWorkerPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'offline-service-worker',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const absOutDir = path.resolve(process.cwd(), outDir);
      if (!fs.existsSync(absOutDir)) return;

      const files = Array.from(new Set(['./', ...collectFiles(absOutDir, absOutDir)])).sort();
      const hash = crypto
        .createHash('sha256')
        .update(files.join('|') + String(Date.now()))
        .digest('hex')
        .slice(0, 10);

      const swSource = `// Christmas Bingo — Offline Service Worker (generated at build time)
const CACHE_NAME = 'christmas-bingo-${hash}';
const PRECACHE_URLS = ${JSON.stringify(files, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      const urls = PRECACHE_URLS.map((rel) => new URL(rel, self.registration.scope).href);
      return cache.addAll(urls);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('christmas-bingo-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match(new URL('./index.html', self.registration.scope).href).then((cached) => {
        if (cached) return cached;
        return fetch(req).catch(() => caches.match(new URL('./', self.registration.scope).href));
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        return response;
      });
    })
  );
});
`;

      fs.writeFileSync(path.join(absOutDir, 'sw.js'), swSource, 'utf8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), offlineServiceWorkerPlugin()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
