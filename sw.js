var CACHE_VERSION = 'castle-maps-v67';
var NETWORK_TIMEOUT_MS = 3000;
var APP_SCOPE = self.registration.scope;

function appUrl(path) {
  return new URL(path, APP_SCOPE).href;
}

var APP_SHELL = [
  appUrl('./'),
  appUrl('./index.html'),
  appUrl('./manifest.json'),
  appUrl('./sw.js'),
  appUrl('./castle-drive.js'),
  appUrl('./castle-cars.js'),
  appUrl('./castle-gametheme.js'),
  appUrl('./castle-radio.js'),
  appUrl('./castle-carphysics.js'),
  appUrl('./castle-rally.js'),
  appUrl('./castle-builder.js'),
  appUrl('./castle-vehicle.js'),
  appUrl('./icon-192.png'),
  appUrl('./icon-512.png'),
  appUrl('./icon-maskable-512.png'),
  appUrl('./apple-touch-icon.png')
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

function isVersionCache(key) {
  return /^castle-maps-v\d+(?:-\d+)?$/.test(key);
}

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(async function(keys) {
      var oldKeys = keys.filter(function(key) {
        return key.indexOf('castle-maps-') === 0 && key !== CACHE_VERSION && key !== MAP_CACHE;
      });
      // Carry the map library and fonts forward so an update doesn't break offline maps.
      var current = await caches.open(CACHE_VERSION);
      for (var i = 0; i < oldKeys.length; i++) {
        try {
          var old = await caches.open(oldKeys[i]);
          var requests = await old.keys();
          for (var j = 0; j < requests.length; j++) {
            var req = requests[j];
            if (MAP_LIBRARY.indexOf(req.url) !== -1 || FONT_ORIGINS.indexOf(new URL(req.url).origin) !== -1 || req.url === appUrl('./vendor/three.module.min.js')) {
              if (!(await current.match(req))) {
                var saved = await old.match(req);
                if (saved) await current.put(req, saved);
              }
            }
          }
        } catch (e) {}
      }
      await Promise.all(oldKeys.map(function(key) { return caches.delete(key); }));
      await self.clients.claim();
      var windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      windows.forEach(function(client) {
        client.postMessage({ type: 'CASTLE_VERSION', version: CACHE_VERSION });
      });
    })
  );
});

self.addEventListener('message', function(event) {
  if (!event.data || event.data.type !== 'CASTLE_GET_VERSION') return;
  var reply = { type: 'CASTLE_VERSION', version: CACHE_VERSION };
  if (event.ports && event.ports[0]) event.ports[0].postMessage(reply);
  else if (event.source) event.source.postMessage(reply);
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

var shellRequestSeq = 0;
var shellStoredSeq = {};

async function cachedShell(key, isIndex) {
  var cache = await caches.open(CACHE_VERSION);
  var found = await cache.match(key);
  if (!found && isIndex) found = await cache.match(appUrl('./'));
  if (found) return found;
  var keys = await caches.keys();
  for (var i = keys.length - 1; i >= 0; i--) {
    if (!isVersionCache(keys[i]) || keys[i] === CACHE_VERSION) continue;
    var other = await caches.open(keys[i]);
    found = await other.match(key);
    if (!found && isIndex) found = await other.match(appUrl('./'));
    if (found) return found;
  }
  return null;
}

function networkFirst(event, key, isIndex) {
  var request = event.request;
  var seq = ++shellRequestSeq;

  var network = (async function() {
    // Revalidate with the server: GitHub Pages otherwise allows 10 minutes of HTTP caching.
    var response = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (!cacheable(response)) return response;
    var body = await response.clone().arrayBuffer();
    function copy() {
      var headers = new Headers(response.headers);
      headers.delete('Content-Encoding');
      headers.delete('Content-Length');
      return new Response(body, { status: response.status, statusText: response.statusText, headers: headers });
    }
    try {
      if (!shellStoredSeq[key] || shellStoredSeq[key] < seq) {
        shellStoredSeq[key] = seq;
        var cache = await caches.open(CACHE_VERSION);
        if (isIndex) {
          await Promise.all([cache.put(appUrl('./index.html'), copy()), cache.put(appUrl('./'), copy())]);
        } else {
          await cache.put(key, copy());
        }
      }
    } catch (e) {}
    return response.redirected ? copy() : response;
  })();
  network.catch(function() {});

  var handled = (async function() {
    var timer;
    var timeout = new Promise(function(resolve) {
      timer = setTimeout(function() { resolve({ timedOut: true }); }, NETWORK_TIMEOUT_MS);
    });
    try {
      var result = await Promise.race([
        network.then(function(response) { return { response: response }; }, function() { return { failed: true }; }),
        timeout
      ]);
      clearTimeout(timer);
      if (result.response && result.response.ok) return result.response;
      var cached = await cachedShell(key, isIndex).catch(function() { return null; });
      if (cached) return cached;
      if (result.response) return result.response;
      if (result.timedOut) {
        try { return await network; } catch (e) {}
      }
      return Response.error();
    } finally {
      clearTimeout(timer);
    }
  })();

  event.respondWith(handled);
  event.waitUntil(network.then(function() {}, function() {}));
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

  if (request.mode === 'navigate' && !isIndex) return;

  if (isIndex || cleanUrl === appUrl('./manifest.json') || cleanUrl === appUrl('./sw.js') || cleanUrl === appUrl('./castle-drive.js') || cleanUrl === appUrl('./castle-carphysics.js') || cleanUrl === appUrl('./castle-rally.js')) {
    networkFirst(event, isIndex ? appUrl('./index.html') : cleanUrl, isIndex);
    return;
  }

  // Holiday/birthday specials and the 3D rally library load on demand only; cache on first request (lazy, not precached).
  if (cleanUrl === appUrl('./castle-holidays.js') || cleanUrl === appUrl('./vendor/three.module.min.js')) {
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
