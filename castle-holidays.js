/* Castle Maps: holiday and birthday intro specials (COD-112).
   Loaded on demand by the small #castleHolidaysBoot hook in index.html, only when:
   - today (local date) is a special day or the saved birthday, or a debug override is set, and the intro plays;
   - the first-run "When's your birthday?" card is due (after the intro / What's new);
   - the Birthday menu row is tapped.
   On a normal day with the birthday already answered, this file is never requested.
   Everything here is additive: it adds layers to the existing campfire intro and never edits its code.

   Debug override (for testing), checked before the real date:
     URL param   ?holiday=newyear | newyearseve | valentine | patrick | easter | july4 | halloween |
                          thanksgiving | christmaseve | christmas | birthday | none
     localStorage castle_maps_holiday_debug = same values ("none" turns specials off).
   Optional ?holidayDate=YYYY-MM-DD pretends today is that date (also for the birthday check).
   API: window.CastleHolidays = { plan, openBirthdayEditor, showBirthdayCard, stop }. */
(function () {
  'use strict';
  if (window.CastleHolidays && window.CastleHolidays.__v) return;

  var BDAY_KEY = 'castle_maps_birthday_v1';
  var NS = 'http://www.w3.org/2000/svg';
  var boot = window.CastleHolidaysBoot || {};
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function readBirthday() {
    var raw = lsGet(BDAY_KEY);
    if (raw == null) return null;
    if (raw === 'skipped' || raw === '"skipped"') return 'skipped';
    try { var o = JSON.parse(raw); if (o && o.m >= 1 && o.m <= 12 && o.d >= 1 && o.d <= 31) return { m: o.m, d: o.d }; } catch (e) {}
    return 'skipped';
  }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MSHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function daysIn(m) { return [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || 31; }

  // ---------------------------------------------------------------- scene state
  var scene = null; // active intro special

  function splashAlive(s) { return !!s && s.isConnected && !s.classList.contains('hide'); }
  function isNight(s) { return s.getAttribute('data-period') !== 'day'; }

  function svgPoint(svg, x, y) {
    // SVG user units -> CSS pixels relative to the splash screen.
    var vb = svg.viewBox && svg.viewBox.baseVal;
    var r = svg.getBoundingClientRect();
    if (!vb || !vb.width || !r.width) return { x: x, y: y, k: 1 };
    var k = r.width / vb.width; // preserveAspectRatio slice keeps aspect; width fits on phones
    var ky = r.height / vb.height;
    if (ky > k) k = ky;
    var ox = r.left - (vb.x * k) + (r.width - vb.width * k) / 2;
    var oy = r.top - (vb.y * k) + (r.height - vb.height * k) / 2;
    var sr = svg.parentNode.getBoundingClientRect();
    return { x: ox + x * k - sr.left, y: oy + y * k - sr.top, k: k };
  }

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------------------------------------------------------------- SVG additions
  function backLayer(svg) {
    var bg = svg.querySelector('#camp-background');
    if (!bg) return null;
    var g = svg.querySelector('#castle-holiday-back');
    if (!g) {
      g = el('g', { id: 'castle-holiday-back', 'pointer-events': 'none', opacity: '0' });
      // After the landscape (opaque hills) but before the tent, so it sits in the background.
      var tent = bg.querySelector('#camp-tent');
      if (tent) bg.insertBefore(g, tent); else bg.appendChild(g);
    }
    return g;
  }
  function tentLayer(svg) {
    var tent = svg.querySelector('#camp-tent');
    if (!tent) return null;
    var g = tent.querySelector('#castle-holiday-tent');
    if (!g) g = el('g', { id: 'castle-holiday-tent', 'pointer-events': 'none', opacity: '0' }, tent);
    return g;
  }
  function frontLayer(svg) {
    var g = svg.querySelector('#castle-holiday-front');
    if (!g) {
      g = el('g', { id: 'castle-holiday-front', 'pointer-events': 'none', opacity: '0' });
      svg.appendChild(g);
    }
    return g;
  }

  function easterArt(svg, night) {
    var g = backLayer(svg);
    if (!g) return null;
    var hill = night ? '#211B15' : '#CFAF8E';
    var hill2 = night ? '#2E251D' : '#DCC3A5';
    var edge = night ? '#A9875C' : '#A9785A';
    var sil = night ? '#0E0B08' : '#5E4030';
    var glow = night ? '#F6C98A' : '#F2A96A';
    g.innerHTML =
      '<defs>' +
        '<radialGradient id="castle-easter-dawn"><stop offset="0" stop-color="' + (night ? '#FFE2B0' : '#FFE3B8') + '" stop-opacity="' + (night ? '.78' : '.95') + '"/><stop offset=".3" stop-color="' + glow + '" stop-opacity="' + (night ? '.48' : '.65') + '"/><stop offset=".65" stop-color="' + glow + '" stop-opacity="' + (night ? '.18' : '.28') + '"/><stop offset="1" stop-color="' + glow + '" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="castle-easter-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--camp-hill)"/><stop offset=".72" style="stop-color:var(--camp-ground)"/><stop offset="1" style="stop-color:var(--camp-ground)" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="castle-easter-tomb-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (night ? '#FFE8B8' : '#FFF8E6') + '"/><stop offset="1" stop-color="' + (night ? '#D9A968' : '#F3D7AC') + '"/></linearGradient>' +
      '</defs>' +
      // Sunrise behind the distant hill.
      '<ellipse cx="39" cy="265" rx="86" ry="76" fill="url(#castle-easter-dawn)" stroke="none"/>' +
      '<circle cx="36" cy="270" r="17" fill="' + (night ? '#F3D3A0' : '#F8D4A8') + '" opacity="' + (night ? '.55' : '.8') + '" stroke="none"/>' +
      // A low distant ridge carries both the cross and the tomb, above the trees.
      '<path d="M0 298 C18 294 44 295 62 296 C80 294 98 296 116 299 L112 304 C88 303 40 304 0 304 Z" fill="' + hill2 + '" stroke="none"/>' +
      '<path id="castle-easter-hill" d="M0 302 C12 300 17 282 27 272 C32 266 41 265 47 271 C57 280 62 295 76 301 Z" fill="' + hill + '" stroke="' + edge + '" stroke-width=".9" stroke-linejoin="round"/>' +
      '<path id="castle-easter-cross" d="M35.2 268 L35.2 234 L26.5 234 L26.5 230.8 L35.2 230.8 L35.2 219 L38.6 219 L38.6 230.8 L47.3 230.8 L47.3 234 L38.6 234 L38.6 268 Z" fill="' + sil + '" stroke="' + (night ? '#C9A878' : sil) + '" stroke-width="' + (night ? '.65' : '.3') + '" stroke-linejoin="round"/>' +
      // Beside the hill: an empty rock tomb, with its round stone rolled to the side.
      '<g id="castle-easter-tomb" transform="translate(158 0) scale(-1 1)">' +
        '<path d="M58 302 L60 286 C61 276 67 270 76 269 C86 268 94 274 97 283 L102 302 Z" fill="' + hill2 + '" stroke="' + edge + '" stroke-width=".9" stroke-linejoin="round"/>' +
        '<path d="M66 269 L70 276 M91 276 L87 280 M62 291 L65 289" fill="none" stroke="' + edge + '" stroke-width=".6" opacity=".65"/>' +
        '<path d="M70 302 L70 286 C70 273 85 273 85 286 L85 302 Z" fill="url(#castle-easter-tomb-light)" stroke="' + sil + '" stroke-width=".9"/>' +
        '<path d="M72.5 302 L72.5 286.5 C72.5 277.5 82.5 277.5 82.5 286.5 L82.5 302 Z" fill="' + (night ? '#3C2D1D' : '#8A654B') + '" stroke="none" opacity=".55"/>' +
        '<circle cx="105" cy="295.5" r="6.5" fill="' + (night ? '#4A3C2E' : '#E8D6BA') + '" stroke="' + sil + '" stroke-width=".9"/>' +
        '<path d="M101.5 294 A4 4 0 0 1 107.5 292" fill="none" stroke="' + edge + '" stroke-width=".7"/>' +
      '</g>' +
      '<path d="M0 302.3 C28 301 62 302.5 113 302.2" fill="none" stroke="' + edge + '" stroke-width=".8" opacity=".7"/>';
    return g;
  }

  function christmasTent(svg, night) {
    var g = tentLayer(svg);
    if (!g) return null;
    // String lights following the tent's front edges and the side ridge.
    var pts = [];
    function line(x1, y1, x2, y2, n) { for (var i = 0; i <= n; i++) { var t = i / n; pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]); } }
    line(80, 335, 150, 247, 6);
    line(152, 247, 223, 231, 5);
    line(226, 232, 298, 320, 6);
    var cols = ['#FFD27A', '#E86A5A', '#8FD18A', '#FFD27A', '#F4A6C1'];
    var s = '<path d="M80 335 L151 245 L224 230 L300 321" fill="none" stroke="' + (night ? '#C9B48A' : '#7A5A3C') + '" stroke-width=".7" opacity=".7"/>';
    pts.forEach(function (p, i) {
      var c = cols[i % cols.length];
      var y = p[1] + 3.2;
      s += '<circle class="castle-xmas-bulb" cx="' + p[0].toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.6" fill="' + c + '" opacity="' + (night ? '.22' : '.14') + '" stroke="none"/>';
      s += '<circle class="castle-xmas-bulb" cx="' + p[0].toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.7" fill="' + c + '" stroke="none"/>';
    });
    g.innerHTML = s;
    return g;
  }

  function christmasTree(svg, night) {
    var g = frontLayer(svg);
    if (!g) return null;
    var green = night ? '#2F4A36' : '#4F7A55';
    var edge = night ? '#8FB08A' : '#2F5236';
    g.innerHTML =
      '<g transform="translate(331 446)">' +
        '<ellipse cx="0" cy="1" rx="17" ry="3" fill="#000" opacity=".18" stroke="none"/>' +
        '<path d="M-2.5 -4 L2.5 -4 L2.5 1 L-2.5 1 Z" fill="#6B4A30" stroke="none"/>' +
        '<path d="M0 -46 L-9 -32 L-5.5 -32 L-13 -19 L-8 -19 L-17 -5 L17 -5 L8 -19 L13 -19 L5.5 -32 L9 -32 Z" fill="' + green + '" stroke="' + edge + '" stroke-width=".9" stroke-linejoin="round"/>' +
        '<path d="M-1.6 -50.5 L0 -54 L1.6 -50.5 L5 -49.6 L1.6 -48.4 L0 -45 L-1.6 -48.4 L-5 -49.6 Z" fill="#FFD27A" stroke="none"/>' +
        '<g stroke="none">' +
          '<circle cx="-4" cy="-27" r="1.5" fill="#E86A5A"/><circle cx="4.5" cy="-22" r="1.5" fill="#FFD27A"/>' +
          '<circle cx="-7" cy="-14" r="1.6" fill="#FFD27A"/><circle cx="1" cy="-16" r="1.5" fill="#E86A5A"/><circle cx="7.5" cy="-11" r="1.5" fill="#F4A6C1"/>' +
          '<circle cx="-11" cy="-8" r="1.5" fill="#8FD18A"/><circle cx="11" cy="-7.5" r="1.5" fill="#FFD27A"/>' +
        '</g>' +
      '</g>';
    return g;
  }

  function pumpkin(svg, night) {
    var g = frontLayer(svg);
    if (!g) return null;
    g.innerHTML =
      '<g transform="translate(40 440)">' +
        '<ellipse cx="0" cy="1" rx="19" ry="3.2" fill="#000" opacity=".2" stroke="none"/>' +
        '<ellipse cx="0" cy="-13" rx="24" ry="17" fill="#E08A3C" opacity="' + (night ? '.16' : '.08') + '" stroke="none"/>' +
        '<ellipse cx="0" cy="-11" rx="15" ry="11.5" fill="#D8742E" stroke="#6E3A17" stroke-width=".9"/>' +
        '<path d="M-7 -21.2 C-9 -16 -9 -6 -7 -1.2 M7 -21.2 C9 -16 9 -6 7 -1.2 M0 -22.3 L0 -0.2" fill="none" stroke="#6E3A17" stroke-width=".6" opacity=".55"/>' +
        '<path d="M-1.6 -21.5 C-2 -25 -0.5 -26.5 1.8 -26.2 L1.2 -21.6 Z" fill="#5E6B34" stroke="#3E4A22" stroke-width=".6"/>' +
        '<g fill="#FFD27A" stroke="none" class="castle-pumpkin-glow">' +
          '<path d="M-9 -14 L-4.5 -14 L-6.8 -9.6 Z"/><path d="M4.5 -14 L9 -14 L6.8 -9.6 Z"/>' +
          '<path d="M-8.5 -6.2 L-5.5 -4 L-2.8 -6.4 L0 -4 L2.8 -6.4 L5.5 -4 L8.5 -6.2 L6.5 -2.6 Q0 -0.6 -6.5 -2.6 Z"/>' +
        '</g>' +
      '</g>';
    return g;
  }

  function eggs(svg) {
    var g = frontLayer(svg);
    if (!g) return null;
    function egg(x, y, c, rot) {
      return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">' +
        '<ellipse cx="0" cy="0" rx="5" ry="6.6" fill="' + c + '" stroke="#8A6A55" stroke-width=".6" stroke-opacity=".55"/>' +
        '<path d="M-4.6 -0.5 Q-2.3 -2.4 0 -0.5 T4.6 -0.5" fill="none" stroke="#FFFFFF" stroke-width=".9" opacity=".75"/>' +
        '</g>';
    }
    g.innerHTML = egg(30, 438, '#F6C6D0', -12) + egg(41, 441, '#C9E4C5', 8) + egg(35, 432, '#F8E3A8', 0) +
      egg(326, 440, '#CFE0F5', 10) + egg(337, 437, '#E3D2F0', -8);
    return g;
  }

  // ---------------------------------------------------------------- greeting
  function addGreeting(screen, text, night, kind) {
    var d = document.createElement('div');
    d.id = 'castleHolidayGreeting';
    d.setAttribute('aria-hidden', 'true');
    d.textContent = text;
    var color = night ? '#F1E3C6' : '#4A3426';
    if (kind === 'patrick') color = night ? '#BFE3B0' : '#2F6B3A';
    if (kind === 'valentine') color = night ? '#F4C2CC' : '#9C3B4E';
    if (kind === 'halloween') color = night ? '#F6C58E' : '#8A4516';
    d.style.cssText = 'position:absolute;left:50%;top:max(26px,calc(env(safe-area-inset-top,0px) + 22px));' +
      'transform:translate(-50%,-6px);z-index:3;pointer-events:none;white-space:nowrap;' +
      'font-family:"EB Garamond",Georgia,serif;font-weight:400;font-size:clamp(17px,4.8vw,22px);letter-spacing:.22em;' +
      'padding-left:.22em;text-transform:none;color:' + color + ';opacity:0;' +
      'text-shadow:0 1px 14px ' + (night ? 'rgba(0,0,0,.55)' : 'rgba(255,250,240,.8)') + ';' +
      'transition:opacity 1.4s cubic-bezier(.22,1,.36,1),transform 1.6s cubic-bezier(.22,1,.36,1);';
    screen.appendChild(d);
    return d;
  }

  // ---------------------------------------------------------------- particles (canvas, capped pool)
  function makeCanvas(screen) {
    var c = document.createElement('canvas');
    c.id = 'castleHolidayCanvas';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0;transition:opacity 1.2s cubic-bezier(.22,1,.36,1);';
    var cap = screen.querySelector('.splash-caption');
    if (cap && cap.parentNode === screen.querySelector('.splash-frame')) screen.querySelector('.splash-frame').appendChild(c);
    else screen.appendChild(c);
    return c;
  }

  function startScene(plan) {
    // introfix builds the map first and starts the intro through this gate; wait for it when present.
    if (window.CastleIntroGate && !window.CastleIntroGate.released() && !window.CastleSkipIntro) {
      window.CastleIntroGate.hold(function () { startScene(plan); });
      return;
    }
    var screen = document.getElementById('splashScreen');
    var svg = document.getElementById('cm-emblem');
    if (!splashAlive(screen) || !svg || window.CastleSkipIntro) return;
    if (scene) return;
    var kind = plan.kind;
    var night = isNight(screen);
    var S = scene = { kind: kind, screen: screen, svg: svg, raf: 0, parts: [], dead: false, t0: performance.now(), fades: [] };
    screen.setAttribute('data-holiday', kind);

    // Static art
    if (kind === 'easter') { var eg = easterArt(svg, night); if (eg) S.fades.push(eg); eggs(svg); S.fades.push(svg.querySelector('#castle-holiday-front')); }
    if (kind === 'christmas' || kind === 'christmaseve') {
      // The intro already hangs its own string lights on the tent all December; only add ours if absent.
      if (!svg.querySelector('#camp-string-lights')) { var ct = christmasTent(svg, night); if (ct) S.fades.push(ct); }
      christmasTree(svg, night); S.fades.push(svg.querySelector('#castle-holiday-front'));
    }
    if (kind === 'halloween') {
      pumpkin(svg, night); S.fades.push(svg.querySelector('#castle-holiday-front'));
      if (night) {
        var moon = svg.querySelector('#camp-moon');
        if (moon) {
          var defs = svg.querySelector('defs');
          if (defs && !svg.querySelector('#castle-halloween-glow')) {
            var rg = el('radialGradient', { id: 'castle-halloween-glow' }, defs);
            el('stop', { offset: '0', 'stop-color': '#F59A3A', 'stop-opacity': '.85' }, rg);
            el('stop', { offset: '.42', 'stop-color': '#EE7F2C', 'stop-opacity': '.5' }, rg);
            el('stop', { offset: '.72', 'stop-color': '#E8742A', 'stop-opacity': '.18' }, rg);
            el('stop', { offset: '1', 'stop-color': '#E8742A', 'stop-opacity': '0' }, rg);
          }
          S.moonGlow = el('circle', { r: '64', fill: 'url(#castle-halloween-glow)', opacity: '0', stroke: 'none', id: 'castle-halloween-moon' });
          moon.insertBefore(S.moonGlow, moon.firstChild);
        }
      } else {
        screen.style.setProperty('--castle-halloween-day', '1');
      }
    }

    // Greeting
    var text = plan.greeting;
    S.greet = addGreeting(screen, text, night, kind);

    // Canvas particles
    var W = screen.clientWidth || window.innerWidth, H = screen.clientHeight || window.innerHeight;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cv = S.canvas = makeCanvas(screen);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.W = W; S.H = H; S.ctx = ctx;

    var skyBottom = svgPoint(svg, 0, 300).y; // particles in the sky fade before the hills/tent
    S.skyBottom = skyBottom;
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var P = S.parts;
    var i;
    if (kind === 'christmas' || kind === 'christmaseve') {
      for (i = 0; i < 46; i++) P.push({ type: 'snow', x: rnd(0, W), y: rnd(-H * .2, H), r: rnd(1, 2.4), v: rnd(18, 34), ph: rnd(0, 6.28), sw: rnd(6, 14) });
    } else if (kind === 'valentine') {
      for (i = 0; i < 14; i++) P.push({ type: 'heart', x: rnd(W * .05, W * .95), y: rnd(0, H), s: rnd(7, 12), v: rnd(16, 28), ph: rnd(0, 6.28), sw: rnd(8, 18), a: rnd(.45, .8) });
    } else if (kind === 'patrick') {
      for (i = 0; i < 9; i++) P.push({ type: 'shamrock', x: rnd(W * .05, W * .95), y: rnd(-H * .1, H), s: rnd(5, 8.5), v: rnd(14, 24), ph: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-.5, .5), a: rnd(.35, .6) });
    } else if (kind === 'thanksgiving') {
      for (i = 0; i < 16; i++) P.push({ type: 'leaf', x: rnd(0, W), y: rnd(-H * .2, H), s: rnd(5, 9), v: rnd(22, 38), ph: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-1.2, 1.2), c: ['#C8703A', '#D9A441', '#A8462E', '#B8863B'][i % 4] });
    } else if (kind === 'halloween') {
      for (i = 0; i < 4; i++) P.push({ type: 'bat', x: W * (0.05 + i * 0.27) + rnd(-15, 15), y: H * (.07 + (i % 2) * .07) + rnd(0, 20), s: rnd(8, 11), v: rnd(22, 34), ph: rnd(0, 6.28) });
    } else if (kind === 'birthday') {
      var bc = night ? ['#F2C46D', '#F4E6C8', '#E9A63B', '#FFF6E3', '#D98C6A'] : ['#C9A24A', '#E7A6B4', '#9DBBD9', '#E8C77A', '#B9A3D6'];
      for (i = 0; i < 5; i++) P.push({ type: 'balloon', x: W * (0.12 + i * 0.19) + rnd(-10, 10), y: H * (0.62 + (i % 3) * 0.2) + rnd(0, 60), s: rnd(13, 18), v: rnd(30, 42), ph: rnd(0, 6.28), c: bc[i % bc.length] });
      for (i = 0; i < 34; i++) P.push({ type: 'confetti', x: rnd(0, W), y: rnd(-H * .6, H * .3), w: rnd(3, 5), h: rnd(6, 9), v: rnd(40, 70), ph: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-3, 3), c: bc[i % bc.length] });
    } else if (kind === 'newyear' || kind === 'newyearseve' || kind === 'july4') {
      S.rockets = [];
      S.sparks = [];
      for (i = 0; i < 240; i++) S.sparks.push({ live: false });
      var pal = kind === 'july4' ? (night ? ['#F4F1EA', '#E2554F', '#6E8FD6', '#FFFFFF', '#D94A45'] : ['#B83A32', '#315A9E', '#A62B22', '#3E67AA', '#C94A40']) :
        night ? ['#FFD27A', '#F6E7C1', '#FFC24A', '#FFF4D6', '#E9A63B'] : ['#C8922F', '#D9A441', '#B5651D', '#E0B85A', '#A62B22'];
      S.palette = pal;
      var spots = [[.24, .16], [.74, .13], [.5, .09], [.3, .24], [.7, .22], [.52, .18]];
      for (i = 0; i < spots.length; i++) S.rockets.push({ at: 0.35 + i * 0.8, x: W * spots[i][0], y: H * spots[i][1], c: pal[i % pal.length], fired: false, c2: pal[(i + 2) % pal.length] });
    }

    // Fade the static art in with the scene.
    setTimeout(function () {
      if (S.dead) return;
      S.fades.forEach(function (g) { if (g) { g.style.transition = 'opacity 1.6s cubic-bezier(.22,1,.36,1)'; g.setAttribute('opacity', '1'); } });
      if (S.moonGlow) { S.moonGlow.style.transition = 'opacity 2s ease'; S.moonGlow.setAttribute('opacity', '1'); }
      cv.style.opacity = '1';
    }, 250);
    setTimeout(function () {
      if (S.dead || !S.greet) return;
      S.greet.style.opacity = '.95';
      S.greet.style.transform = 'translate(-50%,0)';
    }, reduce ? 300 : 1500);

    // Stop as soon as the intro starts leaving.
    S.mo = new MutationObserver(function () { if (!splashAlive(screen)) stopScene(); });
    S.mo.observe(screen, { attributes: true, attributeFilter: ['class'] });
    if (screen.parentNode) { S.po = new MutationObserver(function () { if (!screen.isConnected) stopScene(); }); S.po.observe(screen.parentNode, { childList: true }); }

    S.last = performance.now();
    if (reduce) { draw(S, 2.6, 0); return; }
    function tick(now) {
      if (S.dead) return;
      if (!splashAlive(screen)) { stopScene(); return; }
      var dt = Math.min(.05, (now - S.last) / 1000); S.last = now;
      draw(S, (now - S.t0) / 1000, dt);
      S.raf = requestAnimationFrame(tick);
    }
    S.raf = requestAnimationFrame(tick);
  }

  function stopScene() {
    var S = scene;
    if (!S || S.dead) return;
    S.dead = true;
    if (S.raf) cancelAnimationFrame(S.raf);
    S.raf = 0;
    if (S.mo) S.mo.disconnect();
    if (S.po) S.po.disconnect();
    S.parts.length = 0;
    if (S.sparks) S.sparks.length = 0;
    scene = null;
  }

  function heartPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * .35);
    ctx.bezierCurveTo(-s * 1.1, -s * .35, -s * .45, -s * 1.05, 0, -s * .4);
    ctx.bezierCurveTo(s * .45, -s * 1.05, s * 1.1, -s * .35, 0, s * .35);
    ctx.closePath();
  }
  function shamrock(ctx, s) {
    for (var i = 0; i < 3; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * .5, Math.sin(a) * s * .5, s * .42, 0, 6.2832);
      ctx.fill();
    }
    ctx.fillRect(-s * .07, s * .3, s * .14, s * .7);
  }

  function draw(S, t, dt) {
    var ctx = S.ctx, W = S.W, H = S.H, P = S.parts, i, p;
    ctx.clearRect(0, 0, W, H);
    var kind = S.kind;
    var night = isNight(S.screen);

    if (S.rockets) {
      // Rockets rise and burst; sparks live in a fixed pool of 120.
      for (i = 0; i < S.rockets.length; i++) {
        var rk = S.rockets[i];
        if (!rk.fired && t >= rk.at) {
          rk.fired = true;
          var n = 0;
          for (var j = 0; j < S.sparks.length && n < 34; j++) {
            var sp = S.sparks[j];
            if (sp.live) continue;
            var ang = (n / 34) * 6.2832 + Math.random() * .15;
            var sp0 = (n % 2 ? 62 : 92) + Math.random() * 14;
            sp.live = true; sp.x = rk.x; sp.y = rk.y;
            sp.vx = Math.cos(ang) * sp0; sp.vy = Math.sin(ang) * sp0;
            sp.life = 0; sp.max = 1.7 + Math.random() * .6;
            sp.c = n % 3 === 0 ? rk.c2 : rk.c;
            n++;
          }
        }
      }
      ctx.globalCompositeOperation = night ? 'lighter' : 'source-over';
      for (i = 0; i < S.sparks.length; i++) {
        p = S.sparks[i];
        if (!p.live) continue;
        p.life += dt;
        if (p.life >= p.max) { p.live = false; continue; }
        p.vy += 22 * dt; p.vx *= (1 - 1.1 * dt); p.vy *= (1 - 1.1 * dt);
        p.x += p.vx * dt; p.y += p.vy * dt;
        var q = p.life / p.max;
        var al = (1 - q) * (1 - q) * (night ? .95 : .8);
        ctx.globalAlpha = al;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.7 * (1 - q * .5) + .4, 0, 6.2832); ctx.fill();
        // Short trail behind each spark.
        ctx.globalAlpha = al * .4;
        ctx.strokeStyle = p.c; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .07, p.y - p.vy * .07); ctx.stroke();
        if (q < .25) { // soft flash at the burst centre
          ctx.globalAlpha = (1 - q / .25) * .5;
          ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 6.2832); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (p.type === 'snow') {
        p.y += p.v * dt; p.ph += dt * 1.1;
        if (p.y > H + 4) { p.y = -4; p.x = Math.random() * W; }
        ctx.globalAlpha = night ? .8 : .95;
        ctx.fillStyle = night ? '#F4EFE4' : '#FFFFFF';
        if (!night) { ctx.strokeStyle = 'rgba(150,140,125,.35)'; }
        ctx.beginPath(); ctx.arc(p.x + Math.sin(p.ph) * p.sw, p.y, p.r, 0, 6.2832); ctx.fill();
        if (!night) { ctx.lineWidth = .6; ctx.stroke(); }
      } else if (p.type === 'heart') {
        p.y -= p.v * dt; p.ph += dt * .9;
        if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W; }
        var fadeH = p.y < S.skyBottom ? 1 : Math.max(0, 1 - (p.y - S.skyBottom) / (H * .25));
        ctx.save();
        ctx.globalAlpha = p.a * fadeH;
        ctx.translate(p.x + Math.sin(p.ph) * p.sw, p.y);
        ctx.rotate(Math.sin(p.ph * .7) * .25);
        ctx.fillStyle = night ? '#E8A0AE' : '#C9566B';
        heartPath(ctx, p.s);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'shamrock') {
        p.y += p.v * dt; p.ph += dt; p.rot += p.vr * dt;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
        var fadeS = p.y < S.skyBottom ? 1 : Math.max(0, 1 - (p.y - S.skyBottom) / (H * .3));
        ctx.save();
        ctx.globalAlpha = p.a * fadeS;
        ctx.translate(p.x + Math.sin(p.ph) * 10, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = night ? '#7FBF6A' : '#3E8A45';
        shamrock(ctx, p.s);
        ctx.restore();
      } else if (p.type === 'leaf') {
        p.y += p.v * dt; p.ph += dt * 1.3; p.rot += p.vr * dt;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
        ctx.save();
        ctx.globalAlpha = .82;
        ctx.translate(p.x + Math.sin(p.ph) * 16, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, .55 + .45 * Math.abs(Math.cos(p.ph * .8)));
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.moveTo(0, -p.s); ctx.quadraticCurveTo(p.s * .8, -p.s * .2, 0, p.s); ctx.quadraticCurveTo(-p.s * .8, -p.s * .2, 0, -p.s);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'bat') {
        p.x += p.v * dt; p.ph += dt * 9;
        if (p.x > W + 30) { p.x = -30 - Math.random() * 40; p.y = H * (.06 + Math.random() * .14); }
        var flap = Math.sin(p.ph) * p.s * .55;
        ctx.save();
        ctx.globalAlpha = night ? .78 : .6;
        ctx.translate(p.x, p.y + Math.sin(p.ph * .2) * 3);
        ctx.fillStyle = night ? '#6B5644' : '#3A2A22';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-p.s * .5, -flap - p.s * .2, -p.s * 1.3, -flap * .6);
        ctx.quadraticCurveTo(-p.s * .9, p.s * .15, -p.s * .5, p.s * .05);
        ctx.quadraticCurveTo(-p.s * .25, p.s * .3, 0, p.s * .2);
        ctx.quadraticCurveTo(p.s * .25, p.s * .3, p.s * .5, p.s * .05);
        ctx.quadraticCurveTo(p.s * .9, p.s * .15, p.s * 1.3, -flap * .6);
        ctx.quadraticCurveTo(p.s * .5, -flap - p.s * .2, 0, 0);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'balloon') {
        p.y -= p.v * dt; p.ph += dt * 1.2;
        if (p.y < -80) p.y = H + 60;
        var bx = p.x + Math.sin(p.ph) * 6;
        ctx.save();
        ctx.globalAlpha = .88;
        ctx.strokeStyle = night ? 'rgba(241,227,198,.55)' : 'rgba(74,52,38,.4)';
        ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(bx, p.y + p.s * 1.25); ctx.quadraticCurveTo(bx + 4, p.y + p.s * 2.4, bx - 1, p.y + p.s * 3.6); ctx.stroke();
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.ellipse(bx, p.y, p.s * .82, p.s, 0, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bx - 2.2, p.y + p.s); ctx.lineTo(bx + 2.2, p.y + p.s); ctx.lineTo(bx, p.y + p.s * 1.25); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = .35;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.ellipse(bx - p.s * .3, p.y - p.s * .38, p.s * .16, p.s * .28, -.4, 0, 6.2832); ctx.fill();
        ctx.restore();
      } else if (p.type === 'confetti') {
        p.y += p.v * dt; p.ph += dt * 2; p.rot += p.vr * dt;
        if (p.y > H + 10) { p.y = -10 - Math.random() * H * .3; p.x = Math.random() * W; }
        ctx.save();
        ctx.globalAlpha = .85;
        ctx.translate(p.x + Math.sin(p.ph) * 8, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.ph * 1.7));
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- birthday card + editor
  function injectCss() {
    if (document.getElementById('castleHolidayCss')) return;
    var st = document.createElement('style');
    st.id = 'castleHolidayCss';
    st.textContent =
      '#castleBirthdayCard,#castleBirthdayEditor{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px;' +
        'background:rgba(30,24,18,.28);opacity:0;transition:opacity .6s cubic-bezier(.22,1,.36,1);font-family:"EB Garamond",Georgia,serif;}' +
      '#castleBirthdayCard.is-open,#castleBirthdayEditor.is-open{opacity:1}' +
      '#castleBirthdayCard .hb-card,#castleBirthdayEditor .hb-card{width:min(320px,100%);border-radius:22px;padding:26px 22px 18px;text-align:center;' +
        'background:#FBF7EF;color:#2E2924;box-shadow:0 18px 50px rgba(30,20,10,.22),0 1px 0 rgba(255,255,255,.6) inset;' +
        'transform:translateY(10px) scale(.985);transition:transform .7s cubic-bezier(.22,1,.36,1)}' +
      '#castleBirthdayCard.is-open .hb-card,#castleBirthdayEditor.is-open .hb-card{transform:none}' +
      'body.night #castleBirthdayCard .hb-card,body.night #castleBirthdayEditor .hb-card{background:#1E1914;color:#EDE4D3;box-shadow:0 18px 50px rgba(0,0,0,.5),0 0 0 1px rgba(233,166,59,.18) inset}' +
      '.hb-mark{width:26px;height:1px;margin:0 auto 14px;background:#A62B22;opacity:.6}' +
      'body.night .hb-mark{background:#E9A63B}' +
      '.hb-title{margin:0 0 6px;font-family:"EB Garamond",Georgia,serif;font-weight:400;font-size:24px;letter-spacing:.04em}' +
      '.hb-sub{margin:0 0 18px;font-size:14.5px;opacity:.68;line-height:1.35}' +
      '.hb-picks{display:flex;gap:10px;justify-content:center;margin:0 0 20px}' +
      '.hb-picks select{flex:1;min-width:0;appearance:none;-webkit-appearance:none;font:inherit;font-size:17px;text-align:center;text-align-last:center;' +
        'padding:11px 10px;border-radius:12px;border:1px solid rgba(74,56,40,.18);background:rgba(255,255,255,.55);color:inherit;outline:none}' +
      'body.night .hb-picks select{border-color:rgba(233,166,59,.25);background:rgba(255,255,255,.04)}' +
      '.hb-picks select:focus{border-color:#A62B22}body.night .hb-picks select:focus{border-color:#E9A63B}' +
      '.hb-actions{display:flex;gap:10px}' +
      '.hb-actions button{flex:1;font:inherit;font-size:16px;letter-spacing:.06em;padding:11px 8px;border-radius:999px;cursor:pointer;' +
        'border:1px solid rgba(74,56,40,.2);background:transparent;color:inherit;transition:opacity .3s ease}' +
      'body.night .hb-actions button{border-color:rgba(233,166,59,.3)}' +
      '.hb-actions .hb-save{background:#A62B22;border-color:#A62B22;color:#FFF8EC}' +
      'body.night .hb-actions .hb-save{background:#E9A63B;border-color:#E9A63B;color:#1B1713}' +
      '.hb-actions .hb-clear{flex:0 0 auto;border:0;opacity:.6;font-size:14.5px}' +
      '.hb-note{margin:12px 0 0;font-size:12.5px;opacity:.5}' +
      '#castleBirthdayMenuRow{cursor:pointer}' +
      '#castleBirthdayMenuRow .hb-go{color:inherit;opacity:.5;font-size:18px}' +
      '@media (prefers-reduced-motion: reduce){#castleBirthdayCard,#castleBirthdayEditor,#castleBirthdayCard .hb-card,#castleBirthdayEditor .hb-card{transition:none}}';
    document.head.appendChild(st);
  }

  function pickerHtml(cur) {
    var m = cur && cur.m || 1, d = cur && cur.d || 1;
    var mo = '', da = '', i;
    for (i = 1; i <= 12; i++) mo += '<option value="' + i + '"' + (i === m ? ' selected' : '') + '>' + MONTHS[i - 1] + '</option>';
    for (i = 1; i <= daysIn(m); i++) da += '<option value="' + i + '"' + (i === d ? ' selected' : '') + '>' + i + '</option>';
    return '<div class="hb-picks"><select class="hb-month" aria-label="Birth month">' + mo + '</select><select class="hb-day" aria-label="Birth day">' + da + '</select></div>';
  }
  function wirePickers(root) {
    var ms = root.querySelector('.hb-month'), ds = root.querySelector('.hb-day');
    ms.addEventListener('change', function () {
      var m = +ms.value, keep = +ds.value, n = daysIn(m), s = '', i;
      for (i = 1; i <= n; i++) s += '<option value="' + i + '">' + i + '</option>';
      ds.innerHTML = s;
      ds.value = String(Math.min(keep, n));
    });
  }

  function openCard(mode) {
    injectCss();
    var id = mode === 'edit' ? 'castleBirthdayEditor' : 'castleBirthdayCard';
    if (document.getElementById(id)) return;
    var cur = readBirthday();
    if (cur === 'skipped') cur = null;
    var wrap = document.createElement('div');
    wrap.id = id;
    var edit = mode === 'edit';
    wrap.innerHTML =
      '<section class="hb-card" role="dialog" aria-modal="true" aria-labelledby="' + id + 'Title">' +
        '<div class="hb-mark"></div>' +
        '<h2 class="hb-title" id="' + id + 'Title">' + (edit ? 'Your birthday' : 'When\'s your birthday?') + '</h2>' +
        '<p class="hb-sub">' + (edit ? 'The intro will wish you a happy birthday.' : 'So the intro can wish you a happy birthday. Month and day only.') + '</p>' +
        pickerHtml(cur) +
        '<div class="hb-actions">' +
          (edit && cur ? '<button type="button" class="hb-clear">Clear</button>' : '') +
          '<button type="button" class="hb-skip">' + (edit ? 'Cancel' : 'Skip') + '</button>' +
          '<button type="button" class="hb-save">Save</button>' +
        '</div>' +
        (edit ? '' : '<p class="hb-note">Saved only on this device. Change it anytime in the menu.</p>') +
      '</section>';
    wirePickers(wrap);
    function done() {
      wrap.classList.remove('is-open');
      var rm = reduce ? 0 : 620;
      setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); syncMenuRow(); }, rm);
    }
    wrap.addEventListener('click', function (e) {
      e.stopPropagation();
      var t = e.target;
      if (t.closest('.hb-save')) {
        var m = +wrap.querySelector('.hb-month').value, d = +wrap.querySelector('.hb-day').value;
        lsSet(BDAY_KEY, JSON.stringify({ m: m, d: d }));
        done();
      } else if (t.closest('.hb-clear')) {
        lsSet(BDAY_KEY, 'skipped');
        done();
      } else if (t.closest('.hb-skip') || t === wrap) {
        if (!edit) lsSet(BDAY_KEY, 'skipped');
        done();
      }
    });
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'dblclick'].forEach(function (type) {
      wrap.addEventListener(type, function (e) { e.stopPropagation(); }, { passive: true });
    });
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { requestAnimationFrame(function () { wrap.classList.add('is-open'); }); });
  }

  // ---------------------------------------------------------------- menu row
  function rowLabel() {
    var b = readBirthday();
    if (b && b !== 'skipped') return MSHORT[b.m - 1] + ' ' + b.d;
    return 'Not set';
  }
  function syncMenuRow() {
    var sub = document.querySelector('#castleBirthdayMenuRow .sheet-toggle-sub');
    if (sub) sub.textContent = rowLabel();
  }
  function addMenuRow() {
    if (document.getElementById('castleBirthdayMenuRow')) { syncMenuRow(); return; }
    var sec = document.getElementById('displaySection');
    if (!sec) return;
    injectCss();
    var row = document.createElement('div');
    row.className = 'sheet-toggle-row';
    row.id = 'castleBirthdayMenuRow';
    row.setAttribute('role', 'button');
    row.tabIndex = 0;
    row.innerHTML = '<div class="sheet-toggle-copy"><span class="sheet-toggle-title">Birthday</span><span class="sheet-toggle-sub"></span></div><span class="hb-go" aria-hidden="true">›</span>';
    function openEdit() { openCard('edit'); }
    row.addEventListener('click', function (e) { e.stopPropagation(); openEdit(); });
    row.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEdit(); } });
    var crew = document.getElementById('crewMenuRow');
    var skip = document.getElementById('castleSkipIntroRow');
    if (crew && crew.parentNode === sec) sec.insertBefore(row, crew.nextSibling);
    else if (skip && skip.parentNode === sec) sec.insertBefore(row, skip.nextSibling);
    else sec.appendChild(row);
    syncMenuRow();
  }

  window.CastleHolidays = {
    __v: 1,
    plan: boot.plan || null,
    startScene: startScene,
    stop: stopScene,
    showBirthdayCard: function () { openCard('first'); },
    openBirthdayEditor: function () { openCard('edit'); },
    addMenuRow: addMenuRow,
    readBirthday: readBirthday,
    active: function () { return !!scene; },
    fireworks: function (o) { return fwStart(o); },
    stopFireworks: fwStop,
    fireworksOn: function () { return !!FW; },
    fireworksInfo: function () { return FW ? { sites: FW.sites.length, fromBuildings: FW.fromBuildings, t: FW.t, launched: FW.launched, level: FW.level, dpr: FW.dpr, particles: FW.used, ema: Math.round(FW.ema * 10) / 10 } : null; }
  };


  // ---------------------------------------------------------------- New Year's map fireworks
  // After the intro ends and the map is revealed, on New Year's Eve from 6 PM and all New Year's Day,
  // rockets rise from real building footprints near the user and burst overhead for ~18 s.
  // If the app stays open across midnight Dec 31 -> Jan 1, a short finale plays.
  // Debug: ?holiday=nye (or newyear / newyearseve) forces the show; ?holiday=none disables it.
  var FW = null;
  var FW_CAP = 600, FW_ROCK = 28, FW_TRAIL = 16;
  var fwReduce = reduce;

  function fwMap() {
    try { if (typeof map !== 'undefined' && map && typeof map.project === 'function' && !map.castleStandIn) return map; } catch (e) {}
    return null;
  }
  function fwNight() { return document.body.classList.contains('night'); }
  function fwSoundOn() {
    try {
      var c = localStorage.getItem('castle_maps_chimes_v1');
      if (c === 'on') return true;
      if (c === 'off') return false;
      var v = localStorage.getItem('castle_maps_voice_mode_v1');
      return v === 'chime' || v === 'tts';
    } catch (e) { return false; }
  }
  function fwBusy() {
    var c = document.body.classList;
    if (c.contains('castle-drive-active')) return true;
    var s = document.getElementById('splashScreen');
    if (s && s.isConnected && !window.CastleSkipIntro) return true;
    return !!document.getElementById('castleWhatsNew');
  }

  function fwMakeParticle() {
    return { live: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, drag: 1, grav: 0, col: '#fff', glow: 0, tw: 0, ph: 0, px: 0, py: 0 };
  }
  function fwAlloc(F) {
    if (F.used >= F.limit) return null;
    for (var i = 0; i < FW_CAP; i++) if (!F.pool[i].live) { F.pool[i].live = true; F.used++; return F.pool[i]; }
    return null;
  }

  // Adaptive guard: if the smoothed frame time stays over ~28 ms for ~0.5 s, step quality down.
  // 1: half the launches and particles. 2: canvas at DPR 1. 3: no glow, cheap dots. 4: fade out early.
  function fwGuard(F, delta) {
    if (!(delta > 0)) return;
    F.ema += (delta - F.ema) * (1 - Math.exp(-Math.min(delta, 250) / 100));
    if (F.ema > 28) F.slow += Math.min(delta, 250);
    else { F.slow = 0; return; }
    // Very slow frames (well under ~18 fps) will not recover by trimming quality.
    // End the show after ~0.2 s instead of spending ~2 s stepping through levels 1-3.
    if (F.ema > 55 && F.slow >= 200) {
      F.slow = 0;
      F.level = 4;
      F.severe = true;
      return;
    }
    if (F.slow < 500) return;
    F.slow = 0;
    F.level++;
    if (F.level === 1) {
      F.limit = FW_CAP / 2;
      // Drop every other existing spark so the shells stay even, and respect the new cap.
      var seen = 0, kept = 0;
      for (var i = 0; i < FW_CAP; i++) {
        var p = F.pool[i];
        if (!p.live) continue;
        if ((seen++ & 1) || kept >= F.limit) p.live = false;
        else kept++;
      }
      F.used = kept;
    } else if (F.level === 2) {
      fwResize(F);
    } else if (F.level === 3) {
      F.ctx.shadowBlur = 0;
    }
  }

  // Collect launch points: centroids of visible building footprints, spread across the view.
  function fwCollectSites(F) {
    var m = F.map, sites = F.sites;
    sites.length = 0;
    var W = F.W, H = F.H;
    try {
      var style = m.getStyle(), layers = style && style.layers || [], ids = [];
      for (var i = 0; i < layers.length; i++) {
        var L = layers[i];
        if (L['source-layer'] === 'building' && (L.type === 'fill' || L.type === 'fill-extrusion')) {
          var vis = 'visible';
          try { vis = m.getLayoutProperty(L.id, 'visibility') || 'visible'; } catch (e) {}
          if (vis !== 'none') ids.push(L.id);
        }
      }
      if (ids.length) {
        var feats = m.queryRenderedFeatures([[W * 0.04, H * 0.22], [W * 0.96, H * 0.9]], { layers: ids });
        var seen = F.seen; seen.clear && seen.clear();
        var cand = F.cand || (F.cand = []);
        cand.length = 0;
        var x0 = W * 0.06, x1 = W * 0.94, y0 = H * 0.26, y1 = H * 0.9;
        // Vector tiles merge many footprints into one MultiPolygon, so look at every polygon
        // and keep only footprints whose centre is actually on screen.
        for (var f = 0; f < feats.length && cand.length < 400; f++) {
          var g = feats[f].geometry;
          if (!g) continue;
          var polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null;
          if (!polys) continue;
          for (var pi = 0; pi < polys.length && cand.length < 400; pi++) {
            var ring = polys[pi] && polys[pi][0];
            if (!ring || ring.length < 4) continue;
            var sx = 0, sy = 0, n = ring.length - 1;
            var mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
            for (var k = 0; k < n; k++) {
              sx += ring[k][0]; sy += ring[k][1];
              if (ring[k][0] < mnx) mnx = ring[k][0]; if (ring[k][0] > mxx) mxx = ring[k][0];
              if (ring[k][1] < mny) mny = ring[k][1]; if (ring[k][1] > mxy) mxy = ring[k][1];
            }
            var lng = sx / n, lat = sy / n;
            var pt = m.project([lng, lat]);
            if (pt.x < x0 || pt.x > x1 || pt.y < y0 || pt.y > y1) continue;
            var a = m.project([mnx, mny]), b2 = m.project([mxx, mxy]);
            var span = Math.max(Math.abs(b2.x - a.x), Math.abs(b2.y - a.y));
            if (span < 5 || span > W * 0.6) continue; // skip specks and huge merged blocks
            var key = lng.toFixed(5) + ',' + lat.toFixed(5);
            if (seen.has(key)) continue;
            seen.add(key);
            cand.push([lng, lat]);
          }
        }
        // Spread: keep up to 60, sampled evenly.
        var step = Math.max(1, cand.length / 60);
        for (var ci = 0; ci < cand.length && sites.length < 60; ci += step) sites.push(cand[Math.floor(ci)]);
        cand.length = 0;
      }
    } catch (e) {}
    F.fromBuildings = sites.length > 0;
    if (!sites.length) {
      // Fallback: points on land around the map centre.
      var c = m.getCenter();
      for (var j = 0; j < 24; j++) {
        var a = Math.random() * 6.2832, r = 0.0006 + Math.random() * 0.0022;
        var lng2 = c.lng + Math.cos(a) * r / Math.cos(c.lat * Math.PI / 180), lat2 = c.lat + Math.sin(a) * r;
        var water = false;
        try {
          var p = m.project([lng2, lat2]);
          var wf = m.queryRenderedFeatures([p.x, p.y]);
          for (var q = 0; q < wf.length; q++) if (wf[q].sourceLayer === 'water') { water = true; break; }
        } catch (e) {}
        if (!water) sites.push([lng2, lat2]);
      }
      if (!sites.length) sites.push([c.lng, c.lat]);
    }
  }

  function fwPickSite(F) {
    var m = F.map, best = null, bestScore = -1e9;
    for (var t = 0; t < 6; t++) {
      var s = F.sites[(Math.random() * F.sites.length) | 0];
      var p = m.project(s);
      if (p.x < F.W * 0.06 || p.x > F.W * 0.94 || p.y < F.H * 0.25 || p.y > F.H * 0.92) continue;
      var score = Math.random() * 0.6 - Math.abs(p.x - F.lastX) / F.W * -0.8;
      // Prefer sites away from the previous launch so the show spreads out.
      score += Math.min(1, Math.abs(p.x - F.lastX) / (F.W * 0.4)) * 0.8;
      if (score > bestScore) { bestScore = score; best = s; }
    }
    if (!best) best = F.sites[(Math.random() * F.sites.length) | 0];
    return best;
  }

  function fwLaunch(F, opts) {
    var R = null;
    for (var i = 0; i < FW_ROCK; i++) if (!F.rockets[i].live) { R = F.rockets[i]; break; }
    if (!R) return;
    if (F.t - (F.lastCollect || 0) > 2.5) { F.lastCollect = F.t; fwCollectSites(F); }
    var s = fwPickSite(F);
    var p = F.map.project(s);
    F.lastX = p.x;
    R.live = true; R.lng = s[0]; R.lat = s[1];
    R.t = 0; R.dur = 1.15 + Math.random() * 0.45;
    R.rise = F.H * (0.24 + Math.random() * 0.14);
    var topRoom = p.y - F.H * 0.30;
    if (R.rise > topRoom) R.rise = Math.max(F.H * 0.1, topRoom);
    R.drift = (Math.random() - 0.5) * 26;
    R.type = F.types[(Math.random() * F.types.length) | 0];
    R.col = F.palette[(Math.random() * F.palette.length) | 0];
    R.col2 = F.palette[(Math.random() * F.palette.length) | 0];
    R.delay = opts && opts.delay || 0;
    R.scale = opts && opts.scale || 1;
    for (var k = 0; k < FW_TRAIL; k++) { R.tx[k] = p.x; R.ty[k] = p.y; }
    R.tn = 0;
    // Small launch glow at the rooftop.
    R.flash = 0.35;
  }

  function fwBurst(F, x, y, R) {
    var night = F.night, i, p, a, sp;
    var n, type = R.type;
    var base = R.scale * (fwReduce ? 0.8 : 1);
    var half = F.level >= 1;
    if (type === 'ring') {
      n = half ? 23 : 46;
      var tilt = 0.55 + Math.random() * 0.25, rot = Math.random() * 3.14;
      for (i = 0; i < n; i++) {
        p = fwAlloc(F); if (!p) break;
        a = i / n * 6.2832;
        sp = (100 + Math.random() * 8) * base;
        var ex = Math.cos(a) * sp, ey = Math.sin(a) * sp;
        p.vx = ex * Math.cos(rot) - ey * tilt * Math.sin(rot);
        p.vy = ex * Math.sin(rot) + ey * tilt * Math.cos(rot);
        fwInit(p, x, y, 1.9 + Math.random() * 1.1, 1.5, 26, i % 5 === 0 ? R.col2 : R.col, 0);
      }
    } else if (type === 'willow') {
      n = half ? 32 : 64;
      for (i = 0; i < n; i++) {
        p = fwAlloc(F); if (!p) break;
        a = Math.random() * 6.2832;
        sp = (44 + Math.random() * 50) * base;
        p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp * 0.8 - 18;
        fwInit(p, x, y, 3.0 + Math.random() * 1.0, 0.9, 34, i % 4 === 0 ? '#FFE7B0' : '#FFC86B', 0);
        p.size = 1.5;
      }
    } else if (type === 'crackle') {
      n = half ? 20 : 40;
      for (i = 0; i < n; i++) {
        p = fwAlloc(F); if (!p) break;
        a = Math.random() * 6.2832;
        sp = (64 + Math.random() * 60) * base;
        p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
        fwInit(p, x, y, 1.2 + Math.random() * 0.9, 1.7, 30, R.col, 1);
      }
    } else {
      // Peony, sometimes with a second colour core.
      n = half ? 35 : 70;
      for (i = 0; i < n; i++) {
        p = fwAlloc(F); if (!p) break;
        a = Math.random() * 6.2832;
        sp = (0.55 + 0.45 * Math.pow(Math.random(), 0.6)) * 118 * base;
        p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
        fwInit(p, x, y, 1.8 + Math.random() * 0.9, 1.35, 30, R.col, 0);
      }
      if (R.col2 !== R.col) {
        for (i = 0; i < (half ? 13 : 26); i++) {
          p = fwAlloc(F); if (!p) break;
          a = Math.random() * 6.2832;
          sp = Math.random() * 52 * base;
          p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
          fwInit(p, x, y, 1.4 + Math.random() * 0.6, 1.5, 30, R.col2, 0);
        }
      }
    }
    F.flashX = x; F.flashY = y; F.flash = 0; F.flashCol = R.col; // no solid burst disc; the shell itself carries the light
    fwBoom(F, type);
  }
  function fwInit(p, x, y, max, drag, grav, col, tw) {
    // Start each spark a little way along its path so the burst opens as a shell, not a solid disc.
    var ox = p.vx * 0.15, oy = p.vy * 0.15;
    p.live = true; p.x = x + ox; p.y = y + oy; p.px = x + ox * 0.6; p.py = y + oy * 0.6;
    p.life = 0; p.max = max; p.drag = drag; p.grav = grav; p.col = col; p.tw = tw; p.ph = Math.random() * 6.28;
    p.size = 1.7;
  }

  // Optional faint sound, only when chimes are on and audio was already unlocked by a gesture.
  function fwBoom(F, type) {
    if (!F.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!F.ac) F.ac = new AC();
      var ac = F.ac;
      if (ac.state !== 'running') return;
      var now = ac.currentTime;
      var len = Math.floor(ac.sampleRate * 0.5);
      if (!F.noise) {
        F.noise = ac.createBuffer(1, len, ac.sampleRate);
        var d = F.noise.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
      var src = ac.createBufferSource(); src.buffer = F.noise;
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = type === 'crackle' ? 2400 : 420;
      var g = ac.createGain(); g.gain.value = 0.05;
      src.connect(lp); lp.connect(g); g.connect(ac.destination);
      src.start(now);
    } catch (e) {}
  }

  function fwResize(F) {
    var W = window.innerWidth, H = window.innerHeight;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (F.level >= 2) dpr = Math.min(1, dpr);
    F.W = W; F.H = H; F.dpr = dpr;
    F.canvas.width = Math.round(W * Math.min(2, dpr)); F.canvas.height = Math.round(H * Math.min(2, dpr));
    F.dirty = false; // resizing clears the canvas
    F.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function fwSprite(hex) {
    var c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    var g = c.getContext('2d');
    var r = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(' + r + ',' + gg + ',' + b + ',1)');
    grd.addColorStop(0.25, 'rgba(' + r + ',' + gg + ',' + b + ',.55)');
    grd.addColorStop(0.6, 'rgba(' + r + ',' + gg + ',' + b + ',.14)');
    grd.addColorStop(1, 'rgba(' + r + ',' + gg + ',' + b + ',0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return c;
  }

  function fwStop() {
    var F = FW;
    if (!F) return;
    FW = null;
    F.dead = true;
    if (F.raf) cancelAnimationFrame(F.raf);
    clearTimeout(F.timer);
    document.removeEventListener('visibilitychange', F.onVis);
    window.removeEventListener('resize', F.onResize);
    if (F.canvas && F.canvas.parentNode) F.canvas.parentNode.removeChild(F.canvas);
    F.pool.length = 0; F.rockets.length = 0; F.sites.length = 0; F.sprites = null;
    if (F.ac) { try { F.ac.close(); } catch (e) {} F.ac = null; }
    F.noise = null;
  }

  function fwStart(opts) {
    opts = opts || {};
    if (FW) return false;
    var m = fwMap();
    if (!m || document.hidden && false) return false;
    var cv = document.createElement('canvas');
    cv.id = 'castleFireworksCanvas';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;opacity:0;transition:opacity 1.2s cubic-bezier(.22,1,.36,1);';
    var mapEl = document.getElementById('map');
    if (mapEl && mapEl.parentNode) mapEl.parentNode.insertBefore(cv, mapEl.nextSibling); else document.body.appendChild(cv);
    var F = FW = {
      map: m, canvas: cv, ctx: cv.getContext('2d'), pool: [], rockets: [], sites: [], seen: new Set(),
      raf: 0, t: 0, last: 0, dead: false, next: 0.6, launched: 0, night: fwNight(), sound: fwSoundOn(),
      lastX: -999, flash: 0, flashX: 0, flashY: 0, flashCol: '#fff', ac: null, noise: null, timer: 0,
      duration: opts.duration || 18, finale: opts.finale || false, paused: 0,
      level: 0, ema: 16.7, slow: 0, limit: FW_CAP, used: 0, dirty: false
    };
    for (var i = 0; i < FW_CAP; i++) F.pool.push(fwMakeParticle());
    for (i = 0; i < FW_ROCK; i++) F.rockets.push({ live: false, lng: 0, lat: 0, t: 0, dur: 1, rise: 100, drift: 0, type: 'peony', col: '#fff', col2: '#fff', tx: new Float32Array(FW_TRAIL), ty: new Float32Array(FW_TRAIL), tn: 0, flash: 0, delay: 0, scale: 1 });
    F.palette = F.night ? ['#FFD98A', '#FF9A76', '#9CC4FF', '#FFF4DC', '#D7B4FF', '#8FE3C8', '#FFB6CF', '#FFE08A']
                        : ['#B3261E', '#1D4E9E', '#A8741A', '#6A3296', '#16705A', '#B03A70', '#C2541A', '#245E96'];
    F.types = ['peony', 'peony', 'ring', 'willow', 'crackle', 'peony'];
    fwResize(F);
    fwCollectSites(F);
    F.sprites = {};
    F.palette.concat(['#FFE2A6', '#FFF6E0', '#FFD98A']).forEach(function (c) { F.sprites[c] = fwSprite(c); });
    if (!F.night) ['#B3261E', '#1D4E9E', '#A8741A', '#6A3296', '#16705A', '#B03A70', '#C2541A', '#245E96'].forEach(function (c) { F.sprites[c] = fwSprite(c); });
    F.onResize = function () { if (FW === F) fwResize(F); };
    window.addEventListener('resize', F.onResize);
    F.onVis = function () {
      if (FW !== F) return;
      if (document.hidden) { if (F.raf) cancelAnimationFrame(F.raf); F.raf = 0; F.paused = 1; }
      else if (F.paused) { F.paused = 0; F.ema = 16.7; F.slow = 0; F.last = performance.now(); F.raf = requestAnimationFrame(F.tick); }
    };
    document.addEventListener('visibilitychange', F.onVis);
    requestAnimationFrame(function () { if (FW === F) cv.style.opacity = '1'; });

    F.tick = function (now) {
      if (FW !== F || F.dead) return;
      var dt = F.last ? Math.min(0.05, (now - F.last) / 1000) : 0.016;
      if (F.last) fwGuard(F, now - F.last);
      F.last = now;
      if (F.level >= 4) {
        // Still slow: fade out the current frame without drawing anything more.
        F.raf = 0;
        if (F.severe) {
          cv.style.transition = 'none';
          cv.style.opacity = '0';
          cv.style.display = 'none';
          fwStop();
          return;
        }
        cv.style.opacity = '0';
        F.timer = setTimeout(function () { if (FW === F) fwStop(); }, 1300);
        return;
      }
      if (!fwReduce || true) F.t += dt;
      fwFrame(F, dt);
      var alive = false;
      for (var i = 0; i < FW_CAP; i++) if (F.pool[i].live) { alive = true; break; }
      if (!alive) for (i = 0; i < FW_ROCK; i++) if (F.rockets[i].live) { alive = true; break; }
      if (F.t > F.duration + 4.5 || (F.t > F.duration && !alive)) {
        cv.style.opacity = '0';
        F.timer = setTimeout(function () { if (FW === F) fwStop(); }, 1300);
        if (F.dirty) { F.ctx.clearRect(0, 0, F.W, F.H); F.dirty = false; }
        return;
      }
      F.raf = requestAnimationFrame(F.tick);
    };
    if (!document.hidden) F.raf = requestAnimationFrame(F.tick); else F.paused = 1;
    return true;
  }

  function fwFrame(F, dt) {
    var ctx = F.ctx, W = F.W, H = F.H, m = F.map, i, t = F.t;
    if (F.dirty) { ctx.clearRect(0, 0, W, H); F.dirty = false; }
    F.night = fwNight();
    var night = F.night;
    var cheap = F.level >= 3;
    var slowRate = F.level >= 1 ? 2 : 1;

    // Launch schedule: gentle staggered opening, denser finale in the last ~4.5 s.
    if (t < F.duration - 0.8) {
      if (fwReduce) {
        if (F.launched < 4 && t >= F.next) { fwLaunch(F, { scale: 0.8 }); F.launched++; F.next = t + F.duration / 4.2 * slowRate; }
      } else {
        var finaleStart = F.duration - 4.5;
        if (t >= F.next) {
          if (t < finaleStart) {
            fwLaunch(F);
            F.next = t + (0.75 + Math.random() * 0.55) * slowRate;
          } else {
            var k = F.finale ? 3 : 2 + ((Math.random() * 2) | 0);
            for (i = 0; i < k; i++) fwLaunch(F, { scale: 1.05 });
            F.next = t + (0.38 + Math.random() * 0.22) * slowRate;
          }
          F.launched++;
        }
      }
    }

    ctx.globalCompositeOperation = night ? 'lighter' : 'source-over';

    // Rockets
    for (i = 0; i < FW_ROCK; i++) {
      var R = F.rockets[i];
      if (!R.live) continue;
      R.t += dt;
      F.dirty = true;
      var base = m.project([R.lng, R.lat]);
      var q = Math.min(1, R.t / R.dur);
      var e = 1 - Math.pow(1 - q, 2.2);
      var x = base.x + R.drift * e;
      var y = base.y - R.rise * e;
      // shift trail history
      for (var k = FW_TRAIL - 1; k > 0; k--) { R.tx[k] = R.tx[k - 1]; R.ty[k] = R.ty[k - 1]; }
      R.tx[0] = x; R.ty[0] = y;
      if (R.tn < FW_TRAIL) R.tn++;
      if (R.flash > 0) {
        R.flash -= dt * 1.4;
        var lg = !cheap && F.sprites && F.sprites[night ? '#FFD98A' : '#C2541A'];
        ctx.globalAlpha = Math.max(0, R.flash) * (night ? 0.75 : 0.5);
        if (lg) ctx.drawImage(lg, base.x - 4, base.y - 4, 8, 8);
        ctx.fillStyle = night ? '#FFF1CC' : '#B8741E';
        ctx.beginPath(); ctx.arc(base.x, base.y, 1.6, 0, 6.2832); ctx.fill();
      }
      // Thin glowing trail from the rooftop up to the rocket.
      var trailCol = night ? '#FFE2A6' : '#9A6A1C';
      if (q < 1) {
        // four short segments, fading toward the rooftop (no per-frame gradient objects)
        ctx.strokeStyle = trailCol; ctx.lineWidth = night ? 1.2 : 1.7; ctx.lineCap = 'round';
        var vis = Math.min(1, (1 - q) * 1.6 + 0.2) * Math.min(1, q * 6);
        for (k = 0; k < 4; k++) {
          var u0 = k / 4, u1 = (k + 1) / 4;
          ctx.globalAlpha = vis * (night ? 0.55 : 0.8) * u1;
          ctx.beginPath();
          ctx.moveTo(base.x + (x - base.x) * u0, base.y + (y - base.y) * u0);
          ctx.lineTo(base.x + (x - base.x) * u1, base.y + (y - base.y) * u1);
          ctx.stroke();
        }
      }
      for (k = 0; k < R.tn - 1; k++) {
        var a1 = (1 - k / FW_TRAIL);
        ctx.strokeStyle = trailCol; ctx.lineCap = 'round';
        if (!cheap) {
          ctx.globalAlpha = a1 * (night ? 0.22 : 0.12);
          ctx.lineWidth = 3.2 * a1 + 0.6;
          ctx.beginPath(); ctx.moveTo(R.tx[k], R.ty[k]); ctx.lineTo(R.tx[k + 1], R.ty[k + 1]); ctx.stroke();
        }
        ctx.globalAlpha = a1 * (night ? 0.9 : 0.7);
        ctx.lineWidth = 1.1 * a1 + 0.3;
        ctx.beginPath(); ctx.moveTo(R.tx[k], R.ty[k]); ctx.lineTo(R.tx[k + 1], R.ty[k + 1]); ctx.stroke();
      }
      var hs = !cheap && F.sprites && F.sprites[night ? '#FFE2A6' : '#FFF6E0'];
      if (hs) { var hr = night ? 5 : 4; ctx.globalAlpha = night ? 0.55 : 0.35; ctx.drawImage(hs, x - hr, y - hr, hr * 2, hr * 2); }
      ctx.globalAlpha = night ? 1 : 0.9;
      ctx.fillStyle = night ? '#FFF6E0' : '#A86E1E';
      ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 6.2832); ctx.fill();
      if (q >= 1) {
        R.live = false;
        fwBurst(F, x, y, R);
      }
    }

    // Burst flash
    if (F.flash > 0) {
      F.flash -= dt * 3.2;
      var fa = Math.max(0, F.flash);
      var fs = !cheap && F.sprites && F.sprites[F.flashCol];
      if (fs) {
        var fr = 22 + (1 - fa) * 26;
        ctx.globalAlpha = fa * (night ? 0.45 : 0.22);
        ctx.drawImage(fs, F.flashX - fr, F.flashY - fr, fr * 2, fr * 2);
      }
    }

    // Sparks
    for (i = 0; i < FW_CAP; i++) {
      var p = F.pool[i];
      if (!p.live) continue;
      p.life += dt;
      if (p.life >= p.max) { p.live = false; F.used--; continue; }
      var dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vy *= dr;
      p.vy += p.grav * dt;
      p.px = p.x; p.py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      var lq = p.life / p.max;
      var al = (1 - lq) * (1 - lq * 0.35);
      if (p.tw) { // crackle flicker
        p.ph += dt * 40;
        if (lq > 0.35) al *= 0.45 + 0.55 * Math.abs(Math.sin(p.ph));
      } else if (lq > 0.6) {
        p.ph += dt * 14;
        al *= 0.75 + 0.25 * Math.sin(p.ph);
      }
      var fadeOut = night ? 1 : 1;
      if (cheap) {
        // Cheap dots (additive at night through the 'lighter' composite mode).
        var dot = p.size * (night ? 2 : 3.4) * (1 - lq * 0.45);
        ctx.globalAlpha = al;
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x - dot * 0.5, p.y - dot * 0.5, dot, dot);
        continue;
      }
      // soft glow
      var spr = F.sprites && F.sprites[p.col];
      if (spr) {
        var gr = p.size * (night ? 3.0 : 2.6);
        ctx.globalAlpha = al * (night ? 0.55 : 0.22) * fadeOut;
        ctx.drawImage(spr, p.x - gr, p.y - gr, gr * 2, gr * 2);
      }
      // streak
      ctx.globalAlpha = al * (night ? 0.55 : 0.9) * fadeOut;
      ctx.strokeStyle = p.col; ctx.lineWidth = p.size * (night ? 0.8 : 1.6); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
      // core
      ctx.globalAlpha = al * fadeOut;
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (night ? 1 : 1.9) * (1 - lq * 0.45), 0, 6.2832); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
F.dirty = F.dirty || F.used > 0 || F.flash > 0;
    if (!F.dirty) {
      for (i = 0; i < FW_ROCK; i++) if (F.rockets[i].live) { F.dirty = true; break; }
    }
  }

  // ---- scheduling
  function fwPlan() {
    var b = boot || {};
    var cal = b.cal;
    if (!cal) return null;
    if (cal.dbg && cal.dbg !== 'newyearseve' && cal.dbg !== 'newyear') return null; // another forced special: no New Year's show
    var forced = cal.dbg === 'newyearseve' || cal.dbg === 'newyear';
    var nye = cal.m === 12 && cal.d === 31;
    var nyd = cal.m === 1 && cal.d === 1;
    var show = forced || nyd || (nye && cal.h >= 18);
    return { show: show, nye: nye && !forced, forced: forced };
  }
  function fwWhenMapReady(cb, tries) {
    tries = tries || 0;
    var m = fwMap();
    var ready = false;
    try { ready = typeof mapReady !== 'undefined' ? !!mapReady : !!(m && m.loaded && m.loaded()); } catch (e) { ready = !!m; }
    if (m && ready && !fwBusy()) { cb(); return; }
    if (tries > 600) return;
    setTimeout(function () { fwWhenMapReady(cb, tries + 1); }, 250);
  }
  // Midnight finale. If the evening show is still playing (opened shortly before midnight),
  // wait for it to finish, for up to ~2 minutes, instead of dropping the finale.
  function fwMidnightFinale(tries) {
    if (FW && tries < 60) { setTimeout(function () { fwMidnightFinale(tries + 1); }, 2000); return; }
    fwWhenMapReady(function () {
      if (FW && tries < 60) { setTimeout(function () { fwMidnightFinale(tries + 1); }, 2000); return; }
      fwStart({ duration: 12, finale: true });
    });
  }

  function fwSchedule() {
    var plan = fwPlan();
    if (!plan) return;
    if (plan.show) {
      var start = function () { fwWhenMapReady(function () { setTimeout(function () { fwStart({ duration: 18 }); }, 900); }); };
      if (window.CastleAfterSplash) window.CastleAfterSplash(start); else start();
    }
    if (plan.nye) {
      // Open across local midnight: short finale just after 00:00.
      var now = new Date();
      var mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
      var wait = mid - now;
      if (wait > 0 && wait < 26 * 3600 * 1000) {
        setTimeout(function () { fwMidnightFinale(0); }, wait);
      }
    }
  }

  if (boot.scene && boot.plan && boot.plan.kind) {
    if (document.getElementById('splashScreen')) startScene(boot.plan);
  }
  if (boot.card) openCard('first');
  if (boot.menu) addMenuRow();
  if (boot.editor) openCard('edit');
  fwSchedule();
})();
