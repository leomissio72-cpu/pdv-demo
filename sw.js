/* Service worker do PDV do Depósito: só recebe e mostra notificações push (não guarda páginas). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let dados = {};
  try { dados = event.data ? event.data.json() : {}; } catch { dados = { title: "PDV do Depósito", body: event.data ? event.data.text() : "" }; }
  const titulo = dados.title || "PDV do Depósito";
  event.waitUntil(self.registration.showNotification(titulo, {
    body: dados.body || "",
    icon: "/pdv-demo/icone-192.png",
    badge: "/pdv-demo/icone-192.png",
    tag: dados.tag || undefined,
    renotify: Boolean(dados.tag),
    data: { tela: dados.tela || "" },
    lang: "pt-BR",
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const tela = (event.notification.data && event.notification.data.tela) || "";
  const url = tela ? `/pdv-demo/?tela=${encodeURIComponent(tela)}` : "/pdv-demo/";
  event.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of abertas) {
      if (new URL(c.url).origin === self.location.origin) {
        c.postMessage({ tipo: "abrir-tela", tela });
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});
