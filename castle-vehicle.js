/* Castle Maps: Vehicle fuel & range (castle-vehicle.js)
   Self-contained. Reads the existing MPG / Tank range inputs and the v42 fuel
   odometer, and adds fuel tracking, a minimal range ring, a calm low-fuel
   heads-up, a route fuel line and an EV mode. */
(function () {
  'use strict';
  if (window.CastleVehicle) return;

  var KEY = 'castle_maps_vehicle_v1';
  var ODO_KEY = 'castle_maps_fuel_odometer_v1';
  var MI = 1609.344;
  var GAL_L = 3.785411784;
  var DEFAULTS = { type: 'gas', mpg: 13.4, range: 250, evRange: 250, evEff: 30, lowPct: 15 };

  function readJson(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function writeJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function num(v, d) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : d; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hav(lon1, lat1, lon2, lat2) {
    var R = 6371008.8, p1 = lat1 * Math.PI / 180, p2 = lat2 * Math.PI / 180;
    var dp = p2 - p1, dl = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function ttKey() { try { return typeof TOMTOM_KEY !== 'undefined' ? TOMTOM_KEY : ''; } catch (e) { return ''; } }

  /* ---------------- state ---------------- */
  var S = null;
  function loadState() {
    var raw = readJson(KEY);
    var mpgEl = $('mpgInput'), rangeEl = $('rangeInput');
    var s = { v: 1, type: 'gas', mpg: DEFAULTS.mpg, range: DEFAULTS.range, evRange: DEFAULTS.evRange, evEff: DEFAULTS.evEff,
      lowPct: DEFAULTS.lowPct, gasUsedM: 0, evUsedM: 0, lastFill: null };
    if (raw && typeof raw === 'object') {
      s.type = raw.type === 'ev' ? 'ev' : 'gas';
      s.mpg = num(raw.mpg, s.mpg); s.range = num(raw.range, s.range);
      s.evRange = num(raw.evRange, s.evRange); s.evEff = num(raw.evEff, s.evEff);
      var lp = parseFloat(raw.lowPct); if (isFinite(lp)) s.lowPct = clamp(lp, 5, 40);
      s.gasUsedM = Math.max(0, Number(raw.gasUsedM) || 0);
      s.evUsedM = Math.max(0, Number(raw.evUsedM) || 0);
      s.lastFill = raw.lastFill || null;
      // The existing inputs stay the source of truth for gas MPG and range.
      if (mpgEl && num(mpgEl.value, 0)) s.mpg = num(mpgEl.value, s.mpg);
      if (rangeEl && num(rangeEl.value, 0) && s.type === 'gas') s.range = num(rangeEl.value, s.range);
    } else {
      // Migrate: keep the existing MPG / Tank range and the miles since the last refuel.
      if (mpgEl) s.mpg = num(mpgEl.value, s.mpg);
      if (rangeEl) s.range = num(rangeEl.value, s.range);
      var odo = readJson(ODO_KEY);
      if (odo && typeof odo.meters === 'number' && isFinite(odo.meters) && odo.meters > 0) s.gasUsedM = odo.meters;
    }
    return s;
  }
  function save() { writeJson(KEY, S); }
  function isEv() { return S.type === 'ev'; }
  function fullRange() { return isEv() ? S.evRange : S.range; }
  function usedM() { return isEv() ? S.evUsedM : S.gasUsedM; }
  function setUsedM(m) { m = Math.max(0, m); if (isEv()) S.evUsedM = m; else S.gasUsedM = m; }
  function remainingMi() { return Math.max(0, fullRange() - usedM() / MI); }
  function fraction() { return clamp(remainingMi() / fullRange(), 0, 1); }
  function lowLevel() { return fraction() * 100 <= S.lowPct + 1e-9; }
  // Keep the legacy odometer in step so the turn banner's "GAS ~N MI" agrees.
  function syncLegacyOdo() {
    if (isEv()) return;
    try {
      if (typeof cxFuelOdo !== 'undefined' && cxFuelOdo) {
        cxFuelOdo.meters = S.gasUsedM;
        if (typeof cxSaveFuelOdo === 'function') cxSaveFuelOdo();
        if (typeof refreshBannerGas === 'function') refreshBannerGas();
      } else writeJson(ODO_KEY, { meters: S.gasUsedM });
    } catch (e) {}
  }
  function syncInputs() {
    var mpgEl = $('mpgInput'), rangeEl = $('rangeInput');
    if (isEv()) {
      if (rangeEl && parseFloat(rangeEl.value) !== S.evRange) rangeEl.value = String(S.evRange);
    } else {
      if (mpgEl && parseFloat(mpgEl.value) !== S.mpg) mpgEl.value = String(S.mpg);
      if (rangeEl && parseFloat(rangeEl.value) !== S.range) rangeEl.value = String(S.range);
    }
  }

  /* ---------------- distance accumulation ---------------- */
  // Pure tracker so it can be unit tested: feed fixes, get meters driven.
  function createTracker() {
    var anchor = null, last = null, stationarySince = null;
    return {
      reset: function () { anchor = last = null; stationarySince = null; },
      fix: function (f) {
        // f: { lon, lat, time(ms), accuracy(m), speed(m/s or null) }
        if (!f || !isFinite(f.lon) || !isFinite(f.lat)) return { added: 0, moving: false };
        var acc = isFinite(f.accuracy) ? f.accuracy : 10;
        if (acc > 100) return { added: 0, moving: false, ignored: 'accuracy' };
        var speed = typeof f.speed === 'number' && isFinite(f.speed) && f.speed >= 0 ? f.speed : null;
        if (!anchor) { anchor = f; last = f; return { added: 0, moving: false }; }
        if (f.time < last.time) return { added: 0, moving: false, ignored: 'old' };
        var d = hav(anchor.lon, anchor.lat, f.lon, f.lat);
        var elapsed = Math.max(0, (f.time - anchor.time) / 1000);
        var threshold = Math.max(8, Math.min(25, acc * 0.6));
        var moving = speed !== null ? speed >= 1.5 : d >= threshold;
        var out = { added: 0, moving: moving };
        if (d >= threshold && (moving || d > Math.max(40, acc * 2))) {
          if (d <= Math.max(300, elapsed * 75)) { out.added = d; }  // ignore impossible jumps
          else out.ignored = 'jump';
          anchor = f; stationarySince = null;
        } else if (!moving) {
          if (!stationarySince) stationarySince = f.time;
          // Standing still: let the anchor follow slow drift so jitter never adds up.
          if (f.time - stationarySince > 5000) anchor = { lon: f.lon, lat: f.lat, time: f.time, accuracy: acc, speed: speed };
        }
        last = f;
        return out;
      }
    };
  }
  var tracker = createTracker();
  var motion = { lastFix: null, stillSince: null, promptShownFor: 0, stationCheckedFor: 0 };

  function onFix(pos) {
    if (!pos || !pos.coords) return;
    var c = pos.coords, now = Date.now();
    var ts = Number(pos.timestamp);
    var f = { lon: Number(c.longitude), lat: Number(c.latitude), time: isFinite(ts) && ts > 0 ? ts : now,
      accuracy: typeof c.accuracy === 'number' ? c.accuracy : 10,
      speed: typeof c.speed === 'number' && isFinite(c.speed) ? c.speed : null };
    motion.lastFix = { lon: f.lon, lat: f.lat, time: now, speed: f.speed };
    var r = tracker.fix(f);
    var movingNow = r.moving || r.added > 0 || (f.speed !== null && f.speed >= 1.5);
    if (movingNow) { motion.stillSince = null; clearTimeout(stationTimer); stationTimer = null; hideStationPrompt(); }
    else if (!motion.stillSince) {
      motion.stillSince = now;
      // One timer per stop; nothing runs while idle otherwise.
      clearTimeout(stationTimer);
      stationTimer = setTimeout(function () { stationTimer = null; checkStationStop(); }, 91000);
    }
    if (r.added > 0) {
      setUsedM(usedM() + r.added);
      save(); syncLegacyOdo();
      renderAll();
      checkLow();
      if (ring.visible && ring.follow) scheduleRingRefresh();
    }
  }

  /* ---------------- TomTom helpers ---------------- */
  var ttState = { prices: 'unknown', along: 'unknown' };
  function ttGet(url) {
    return fetch(url, { credentials: 'omit' }).then(function (res) {
      if (!res.ok) { var e = new Error('HTTP ' + res.status); e.status = res.status; throw e; }
      return res.json();
    });
  }
  function category() { return isEv() ? '7309' : '7311'; }
  function stationWord(plural) { return isEv() ? (plural ? 'chargers' : 'charger') : (plural ? 'gas stations' : 'gas station'); }

  function reachableRange(lon, lat, miles) {
    var key = ttKey(); if (!key || !(miles > 0.5)) return Promise.reject(new Error('skip'));
    var url = 'https://api.tomtom.com/routing/1/calculateReachableRange/' + lat.toFixed(6) + ',' + lon.toFixed(6) + '/json?key=' + encodeURIComponent(key);
    if (isEv()) {
      var kwh = miles / Math.max(0.1, S.evEff) * 100;
      // consumption per 100 km = kWh per mile * 1.609344
      url += '&energyBudgetInkWh=' + kwh.toFixed(2) + '&vehicleEngineType=electric&constantSpeedConsumptionInkWhPerHundredkm=50,' + (100 / Math.max(0.1, S.evEff) * 1.609344).toFixed(2);
      url = url.replace(/constantSpeedConsumptionInkWhPerHundredkm=[^&]*/, 'constantSpeedConsumptionInkWhPerHundredkm=50,' + (100 / Math.max(0.1, S.evEff) * 1.609344).toFixed(2));
    } else {
      var liters = miles / Math.max(0.1, S.mpg) * GAL_L;
      url += '&fuelBudgetInLiters=' + liters.toFixed(2) + '&vehicleEngineType=combustion&constantSpeedConsumptionInLitersPerHundredkm=50,' + (235.214583 / Math.max(0.1, S.mpg)).toFixed(2);
    }
    return ttGet(url).then(function (d) {
      var b = d && d.reachableRange && d.reachableRange.boundary;
      if (!Array.isArray(b) || b.length < 3) throw new Error('no boundary');
      var ring = b.map(function (p) { return [p.longitude, p.latitude]; });
      if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) ring.push(ring[0]);
      return ring;
    });
  }
  function circleRing(lon, lat, miles) {
    // Roads wander, so a straight-line circle is drawn at ~80% of the road range.
    var r = miles * MI * 0.8, pts = [], n = 128;
    var dLat = r / 111320, dLon = r / (111320 * Math.max(0.05, Math.cos(lat * Math.PI / 180)));
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2;
      pts.push([lon + Math.cos(a) * dLon, lat + Math.sin(a) * dLat]);
    }
    return pts;
  }
  function nearbyStations(lon, lat, radius) {
    var key = ttKey(); if (!key) return Promise.reject(new Error('nokey'));
    var url = 'https://api.tomtom.com/search/2/nearbySearch/.json?key=' + encodeURIComponent(key) +
      '&lat=' + lat.toFixed(6) + '&lon=' + lon.toFixed(6) + '&categorySet=' + category() + '&radius=' + Math.round(radius) + '&limit=20';
    return ttGet(url).then(function (d) { return (d.results || []).map(parseStation).filter(Boolean); });
  }
  function parseStation(r) {
    if (!r || !r.position) return null;
    var ds = r.dataSources || {};
    return {
      name: (r.poi && (r.poi.name)) || (isEv() ? 'Charger' : 'Gas station'),
      lon: r.position.lon, lat: r.position.lat,
      address: r.address && r.address.freeformAddress || '',
      dist: typeof r.dist === 'number' ? r.dist : null,
      fuelPriceId: ds.fuelPrice && ds.fuelPrice.id || null
    };
  }
  // Fuel prices: only if TomTom returns a fuelPrice id and the price call works.
  var priceCache = { at: 0, value: null, pending: null };
  function fuelPriceFor(id) {
    var key = ttKey();
    return ttGet('https://api.tomtom.com/search/2/fuelPrice.json?key=' + encodeURIComponent(key) + '&fuelPrice=' + encodeURIComponent(id)).then(function (d) {
      var fuels = d && d.fuels || [];
      var pick = null;
      fuels.forEach(function (f) {
        if (!f || !f.price || !(f.price.value > 0)) return;
        var t = String(f.type || '').toLowerCase();
        if (!pick || /regular|unlead|e10|95|92/.test(t)) pick = f;
      });
      if (!pick) return null;
      var v = Number(pick.price.value), unit = String(pick.price.volumeUnit || 'liter').toLowerCase(), cur = pick.price.currency || 'USD';
      var perGal = /gal/.test(unit) ? v : v * GAL_L;
      return { perGal: perGal, currency: cur };
    });
  }
  function lookupFuelPrice(lon, lat) {
    if (isEv()) return Promise.resolve(null);
    if (ttState.prices === 'no') return Promise.resolve(null);
    if (priceCache.value !== null && Date.now() - priceCache.at < 6 * 3600000) return Promise.resolve(priceCache.value || null);
    if (priceCache.pending) return priceCache.pending;
    priceCache.pending = nearbyStations(lon, lat, 15000).then(function (list) {
      var ids = list.filter(function (s) { return s.fuelPriceId; }).slice(0, 3);
      if (!ids.length) { ttState.prices = 'no'; return null; }
      return Promise.all(ids.map(function (s) { return fuelPriceFor(s.fuelPriceId).catch(function (e) { if (e.status === 403 || e.status === 401) ttState.prices = 'no'; return null; }); })).then(function (ps) {
        ps = ps.filter(Boolean);
        if (!ps.length) return null;
        ttState.prices = 'yes';
        ps.sort(function (a, b) { return a.perGal - b.perGal; });
        return ps[Math.floor(ps.length / 2)];
      });
    }).catch(function () { return null; }).then(function (v) {
      priceCache.value = v || false; priceCache.at = Date.now(); priceCache.pending = null;
      return v;
    });
    return priceCache.pending;
  }

  /* ---------------- route helpers ---------------- */
  function routeLine() {
    try { if (typeof activeRoute !== 'undefined' && activeRoute && typeof routeCoordsLine !== 'undefined' && routeCoordsLine && routeCoordsLine.length > 1) return routeCoordsLine; } catch (e) {}
    return null;
  }
  function routeMilesLeft() {
    var line = routeLine(); if (!line) return null;
    try { if (typeof getNavGeometry === 'function' && typeof cxProgress === 'function') { var g = getNavGeometry(); if (g) return Math.max(0, g.total - cxProgress()) / MI; } } catch (e) {}
    var t = 0; for (var i = 0; i < line.length - 1; i++) t += hav(line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
    return t / MI;
  }
  function routeRemainingPoints() {
    var line = routeLine(); if (!line) return null;
    var start = 0;
    try {
      if (typeof getNavGeometry === 'function' && typeof cxProgress === 'function') {
        var g = getNavGeometry();
        if (g && g.cum) { var p = cxProgress(); for (var i = 0; i < g.cum.length; i++) { if (g.cum[i] >= p) { start = i; break; } } }
      }
    } catch (e) {}
    return line.slice(Math.max(0, start));
  }
  function distToSegment(px, py, ax, ay, bx, by) {
    var kx = 111320 * Math.cos(py * Math.PI / 180), ky = 110540;
    var x = (px - ax) * kx, y = (py - ay) * ky, dx = (bx - ax) * kx, dy = (by - ay) * ky;
    var L = dx * dx + dy * dy, t = L ? clamp((x * dx + y * dy) / L, 0, 1) : 0;
    var ex = x - t * dx, ey = y - t * dy;
    return { d: Math.sqrt(ex * ex + ey * ey), t: t };
  }
  // Locate a station along a polyline: returns { off, along } in meters or null.
  function locateOnLine(pts, lon, lat, maxOff) {
    var best = null, cum = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var r = distToSegment(lon, lat, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      var seg = hav(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (!best || r.d < best.off) best = { off: r.d, along: cum + seg * r.t };
      cum += seg;
    }
    return best && best.off <= maxOff ? best : null;
  }
  function sampleAlong(pts, spacingM, maxN) {
    var out = [], cum = 0, next = 0, total = 0, i;
    for (i = 0; i < pts.length - 1; i++) total += hav(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    spacingM = Math.max(spacingM, total / Math.max(1, maxN - 1));
    cum = 0; next = 0;
    out.push(pts[0]);
    for (i = 0; i < pts.length - 1; i++) {
      var seg = hav(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      while (next + spacingM <= cum + seg) {
        next += spacingM;
        var t = seg ? (next - cum) / seg : 0;
        out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
      }
      cum += seg;
    }
    out.push(pts[pts.length - 1]);
    return out.slice(0, maxN + 1);
  }
  function dedupe(list) {
    var out = [];
    list.forEach(function (s) {
      if (!out.some(function (o) { return hav(o.lon, o.lat, s.lon, s.lat) < 40; })) out.push(s);
    });
    return out;
  }
  function stationsAhead() {
    var pts = routeRemainingPoints();
    var here = currentPos();
    if (pts && pts.length > 1) {
      // Along Route Search first; this key is not licensed for it (403), so fall back to
      // nearby searches spaced along the route, keeping stations close to the road.
      var reach = Math.max(3000, Math.min(remainingMi(), 60) * MI);
      var clipped = clipLine(pts, reach + 5000);
      var samples = sampleAlong(clipped, 4000, 7);
      return Promise.all(samples.map(function (p) { return nearbyStations(p[0], p[1], 2500).catch(function () { return []; }); })).then(function (lists) {
        var all = dedupe([].concat.apply([], lists));
        var res = [];
        all.forEach(function (s) {
          var loc = locateOnLine(clipped, s.lon, s.lat, 1200);
          if (loc && loc.along > 150) { s.along = loc.along; s.off = loc.off; res.push(s); }
        });
        res.sort(function (a, b) { return a.along - b.along; });
        return { mode: 'route', list: res };
      });
    }
    if (!here) return Promise.resolve({ mode: 'near', list: [] });
    return nearbyStations(here.lon, here.lat, 8000).then(function (list) {
      list.forEach(function (s) { s.dist = hav(here.lon, here.lat, s.lon, s.lat); });
      list.sort(function (a, b) { return a.dist - b.dist; });
      return { mode: 'near', list: dedupe(list) };
    }).catch(function () { return { mode: 'near', list: [] }; });
  }
  function clipLine(pts, maxM) {
    var out = [pts[0]], cum = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var seg = hav(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (cum + seg >= maxM) {
        var t = seg ? (maxM - cum) / seg : 0;
        out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
        return out;
      }
      out.push(pts[i + 1]); cum += seg;
    }
    return out;
  }
  function currentPos() {
    try { if (typeof userCoords !== 'undefined' && userCoords && isFinite(userCoords.lon)) return { lon: userCoords.lon, lat: userCoords.lat }; } catch (e) {}
    if (motion.lastFix) return { lon: motion.lastFix.lon, lat: motion.lastFix.lat };
    try { var c = map.getCenter(); return { lon: c.lng, lat: c.lat }; } catch (e) {}
    return null;
  }

  /* ---------------- UI: styles ---------------- */
  var CSS = [
    '#vehicleSection .cv-type{display:flex;gap:2px;padding:2px;border-radius:10px;background:rgba(var(--cm-ink-rgb,46,41,36),0.06);align-self:flex-start}',
    '#vehicleSection .cv-type button{appearance:none;border:0;background:transparent;color:var(--sheet-muted);font:400 12px var(--font-ui);padding:5px 14px;border-radius:8px;cursor:pointer;transition:background .35s ease,color .35s ease}',
    '#vehicleSection .cv-type button[aria-pressed="true"]{background:var(--sheet-bg,#fff);color:var(--sheet-ink);box-shadow:0 1px 3px rgba(0,0,0,.08)}',
    '#vehicleSection .cv-fuel{display:flex;flex-direction:column;gap:6px;padding:2px 0 0}',
    '#vehicleSection .cv-fuel-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '#vehicleSection .cv-readout{appearance:none;border:0;background:transparent;padding:4px 0;margin:0;text-align:left;cursor:pointer;color:var(--sheet-ink);font:400 13px var(--font-ui);font-variant-numeric:tabular-nums;letter-spacing:-.01em;display:flex;align-items:baseline;gap:8px;min-width:0}',
    '#vehicleSection .cv-readout .cv-pct{font-weight:500}',
    '#vehicleSection .cv-readout .cv-sub{color:var(--sheet-muted);font-size:12px}',
    '#vehicleSection .cv-readout.cv-low .cv-pct{color:var(--sheet-accent)}',
    '#vehicleSection .cv-bar{position:relative;height:2px;border-radius:2px;background:rgba(var(--cm-ink-rgb,46,41,36),0.10);overflow:hidden}',
    '#vehicleSection .cv-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:var(--sheet-ink);opacity:.55;transition:width .8s cubic-bezier(.22,.61,.36,1)}',
    '#vehicleSection .cv-bar.cv-low i{background:var(--sheet-accent);opacity:.8}',
    '#vehicleSection .cv-fill-btn{appearance:none;border:1px solid rgba(var(--cm-ink-rgb,46,41,36),0.16);background:transparent;color:var(--sheet-ink);font:400 12px var(--font-ui);padding:5px 12px;border-radius:999px;cursor:pointer;white-space:nowrap;transition:border-color .3s ease,opacity .3s ease}',
    '#vehicleSection .cv-fill-btn:active{opacity:.6}',
    '#vehicleSection .cv-fill-panel{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .45s cubic-bezier(.22,.61,.36,1),opacity .4s ease}',
    '#vehicleSection .cv-fill-panel.cv-open{grid-template-rows:1fr;opacity:1}',
    '#vehicleSection .cv-fill-inner{overflow:hidden;min-height:0}',
    '#vehicleSection .cv-fill-box{display:flex;flex-direction:column;gap:8px;padding:8px 0 2px}',
    '#vehicleSection .cv-slider-row{display:flex;align-items:center;gap:10px;font:400 12px var(--font-ui);color:var(--sheet-muted);font-variant-numeric:tabular-nums}',
    '#vehicleSection .cv-slider-row input[type=range]{flex:1;accent-color:var(--sheet-ink);height:20px;margin:0}',
    '#vehicleSection .cv-slider-row output{min-width:38px;text-align:right;color:var(--sheet-ink)}',
    '#vehicleSection .cv-fill-actions{display:flex;gap:14px;align-items:center}',
    '#vehicleSection .cv-link{appearance:none;border:0;background:transparent;padding:2px 0;color:var(--sheet-accent);font:400 12px var(--font-ui);cursor:pointer}',
    '#vehicleSection .cv-link.cv-muted{color:var(--sheet-muted)}',
    '#vehicleSection .cv-more{align-self:flex-start}',
    '#vehicleSection .cv-opts{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .45s cubic-bezier(.22,.61,.36,1),opacity .4s ease}',
    '#vehicleSection .cv-opts.cv-open{grid-template-rows:1fr;opacity:1}',
    '#vehicleSection .cv-opts>div{overflow:hidden;min-height:0}',
    '#vehicleSection .cv-opts-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-top:6px}',
    '#vehicleSection .cx-setting.cv-hide-legacy{display:none!important}',
    '#cvTripFuel{display:none;align-items:center;gap:6px;flex-wrap:wrap;margin:2px 0 0;font:400 12px var(--font-ui);color:var(--sheet-muted);font-variant-numeric:tabular-nums;letter-spacing:-.005em;transition:opacity .5s ease}',
    '#cvTripFuel.cv-show{display:flex}',
    '#cvTripFuel .cv-warn{color:var(--sheet-accent)}',
    '#cvTripFuel .cv-dot{opacity:.4}',
    '.cv-pill{position:fixed;left:50%;transform:translate(-50%,-6px);z-index:1200;max-width:min(92vw,420px);display:flex;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-radius:999px;background:rgba(255,255,255,.92);color:#2E2924;box-shadow:0 6px 24px rgba(0,0,0,.10),0 0 0 1px rgba(46,41,36,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);font:400 12.5px var(--font-ui,system-ui);opacity:0;pointer-events:none;transition:opacity .6s cubic-bezier(.22,.61,.36,1),transform .6s cubic-bezier(.22,.61,.36,1)}',
    '.cv-pill.cv-show{opacity:1;transform:translate(-50%,0);pointer-events:auto}',
    'body.night .cv-pill{background:rgba(24,20,16,.92);color:#EDE4D3;box-shadow:0 6px 24px rgba(0,0,0,.45),0 0 0 1px rgba(233,166,59,.14)}',
    '.cv-pill .cv-pill-text{display:flex;flex-direction:column;min-width:0;line-height:1.3}',
    '.cv-pill .cv-pill-main{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cv-pill .cv-pill-sub{font-size:11px;opacity:.62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cv-pill button{appearance:none;border:0;cursor:pointer;font:500 12px var(--font-ui,system-ui);border-radius:999px;padding:6px 11px;white-space:nowrap}',
    '.cv-pill .cv-pill-add{background:rgba(46,41,36,.08);color:inherit}',
    'body.night .cv-pill .cv-pill-add{background:rgba(233,166,59,.16);color:#E9A63B}',
    '.cv-pill .cv-pill-x{background:transparent;color:inherit;opacity:.5;padding:6px 8px;font-weight:400}',
    '.cv-pill .cv-pill-list{display:none}',
    'body.castle-drive-active .cv-pill{display:none!important}',
    '@media (prefers-reduced-motion:reduce){.cv-pill,#vehicleSection .cv-fill-panel,#vehicleSection .cv-opts,#vehicleSection .cv-bar i{transition:none}}'
  ].join('\n');

  /* ---------------- UI: vehicle block ---------------- */
  var ui = {};
  function buildVehicleUi() {
    var sec = $('vehicleSection'); if (!sec || $('cvFuel')) return;
    var style = document.createElement('style'); style.id = 'cvStyle'; style.textContent = CSS; document.head.appendChild(style);

    var type = document.createElement('div');
    type.className = 'cv-type'; type.setAttribute('role', 'group'); type.setAttribute('aria-label', 'Vehicle type');
    type.innerHTML = '<button type="button" data-cv-type="gas">Gas</button><button type="button" data-cv-type="ev">Electric</button>';
    var h = $('vehicleHeading');
    if (h && h.nextSibling) sec.insertBefore(type, h.nextSibling); else sec.appendChild(type);
    ui.type = type;
    type.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cv-type]'); if (!b) return;
      setType(b.getAttribute('data-cv-type'));
    });

    var fuel = document.createElement('div');
    fuel.className = 'cv-fuel'; fuel.id = 'cvFuel';
    fuel.innerHTML =
      '<div class="cv-fuel-row">' +
        '<button type="button" class="cv-readout" id="cvReadout" aria-label="Fuel left. Tap to show the range ring on the map">' +
          '<span class="cv-pct" id="cvPct"></span><span class="cv-sub" id="cvMi"></span></button>' +
        '<button type="button" class="cv-fill-btn" id="cvFillBtn">Filled up</button>' +
      '</div>' +
      '<div class="cv-bar" id="cvBar"><i id="cvBarFill"></i></div>' +
      '<div class="cv-fill-panel" id="cvFillPanel"><div class="cv-fill-inner"><div class="cv-fill-box">' +
        '<label class="cv-slider-row"><span id="cvSliderLabel">Full tank</span><input type="range" id="cvFillSlider" min="5" max="100" step="5" value="100" aria-label="How full after filling up"><output id="cvFillOut">100%</output></label>' +
        '<div class="cv-fill-actions"><button type="button" class="cv-link" id="cvFillSave">Save</button><button type="button" class="cv-link cv-muted" id="cvFillCancel">Cancel</button></div>' +
      '</div></div></div>';
    var grid = sec.querySelector('.settings-grid');
    if (grid && grid.nextSibling) sec.insertBefore(fuel, grid.nextSibling); else sec.appendChild(fuel);

    var more = document.createElement('button');
    more.type = 'button'; more.className = 'cv-link cv-muted cv-more'; more.id = 'cvMoreBtn'; more.textContent = 'More vehicle options';
    more.setAttribute('aria-expanded', 'false');
    var opts = document.createElement('div');
    opts.className = 'cv-opts'; opts.id = 'cvOpts';
    opts.innerHTML = '<div><div class="cv-opts-grid">' +
      '<label class="sheet-field" id="cvEffField"><span id="cvEffLabel">Efficiency (mi/kWh)</span><input id="cvEffInput" class="fuel-input" type="number" step="0.1" min="0.5" inputmode="decimal"></label>' +
      '<label class="sheet-field"><span>Low fuel alert at (%)</span><input id="cvLowInput" class="fuel-input" type="number" step="1" min="5" max="40" inputmode="numeric"></label>' +
      '</div></div>';
    sec.appendChild(more); sec.appendChild(opts);
    more.addEventListener('click', function () {
      var open = !opts.classList.contains('cv-open');
      opts.classList.toggle('cv-open', open); more.setAttribute('aria-expanded', String(open));
    });

    $('cvReadout').addEventListener('click', function () { toggleRing(); });
    $('cvFillBtn').addEventListener('click', function () { openFill(); });
    $('cvFillCancel').addEventListener('click', function () { closeFill(); });
    $('cvFillSave').addEventListener('click', function () { fillUp(parseFloat($('cvFillSlider').value) / 100); closeFill(); });
    $('cvFillSlider').addEventListener('input', function () {
      var v = Math.round(parseFloat(this.value));
      $('cvFillOut').textContent = v + '%';
      $('cvSliderLabel').textContent = v >= 100 ? (isEv() ? 'Full charge' : 'Full tank') : (isEv() ? 'Charged to' : 'Filled to');
    });
    $('cvEffInput').addEventListener('change', function () { S.evEff = num(this.value, S.evEff); this.value = String(S.evEff); save(); renderAll(); });
    $('cvLowInput').addEventListener('change', function () { var v = parseFloat(this.value); S.lowPct = isFinite(v) ? clamp(v, 5, 40) : 15; this.value = String(S.lowPct); save(); renderAll(); checkLow(); });

    ['mpgInput', 'rangeInput'].forEach(function (id) {
      var el = $(id); if (!el) return;
      el.addEventListener('change', function () { onLegacyInput(id); });
    });
    var legacy = $('cxFuelSettings'); if (legacy) legacy.classList.add('cv-hide-legacy');
    // The old "I refueled" link resets the legacy odometer; mirror it.
    var oldBtn = $('cxRefuelBtn');
    if (oldBtn) oldBtn.addEventListener('click', function () { if (!isEv()) { S.gasUsedM = 0; save(); renderAll(); } });
  }
  function onLegacyInput(id) {
    var mpgEl = $('mpgInput'), rangeEl = $('rangeInput');
    if (isEv()) {
      if (id === 'rangeInput') S.evRange = num(rangeEl.value, S.evRange);
    } else {
      S.mpg = num(mpgEl.value, S.mpg);
      S.range = num(rangeEl.value, S.range);
    }
    save(); renderAll(); renderTripFuel();
  }
  function setType(t) {
    t = t === 'ev' ? 'ev' : 'gas';
    if (t === S.type) return;
    S.type = t; save();
    syncInputs();
    try { if (typeof updateFuelSettings === 'function') updateFuelSettings(); } catch (e) {}
    syncLegacyOdo();
    hideLow(); hideStationPrompt(); lowState.armed = true;
    if (ring.visible) hideRing();
    priceCache.value = null; priceCache.at = 0;
    renderAll(); renderTripFuel();
  }
  function openFill() {
    var p = $('cvFillPanel'); if (!p) return;
    $('cvFillSlider').value = '100'; $('cvFillOut').textContent = '100%';
    $('cvSliderLabel').textContent = isEv() ? 'Full charge' : 'Full tank';
    p.classList.add('cv-open');
  }
  function closeFill() { var p = $('cvFillPanel'); if (p) p.classList.remove('cv-open'); }
  function fillUp(frac) {
    frac = clamp(isFinite(frac) ? frac : 1, 0.05, 1);
    setUsedM(fullRange() * (1 - frac) * MI);
    S.lastFill = { time: Date.now(), pct: Math.round(frac * 100), type: S.type };
    save(); syncLegacyOdo();
    lowState.armed = true; lowState.dismissed = false;
    hideLow(); hideStationPrompt();
    if (ring.visible) hideRing();
    renderAll(); renderTripFuel();
    try { if (typeof cxRenderFuel === 'function') cxRenderFuel(); } catch (e) {}
  }

  function renderAll() {
    if (!$('cvFuel')) return;
    var ev = isEv(), pct = Math.round(fraction() * 100), mi = remainingMi(), low = lowLevel();
    Array.prototype.forEach.call(ui.type.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cv-type') === S.type)); });
    var mpgLabel = $('mpgInput') && $('mpgInput').closest('label'), rangeLabel = $('rangeInput') && $('rangeInput').closest('label');
    if (mpgLabel) mpgLabel.style.display = ev ? 'none' : '';
    if (rangeLabel) { var sp = rangeLabel.querySelector('span'); if (sp) sp.textContent = ev ? 'Full charge range (mi)' : 'Tank range (mi)'; }
    $('cvEffField').style.display = ev ? '' : 'none';
    $('cvEffInput').value = String(S.evEff);
    $('cvLowInput').value = String(S.lowPct);
    $('cvPct').textContent = (ev ? 'Battery ' : 'Fuel ') + pct + '%';
    $('cvMi').textContent = '~' + Math.round(mi) + ' mi left';
    $('cvReadout').classList.toggle('cv-low', low);
    $('cvReadout').setAttribute('aria-label', (ev ? 'Battery ' : 'Fuel ') + pct + ' percent, about ' + Math.round(mi) + ' miles left. Tap to show the range ring on the map');
    $('cvBarFill').style.width = pct + '%';
    $('cvBar').classList.toggle('cv-low', low);
    $('cvFillBtn').textContent = ev ? 'Charged up' : 'Filled up';
  }

  /* ---------------- range ring ---------------- */
  var SRC = 'cv-range-src', FILL = 'cv-range-fill', LINE = 'cv-range-line';
  var ring = { visible: false, fadeTimer: null, refreshTimer: null, follow: true, token: 0, kind: null };
  function night() { return document.body.classList.contains('night'); }
  function ringColors() {
    return night() ? { line: '#E9A63B', fill: '#E9A63B', lineOp: 0.55, fillOp: 0.035 } : { line: '#2E2924', fill: '#2E2924', lineOp: 0.42, fillOp: 0.025 };
  }
  function ensureRingLayers() {
    if (typeof map === 'undefined' || !map || !map.isStyleLoaded || !map.isStyleLoaded()) return false;
    if (!map.getSource(SRC)) map.addSource(SRC, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    var c = ringColors();
    if (!map.getLayer(FILL)) map.addLayer({ id: FILL, type: 'fill', source: SRC, paint: { 'fill-color': c.fill, 'fill-opacity': 0, 'fill-opacity-transition': { duration: 1400 } } });
    if (!map.getLayer(LINE)) map.addLayer({ id: LINE, type: 'line', source: SRC, layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': c.line, 'line-width': 1, 'line-opacity': 0, 'line-opacity-transition': { duration: 1400 }, 'line-blur': 0.3 } });
    return true;
  }
  function setRingData(coords) {
    var src = map.getSource(SRC); if (!src) return;
    src.setData({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [coords] } });
  }
  function applyRingPaint(show) {
    var c = ringColors();
    try {
      map.setPaintProperty(LINE, 'line-color', c.line); map.setPaintProperty(FILL, 'fill-color', c.fill);
      map.setPaintProperty(LINE, 'line-opacity', show ? c.lineOp : 0);
      map.setPaintProperty(FILL, 'fill-opacity', show ? c.fillOp : 0);
    } catch (e) {}
  }
  function showRing(opts) {
    opts = opts || {};
    var here = currentPos(); if (!here) return Promise.resolve(false);
    if (!ensureRingLayers()) {
      return new Promise(function (res) { try { map.once('idle', function () { res(showRing(opts)); }); } catch (e) { res(false); } });
    }
    var miles = remainingMi(), token = ++ring.token;
    return reachableRange(here.lon, here.lat, miles).then(function (coords) { return { coords: coords, kind: 'tomtom' }; })
      .catch(function () { return { coords: circleRing(here.lon, here.lat, miles), kind: 'circle' }; })
      .then(function (r) {
        if (token !== ring.token) return false;
        ring.kind = r.kind;
        setRingData(r.coords);
        ring.visible = true;
        applyRingPaint(true);
        clearTimeout(ring.fadeTimer);
        ring.fadeTimer = setTimeout(hideRing, opts.holdMs || 12000);
        if (opts.fit !== false) fitRing(r.coords);
        return true;
      });
  }
  function fitRing(coords) {
    try {
      var b = new maplibregl.LngLatBounds(); coords.forEach(function (c) { b.extend(c); });
      map.fitBounds(b, { padding: { top: 120, bottom: 220, left: 40, right: 40 }, duration: 1600, pitch: map.getPitch(), bearing: map.getBearing(), maxZoom: 14 });
    } catch (e) {}
  }
  function hideRing() {
    clearTimeout(ring.fadeTimer);
    if (!ring.visible) return;
    ring.visible = false;
    applyRingPaint(false);
  }
  function toggleRing() {
    if (ring.visible) hideRing(); else showRing();
  }
  function scheduleRingRefresh() {
    clearTimeout(ring.refreshTimer);
    ring.refreshTimer = setTimeout(function () { if (ring.visible) showRing({ fit: false, holdMs: 12000 }); }, 20000);
  }

  /* ---------------- low-fuel heads-up ---------------- */
  var lowState = { armed: true, dismissed: false, shown: false, el: null };
  function pill(id) {
    var el = $(id);
    if (el) return el;
    el = document.createElement('div'); el.id = id; el.className = 'cv-pill'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
    placePills();
    return el;
  }
  function placePills() {
    var top = 12;
    try {
      var tb = $('turnBanner');
      if (tb && tb.classList.contains('active')) { var r = tb.getBoundingClientRect(); if (r.height > 0) top = r.bottom + 10; }
      else {
        var rp = $('routePanel');
        if (rp && rp.getAttribute('aria-hidden') === 'false') { var q = rp.getBoundingClientRect(); if (q.top < window.innerHeight * 0.5 && q.bottom > 0) top = q.bottom + 10; }
      }
    } catch (e) {}
    ['cvLowPill', 'cvStationPill'].forEach(function (id, i) {
      var el = $(id); if (el) el.style.top = (top + (i && $('cvLowPill') && $('cvLowPill').classList.contains('cv-show') ? 58 : 0)) + 'px';
    });
  }
  function chimeIfOn() {
    try { if (typeof voiceMode !== 'undefined' && voiceMode !== 'off' && typeof playChime === 'function') playChime('before-turn'); } catch (e) {}
  }
  function checkLow() {
    if (lowLevel()) {
      if (lowState.armed && !lowState.dismissed) showLow();
    } else {
      lowState.armed = true; lowState.dismissed = false;
      if (lowState.shown) hideLow();
    }
  }
  function fmtMi(m) { var mi = m / MI; return mi < 10 ? mi.toFixed(1) + ' mi' : Math.round(mi) + ' mi'; }
  function showLow() {
    lowState.armed = false;
    var el = pill('cvLowPill'); lowState.el = el;
    var pct = Math.round(fraction() * 100);
    var main = (isEv() ? 'Battery ' : 'Fuel ') + pct + '% · ~' + Math.round(remainingMi()) + ' mi left';
    el.innerHTML = '<div class="cv-pill-text"><span class="cv-pill-main">' + esc(main) + '</span><span class="cv-pill-sub">Looking for ' + stationWord(true) + '…</span></div>' +
      '<button type="button" class="cv-pill-x" aria-label="Dismiss">✕</button>';
    el.querySelector('.cv-pill-x').onclick = function () { lowState.dismissed = true; hideLow(); };
    el.classList.add('cv-show'); lowState.shown = true; placePills();
    chimeIfOn();
    stationsAhead().then(function (r) {
      if (!lowState.shown) return;
      var list = r.list.filter(function (s) { return r.mode === 'route' ? s.along <= remainingMi() * MI : s.dist <= remainingMi() * MI; });
      var sub = el.querySelector('.cv-pill-sub');
      if (!list.length) { sub.textContent = 'No ' + stationWord(true) + ' found within range'; return; }
      var s = list[0];
      var where = r.mode === 'route' ? fmtMi(s.along) + ' ahead' : fmtMi(s.dist) + ' away';
      sub.textContent = (r.mode === 'route' ? 'Next ' + stationWord(false) + ': ' : 'Nearest ' + stationWord(false) + ': ') + s.name + ' · ' + where;
      var add = document.createElement('button');
      add.type = 'button'; add.className = 'cv-pill-add'; add.id = 'cvLowAdd';
      add.textContent = routeLine() ? 'Add stop' : 'Route';
      add.onclick = function () { addStationStop(s); hideLow(); };
      el.insertBefore(add, el.querySelector('.cv-pill-x'));
      el._cvList = list;
    });
  }
  function hideLow() {
    var el = $('cvLowPill'); lowState.shown = false;
    if (el) el.classList.remove('cv-show');
  }
  function addStationStop(s) {
    try {
      var inputs = Array.from(stopsContainer.querySelectorAll('.stop-input'));
      if (!routeLine() || inputs.length < 2) {
        // Not routing: make the station the destination from your location.
        if (inputs[0] && !inputs[0].value.trim()) { inputs[0].value = 'Your location'; }
        var dest = inputs[inputs.length - 1];
        if (dest && dest.value.trim() && inputs.length >= 2) { addStop('', false); dest = stopsContainer.querySelectorAll('.stop-input')[stopsContainer.querySelectorAll('.stop-input').length - 1]; }
        dest.value = s.name; dest.dataset.lon = String(s.lon); dest.dataset.lat = String(s.lat);
        renumberStops(); calculateRoute();
        return;
      }
      if (typeof cxAddExitStop === 'function') {
        // Reuse the exit-stop insertion by placing the station on the route ourselves.
      }
      addStop(s.name, false);
      var wrapper = stopsContainer.lastElementChild, added = wrapper.querySelector('.stop-input');
      added.value = s.name; added.dataset.lon = String(s.lon); added.dataset.lat = String(s.lat);
      var wraps = Array.from(stopsContainer.querySelectorAll('.stop-wrapper'));
      var destWrap = wraps[wraps.length - 2];
      // Insert before the first later stop if we can tell order; otherwise before the destination.
      var before = destWrap;
      try {
        var g = getNavGeometry();
        if (g) {
          var mine = locateOnLine(routeCoordsLine, s.lon, s.lat, 5000);
          for (var i = 1; i < wraps.length - 1; i++) {
            var inp = wraps[i].querySelector('.stop-input');
            if (inp === added || !inp.dataset.lon) continue;
            var other = locateOnLine(routeCoordsLine, parseFloat(inp.dataset.lon), parseFloat(inp.dataset.lat), 5000);
            if (mine && other && other.along > mine.along) { before = wraps[i]; break; }
          }
        }
      } catch (e) {}
      if (before) stopsContainer.insertBefore(wrapper, before);
      renumberStops();
      try { markStopsDirty(); saveTripState(); } catch (e) {}
      calculateRoute();
    } catch (e) { console.error(e); }
  }

  /* ---------------- gas station stop prompt ---------------- */
  var stationPrompt = { shown: false, checking: false };
  var stationTimer = null;
  function checkStationStop() {
    if (stationPrompt.shown || stationPrompt.checking || !motion.stillSince || !motion.lastFix) return;
    var still = Date.now() - motion.stillSince;
    if (still < 90000) return;
    if (motion.stationCheckedFor === motion.stillSince) return;
    motion.stationCheckedFor = motion.stillSince;
    stationPrompt.checking = true;
    var p = motion.lastFix;
    nearbyStations(p.lon, p.lat, 120).then(function (list) {
      var near = list.some(function (s) { return hav(p.lon, p.lat, s.lon, s.lat) <= 90; });
      if (near && motion.stillSince && !stationPrompt.shown) showStationPrompt();
    }).catch(function () {}).then(function () { stationPrompt.checking = false; });
  }
  function showStationPrompt() {
    var el = pill('cvStationPill'); stationPrompt.shown = true;
    el.innerHTML = '<div class="cv-pill-text"><span class="cv-pill-main">' + (isEv() ? 'Charging stop?' : 'At a gas station?') + '</span><span class="cv-pill-sub">' + (isEv() ? 'Update your battery if you charged' : 'Update your fuel if you filled up') + '</span></div>' +
      '<button type="button" class="cv-pill-add" id="cvStationYes">' + (isEv() ? 'Charged up' : 'Filled up') + '</button>' +
      '<button type="button" class="cv-pill-x" aria-label="Dismiss">✕</button>';
    el.querySelector('#cvStationYes').onclick = function () { hideStationPrompt(); fillUp(1); };
    el.querySelector('.cv-pill-x').onclick = function () { hideStationPrompt(); };
    el.classList.add('cv-show'); placePills();
  }
  function hideStationPrompt() {
    var el = $('cvStationPill'); stationPrompt.shown = false;
    if (el) el.classList.remove('cv-show');
  }

  /* ---------------- trip fuel line ---------------- */
  function tripFuelEl() {
    var el = $('cvTripFuel'); if (el) return el;
    var sum = $('tripSummary'); if (!sum) return null;
    el = document.createElement('div'); el.id = 'cvTripFuel';
    var wrap = sum.closest('.sheet-summary-wrap') || sum.parentElement;
    wrap.appendChild(el);
    return el;
  }
  var tripToken = 0, lastTripKey = '';
  function tripFuelInfo() {
    var line = routeLine(); if (!line) return null;
    var miles = null;
    try { miles = activeRoute.miles; } catch (e) {}
    if (!(miles > 0)) miles = routeMilesLeft();
    var left = routeMilesLeft(); if (left == null) left = miles;
    var ev = isEv();
    var used = ev ? miles / Math.max(0.1, S.evEff) * 100 : miles / Math.max(0.1, S.mpg);
    var needStop = left > remainingMi() + 0.05;
    return { miles: miles, left: left, used: used, needStop: needStop, ev: ev };
  }
  function renderTripFuel() {
    var el = tripFuelEl(); if (!el) return;
    var info = tripFuelInfo();
    if (!info) { el.classList.remove('cv-show'); el.innerHTML = ''; lastTripKey = ''; return; }
    var parts = [];
    parts.push('<span>' + (info.ev ? info.used.toFixed(1) + ' kWh' : info.used.toFixed(1) + ' gal') + '</span>');
    parts.push('<span class="cv-dot">·</span>');
    parts.push(info.needStop ? '<span class="cv-warn">' + (info.ev ? 'Charging stop needed' : 'Fuel stop needed') + '</span>' : '<span>No ' + (info.ev ? 'charging' : 'fuel') + ' stop needed</span>');
    var base = parts.join('');
    var key = base + '|' + S.type;
    el.classList.add('cv-show');
    if (key !== lastTripKey || !el.dataset.cvCost) { el.innerHTML = base; el.dataset.cvCost = ''; }
    lastTripKey = key;
    if (!info.ev && ttState.prices !== 'no') {
      var here = currentPos(), token = ++tripToken;
      if (here) lookupFuelPrice(here.lon, here.lat).then(function (p) {
        if (token !== tripToken || !p || !(p.perGal > 0)) return;
        var cost = info.used * p.perGal;
        var txt = p.currency === 'USD' ? '$' + cost.toFixed(2) : cost.toFixed(2) + ' ' + p.currency;
        el.innerHTML = base + '<span class="cv-dot">·</span><span class="cv-cost">' + esc(txt) + '</span>';
        el.dataset.cvCost = '1';
      });
    }
  }

  /* ---------------- wiring ---------------- */
  function hookGps() {
    var tries = 0;
    (function wait() {
      try {
        if (typeof geolocate !== 'undefined' && geolocate && geolocate.on) {
          geolocate.on('geolocate', onFix);
          return;
        }
      } catch (e) {}
      if (++tries < 60) setTimeout(wait, 500);
    })();
  }
  function syncFromInputs() {
    var mpgEl = $('mpgInput'), rangeEl = $('rangeInput');
    if (!isEv() && mpgEl && rangeEl) {
      var m = num(mpgEl.value, S.mpg), r = num(rangeEl.value, S.range);
      if (m !== S.mpg || r !== S.range) { S.mpg = m; S.range = r; save(); renderAll(); }
    }
  }
  var tripQueued = false;
  function queueTripFuel() {
    if (tripQueued) return;
    tripQueued = true;
    setTimeout(function () { tripQueued = false; syncFromInputs(); renderTripFuel(); placePills(); }, 250);
  }
  function watchRoute() {
    // No polling: react to the trip summary being rewritten (route set, progress, cleared).
    try {
      var sum = $('tripSummary');
      if (sum && window.MutationObserver) new MutationObserver(queueTripFuel).observe(sum, { childList: true, characterData: true, subtree: true });
    } catch (e) {}
    try {
      var menu = $('mainMenuPanel');
      if (menu && window.MutationObserver) new MutationObserver(function () { syncFromInputs(); renderAll(); }).observe(menu, { attributes: true, attributeFilter: ['aria-hidden', 'class'] });
    } catch (e) {}
    window.addEventListener('resize', function () { if (lowState.shown || stationPrompt.shown) placePills(); });
    try {
      new MutationObserver(function () { if (ring.visible) applyRingPaint(true); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
    try { map.on('style.load', function () { if (ring.visible) { ring.visible = false; showRing({ fit: false }); } }); } catch (e) {}
  }
  function boot() {
    if (!$('vehicleSection')) return;
    S = loadState();
    save();
    syncInputs();
    syncLegacyOdo();
    buildVehicleUi();
    renderAll();
    hookGps();
    watchRoute();
    setTimeout(function () { renderTripFuel(); checkLow(); }, 2500);
  }

  window.CastleVehicle = {
    state: function () { return JSON.parse(JSON.stringify(S)); },
    fraction: fraction, remainingMi: remainingMi, lowLevel: lowLevel,
    feedFix: onFix, createTracker: createTracker,
    fillUp: fillUp, setType: setType,
    showRing: showRing, hideRing: hideRing, ring: ring,
    showLow: showLow, checkLow: checkLow, stationsAhead: stationsAhead,
    tripFuelInfo: tripFuelInfo, renderTripFuel: renderTripFuel,
    lookupFuelPrice: lookupFuelPrice, ttState: ttState,
    showStationPrompt: showStationPrompt, checkStationStop: checkStationStop, addStationStop: addStationStop,
    _motion: motion, haversine: hav
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
