var CACHE_VERSION = 'castle-maps-v18';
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
        if (key.indexOf('castle-maps-') === 0 && key !== CACHE_VERSION && key !== MAP_CACHE) return caches.delete(key);
        return Promise.resolve(false);
      }));
    }).then(function() {
      return self.clients.claim();
    })
  );
});

var MAP_CACHE = 'castle-maps-offline-v1';
var MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';
var MAP_LIBRARY = [
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'
];

function isMapResource(url) {
  return url.origin === 'https://tiles.openfreemap.org' || MAP_LIBRARY.indexOf(url.href) !== -1;
}

function vectorTileKey(href) {
  var m = /^https:\/\/tiles\.openfreemap\.org\/planet\/[^/]+\/(\d+)\/(\d+)\/(\d+)\.pbf$/.exec(href);
  return m ? m[1] + '/' + m[2] + '/' + m[3] : null;
}

async function alternateTile(cache, href) {
  var key = vectorTileKey(href);
  if (!key) return null;
  var requests = await cache.keys();
  for (var i = requests.length - 1; i >= 0; i--) {
    if (vectorTileKey(requests[i].url) === key) return await cache.match(requests[i]);
  }
  return null;
}

async function mapResource(event) {
  var request = event.request;
  var exists = await caches.has(MAP_CACHE);
  if (MAP_LIBRARY.indexOf(request.url) !== -1) {
    var appCache = await caches.open(CACHE_VERSION);
    var library = await appCache.match(request.url);
    if (library) return library;
    if (exists) {
      var savedLibrary = await (await caches.open(MAP_CACHE)).match(request.url);
      if (savedLibrary) return savedLibrary;
    }
    return fetch(request).then(function(response) {
      if (response && response.ok && response.type !== 'opaque') {
        event.waitUntil(appCache.put(request.url, response.clone()).catch(function() {}));
      }
      return response;
    });
  }
  if (!exists) return fetch(event.request);
  var cache = await caches.open(MAP_CACHE);
  var cached = await cache.match(request.url);
  var url = new URL(request.url);

  var metadata = url.pathname.indexOf('/styles/') === 0 || url.pathname === '/planet' || url.pathname === '/planet/';
  var essential = metadata || MAP_LIBRARY.indexOf(url.href) !== -1 ||
    url.pathname.indexOf('/sprites/') === 0 || url.pathname.indexOf('/fonts/') === 0;

  function fetchAndStore() {
    return fetch(request).then(function(response) {
      if (exists && essential && response && response.ok && response.type !== 'opaque') {
        // Keep metadata aligned with a saved route; don't create a saved-map cache just by browsing.
        var saving = caches.has(MAP_CACHE).then(function() {
          return response.clone().arrayBuffer();
        }).then(function(buf) {
          var headers = new Headers(response.headers);
          headers.set('X-Castle-Bytes', String(buf.byteLength));
          headers.delete('Content-Encoding');
          headers.delete('Content-Length');
          return cache.put(request.url, new Response(buf, { status: response.status, statusText: response.statusText, headers: headers }));
        }).catch(function() {});
        event.waitUntil(saving);
      }
      return response;
    });
  }

  if (cached && !metadata) return cached;

  var network = fetchAndStore();
  async function fallback() {
    var found = cached || await alternateTile(cache, request.url);
    return found || Response.error();
  }
  if (!cached) {
    try {
      var response = await network;
      if (response && !response.ok && response.type !== 'opaque') {
        var alternate = await alternateTile(cache, request.url);
        if (alternate) return alternate;
      }
      return response;
    } catch (e) {
      return await fallback();
    }
  }
  event.waitUntil(network.then(function() {}, function() {}));
  return await Promise.race([
    network.then(function(r) { return r && r.ok ? r : cached; }).catch(function() { return cached; }),
    new Promise(function(resolve) { setTimeout(function() { resolve(cached); }, 3500); })
  ]);
}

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

  if (isMapResource(url)) {
    event.respondWith(mapResource(event));
    return;
  }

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
