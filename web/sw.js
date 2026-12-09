const CACHE = 'cad-mechanik-edu-2.13.0';
const FILES = ['./', './index.html', './style.css', './help.css', './help-data.js', './help-core.js', './help-ui.js',
  './ui-shell.js', './help-plate.svg', './help-disc.svg', './help-section.svg', './help-tube.svg',
  './help-circuit.svg', './help-coordinates.svg', './locale-data.js', './locale.js', './app.js', './geometry.js',
  './drawing.js', './parts.js', './electrical.js', './dxf-import.js', './missions.js', './model3d.js', './edu-progress.js',
  './sync-core.js', './sync-ui.js', './update-ui.js', './exam-practice.js', './exam-ui.js', './icon.svg',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self
  .skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(
  'cad-mechanik-edu-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET' && new URL(e.request.url).origin === self.location.origin && !new URL(e.request
      .url).pathname.endsWith('.php')) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).catch(
  () => e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
