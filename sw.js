/* "Service worker": guarda uma cópia do app no aparelho para ele
   abrir sem internet. Os seus dados NÃO passam por aqui.
   Primeiro tenta buscar a versão nova; sem internet, usa a cópia. */
const NOME_DA_COPIA = 'minhas-financas-v1';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest',
  'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(NOME_DA_COPIA).then(copia => copia.addAll(ARQUIVOS)));
});

self.addEventListener('fetch', evento => {
  if (evento.request.method !== 'GET') return;
  evento.respondWith(
    fetch(evento.request)
      .then(resposta => {
        if (resposta.ok) {
          const clone = resposta.clone();
          caches.open(NOME_DA_COPIA).then(copia => copia.put(evento.request, clone));
        }
        return resposta;
      })
      .catch(() => caches.match(evento.request, { ignoreSearch: true }))
  );
});
