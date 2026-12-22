// Permite instalar como aplicativo e abrir sem internet.
// Arquivos do sistema: busca sempre no servidor e usa o cache só sem conexão,
// para nunca misturar arquivos de versões diferentes. Supabase nunca é guardado.
const PREFIXO = 'analytics2-'; // igual ao id do config.js
const CACHE = PREFIXO + 'v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            // só os caches deste sistema: outros projetos usam o mesmo endereço-base
            .then(nomes => Promise.all(nomes.filter(n => n.startsWith(PREFIXO) && n !== CACHE).map(n => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' || !url.protocol.startsWith('http')) return;
    if (url.hostname.endsWith('supabase.co')) return;
    if (url.searchParams.has('_v')) return; // verificação de versão

    const guardar = (res) => {
        if (res && (res.ok || res.type === 'opaque')) {
            const copia = res.clone();
            caches.open(CACHE).then(c => c.put(req, copia)).catch(() => {});
        }
        return res;
    };

    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(req).then(guardar).catch(async () =>
                (await caches.match(req, { ignoreSearch: true })) ||
                (req.mode === 'navigate' ? await caches.match('./', { ignoreSearch: true }) : null) ||
                Response.error()
            )
        );
        return;
    }

    // Bibliotecas externas têm versão fixa no endereço
    event.respondWith(caches.match(req).then(c => c || fetch(req).then(guardar)));
});
