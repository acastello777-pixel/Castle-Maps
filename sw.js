var CACHE_VERSION = 'castle-maps-v6';
var APP_SCOPE = self.registration.scope;

function appUrl(path) {
  return new URL(path, APP_SCOPE).href;
}

var APP_SHELL = [
  appUrl('./'),
  appUrl('./index.html'),
  appUrl('./manifest.json'),
  appUrl('./icon-192.png'),
  appUrl('./icon-512.png'),
  appUrl('./icon-maskable-512.png')
];

var FONT_ORIGINS = [
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function(cache) {
      return cache.addAll(APP_SHELL.map(function(url) {
        return new Request(url, { cache: 'reload' });
      }));
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.map(function(key) {
        if (key.indexOf('castle-maps-') === 0 && key !== CACHE_VERSION) return caches.delete(key);
        return Promise.resolve(false);
      }));
    }).then(function() {
      return self.clients.claim();
    })
  );
});

function cacheable(response) {
  return response && response.ok && response.type === 'basic';
}

function cacheableFont(response) {
  return response && (response.ok || response.type === 'opaque');
}

self.addEventListener('fetch', function(event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);

  // Cache Google Fonts stylesheets and woff2 files so Inter stays available offline.
  if (FONT_ORIGINS.indexOf(url.origin) !== -1) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(function(cache) {
        return cache.match(request).then(function(cached) {
          var fetched = fetch(request).then(function(response) {
            if (cacheableFont(response)) {
              cache.put(request, response.clone()).catch(function() {});
            }
            return response;
          }).catch(function() {
            return cached || Response.error();
          });
          return cached || fetched;
        });
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.href.indexOf(APP_SCOPE) !== 0) return;

  var cleanUrl = url.origin + url.pathname;
  var isIndex = cleanUrl === appUrl('./') || cleanUrl === appUrl('./index.html');

  if (request.mode === 'navigate' || isIndex) {
    if (!isIndex) return;
    var network = fetch(request);
    var handled = caches.open(CACHE_VERSION).then(function(cache) {
      return network.then(function(response) {
        if (cacheable(response)) {
          return cache.put(appUrl('./index.html'), response.clone()).catch(function() {}).then(function() {
            return response;
          });
        }
        if (response.status >= 500) {
          return cache.match(appUrl('./index.html')).then(function(cached) {
            return cached || response;
          });
        }
        return response;
      }).catch(function() {
        return cache.match(appUrl('./index.html')).then(function(cached) {
          return cached || cache.match(appUrl('./'));
        }).then(function(cached) {
          return cached || Response.error();
        });
      });
    });
    event.respondWith(handled);
    return;
  }

  if (APP_SHELL.indexOf(cleanUrl) === -1) return;

  event.respondWith(
    caches.open(CACHE_VERSION).then(function(cache) {
      return cache.match(cleanUrl).then(function(cached) {
        if (cached) return cached;
        return fetch(request).then(function(response) {
          if (!cacheable(response)) return response;
          return cache.put(cleanUrl, response.clone()).catch(function() {}).then(function() {
            return response;
          });
        });
      });
    })
  );
});
