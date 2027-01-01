/* sw.js — Film & Serier: sidan utan internet, och aviseringarna.
 *
 * Nätet först, cachen som reserv, samma princip som i dashboarden. Anrop till filmdatabasen,
 * Homey och minidatorn rörs aldrig. Aviseringarna kommer från server/avis.js på minidatorn. */
'use strict';
const SIDA = new URL('./', self.location.href).href, CACHE = 'film-v1';
const SKAL = ['./', 'film.js', 'film.webmanifest', 'ikon-192.png', 'ikon-512.png', 'marke-96.png'];

self.addEventListener('install', (e) => {
  /* Var fil för sig, så att en som saknas inte stoppar resten. */
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SKAL.map((u) => c.add(new Request(u, { cache:'no-cache' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((n) => n.startsWith('film-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(SIDA)) return;
  const nyckel = q.url.split(/[?#]/)[0];   // ?fran=, ?tema= och liknande är samma sida
  e.respondWith((async () => {
    const ctl = new AbortController(), tid = setTimeout(() => ctl.abort(), 4000);
    try {
      const s = await fetch(new Request(q, { cache:'no-cache', signal:ctl.signal }));
      if (s.status === 200) { const kopia = s.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(nyckel, kopia)).catch(() => {})); }
      return s;
    } catch (fel) {
      const c = await caches.open(CACHE), har = await c.match(nyckel) || (q.mode === 'navigate' && await c.match(SIDA));
      if (har) return har; throw fel;
    } finally { clearTimeout(tid); }
  })());
});

self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  /* Något måste visas varje gång, annars visar Chrome en egen text. */
  e.waitUntil(self.registration.showNotification(String(d.titel || 'Film & Serier'), {
    body:String(d.text || 'Tryck för att öppna appen.'), icon:SIDA + 'ikon-192.png', badge:SIDA + 'marke-96.png', lang:'sv',
    ...(/^https:\/\/image\.tmdb\.org\//.test(d.bild || '') ? { image:d.bild } : {}),
    ...(d.marke ? { tag:String(d.marke), renotify:true } : {}),
    data:{ url:/^#[\w/]*$/.test(d.url || '') ? d.url : '#' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const h = (e.notification.data && e.notification.data.url) || '#';
  e.waitUntil((async () => {
    /* Är appen redan öppen byter den sida själv. */
    const l = (await self.clients.matchAll({ type:'window', includeUncontrolled:true })).filter((c) => c.url.startsWith(SIDA) && !/[?&](tv|vagg|demo)=1/.test(c.url));
    for (const c of l) try { const f = await c.focus(); (f || c).postMessage({ filmGa:h }); return; } catch (x) {}
    await self.clients.openWindow(SIDA + h);
  })());
});
