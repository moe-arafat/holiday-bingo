// 2027 Bingo service worker: shows a notification when a push arrives.
// Pushes carry no data; the text comes from /api/push/latest.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let news = { title: "2027 Bingo", body: "Something changed on the board." };
      try {
        const response = await fetch("/api/push/latest", { credentials: "same-origin", cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          if (data && typeof data.title === "string" && typeof data.body === "string") news = data;
        }
      } catch {
        // Keep the plain message.
      }
      await self.registration.showNotification(news.title, {
        body: news.body,
        icon: "/icon.svg",
        badge: "/icon.svg",
        tag: "bingo-news",
        renotify: true,
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((client) => new URL(client.url).pathname === "/");
      if (open) return open.focus();
      return self.clients.openWindow("/");
    })(),
  );
});
