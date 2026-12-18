
'use strict';

const CACHE_PREFIX = `canasta-${self.registration.scope}-`;

const CACHE_NAME = `${CACHE_PREFIX}v9.0.0-3`;

const FILES = [
    './',
    './index.html',
    './style.css',
    './i18n.js',
    './app.js',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/maskable-512.png',
    './icons/apple-touch-icon.png'
];

const ASSETS = new Set(
    FILES.map((file) => {
        return new URL(
            file,
            self.registration.scope
        ).href;
    })
);

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            const requests = FILES.map((file) => {
                return new Request(file, {
                    cache: 'reload'
                });
            });

            return cache.addAll(requests).then(() => self.skipWaiting());
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();

        const oldCaches = keys.filter((key) => {
            return (
                key.startsWith(CACHE_PREFIX) &&
                key !== CACHE_NAME
            );
        });

        await Promise.all(
            oldCaches.map((key) => {
                return caches.delete(key);
            })
        );

        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    if (!ASSETS.has(request.url)) {
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);

        const cached = await cache.match(request);

        if (cached) {
            return cached;
        }

        return fetch(request);
    })());
});
