// Offline: the whole app is a handful of files, kept on the phone after the first visit.
// Change VERSION whenever any file changes, so phones pick up the new copy.
const VERSION = 'v1p-2026-12-02-1';
const FILES = ['./', 'index.html', 'app.css', 'qr.js', 'app.js', 'portal.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'fonts/plus-jakarta-sans-latin.woff2', 'fonts/material-symbols-rounded-subset.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Network first (so updates arrive), the saved copy when offline. Only this site's own files.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); if (r.ok) caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
