const appScope = new URL(self.registration.scope);
const defaultChatUrl = new URL("xyock.html", appScope).href;
const SHELL_CACHE = "xyock-pwa-shell-v21";
const APP_SHELL = [
  new URL("./", appScope).href,
  new URL("index.html", appScope).href,
  new URL("xyock.html", appScope).href,
  new URL("nyc-subway-3d.js", appScope).href,
  new URL("xyock-theme-worlds-3d.js", appScope).href,
  new URL("xyock-dialogs.js", appScope).href,
  new URL("help.html", appScope).href,
  new URL("download.html", appScope).href,
  new URL("favicon/app-icon-192.png", appScope).href,
  new URL("favicon/app-icon-512.png", appScope).href,
  new URL("favicon/app-icon-180.png", appScope).href
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith("xyock-pwa-shell-") && key !== SHELL_CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Navigation requests use network-first so the app stays current.
// A cached home page is used only when the network is unavailable.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      const freshRequest = new Request(request, { cache: "no-store" });
      const response = await fetch(freshRequest);
      if (response && response.ok) {
        const cache = await caches.open(SHELL_CACHE);
        cache.put(request, response.clone());
      }
      return response;
    } catch {
      const cache = await caches.open(SHELL_CACHE);
      return (await cache.match(request))
        || (await cache.match(new URL("index.html", appScope).href))
        || Response.error();
    }
  })());
});

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = String(payload.title || "xyock");
  const options = {
    body: String(payload.body || "Your response is ready"),
    icon: new URL("favicon/app-icon-192.png", appScope).href,
    badge: new URL("favicon/favicon-96x96.png", appScope).href,
    tag: payload.taskId ? "xyock-task-" + String(payload.taskId) : "xyock-response-ready",
    renotify: false,
    data: {
      url: String(payload.url || defaultChatUrl)
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const targetUrl = new URL(
    String(event.notification.data?.url || defaultChatUrl),
    appScope
  ).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin)) {
        if ("navigate" in client && client.url !== targetUrl) {
          await client.navigate(targetUrl);
        }
        return await client.focus();
      }
    }
    return await self.clients.openWindow(targetUrl);
  })());
});
