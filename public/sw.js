/* Service worker do MyFinzy.
   Ele existe para o app ser instalável e para avisar quando sai uma
   versão nova. Nunca cacheia HTML, APIs, dados financeiros nem
   arquivos internos do Next, então não prende ninguém em versão
   velha e não guarda dado de conta no aparelho.

   Atualização tipo patch, igual ao app de mercado: a versão nova
   instala e fica esperando, sem assumir sozinha. O app mostra o
   aviso "Nova versão pronta" e só quando a pessoa toca em Atualizar
   é que chega a mensagem SKIP_WAITING, a versão nova assume e a
   página recarrega. O aviso principal vem da checagem de versão no
   servidor, então ele aparece mesmo quando este arquivo não muda.

   Só manifest e ícones ficam em cache. Se um dia o desenho do ícone
   mudar, suba a versão do CACHE_NAME abaixo para limpar o cache
   antigo na ativação. */
const CACHE_NAME = 'myfinzy-app-v1';
const CORE = [
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE)),
  );
  // Sem skipWaiting aqui de propósito: a versão nova espera o toque
  // em Atualizar no aviso do app. Na primeira instalação não há
  // versão anterior segurando, então ela assume sozinha.
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const isCoreAsset =
    url.pathname === '/manifest.webmanifest' ||
    url.pathname.startsWith('/icons/');
  // Todo o resto vai direto para a rede, sem passar por cache:
  // navegação, APIs, dados financeiros e arquivos do Next.
  if (request.method !== 'GET' || !isCoreAsset) return;
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ??
        fetch(request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        }),
    ),
  );
});
