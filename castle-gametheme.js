/* Castle Maps — Minimalist Low-Poly Game Map Theme (game-only, lazy-loaded) */
/* gamedrift merge: use only one smoke renderer. Prefer this low-poly renderer while active;
   see the MERGE NOTE before drift() and the CastleGameTheme.ownsSmoke() hook. */
(function () {
  'use strict';

  var GT_PREFIX = 'castle-gt-';
  var GAME_BUILDINGS_ID = 'castle-drive-buildings';
  var STYLE_EL_ID = 'castle-gametheme-css';
  var VEIL_EL_ID = 'castle-gametheme-veil';
  var TIME_KEY = 'castle_maps_game_time_v1';

  var st = {
    active: false,
    map: null,
    srcId: null,
    savedVis: null,
    savedPaint: null,
    savedLight: null,
    savedFog: undefined,
    addedLayers: [],
    imagesReady: false,
    nightT: 0,
    duskT: 0,
    rainT: 0,
    lastTickAt: 0,
    lastCheckAt: 0,
    lastKey: '',
    usingNightIcons: null,
    lightOverride: null,
    bodyObserver: null,
    veilTimer: 0
  };

  // ---- Color helpers ----
  function hexToRgb(h) {
    h = String(h || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [
      parseInt(h.slice(0, 2), 16) || 0,
      parseInt(h.slice(2, 4), 16) || 0,
      parseInt(h.slice(4, 6), 16) || 0
    ];
  }

  function rgbToHex(r, g, b) {
    function c(v) {
      var n = Math.max(0, Math.min(255, Math.round(v)));
      return (n < 16 ? '0' : '') + n.toString(16);
    }
    return '#' + c(r) + c(g) + c(b);
  }

  function mixHex(a, b, t) {
    if (t <= 0) return a;
    if (t >= 1) return b;
    var x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex(
      x[0] + (y[0] - x[0]) * t,
      x[1] + (y[1] - x[1]) * t,
      x[2] + (y[2] - x[2]) * t
    );
  }

  function mixRgba(a, b, t) {
    var r = Math.round(a[0] + (b[0] - a[0]) * t);
    var g = Math.round(a[1] + (b[1] - a[1]) * t);
    var bl = Math.round(a[2] + (b[2] - a[2]) * t);
    var al = +(a[3] + (b[3] - a[3]) * t).toFixed(3);
    return 'rgba(' + r + ',' + g + ',' + bl + ',' + al + ')';
  }

  // ---- Curated Low-Poly Palettes (inspired by flat-shaded minimalist driving ref) ----
  var PAL_DAY = {
    grass: '#8DB36B',
    grassAlt: '#93B870',
    residential: '#8DB36B',
    park: '#78A65E',
    wood: '#70A058',
    water: '#6EA8C4',
    waterLine: '#5B95B2',
    asphaltMinor: '#625F6E',
    asphaltMajor: '#575464',
    asphaltMoto: '#4B4859',
    curb: '#B8B1A2',
    curbMinor: '#AEAA9D',
    curbMoto: '#C0B8A8',
    dash: [242, 238, 228, 0.86],
    lane: [242, 238, 228, 0.46],
    dashMoto: [246, 214, 126, 0.88],
    bldgShadow: '#789C5B',
    label: [255, 252, 245, 0.48],
    labelHalo: [44, 42, 52, 0.55],
    lightColor: '#FFFFFF',
    lightIntensity: 0.23,
    lightPos: [1.1, 145, 35],
    // 7 curated muted pastel/terracotta low-poly building colors
    buildings: ["#D8D9CD","#C5AFA5","#C8CBC5","#ADBEA0","#A7BBC0","#B9C2B3","#D0D1C3"],
  };

  var PAL_DUSK = {
    grass: '#536D50',
    grassAlt: '#587253',
    residential: '#536D50',
    park: '#486348',
    wood: '#405B43',
    water: '#55577F',
    waterLine: '#4C6E88',
    asphaltMinor: '#4B435C',
    asphaltMajor: '#40394F',
    asphaltMoto: '#352F44',
    curb: '#91818A',
    curbMinor: '#877B85',
    curbMoto: '#9C8990',
    dash: [248, 232, 206, 0.82],
    lane: [248, 232, 206, 0.40],
    dashMoto: [248, 200, 112, 0.85],
    bldgShadow: '#58683C',
    label: [255, 240, 218, 0.45],
    labelHalo: [38, 32, 42, 0.6],
    lightColor: '#FFD2BE',
    lightIntensity: 0.30,
    lightPos: [1.1, 180, 37],
    buildings: ["#A8939C","#A08087","#8D829D","#777F79","#797E9D","#85818E","#AA989B"],
  };

  var PAL_NIGHT = {
    grass: '#1B2920',
    grassAlt: '#1F2F24',
    residential: '#202E25',
    park: '#15231A',
    wood: '#101C14',
    water: '#152737',
    waterLine: '#1B3246',
    asphaltMinor: '#2C2E3B',
    asphaltMajor: '#242633',
    asphaltMoto: '#1E202C',
    curb: '#353740',
    curbMinor: '#3A3B42',
    curbMoto: '#383A44',
    dash: [232, 224, 198, 0.62],
    lane: [220, 214, 192, 0.28],
    dashMoto: [238, 198, 110, 0.66],
    bldgShadow: '#121C16',
    label: [225, 220, 205, 0.34],
    labelHalo: [14, 16, 22, 0.72],
    lightColor: '#8FA8D6',
    lightIntensity: 0.34,
    lightPos: [1.2, 220, 45],
    buildings: [
      '#3B3630',
      '#3E3236',
      '#373A44',
      '#283636',
      '#293342',
      '#352F3E',
      '#34373D'
    ]
  };

  // Rain/overcast subtle misty desaturation targets (matching reference clip rain frames)
  var RAIN_TINT_DAY = '#7B8480';
  var RAIN_TINT_NIGHT = '#1B222B';

  function computePalette(nightT, duskT, rainT) {
    var d = duskT * (1 - nightT);
    var n = nightT;

    var twilight = Math.sin(Math.PI * n);
    var roadKeys = { asphaltMinor: 1, asphaltMajor: 1, asphaltMoto: 1, curb: 1, curbMinor: 1, curbMoto: 1 };
    function softBlend(day, dusk, night, keepRoad) {
      var c = day;
      if (d > 0.001) c = mixHex(c, dusk, d);
      if (n > 0.001) c = mixHex(c, night, n);
      if (!keepRoad && n > 0 && n < 1 && d < 1) {
        var mid = n < 0.5 ? dusk : mixHex(dusk, night, (n - 0.5) * 1.35);
        c = mixHex(c, mid, twilight * 0.48 * (1 - d));
      }
      return c;
    }
    function blendColor(key) {
      var c = softBlend(PAL_DAY[key], PAL_DUSK[key], PAL_NIGHT[key], !!roadKeys[key]);
      if (rainT > 0.001) {
        var rt = mixHex(RAIN_TINT_DAY, RAIN_TINT_NIGHT, n);
        c = mixHex(c, rt, rainT * 0.24);
      }
      return c;
    }

    function blendRgba(key) {
      var a = PAL_DAY[key];
      var b = d > 0.001 ? [
        a[0] + (PAL_DUSK[key][0] - a[0]) * d,
        a[1] + (PAL_DUSK[key][1] - a[1]) * d,
        a[2] + (PAL_DUSK[key][2] - a[2]) * d,
        a[3] + (PAL_DUSK[key][3] - a[3]) * d
      ] : a;
      return mixRgba(b, PAL_NIGHT[key], n);
    }

    var bldgs = [];
    for (var i = 0; i < PAL_DAY.buildings.length; i++) {
      var bc = softBlend(PAL_DAY.buildings[i], PAL_DUSK.buildings[i], PAL_NIGHT.buildings[i], false);
      if (rainT > 0.001) {
        var rtb = mixHex(RAIN_TINT_DAY, RAIN_TINT_NIGHT, n);
        bc = mixHex(bc, rtb, rainT * 0.22);
      }
      bldgs.push(bc);
    }

    var lightColor = PAL_DAY.lightColor;
    if (d > 0.001) lightColor = mixHex(lightColor, PAL_DUSK.lightColor, d);
    if (n > 0.001) lightColor = mixHex(lightColor, PAL_NIGHT.lightColor, n);
    if (rainT > 0.001) lightColor = mixHex(lightColor, n > 0.5 ? '#7E90AC' : '#D9E0E4', rainT * 0.35);

    var lightIntensity = PAL_DAY.lightIntensity + (PAL_DUSK.lightIntensity - PAL_DAY.lightIntensity) * d;
    lightIntensity = lightIntensity + (PAL_NIGHT.lightIntensity - lightIntensity) * n;
    lightIntensity = lightIntensity * (1 - rainT * 0.2);

    var lp0 = PAL_DAY.lightPos;
    var lp1 = d > 0.001 ? [
      lp0[0] + (PAL_DUSK.lightPos[0] - lp0[0]) * d,
      lp0[1] + (PAL_DUSK.lightPos[1] - lp0[1]) * d,
      lp0[2] + (PAL_DUSK.lightPos[2] - lp0[2]) * d
    ] : lp0;
    var lightPos = [
      +(lp1[0] + (PAL_NIGHT.lightPos[0] - lp1[0]) * n).toFixed(2),
      +(lp1[1] + (PAL_NIGHT.lightPos[1] - lp1[1]) * n).toFixed(1),
      +(lp1[2] + (PAL_NIGHT.lightPos[2] - lp1[2]) * n).toFixed(1)
    ];

    return {
      grass: blendColor('grass'),
      grassAlt: blendColor('grassAlt'),
      residential: blendColor('residential'),
      park: blendColor('park'),
      wood: blendColor('wood'),
      water: blendColor('water'),
      waterLine: blendColor('waterLine'),
      asphaltMinor: blendColor('asphaltMinor'),
      asphaltMajor: blendColor('asphaltMajor'),
      asphaltMoto: blendColor('asphaltMoto'),
      curb: blendColor('curb'),
      curbMinor: blendColor('curbMinor'),
      curbMoto: blendColor('curbMoto'),
      dash: blendRgba('dash'),
      lane: blendRgba('lane'),
      dashMoto: blendRgba('dashMoto'),
      bldgShadow: blendColor('bldgShadow'),
      label: blendRgba('label'),
      labelHalo: blendRgba('labelHalo'),
      buildings: bldgs,
      lightColor: lightColor,
      lightIntensity: +lightIntensity.toFixed(3),
      lightPos: lightPos
    };
  }

  // ---- Game-only Time of Day preference (shared with rally mode via castle_maps_game_time_v1) ----
  function normalizeTimeMode(v) {
    return (v === 'day' || v === 'night' || v === 'auto') ? v : 'auto';
  }

  function getTimeMode() {
    try { return normalizeTimeMode(localStorage.getItem(TIME_KEY)); }
    catch (e) { return 'auto'; }
  }

  function refreshTimeButtons() {
    var mode = getTimeMode();
    try {
      var btns = document.querySelectorAll('[data-game-time]');
      for (var i = 0; i < btns.length; i++) {
        var active = btns[i].getAttribute('data-game-time') === mode;
        btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
        btns[i].classList.toggle('active', active);
      }
    } catch (e) {}
  }

  function setTimeMode(mode, opts) {
    mode = normalizeTimeMode(mode);
    try { localStorage.setItem(TIME_KEY, mode); } catch (e) {}
    refreshTimeButtons();
    st.targets = null;
    if (st.active && st.map) {
      if (opts && opts.instant) {
        var t = readLightTargets();
        st.nightT = t.night;
        st.duskT = t.dusk;
        st.rainT = t.rain;
        st.lastKey = '';
      }
      st.lastCheckAt = 0;
      tick(st.map, performance.now(), !!(opts && opts.instant));
    }
    return mode;
  }

  function isEffectiveNight() {
    var override = st.lightOverride;
    if (!override) {
      try { var q = new URLSearchParams(location.search).get('gameLight'); if (q) override = q; } catch (e) {}
    }
    if (override === 'night') return true;
    if (override === 'day' || override === 'dusk' || override === 'golden' || override === 'sunset' || override === 'sunrise') return false;
    var tm = getTimeMode();
    if (tm === 'night') return true;
    if (tm === 'day') return false;
    return document.body.classList.contains('night');
  }

  function mountTimeControl(panel) {
    if (!panel || panel.querySelector('.cd-time-wrap')) return;
    injectCss();
    var wrap = document.createElement('div');
    wrap.className = 'cd-sound cd-time-wrap';
    wrap.innerHTML = '<div class="cd-sound-label">Time of day</div>';
    var seg = document.createElement('div');
    seg.className = 'cd-time-seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Time of day');
    var curMode = getTimeMode();
    [['day', 'Day'], ['night', 'Night'], ['auto', 'Auto']].forEach(function (item) {
      var b = document.createElement('button');
      var isAct = item[0] === curMode;
      b.type = 'button';
      b.className = 'cd-time-btn' + (isAct ? ' active' : '');
      b.setAttribute('data-game-time', item[0]);
      b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      b.textContent = item[1];
      b.addEventListener('click', function () { setTimeMode(item[0]); });
      seg.appendChild(b);
    });
    wrap.appendChild(seg);
    panel.appendChild(wrap);
    refreshTimeButtons();
  }

  // ---- Environment sensing (reuses Castle Maps day/night, sky phase & weather) ----
  function readWeatherKind() {
    try {
      var forced = new URLSearchParams(location.search).get('fxWeather');
      if (forced) return forced === 'thunder' ? 'storm' : forced;
    } catch (e) {}
    try {
      var w = JSON.parse(localStorage.getItem('castle_maps_weather_v1') || 'null');
      if (w && typeof w.code === 'number' && !(typeof w.time === 'number' && Date.now() - w.time > 12 * 3600 * 1000)) {
        var c = w.code;
        if (c === 95 || c === 96 || c === 99) return 'storm';
        if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
        if (c === 3 || c === 45 || c === 48) return 'cloudy';
      }
    } catch (e) {}
    return 'clear';
  }

  function readLightTargets() {
    var override = st.lightOverride;
    if (!override) {
      try {
        var q = new URLSearchParams(location.search).get('gameLight');
        if (q) override = q;
      } catch (e) {}
    }

    var tm = getTimeMode();
    var night = tm === 'night' ? true : (tm === 'day' ? false : document.body.classList.contains('night'));
    var phase = '';
    if (tm === 'auto') {
      try {
        var s = document.getElementById('splashScreen');
        phase = (s && s.dataset && s.dataset.sky) || '';
      } catch (e) {}
    }

    if (override === 'night') { night = true; phase = 'night'; }
    else if (override === 'day') { night = false; phase = 'day'; }
    else if (override === 'dusk' || override === 'golden' || override === 'sunset' || override === 'sunrise') {
      night = false; phase = 'golden';
    }

    var dusk = !night && (phase === 'golden' || phase === 'sunrise' || phase === 'sunset' || phase === 'dusk');
    var weather = readWeatherKind();
    var rain = (weather === 'rain' || weather === 'storm') ? 1 : (weather === 'cloudy' ? 0.45 : 0);

    return { night: night ? 1 : 0, dusk: dusk ? 1 : 0, rain: rain, rainKind: weather };
  }

  // ---- Pre-generated Low-Poly Tree Icons, Park Pattern & Night Window Pattern ----
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function drawLowPolyTree(ctx, cx, cy, s, variant, night) {
    // Soft ground drop shadow
    ctx.save();
    ctx.fillStyle = night ? 'rgba(4,8,12,0.46)' : 'rgba(28,44,18,0.26)';
    ctx.beginPath();
    ctx.ellipse(cx + s * 0.14, cy + s * 0.24, s * 0.36, s * 0.17, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Chunky low-poly trunk
    ctx.fillStyle = night ? '#271E18' : '#7A5638';
    ctx.fillRect(cx - s * 0.08, cy + s * 0.04, s * 0.16, s * 0.22);
    ctx.fillStyle = night ? '#1C1510' : '#5D3F28';
    ctx.fillRect(cx, cy + s * 0.04, s * 0.08, s * 0.22);

    // 3 faceted palettes: emerald, olive-lime, cypress-pine
    var pal;
    if (night) {
      pal = [
        ['#294935', '#1E3829', '#14271D'],
        ['#314D30', '#253C25', '#1A2C1B'],
        ['#244234', '#1A3227', '#11221B']
      ][variant % 3];
    } else {
      pal = [
        ['#69B358', '#4F9547', '#397336'],
        ['#A2C455', '#82A642', '#628331'],
        ['#5CA156', '#468344', '#326331']
      ][variant % 3];
    }

    // Angular low-poly crown (3 flat-shaded facets)
    var topY = cy - s * 0.44;
    var midY = cy - s * 0.10;
    var botY = cy + s * 0.10;
    var w = (variant % 3 === 2) ? s * 0.33 : s * 0.42;

    // Left lit facet
    ctx.fillStyle = pal[0];
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx - w, midY);
    ctx.lineTo(cx - w * 0.62, botY);
    ctx.lineTo(cx - w * 0.08, midY + s * 0.04);
    ctx.closePath();
    ctx.fill();

    // Center mid facet
    ctx.fillStyle = pal[1];
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx - w * 0.08, midY + s * 0.04);
    ctx.lineTo(cx - w * 0.62, botY);
    ctx.lineTo(cx + w * 0.56, botY);
    ctx.lineTo(cx + w * 0.25, midY - s * 0.02);
    ctx.closePath();
    ctx.fill();

    // Right shaded facet
    ctx.fillStyle = pal[2];
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx + w * 0.25, midY - s * 0.02);
    ctx.lineTo(cx + w * 0.56, botY);
    ctx.lineTo(cx + w, midY + s * 0.02);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function addCanvasImage(m, id, canvas, pixelRatio) {
    try {
      if (m.hasImage && m.hasImage(id)) return;
      var ctx = canvas.getContext('2d');
      var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      m.addImage(id, { width: canvas.width, height: canvas.height, data: imgData.data }, { pixelRatio: pixelRatio || 2 });
    } catch (e) {}
  }

  function ensureImages(m) {
    if (st.imagesReady && m.hasImage && m.hasImage(GT_PREFIX + 'tree-day-0')) return;
    // 1. Pre-generate 3 day + 3 night upright low-poly tree icons (64x64 @2x)
    for (var v = 0; v < 3; v++) {
      var cd = makeCanvas(64, 64);
      drawLowPolyTree(cd.getContext('2d'), 32, 36, 46, v, false);
      addCanvasImage(m, GT_PREFIX + 'tree-day-' + v, cd, 2);

      var cn = makeCanvas(64, 64);
      drawLowPolyTree(cn.getContext('2d'), 32, 36, 46, v, true);
      addCanvasImage(m, GT_PREFIX + 'tree-night-' + v, cn, 2);
    }

    // 2. Pre-generate tileable 256x256 low-poly tree cluster patterns for parks & woods (day + night)
    var spots = [
      [42, 46, 36, 0],
      [148, 38, 32, 1],
      [218, 92, 38, 2],
      [88, 126, 40, 1],
      [176, 162, 34, 0],
      [44, 206, 36, 2],
      [134, 224, 34, 0]
    ];
    [false, true].forEach(function (isNight) {
      var pc = makeCanvas(256, 256);
      var pctx = pc.getContext('2d');
      for (var i = 0; i < spots.length; i++) {
        var sp = spots[i];
        drawLowPolyTree(pctx, sp[0], sp[1], sp[2], sp[3], isNight);
      }
      addCanvasImage(m, GT_PREFIX + (isNight ? 'park-pat-night' : 'park-pat-day'), pc, 2);
    });

    // 3. Pre-generate 64x64 night lit-window facade pattern (dark indigo facade + sparse warm glowing windows)
    var wc = makeCanvas(64, 64);
    var wctx = wc.getContext('2d');
    wctx.fillStyle = '#252B3B';
    wctx.fillRect(0, 0, 64, 64);
    // Subtle floor lines
    wctx.fillStyle = '#1E2331';
    for (var y = 0; y < 64; y += 16) wctx.fillRect(0, y, 64, 2);
    // Tasteful sparse warm lit windows
    var wins = [
      [6, 5, 7, 6, '#FFD988'],
      [24, 5, 7, 6, '#F2BE68'],
      [48, 21, 7, 6, '#FFE6A8'],
      [14, 21, 7, 6, '#E8B25A'],
      [34, 37, 8, 6, '#FFD988'],
      [6, 53, 7, 6, '#FFE3A0'],
      [46, 53, 7, 6, '#F0BA62']
    ];
    for (var wi = 0; wi < wins.length; wi++) {
      var wn = wins[wi];
      wctx.fillStyle = wn[4];
      wctx.fillRect(wn[0], wn[1], wn[2], wn[3]);
    }
    addCanvasImage(m, GT_PREFIX + 'windows-night', wc, 2);

    st.imagesReady = true;
  }

  // ---- CSS & Smooth Transition Veil ----
  function injectCss() {
    if (document.getElementById(STYLE_EL_ID)) return;
    var el = document.createElement('style');
    el.id = STYLE_EL_ID;
    el.textContent = [
      'body.castle-drive-active #map { filter: none !important; }',
      'body.castle-drive-active #parchmentOverlay { opacity: 0 !important; transition: opacity 0.36s ease; }',
      'body.castle-drive-active #bsSideBtn, body.castle-drive-active #bsSidePanel { display: none !important; }',
      '#castle-gametheme-veil {',
      '  position: fixed; inset: 0; z-index: 22; pointer-events: none;',
      '  opacity: 0; transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1);',
      '  will-change: opacity;',
      '}',
      '.cd-time-seg { display: flex; gap: 4px; margin-top: 4px; padding: 3px; border-radius: 10px; background: rgba(46,41,36,0.08); }',
      'body.night .cd-time-seg { background: rgba(255,255,255,0.08); }',
      '.cd-time-btn {',
      '  flex: 1; border: 0; border-radius: 8px; padding: 6px 4px;',
      '  font: 500 12px/1.1 inherit; color: inherit; background: transparent;',
      '  opacity: 0.72; cursor: pointer; transition: background 0.2s ease, opacity 0.2s ease, color 0.2s ease;',
      '}',
      '.cd-time-btn.active {',
      '  opacity: 1; background: rgba(166,43,34,0.16); color: #8E241C; font-weight: 600;',
      '}',
      'body.night .cd-time-btn.active {',
      '  background: rgba(233,166,59,0.22); color: #FFD073;',
      '}'
    ].join('\n');
    document.head.appendChild(el);
  }

  function pulseVeil(isNight, enterMode) {
    try {
      clearTimeout(st.veilTimer);
      var veil = document.getElementById(VEIL_EL_ID);
      if (!veil) {
        veil = document.createElement('div');
        veil.id = VEIL_EL_ID;
        document.body.appendChild(veil);
      }
      veil.style.transition = 'none';
      veil.style.background = isNight
        ? 'radial-gradient(circle at 50% 60%, rgba(24,36,30,0.46), rgba(14,18,26,0.62))'
        : 'radial-gradient(circle at 50% 60%, rgba(138,168,104,0.34), rgba(235,230,218,0.46))';
      veil.style.opacity = enterMode ? '0.9' : '0.78';
      // Force layout before fading out
      void veil.offsetWidth;
      veil.style.transition = 'opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1)';
      veil.style.opacity = '0';
      st.veilTimer = setTimeout(function () {
        if (veil && veil.parentNode) veil.parentNode.removeChild(veil);
      }, 420);
    } catch (e) {}
  }

  // ---- Vector Source Detection ----
  function findVectorSource(m) {
    try {
      var style = m.getStyle();
      if (!style || !style.sources) return null;
      if (style.sources.openmaptiles) return 'openmaptiles';
      var keys = Object.keys(style.sources);
      for (var i = 0; i < keys.length; i++) {
        if (style.sources[keys[i]] && style.sources[keys[i]].type === 'vector') return keys[i];
      }
    } catch (e) {}
    return null;
  }

  // ---- Guard against index.html applyMapTheme() overwriting game layers on zoom/move ----
  var ownWrite = false;
  function installGuard(m) {
    if (!m || m.__gtGuard) return;
    var origPaint = m.setPaintProperty;
    var origLayout = m.setLayoutProperty;
    var origLight = m.setLight;
    m.__gtOrigPaint = origPaint;
    m.__gtOrigLayout = origLayout;
    m.__gtOrigLight = origLight;
    m.setPaintProperty = function (id, prop, val) {
      if (st.active && !ownWrite) return m;
      if (ownWrite) {
        try {
          if (m.getLayer(id)) {
            var cur = m.getPaintProperty(id, prop);
            if (cur === val || JSON.stringify(cur) === JSON.stringify(val)) return m;
          }
        } catch (e) {}
      }
      return origPaint.apply(this, arguments);
    };
    m.setLayoutProperty = function (id, prop, val) {
      if (st.active && !ownWrite) return m;
      return origLayout.apply(this, arguments);
    };
    if (typeof origLight === 'function') {
      m.setLight = function () {
        if (st.active && !ownWrite) return m;
        return origLight.apply(this, arguments);
      };
    }
    m.__gtGuard = true;
  }

  function uninstallGuard(m) {
    if (!m || !m.__gtGuard) return;
    if (m.__gtOrigPaint) m.setPaintProperty = m.__gtOrigPaint;
    if (m.__gtOrigLayout) m.setLayoutProperty = m.__gtOrigLayout;
    if (m.__gtOrigLight) m.setLight = m.__gtOrigLight;
    m.__gtGuard = false;
    m.__gtOrigPaint = null;
    m.__gtOrigLayout = null;
    m.__gtOrigLight = null;
  }

  function withOwnWrite(fn) {
    ownWrite = true;
    try { return fn(); }
    finally { ownWrite = false; }
  }

  // ---- Save & Restore helpers ----
  function saveVis(m, id) {
    if (!m.getLayer(id) || id in st.savedVis) return;
    try {
      st.savedVis[id] = m.getLayoutProperty(id, 'visibility');
    } catch (e) {
      st.savedVis[id] = undefined;
    }
  }

  function setVis(m, id, vis) {
    if (!m.getLayer(id)) return;
    saveVis(m, id);
    try {
      if (m.getLayoutProperty(id, 'visibility') !== vis) {
        m.setLayoutProperty(id, 'visibility', vis);
      }
    } catch (e) {}
  }

  function savePaint(m, id, prop) {
    if (!m.getLayer(id)) return;
    if (!st.savedPaint[id]) st.savedPaint[id] = {};
    if (prop in st.savedPaint[id]) return;
    try {
      st.savedPaint[id][prop] = m.getPaintProperty(id, prop);
    } catch (e) {
      st.savedPaint[id][prop] = undefined;
    }
  }

  function setPaint(m, id, prop, val) {
    if (!m.getLayer(id)) return;
    savePaint(m, id, prop);
    try {
      var cur = m.getPaintProperty(id, prop);
      if (cur !== val && JSON.stringify(cur) !== JSON.stringify(val)) {
        m.setPaintProperty(id, prop, val);
      }
    } catch (e) {}
  }

  // ---- Layer Classification: what to hide vs style ----
  var KEEP_LABELS = { 'highway-name-minor': true, 'highway-name-major': true };

  function shouldHideBaseLayer(layer) {
    var id = layer.id || '';
    if (id.indexOf(GT_PREFIX) === 0 || id === GAME_BUILDINGS_ID) return false;
    var src = layer['source-layer'] || '';
    if (id === '3d-buildings' || id === 'cm-classic-arterial') return true;
    // Hide all POI, shields, place labels, water labels, airport labels, boundaries, railways
    if (layer.type === 'symbol' && !KEEP_LABELS[id]) return true;
    if (src === 'poi' || src === 'aerodrome_label' || src === 'place' || src === 'water_name' || src === 'boundary') return true;
    if (id.indexOf('railway') === 0 || id.indexOf('boundary') === 0 || id.indexOf('highway-shield') === 0 || id.indexOf('road_shield') === 0) return true;
    // Hide raw Positron road lines so our crisp game road stack renders cleanly without double edges
    if (src === 'transportation' && layer.type === 'line') return true;
    return false;
  }

  // ---- Build Building Color Expression ----
  function buildingColorExpr(cols) {
    // Deterministic hash across feature id + height so adjacent buildings get varied muted pastel tones
    var hash = [
      '%',
      ['abs', ['round', ['+',
        ['to-number', ['coalesce', ['id'], 0], 0],
        ['*', ['coalesce', ['get', 'render_height'], ['get', 'height'], 9], 3]
      ]]],
      cols.length
    ];
    var expr = ['match', hash];
    for (var i = 0; i < cols.length - 1; i++) {
      expr.push(i, cols[i]);
    }
    expr.push(cols[cols.length - 1]);
    return expr;
  }

  // ---- Nearby instanced low-poly scenery ----
  var GROVE_SRC = GT_PREFIX + 'groves-src';
  var ORIG_H = ['coalesce', ['get', 'render_height'], ['get', 'height'], 9];
  var ORIG_B = ['coalesce', ['get', 'render_min_height'], ['get', 'min_height'], 0];
  // OSM building identifiers commonly end in zero; divide first so thinning is varied.
  var BUILDING_ID = ['floor', ['/', ['abs', ['to-number', ['coalesce', ['id'], ORIG_H], 0]], 10]];
  var BUCKET = ['%', ['+', BUILDING_ID, ['floor', ['/', BUILDING_ID, 7]]], 5];
  var THIN_BUILDING = ['case',
    ['<', ORIG_H, 10], ['<=', BUCKET, 1],
    ['<', ORIG_H, 18], ['==', BUCKET, 0],
    false];
  function buildingThinned(f) {
    var p = f.properties || {};
    var h = p.render_height != null ? p.render_height : (p.height != null ? p.height : 9);
    var raw = f.id != null ? Number(f.id) : Number(h);
    var id = Math.floor(Math.abs(raw || 0) / 10);
    var b = (id + Math.floor(id / 7)) % 5;
    return h < 10 ? b <= 1 : h < 18 ? b === 0 : false;
  }
  function dayBuildingHeight() {
    return ['case', THIN_BUILDING, 0, ['min', 9, ['max', 3.5, ['*', 0.85, ORIG_H]]]];
  }
  var lastBuildingKey = '';
  function applyBuildingScale(m, initial) {
    if (!m.getLayer(GAME_BUILDINGS_ID)) return;
    // Quantize geometry changes during blending; endpoints remain exact.
    var n = st.nightT <= 0 ? 0 : st.nightT >= 1 ? 1 : Math.round(st.nightT * 8) / 8;
    var key = String(n);
    if (!initial && key === lastBuildingKey) return;
    lastBuildingKey = key;
    var height, base;
    if (n >= 1) {
      height = ORIG_H;
      base = ORIG_B;
    } else if (n <= 0) {
      height = dayBuildingHeight();
      base = ['min', ORIG_B, height];
    } else {
      height = ['+', ['*', dayBuildingHeight(), 1 - n], ['*', ORIG_H, n]];
      base = ['min', ORIG_B, height];
    }
    m.setPaintProperty(GAME_BUILDINGS_ID, 'fill-extrusion-height',
      ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.1, height]);
    m.setPaintProperty(GAME_BUILDINGS_ID, 'fill-extrusion-base', base);
    m.setPaintProperty(GAME_BUILDINGS_ID, 'fill-extrusion-vertical-gradient', n > 0.5);
    setPaint(m, 'building', 'fill-opacity', +(0.08 + 0.34 * n).toFixed(3));
    var wantThin = n <= 0;
    if (initial || st.thinned !== wantThin) {
      st.thinned = wantThin;
      m.setFilter(GAME_BUILDINGS_ID, wantThin ? ['all', ['!=', THIN_BUILDING, true]] : null);
      if (m.getLayer(GT_PREFIX + 'building-shadows')) {
        m.setFilter(GT_PREFIX + 'building-shadows', wantThin ? ['all', ['!=', THIN_BUILDING, true]] : null);
      }
    }
    if (m.getLayer(GT_PREFIX + 'night-windows')) {
      m.setPaintProperty(GT_PREFIX + 'night-windows', 'fill-extrusion-height', ['+', height, 0.12]);
      m.setPaintProperty(GT_PREFIX + 'night-windows', 'fill-extrusion-base', base);
    }
  }

  var SKY = {
    day: { top: '#83B6D6', middle: '#B5D3DF', horizon: '#F3E4C8', fog: '#DCD8C7' },
    dusk: { top: '#494D7E', middle: '#B77F9F', horizon: '#F6B98F', fog: '#9D7F91' },
    night: { top: '#071632', middle: '#112B55', horizon: '#2B4770', fog: '#243958' },
    rain: { top: '#788793', middle: '#A0ABAF', horizon: '#C8C4B9', fog: '#ADB4AF' }
  };
  function skyColor(k) {
    var n = st.nightT, d = st.duskT * (1 - n);
    var c = mixHex(SKY.day[k], SKY.dusk[k], Math.max(d, Math.sin(Math.PI * n) * 0.48));
    if (st.rainT > 0) {
      var rc = mixHex(SKY.rain[k], SKY.night[k], n * 0.85);
      c = mixHex(c, rc, st.rainT * 0.72 * (1 - n * 0.35));
    }
    if (n > 0) c = mixHex(c, SKY.night[k], n);
    return c;
  }

  function applyGrovePalette(m) {
    var n = st.nightT;
    var d = st.duskT * (1 - n);
    st.sky = { top: skyColor('top'), middle: skyColor('middle'), horizon: skyColor('horizon'), fog: skyColor('fog') };
    var sky = {
      'sky-color': st.sky.top,
      'horizon-color': st.sky.horizon,
      'fog-color': st.sky.fog,
      'fog-ground-blend': 0.65,
      'horizon-fog-blend': 0.85,
      'sky-horizon-blend': 0.8,
      'atmosphere-blend': 0
    };
    var sk = st.sky.top + st.sky.middle + st.sky.horizon + st.sky.fog;
    if (typeof m.setSky === 'function' && sk !== st.skyKey) {
      st.skyKey = sk;
      try { m.setSky(sky); } catch (e) { st.groveError = String(e.message || e); }
    }
    // Original park patterns remain at night; instanced trees replace them by day.
    ['park-trees', 'wood-trees'].forEach(function (name) {
      var id = GT_PREFIX + name;
      if (m.getLayer(id)) {
        var max = name === 'park-trees' ? 0.92 : 0.95;
        m.setPaintProperty(id, 'fill-opacity', ['interpolate', ['linear'], ['zoom'], 14, 0, 15, +(max * n).toFixed(3)]);
      }
    });
    if (m.getLayer(GT_PREFIX + 'trees-upright')) {
      m.setPaintProperty(GT_PREFIX + 'trees-upright', 'icon-opacity',
        ['interpolate', ['linear'], ['zoom'], 15.5, 0, 16.2, +(0.96 * n).toFixed(3)]);
    }

    // Long, low shadows at dusk; shorter shadows during the day.
    var len = 2.2 + 4.8 * d;
    var dx = 0.72 + 0.27 * d, dy = 0.69 - 0.48 * d;
    var norm = Math.hypot(dx, dy);
    dx /= norm; dy /= norm;
    if (n > 0) { dx = dx * (1 - n) + 0.45 * n; dy = dy * (1 - n) + 0.55 * n; len = len * (1 - n) + 1.5 * n; }
    st.shadow = { x: dx * len, y: dy * len };
    var sid = GT_PREFIX + 'building-shadows';
    if (m.getLayer(sid)) {
      var px = 1 / metersPerPixel(CHASE_ZOOM, (m.getCenter ? m.getCenter().lat : 25.7));
      // fill-translate is measured in screen pixels; scale it across the chase zoom range.
      var tx = dx * len * px, ty = -dy * len * px;
      function tr(z) { var f = Math.pow(2, z - CHASE_ZOOM); return ['literal', [+(tx * f).toFixed(2), +(ty * f).toFixed(2)]]; }
      m.setPaintProperty(sid, 'fill-translate', ['interpolate', ['exponential', 2], ['zoom'], 15, tr(15), 18, tr(18), 20.15, tr(20.15), 22, tr(22)]);
      m.setPaintProperty(sid, 'fill-opacity', +(0.18 * (1 - n) + 0.20 * n).toFixed(3));
    }
    ['minor', 'major', 'moto'].forEach(function (kind) {
      var id = GT_PREFIX + 'wet-' + kind;
      if (m.getLayer(id)) {
        var wet = st.wet || 0;
        m.setPaintProperty(id, 'line-opacity', +(wet * (0.13 + 0.05 * n)).toFixed(3));
      }
    });
  }
  function metersPerPixel(z, lat) {
    return 40075016.686 * Math.cos(lat * Math.PI / 180) / (512 * Math.pow(2, z));
  }

  // ---- Shared geometry and WebGL helpers ----
  function groveHash(x, y, salt) {
    var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function mercX(lon) { return (lon + 180) / 360; }
  function mercY(lat) { return (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2; }
  function mercScale(lat) { return 1 / (40075016.686 * Math.cos(lat * Math.PI / 180)); }

  function localMatrix(m, origin, out) {
    var M = m.transform && m.transform.mercatorMatrix;
    if (!M) return false;
    var s = origin.scale;
    for (var r = 0; r < 4; r++) {
      out[r] = M[r] * s;
      out[4 + r] = -M[4 + r] * s;
      out[8 + r] = M[8 + r] * s;
      out[12 + r] = M[r] * origin.mx + M[4 + r] * origin.my + M[12 + r];
    }
    return true;
  }
  function makeOrigin(lon, lat) {
    return { lng: lon, lat: lat, mx: mercX(lon), my: mercY(lat), scale: mercScale(lat) };
  }

  function meshBuilder() {
    var v = [];
    function face(a, b, c, part) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      var light = 0.77 + 0.23 * Math.max(-0.6, -0.45 * nx - 0.35 * ny + 0.65 * nz);
      light = Math.min(1.05, light);
      [a, b, c].forEach(function (p) { v.push(p[0], p[1], p[2], light, part); });
    }
    function loft(rings, sides, part, cx, cy) {
      cx = cx || 0; cy = cy || 0;
      for (var j = 0; j < rings.length - 1; j++) {
        var A = rings[j], B = rings[j + 1];
        for (var i = 0; i < sides; i++) {
          var t0 = i / sides * Math.PI * 2, t1 = (i + 1) / sides * Math.PI * 2;
          var a = [cx + Math.cos(t0) * A[1], cy + Math.sin(t0) * A[1], A[0]];
          var b = [cx + Math.cos(t1) * A[1], cy + Math.sin(t1) * A[1], A[0]];
          var c = [cx + Math.cos(t1) * B[1], cy + Math.sin(t1) * B[1], B[0]];
          var d = [cx + Math.cos(t0) * B[1], cy + Math.sin(t0) * B[1], B[0]];
          if (B[1] === 0) face(a, b, d, part);
          else if (A[1] === 0) face(a, c, d, part);
          else { face(a, b, c, part); face(a, c, d, part); }
        }
      }
    }
    function box(x0, y0, z0, x1, y1, z1, part) {
      var p = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
      [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]].forEach(function (f) {
        face(p[f[0]], p[f[1]], p[f[2]], part);
        face(p[f[0]], p[f[2]], p[f[3]], part);
      });
    }
    return { v: v, loft: loft, box: box };
  }
  function sceneryMeshes() {
    var pine = meshBuilder(), round = meshBuilder(), lamp = meshBuilder();
    pine.loft([[0, .32], [3.2, .24]], 5, 0);
    pine.loft([[1.8, 2.5], [6.4, 0]], 7, 1);
    pine.loft([[4.0, 1.9], [8.5, 0]], 7, 1);
    round.loft([[0, .32], [3.6, .24]], 5, 0);
    round.loft([[2.3, 0], [3.2, 1.9], [5.0, 2.65], [6.8, 1.9], [7.8, 0]], 7, 1);
    lamp.loft([[0, .24], [7.2, .17]], 5, 2);
    // The arm points along local +x, toward the road.
    lamp.box(-.1, -.1, 7.0, 1.65, .1, 7.18, 2);
    lamp.box(1.05, -.32, 6.85, 2.05, .32, 7.10, 3);
    return [pine.v, round.v, lamp.v];
  }

  function compileProgram(gl, vs, fs, attrs) {
    function sh(type, source) {
      var s = gl.createShader(type);
      gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        var msg = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(msg || 'Shader compilation failed');
      }
      return s;
    }
    var a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
    var p = gl.createProgram();
    gl.attachShader(p, a); gl.attachShader(p, b);
    attrs.forEach(function (name, i) { gl.bindAttribLocation(p, i, name); });
    gl.linkProgram(p);
    gl.deleteShader(a); gl.deleteShader(b);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'Shader link failed');
    return p;
  }
  var glMatrix = new Float64Array(16);
  var glMatrix32 = new Float32Array(16);

  function beginGL(gl) {
    var webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    var vao = webgl2 ? gl.getParameter(gl.VERTEX_ARRAY_BINDING) : null;
    if (webgl2) gl.bindVertexArray(null);
    return { webgl2: webgl2, vao: vao };
  }
  function endGL(gl, saved, count, ext) {
    for (var i = 0; i < count; i++) {
      if (ext) ext.vertexAttribDivisorANGLE(i, 0);
      gl.disableVertexAttribArray(i);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    if (saved.webgl2) gl.bindVertexArray(saved.vao);
    gl.depthMask(true);
  }

  function makeSceneryLayer() {
    var gl0 = null, prog = null, meshes = [], u = {}, ext = null, uploaded = -1;
    var failed = false;
    return {
      id: GT_PREFIX + 'scenery-3d',
      type: 'custom',
      renderingMode: '3d',
      onAdd: function (m, gl) {
        gl0 = gl;
        try {
          ext = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
            ? { vertexAttribDivisorANGLE: function (i, d) { gl.vertexAttribDivisor(i, d); }, drawElementsInstancedANGLE: null }
            : gl.getExtension('ANGLE_instanced_arrays');
          if (!ext) throw new Error('Instancing unavailable');
          var webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
          ext.draw = webgl2
            ? function (mode, first, count, n) { gl.drawArraysInstanced(mode, first, count, n); }
            : function (mode, first, count, n) { ext.drawArraysInstancedANGLE(mode, first, count, n); };
          prog = compileProgram(gl,
            'attribute vec3 a_pos;attribute vec2 a_info;attribute vec4 a_inst;attribute vec2 a_more;' +
            'uniform mat4 u_matrix;uniform vec3 u_car;varying float v_light;varying float v_part;varying float v_var;varying float v_dist;' +
            'void main(){float c=cos(a_more.x),s=sin(a_more.x);vec3 p=a_pos*a_inst.z;' +
            'vec3 w=vec3(a_inst.x+p.x*c-p.y*s,a_inst.y+p.x*s+p.y*c,p.z*a_inst.w);' +
            'v_light=a_info.x;v_part=a_info.y;v_var=a_more.y;v_dist=distance(w.xy,u_car.xy);gl_Position=u_matrix*vec4(w,1.0);float iw=(u_matrix*vec4(a_inst.xy,0.0,1.0)).w;float cw=(u_matrix*vec4(u_car.xy,0.0,1.0)).w;if(u_car.z>.5&&iw<cw*.92){gl_Position=vec4(2.0,2.0,2.0,1.0);}}',
            'precision mediump float;uniform vec3 u_fog;uniform vec3 u_fogRange;uniform vec3 u_time;varying float v_light;varying float v_part;varying float v_var;varying float v_dist;' +
            'void main(){vec3 leaf=v_var<.34?vec3(.43,.61,.34):(v_var<.67?vec3(.55,.66,.36):vec3(.38,.56,.43));' +
            'vec3 c=leaf;if(v_part<.5)c=vec3(.52,.45,.34);else if(v_part>2.5)c=vec3(.91,.88,.76);else if(v_part>1.5)c=vec3(.40,.43,.43);' +
            'float n=u_time.x,d=u_time.y;vec3 dusk=c*vec3(.79,.73,.75);c=mix(c,dusk,d*.8);c=mix(c,c*vec3(.30,.36,.43),n);' +
            'if(v_part>2.5)c=mix(c,vec3(1.0,.84,.55),clamp(n+d*.55,0.0,1.0));else c*=v_light;' +
            'c=mix(c,vec3(dot(c,vec3(.333))),u_time.z*.18);' +
            'float f=smoothstep(u_fogRange.x,u_fogRange.y,v_dist);gl_FragColor=vec4(mix(c,u_fog,f*u_fogRange.z),1.0);}',
            ['a_pos', 'a_info', 'a_inst', 'a_more']);
          ['u_matrix', 'u_car', 'u_fog', 'u_fogRange', 'u_time'].forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });
          meshes = sceneryMeshes().map(function (data) {
            var b = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
            return { mesh: b, count: data.length / 5, inst: gl.createBuffer(), n: 0 };
          });
          gl.bindBuffer(gl.ARRAY_BUFFER, null);
        } catch (e) {
          failed = true;
          st.groveError = String(e.message || e);
        }
      },
      render: function (gl, matrix) {
        if (failed || !prog || !st.active || !st.scene) return;
        var sc = st.scene;
        if (!localMatrix(st.map, sc.origin, glMatrix)) return;
        glMatrix32.set(glMatrix);
        var saved = beginGL(gl);
        try {
          gl.useProgram(prog);
          gl.enable(gl.DEPTH_TEST);
          gl.depthFunc(gl.LEQUAL);
          gl.depthMask(true);
          gl.disable(gl.BLEND);
          gl.disable(gl.CULL_FACE);
          gl.uniformMatrix4fv(u.u_matrix, false, glMatrix32);
          var c = st.map.getCenter();
          toScene(sc, c.lng, c.lat);
          gl.uniform3f(u.u_car, carX, carY, st.map.getPitch() > 65 ? 1 : 0);
          var f = hexToRgb(st.sky ? st.sky.fog : SKY.day.fog);
          gl.uniform3f(u.u_fog, f[0] / 255, f[1] / 255, f[2] / 255);
          if (quality.level >= 2) gl.uniform3f(u.u_fogRange, 110, 225, .72);
          else gl.uniform3f(u.u_fogRange, 180, 400, .35);
          gl.uniform3f(u.u_time, st.nightT, st.duskT * (1 - st.nightT), st.rainT);
          for (var k = 0; k < meshes.length; k++) {
            var mesh = meshes[k];
            if (uploaded !== sc.version) {
              gl.bindBuffer(gl.ARRAY_BUFFER, mesh.inst);
              var arr = sc.instances[k];
              gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
              mesh.n = arr.length / 6;
            }
            if (!mesh.n) continue;
            gl.bindBuffer(gl.ARRAY_BUFFER, mesh.mesh);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
            gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
            ext.vertexAttribDivisorANGLE(0, 0); ext.vertexAttribDivisorANGLE(1, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, mesh.inst);
            gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 24, 0);
            gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 24, 16);
            ext.vertexAttribDivisorANGLE(2, 1); ext.vertexAttribDivisorANGLE(3, 1);
            ext.draw(gl.TRIANGLES, 0, mesh.count, mesh.n);
          }
          uploaded = sc.version;
        } finally {
          endGL(gl, saved, 4, ext);
        }
      },
      onRemove: function (m, gl) {
        gl = gl || gl0;
        if (!gl) return;
        meshes.forEach(function (x) { gl.deleteBuffer(x.mesh); gl.deleteBuffer(x.inst); });
        if (prog) gl.deleteProgram(prog);
        meshes = []; prog = null; gl0 = null;
      }
    };
  }
  var carX = 0, carY = 0;
  function toScene(sc, lon, lat) {
    var dx = lon - sc.origin.lng;
    if (dx > 180) dx -= 360; else if (dx < -180) dx += 360;
    carX = dx / 360 / sc.origin.scale;
    carY = -(mercY(lat) - sc.origin.my) / sc.origin.scale;
  }

  // Ground shadows and warm light pools share one small transparent draw call.
  function makeGroundLayer() {
    var prog = null, buf = null, u = {}, uploaded = -1, count = 0, failed = false;
    return {
      id: GT_PREFIX + 'scenery-ground',
      type: 'custom',
      renderingMode: '2d',
      onAdd: function (m, gl) {
        try {
          prog = compileProgram(gl,
            'uniform mediump vec4 u_light;attribute vec2 a_pos;attribute vec2 a_uv;attribute vec2 a_kind;uniform mat4 u_matrix;uniform vec2 u_shadow;uniform vec2 u_car;' +
            'varying vec2 v_uv;varying float v_kind;varying float v_dist;varying float v_near;' +
            'void main(){vec2 p=a_pos;if(a_kind.x<.5)p+=u_shadow*a_kind.y;v_uv=a_uv;v_kind=a_kind.x;v_dist=distance(p,u_car);gl_Position=u_matrix*vec4(p,.03,1.0);v_near=u_light.w>.5?smoothstep(.65,.98,gl_Position.w/max(.001,(u_matrix*vec4(u_car,0.0,1.0)).w)):1.0;}',
            'precision mediump float;uniform vec4 u_light;varying vec2 v_uv;varying float v_kind;varying float v_dist;varying float v_near;' +
            'void main(){float r=length(v_uv);float g=max(0.0,1.0-r);g=g*g*(3.0-2.0*g);float fade=1.0-smoothstep(100.0,205.0,v_dist);' +
            'vec3 c=vec3(.12,.18,.10);float a=g*.19;' +
            'if(v_kind>.5&&v_kind<1.5){c=vec3(1.0,.77,.43);a=g*u_light.x*.48;}' +
            'else if(v_kind>1.5){c=vec3(1.0,.82,.56);a=g*u_light.x*u_light.z*.42;}' +
            'a*=fade*v_near;gl_FragColor=vec4(c*a,a);}',
            ['a_pos', 'a_uv', 'a_kind']);
          ['u_matrix', 'u_shadow', 'u_car', 'u_light'].forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });
          buf = gl.createBuffer();
        } catch (e) { failed = true; st.groveError = String(e.message || e); }
      },
      render: function (gl) {
        if (failed || !prog || !st.active || !st.scene) return;
        var sc = st.scene, m = st.map;
        if (!localMatrix(m, sc.origin, glMatrix)) return;
        glMatrix32.set(glMatrix);
        var saved = beginGL(gl);
        try {
          gl.useProgram(prog);
          gl.enable(gl.BLEND);
          gl.blendEquation(gl.FUNC_ADD);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.disable(gl.CULL_FACE);
          gl.depthMask(false);
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          if (uploaded !== sc.version) {
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sc.ground), gl.DYNAMIC_DRAW);
            count = sc.ground.length / 6;
            uploaded = sc.version;
          }
          gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
          gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8);
          gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16);
          gl.uniformMatrix4fv(u.u_matrix, false, glMatrix32);
          var sh = st.shadow || { x: 1.5, y: 1.5 };
          gl.uniform2f(u.u_shadow, sh.x, sh.y);
          var c = m.getCenter(); toScene(sc, c.lng, c.lat);
          gl.uniform2f(u.u_car, carX, carY);
          var light = Math.max(st.nightT, st.duskT * .55);
          gl.uniform4f(u.u_light, light, st.nightT, st.wet || 0, m.getPitch() > 65 ? 1 : 0);
          if (count) gl.drawArrays(gl.TRIANGLES, 0, count);
        } finally { endGL(gl, saved, 3, null); }
      },
      onRemove: function (m, gl) {
        if (buf) gl.deleteBuffer(buf);
        if (prog) gl.deleteProgram(prog);
        buf = null; prog = null;
      }
    };
  }
  function groundQuad(out, x, y, ux, uy, rx, ry, kind, follow) {
    var corners = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
    for (var i = 0; i < 6; i++) {
      var a = corners[i][0], b = corners[i][1];
      out.push(x + ux * a * rx - uy * b * ry, y + uy * a * rx + ux * b * ry, a, b, kind, follow ? 1 : 0);
    }
  }

  function addGroveLayers(m, firstLabel, beforeBldg) {
    var shadowBefore = m.getLayer(GT_PREFIX + 'road-curb-minor') ? GT_PREFIX + 'road-curb-minor' : firstLabel;
    addGtLayer(m, {
      id: GT_PREFIX + 'building-shadows', type: 'fill', source: st.srcId, 'source-layer': 'building',
      minzoom: 16.5,
      paint: { 'fill-color': '#26382B', 'fill-opacity': .18, 'fill-translate': [0, 0], 'fill-translate-anchor': 'map' }
    }, shadowBefore);
    addGtLayer(m, makeGroundLayer(), m.getLayer(GAME_BUILDINGS_ID) ? GAME_BUILDINGS_ID : firstLabel);
    addGtLayer(m, makeSceneryLayer(), firstLabel);
  }

  // Half-width in CSS pixels of the existing road casing.
  function roadHalfWidth(cls, z) {
    var stops, base;
    if (cls === 'motorway') { stops = [9, 58, 122, 188]; base = 1.4; }
    else if (cls === 'primary' || cls === 'secondary' || cls === 'tertiary' || cls === 'trunk') { stops = [13, 46, 98, 152]; base = 1.4; }
    else { stops = [9, 32, 68, 110]; base = 1.45; }
    var zs = [14, 17, 18.6, 20];
    if (z <= 14) return stops[0] / 2;
    if (z >= 20) return stops[3] / 2;
    var i = z < 17 ? 0 : z < 18.6 ? 1 : 2;
    var t = (Math.pow(base, z - zs[i]) - 1) / (Math.pow(base, zs[i + 1] - zs[i]) - 1);
    return (stops[i] + (stops[i + 1] - stops[i]) * t) / 2;
  }

  var sceneVersion = 0;
  var groveWorker = null;
  var groveWork = 0, groveMax = 0, groveRebuilt = false, groveChunkAt = 0;
  function updateGroves(m, now, force) {
    if (!st.active || !m) return;
    if (!groveWorker) {
      if (!force && now - (st.groveCheck || 0) < 900) return;
      groveWorker = groveJob(m, now, force);
    }
    var begin = performance.now(), budget = st.scene ? 3 : 8;
    groveChunkAt = begin;
    try {
      do {
        if (groveWorker.next().done) { groveWorker = null; return; }
      } while (force || performance.now() - begin < budget);
    } catch (e) { groveWorker = null; st.groveError = String(e && e.message || e); }
    finally {
      var used = performance.now() - begin;
      groveWork += used;
      groveMax = Math.max(groveMax, used);
      if (!groveWorker) {
        if (groveRebuilt) {
          st.groveMs = +groveWork.toFixed(2);
          st.groveMaxMs = +groveMax.toFixed(2);
        }
        groveWork = 0; groveMax = 0; groveRebuilt = false;
      }
    }
  }
  function* groveJob(m, now, force) {
    if (!st.active || !m || !m.getLayer(GT_PREFIX + 'scenery-3d')) return;
    if (!force && now - (st.groveCheck || 0) < 900) return;
    st.groveCheck = now;
    try {
      var c = m.getCenter();
      var kx = 111320 * Math.cos(c.lat * Math.PI / 180), ky = 111320;
      var bearing = m.getBearing() * Math.PI / 180;
      var prev = st.groveAt;
      var cache = m.style && m.style.sourceCaches && m.style.sourceCaches[st.srcId];
      var tilesLoaded = cache && typeof cache.loaded === 'function' ? cache.loaded() : true;
      if (prev && !force) {
        var moved = Math.hypot((c.lng - prev.lng) * kx, (c.lat - prev.lat) * ky);
        var turned = Math.abs(((bearing - prev.bearing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        var needsLoad = !prev.tilesLoaded && tilesLoaded;
        if (moved < 60 && turned < 1.15 && !needsLoad) return;
        if (now - prev.time < 1500) return;
      }
      var started = performance.now();
      var fx = Math.sin(bearing), fy = Math.cos(bearing);
      var centerX = fx * 55, centerY = fy * 55;
      var CELL = 32, LIMIT = 245;
      var roads = new Map(), buildings = new Map(), waters = new Map(), parks = new Map();
      function key(x, y) { return (x + 64) * 256 + (y + 64); }
      function insert(index, item, minX, minY, maxX, maxY, pad) {
        if (maxX < -LIMIT || minX > LIMIT || maxY < -LIMIT || minY > LIMIT) return;
        var x0 = Math.floor(Math.max(-LIMIT, minX - pad) / CELL), x1 = Math.floor(Math.min(LIMIT, maxX + pad) / CELL);
        var y0 = Math.floor(Math.max(-LIMIT, minY - pad) / CELL), y1 = Math.floor(Math.min(LIMIT, maxY + pad) / CELL);
        for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) {
          var k = key(x, y), list = index.get(k);
          if (list) list.push(item); else index.set(k, [item]);
        }
      }
      var EMPTY = [];
      function nearby(index, x, y) { return index.get(key(Math.floor(x / CELL), Math.floor(y / CELL))) || EMPTY; }
      var tileSignature = [];
      if (cache && cache._tiles) { Object.keys(cache._tiles).forEach(function (k) { var tt = cache._tiles[k]; tileSignature.push(k + ':' + (tt && tt.state || '')); }); }
      var signature = tileSignature.join('|');
      if (!st.featureCache || st.featureCache.signature !== signature || !signature || now - st.featureCache.at > 10000) st.featureCache = { signature: signature, layers: {}, at: now };
      var fc = st.featureCache;
      function features(layer) {
        try { if (!fc.layers[layer]) fc.layers[layer] = m.querySourceFeatures(st.srcId, { sourceLayer: layer }); return fc.layers[layer]; } catch (e) { return []; }
      }
      function segDistance(x, y, s) {
        var dx = s.bx - s.ax, dy = s.by - s.ay, l = dx * dx + dy * dy;
        var t = l ? ((x - s.ax) * dx + (y - s.ay) * dy) / l : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var ex = x - s.ax - dx * t, ey = y - s.ay - dy * t;
        return Math.sqrt(ex * ex + ey * ey);
      }
      // Use the settled chase zoom, so roadside objects stay fixed while accelerating.
      var zoom = Math.max(18.6, Math.min(20.5, CHASE_ZOOM));
      var mpp = metersPerPixel(zoom, c.lat);
      var segs = [], seen = new Set();
      var roadFeatures = features('transportation');
      yield;
      for (var rf = 0; rf < roadFeatures.length; rf++) {
        if ((rf & 15) === 15 || (rf > 0 && (rf & 3) === 0 && performance.now() - groveChunkAt > 3)) yield;
        var f = roadFeatures[rf];
        var p = f.properties || {}, cls = p['class'] || '';
        if (p.brunnel === 'tunnel' || cls === 'path' || cls === 'ferry' || cls === 'rail' || cls === 'transit') continue;
        var g = f.geometry;
        if (!g) continue;
        var clearance = roadHalfWidth(cls, zoom) * mpp + 1.6;
        var major = /^(primary|secondary|tertiary|trunk|motorway)$/.test(cls);
        var lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
        for (var li = 0; li < lines.length; li++) {
          var line = lines[li];
          for (var i = 1; i < line.length; i++) {
            var ax = (line[i - 1][0] - c.lng) * kx, ay = (line[i - 1][1] - c.lat) * ky;
            var bx = (line[i][0] - c.lng) * kx, by = (line[i][1] - c.lat) * ky;
            if (Math.max(ax, bx) < -LIMIT || Math.min(ax, bx) > LIMIT || Math.max(ay, by) < -LIMIT || Math.min(ay, by) > LIMIT) continue;
            var len = Math.hypot(bx - ax, by - ay);
            if (len < .1) continue;
            var count = Math.ceil(len / 48);
            for (var j = 0; j < count; j++) {
              var x1 = ax + (bx - ax) * j / count, y1 = ay + (by - ay) * j / count;
              var x2 = ax + (bx - ax) * (j + 1) / count, y2 = ay + (by - ay) * (j + 1) / count;
              if (Math.max(x1,x2) < -LIMIT || Math.min(x1,x2) > LIMIT || Math.max(y1,y2) < -LIMIT || Math.min(y1,y2) > LIMIT) continue;
              var s = { ax:x1, ay:y1, bx:x2, by:y2, clearance:clearance, major:major };
              insert(roads, s, Math.min(x1,x2), Math.min(y1,y2), Math.max(x1,x2), Math.max(y1,y2), clearance + 12);
              segs.push(s);
            }
          }
        }
      }
      yield;
      function* addPolygons(index, list, hide) {
        for (var fi = 0; fi < list.length; fi++) {
          if ((fi & 15) === 15 && performance.now() - groveChunkAt > 3) yield;
          var f = list[fi], g = f.geometry;
          if (!g || (hide && buildingThinned(f))) continue;
          var polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
          for (var pi = 0; pi < polys.length; pi++) {
            var poly = polys[pi];
            if (!poly.length || !poly[0].length) continue;
            var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            var outer = poly[0];
            for (var oi = 0; oi < outer.length; oi++) {
              var px = (outer[oi][0] - c.lng) * kx, py = (outer[oi][1] - c.lat) * ky;
              if (px < minX) minX = px; if (px > maxX) maxX = px;
              if (py < minY) minY = py; if (py > maxY) maxY = py;
            }
            if (maxX < -LIMIT || minX > LIMIT || maxY < -LIMIT || minY > LIMIT) continue;
            var rings = index === buildings ? [] : poly.map(function (r) { return r.map(function (p) { return [(p[0] - c.lng) * kx, (p[1] - c.lat) * ky]; }); });
            insert(index, { rings:rings, minX:minX, minY:minY, maxX:maxX, maxY:maxY }, minX, minY, maxX, maxY, 2);
          }
        }
      }
      function inPoly(p, x, y, pad) {
        if (x < p.minX-pad || x > p.maxX+pad || y < p.minY-pad || y > p.maxY+pad) return false;
        if (pad) return true; // Conservative bounds keep trees out of building walls.
        var inside = false;
        for (var r = 0; r < p.rings.length; r++) {
          var ring = p.rings[r];
          for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            var a = ring[i], b = ring[j];
            if ((a[1] > y) !== (b[1] > y) && x < (b[0]-a[0]) * (y-a[1]) / (b[1]-a[1]) + a[0]) inside = !inside;
          }
        }
        return inside;
      }
      function anyPoly(index, x, y, pad) {
        var list = nearby(index, x, y);
        for (var i = 0; i < list.length; i++) if (inPoly(list[i], x, y, pad || 0)) return true;
        return false;
      }
      var blds = features('building');
      yield;
      yield* addPolygons(buildings, blds, true);
      yield;
      yield* addPolygons(waters, features('water'), false);
      yield;
      yield* addPolygons(parks, features('park'), false);
      yield* addPolygons(parks, features('landcover').filter(function (f) {
        return /^(wood|grass|scrub)$/.test((f.properties || {})['class'] || '');
      }), false);

      yield;
      var trees = [], lamps = [];
      function roadInfo(x, y, extra) {
        var list = nearby(roads, x, y), roadside = false;
        for (var i = 0; i < list.length; i++) {
          var s = list[i], d = segDistance(x, y, s);
          if (d < s.clearance + extra) return -1;
          if (d < s.clearance + 12) roadside = true;
        }
        return roadside ? 1 : 0;
      }
      var band = Math.round(c.lat / 5) * 5;
      var spacing = 11;
      var cellLat = spacing / 111320;
      var cellLon = spacing / (111320 * Math.max(.15, Math.cos(band * Math.PI / 180)));
      var cx = c.lng + centerX / kx, cy = c.lat + centerY / ky;
      var radius = 140;
      var gx0 = Math.floor((cx - radius / kx) / cellLon), gx1 = Math.ceil((cx + radius / kx) / cellLon);
      var gy0 = Math.floor((cy - radius / ky) / cellLat), gy1 = Math.ceil((cy + radius / ky) / cellLat);
      for (var gy = gy0; gy <= gy1; gy++) {
      if (performance.now() - groveChunkAt > 3) yield;
      for (var gx = gx0; gx <= gx1; gx++) {
        var cluster = groveHash(Math.floor(gx / 3), Math.floor(gy / 3), 7);
        var r = groveHash(gx, gy, 3);
        if (r > .80 || (cluster < .25 && r > .16)) continue;
        var lon = (gx + .12 + groveHash(gx, gy, 1) * .76) * cellLon;
        var lat = (gy + .12 + groveHash(gx, gy, 2) * .76) * cellLat;
        var x = (lon - c.lng) * kx, y = (lat - c.lat) * ky;
        var dist = Math.hypot(x - centerX, y - centerY);
        if (dist > radius) continue;
        // Omit objects well behind the camera.
        if (x * fx + y * fy < -85) continue;
        var ri = roadInfo(x, y, 1.8);
        if (ri < 0) continue;
        var park = anyPoly(parks, x, y, 0);
        var chance = park ? .80 : ri === 1 ? .68 : .40;
        if (r > chance || anyPoly(waters, x, y, 0) || anyPoly(buildings, x, y, 1.5)) continue;
        var v = groveHash(gx, gy, 4);
        trees.push({ x:x, y:y, lon:lon, lat:lat, kind:v < .48 ? 0 : 1,
          size:.72 + groveHash(gx, gy, 6) * .48, rot:groveHash(gx, gy, 8) * 6.283,
          v:groveHash(gx, gy, 9), priority:groveHash(gx, gy, 5) * .65 + dist / radius });
      }

      }
      yield;
      // Lamps are spaced along major roads at stable world-aligned intervals.
      for (var si = 0; si < segs.length; si++) {
        if ((si & 7) === 7 && performance.now() - groveChunkAt > 3) yield;
        var ss = segs[si];
        if (!ss.major) continue;
        var sl = Math.hypot(ss.bx - ss.ax, ss.by - ss.ay);
        var ux = (ss.bx - ss.ax) / sl, uy = (ss.by - ss.ay) / sl;
        if (ux < -.00001 || (Math.abs(ux) <= .00001 && uy < 0)) { ux = -ux; uy = -uy; }
        var originProj = (c.lng * kx) * ux + (c.lat * ky) * uy;
        var pa = ss.ax * ux + ss.ay * uy, pb = ss.bx * ux + ss.by * uy;
        var lo = Math.min(pa, pb), hi = Math.max(pa, pb);
        for (var q = Math.ceil((lo + originProj) / 34); q <= Math.floor((hi + originProj) / 34); q++) {
          var proj = q * 34 - originProj;
          var tt = pb !== pa ? (proj - pa) / (pb - pa) : 0;
          var side = (q & 1) ? 1 : -1;
          var nx = -uy * side, ny = ux * side;
          var lx = ss.ax + (ss.bx - ss.ax) * tt + nx * (ss.clearance - .5);
          var ly = ss.ay + (ss.by - ss.ay) * tt + ny * (ss.clearance - .5);
          var ld = Math.hypot(lx - centerX, ly - centerY);
          if (ld > 150 || lx * fx + ly * fy < -80) continue;
          if (roadInfo(lx, ly, -1.1) < 0 || anyPoly(waters, lx, ly, 0) || anyPoly(buildings, lx, ly, .5)) continue;
          var lk = Math.round((c.lng * kx + lx) / 8) + ',' + Math.round((c.lat * ky + ly) / 8);
          if (seen.has(lk)) continue;
          seen.add(lk);
          lamps.push({ x:lx, y:ly, kind:2, size:1, rot:Math.atan2(-ny, -nx), v:.5,
            priority:ld / 150 + (groveHash(q, si % 7, 11) * .02) });
        }
      }
      function limitList(list, max) {
        list.sort(function (a, b) { return a.priority - b.priority; });
        if (list.length > max) list.length = max;
      }
      limitList(trees, 110);
      limitList(lamps, 28);
      var geometry = sceneGeometry(trees, lamps);
      st.scene = { origin:makeOrigin(c.lng, c.lat), instances:geometry.instances, ground:geometry.ground,
        version:++sceneVersion, trees:trees, lamps:lamps, thinned:false };
      st.groveCount = trees.length;
      st.lampCount = lamps.length;
      thinFarTrees();
      groveRebuilt = true;
      st.groveAt = { lng:c.lng, lat:c.lat, bearing:bearing, tilesLoaded:!!tilesLoaded, time:now };
    } catch (e) {
      st.groveError = String(e && e.message || e);
    }
  }

  // ---- Automatic quality ladder (same rolling-average approach as the rally) ----
  // 0: new full-quality look; 1: pixel ratio 0.75; 2: fog and view distance of 700da4a;
  // 3: half the clouds and far trees; 4: at most 12 smoke puffs.
  // Quality only decreases during a game and resets to 0 on exit.
  var QUALITY_WARMUP = 2000, QUALITY_WAIT = 1500, FAR_TREE = 80;
  var qualityConfig = { automatic: true, baselineMs: 0 };
  var quality = {
    level: 0, frames: new Float32Array(30), index: 0, count: 0,
    last: null, wait: QUALITY_WARMUP, savedRatio: null, changedRatio: false,
    clouds: 5, avg: 0, farTrees: 0, farTreesRemoved: 0
  };
  function qualityThreshold() {
    return qualityConfig.baselineMs > 0 ? qualityConfig.baselineMs * 1.15 : 20;
  }
  function smokeLimit() { return quality.level >= 4 ? 12 : 24; }
  function pixelRatio(base) {
    return st.active && quality.level >= 1 ? Math.min(base, .75) : base;
  }
  function resetQualitySamples() {
    quality.index = 0; quality.count = 0;
  }
  function sceneGeometry(trees, lamps) {
    var instances = [[], [], []], ground = [];
    trees.forEach(function (t) {
      instances[t.kind].push(t.x, t.y, t.size, t.size, t.rot, t.v);
      groundQuad(ground, t.x, t.y, .8, .6, 4.0 * t.size, 2.6 * t.size, 0, true);
    });
    lamps.forEach(function (l) {
      instances[2].push(l.x, l.y, 1, 1, l.rot, .5);
      var dx = Math.cos(l.rot), dy = Math.sin(l.rot);
      groundQuad(ground, l.x + dx * 3.0, l.y + dy * 3.0, dx, dy, 6.5, 6.5, 1, false);
      groundQuad(ground, l.x + dx * 3.0, l.y + dy * 3.0, dy, -dx, 1.25, 5.2, 2, false);
    });
    return { instances: instances, ground: ground };
  }
  function thinFarTrees() {
    var sc = st.scene, m = st.map;
    if (!sc || !m || quality.level < 3 || sc.thinned || !sc.trees) return;
    var c = m.getCenter();
    toScene(sc, c.lng, c.lat);
    var cx = carX, cy = carY;
    var trees = sc.trees, far = 0;
    for (var i = 0; i < trees.length; i++) {
      if (Math.hypot(trees[i].x - cx, trees[i].y - cy) > FAR_TREE) far++;
    }
    var keepFar = Math.ceil(far / 2), seenFar = 0, kept = [], previousKept = 0;
    for (var j = 0; j < trees.length; j++) {
      var t = trees[j];
      if (Math.hypot(t.x - cx, t.y - cy) > FAR_TREE) {
        seenFar++;
        var targetKept = Math.floor(seenFar * keepFar / far);
        var keep = targetKept > previousKept;
        previousKept = targetKept;
        if (!keep) continue;
      }
      kept.push(t);
    }
    var geometry = sceneGeometry(kept, sc.lamps);
    st.scene = { origin: sc.origin, instances: geometry.instances, ground: geometry.ground,
      version: ++sceneVersion, trees: kept, lamps: sc.lamps, thinned: true };
    st.groveCount = kept.length;
    quality.farTrees = far;
    quality.farTreesRemoved = trees.length - kept.length;
  }
  function trimSmoke() {
    if (!effects) return;
    var limit = smokeLimit(), length = effects.smoke.length;
    if (limit >= length) return;
    // Copy the newest puffs, oldest to newest, into the smaller active part of the pool.
    var newest = [];
    for (var a = 1; a <= length; a++) {
      var idx = (effects.pi - a + length) % length;
      if (effects.smoke[idx].life > 0) newest.push(Object.assign({}, effects.smoke[idx]));
      if (newest.length >= limit) break;
    }
    for (var i = 0; i < length; i++) effects.smoke[i].life = 0;
    newest.reverse();
    for (var j = 0; j < newest.length; j++) Object.assign(effects.smoke[j], newest[j]);
    effects.pi = newest.length % limit;
  }
  function lowerQuality() {
    var m = st.map;
    if (!st.active || !m || quality.level >= 4) return;
    quality.level++;
    if (quality.level === 1) {
      if (typeof m.getPixelRatio === 'function' && typeof m.setPixelRatio === 'function') {
        var current = m.getPixelRatio();
        if (current > .75) {
          quality.savedRatio = Object.prototype.hasOwnProperty.call(m, '_overridePixelRatio') ? m._overridePixelRatio : current;
          quality.changedRatio = true;
          m.setPixelRatio(.75);
        }
      }
    } else if (quality.level === 2) {
      var tr = m.transform;
      if (tr && typeof tr._calcMatrices === 'function') tr._calcMatrices();
      if (typeof m._update === 'function') m._update();
      if (m.triggerRepaint) m.triggerRepaint();
    } else if (quality.level === 3) {
      quality.clouds = Math.floor(cloudDefs.length / 2);
      thinFarTrees();
      if (m.getLayer && m.getLayer(GT_PREFIX + 'trees-upright')) {
        withOwnWrite(function () { m.setLayoutProperty(GT_PREFIX + 'trees-upright', 'symbol-spacing', 190); });
      }
    } else if (quality.level === 4) {
      trimSmoke();
    }
    if (effects) {
      effects.key = '';
      if (effects.skyCache) effects.skyCache.key = '';
    }
    resetQualitySamples();
    quality.wait = QUALITY_WAIT;
  }
  function restoreQuality(m) {
    if (quality.changedRatio && m && typeof m.setPixelRatio === 'function') {
      try { m.setPixelRatio(quality.savedRatio); } catch (e) {}
    }
    quality.level = 0; quality.last = null; quality.wait = QUALITY_WARMUP;
    quality.savedRatio = null; quality.changedRatio = false;
    quality.clouds = cloudDefs.length; quality.avg = 0;
    quality.farTrees = 0; quality.farTreesRemoved = 0;
    resetQualitySamples();
  }
  function sampleQuality(now, suspended) {
    if (!st.active || quality.level >= 4) return;
    if (suspended || (typeof document !== 'undefined' && document.hidden)) {
      quality.last = null;
      return;
    }
    if (quality.last === null) { quality.last = now; return; }
    var dt = now - quality.last;
    quality.last = now;
    if (!(dt > 0)) return;
    // Ignore a long interruption such as a suspended mobile browser.
    if (dt > 5000) { resetQualitySamples(); quality.wait = Math.max(quality.wait, QUALITY_WAIT); return; }
    if (quality.wait > 0) {
      quality.wait -= dt;
      return;
    }
    quality.frames[quality.index] = dt;
    quality.index = (quality.index + 1) % quality.frames.length;
    if (quality.count < quality.frames.length) quality.count++;
    if (quality.count < 20) return;
    var sum = 0;
    for (var i = 0; i < quality.count; i++) sum += quality.frames[i];
    quality.avg = sum / quality.count;
    if (quality.avg > qualityThreshold()) lowerQuality();
  }
  function qualityFrame(now, suspended) {
    if (qualityConfig.automatic) sampleQuality(now, suspended);
  }
  // Test harnesses can supply the baseline frame time or drive the same sampler manually.
  function configureQuality(opts) {
    opts = opts || {};
    if (Object.prototype.hasOwnProperty.call(opts, 'baselineMs')) {
      qualityConfig.baselineMs = Number(opts.baselineMs) > 0 ? Number(opts.baselineMs) : 0;
    }
    if (Object.prototype.hasOwnProperty.call(opts, 'automatic')) {
      qualityConfig.automatic = opts.automatic !== false;
      quality.last = null;
      resetQualitySamples();
    }
  }
  function qualityState() {
    return {
      level: quality.level, thresholdMs: qualityThreshold(), averageMs: +quality.avg.toFixed(2),
      samples: quality.count, waitMs: Math.max(0, Math.round(quality.wait)),
      pixelRatio: st.map && st.map.getPixelRatio ? st.map.getPixelRatio() : null,
      viewDistance: quality.level >= 2 ? 750 : 1600,
      clouds: quality.clouds, smokeLimit: smokeLimit(),
      trees: st.groveCount || 0, farTrees: quality.farTrees, farTreesRemoved: quality.farTreesRemoved,
      automatic: qualityConfig.automatic
    };
  }

  // ---- Low chase camera, tile budget and pooled driving effects ----
  var CHASE_PITCH = 76;
  var CHASE_ZOOM = 20.15;
  var TILE_CAP = 12;

  function installLowCamera(m) {
    try {
      st.savedSky = typeof m.getSky === 'function' ? m.getSky() : undefined;
      if (st.savedSky) st.savedSky = JSON.parse(JSON.stringify(st.savedSky));
    } catch (e) { st.savedSky = undefined; }
    st.skyKey = '';
    if (typeof m.setSky === 'function') {
      st.origSetSky = m.setSky;
      st.ownSky = Object.prototype.hasOwnProperty.call(m, 'setSky');
      m.setSky = function () {
        if (st.active && !ownWrite) { st.pendingSky = arguments[0]; st.hasPendingSky = true; return m; }
        return st.origSetSky.apply(m, arguments);
      };
    }
    if (typeof m.getMaxPitch === 'function' && typeof m.setMaxPitch === 'function') {
      st.savedMaxPitch = m.getMaxPitch();
      try { m.setMaxPitch(Math.max(85, st.savedMaxPitch)); } catch (e) {}
    }
    var tr = m.transform;
    if (!tr) return;
    st.cameraTransform = tr;
    st.hadHorizon = Object.prototype.hasOwnProperty.call(tr, 'getHorizon');
    st.origHorizon = tr.getHorizon;
    if (typeof tr.getHorizon === 'function') {
      var originalHorizon = tr.getHorizon;
      // MapLibre 4 measures its sky from the canvas middle; correct for the driver's padding.
      tr.getHorizon = function () {
        var base = originalHorizon.call(this);
        var pitch = this._pitch * 180 / Math.PI;
        var w = Math.max(0, Math.min(1, (pitch - 58) / 12));
        if (!w || !this.centerPoint) return base;
        // Move the sky line closer to the true horizon so distant buildings remain visible.
        if (quality.level >= 2) return base - (this.centerPoint.y - this.height / 2) * w;
        return base * (1 + (.94 / .85 - 1) * w) - (this.centerPoint.y - this.height / 2) * w;
      };
    }
    if (typeof tr.coveringTiles === 'function') {
      st.hadCovering = Object.prototype.hasOwnProperty.call(tr, 'coveringTiles');
      var originalCovering = tr.coveringTiles;
      st.origCovering = originalCovering;
      tr.coveringTiles = function (options) {
        var list = originalCovering.call(this, options);
        // The background draws flat colored tiles and must extend to the horizon.
        if (!st.active || this.pitch < 68 || !list || !options || options.terrain || options.maxzoom === undefined) return list;
        // Retain the closest tiles (MapLibre returns them sorted by distance).
        var center = this.center;
        var mx = mercX(center.lng), my = mercY(center.lat);
        var maxMerc = (quality.level >= 2 ? 750 : 1600) / (40075016.686 * Math.cos(center.lat * Math.PI / 180));
        var out = [];
        for (var i = 0; i < list.length && out.length < TILE_CAP; i++) {
          var t = list[i], can = t.canonical || t;
          var n = Math.pow(2, can.z);
          var x0 = (can.x + (t.wrap || 0) * n) / n, y0 = can.y / n;
          var dx = Math.max(x0 - mx, 0, mx - (x0 + 1 / n));
          var dy = Math.max(y0 - my, 0, my - (y0 + 1 / n));
          if (dx * dx + dy * dy <= maxMerc * maxMerc) out.push(t);
        }
        if (options.tileSize === 512) st.tileCount = out.length;
        return out;
      };
    }
    tr._unmodified = true;
  }

  function restoreDescriptor(obj, key, hadOwn, original) {
    if (hadOwn) obj[key] = original;
    else delete obj[key];
  }

  function restoreLowCamera(m) {
    var tr = st.cameraTransform;
    if (tr) {
      if (st.origHorizon) restoreDescriptor(tr, 'getHorizon', st.hadHorizon, st.origHorizon);
      if (st.origCovering) restoreDescriptor(tr, 'coveringTiles', st.hadCovering, st.origCovering);
      tr._unmodified = true;
    }
    st.cameraTransform = null; st.origHorizon = null; st.origCovering = null;
    if (st.origSetSky) {
      restoreDescriptor(m, 'setSky', st.ownSky, st.origSetSky);
      st.origSetSky = null;
    }
    try {
      if (typeof m.setSky === 'function') m.setSky(st.hasPendingSky ? st.pendingSky : st.savedSky);
    } catch (e) {}
    st.hasPendingSky = false; st.pendingSky = undefined;
    if (st.savedMaxPitch != null && typeof m.setMaxPitch === 'function') {
      try { m.setMaxPitch(st.savedMaxPitch); } catch (e) {}
    }
    st.savedMaxPitch = null;
  }

  function cameraTargets(target) {
    if (!st.active) return target;
    if (target.offset) {
      target.pitch = CHASE_PITCH;
      target.zoom = CHASE_ZOOM + (target.zoom - 18.85) * .65;
      target.offset = .90;
    }
    return target;
  }

  var effects = null;
  function resetEffects() {
    var skids = [], smoke = [];
    for (var i = 0; i < 96; i++) skids.push({ life:0, x1:0, y1:0, x2:0, y2:0, ux:0, uy:0 });
    for (var j = 0; j < 24; j++) smoke.push({ life:0, max:1, x:0, y:0, vx:0, vy:0, size:1, dust:false, rot:0, spin:0 });
    effects = { skids:skids, smoke:smoke, si:0, pi:0, last:0, markAt:0, smokeAt:0,
      connected:false, lastX:0, lastY:0, shake:0, shakeAt:-1000, shakePower:0, seed:17,
      bg:null, key:'', carKey:'' };
  }
  function rnd() {
    effects.seed = (Math.imul(effects.seed, 1664525) + 1013904223) >>> 0;
    return effects.seed / 4294967296;
  }
  function collision(speed, intensity, now) {
    if (!st.active || !effects || Math.abs(speed) < 3 || intensity < .18) return;
    now = now || performance.now();
    if (now - effects.shakeAt < 420) return;
    effects.shakeAt = now;
    effects.shakePower = Math.min(1, Math.abs(speed) / 22) * Math.min(1, .35 + intensity);
  }
  function shake(now) {
    if (!effects || !st.active) return 0;
    var age = (now - effects.shakeAt) / 1000;
    if (age < 0 || age > .32) return 0;
    var fade = 1 - age / .32;
    return Math.sin(age * 72) * fade * fade * effects.shakePower;
  }
  function collisionCamera(options) {
    if (!effects || !st.active) return options;
    var s = shake(performance.now());
    if (s) {
      options.pitch = options.pitch + s * 1.1;
      options.bearing = options.bearing + s * .65;
    }
    return options;
  }

  // MERGE NOTE (gamedrift): keep only ONE smoke renderer while this game theme is active.
  // Prefer this file's pooled low-poly icosahedron smoke (CastleGameTheme.drift + drawFront).
  // Its faceted, rotating puffs match the low-poly world, blend across day/dusk/night palettes,
  // and honor the quality ladder (24 puffs by default, 12 at level 4).
  // Keep gamedrift's drift physics and feed its sliding state into CastleGameTheme.drift.
  // Guard gamedrift's st.smoke emission and its "Drift smoke (soft puffs that fade)" drawing
  // with !CastleGameTheme.ownsSmoke(); leave those soft radial sprites as the fallback only
  // when the theme is inactive. Avoid drawing both versions of the skid marks as well.
  // Physics reports drift state; rendering only reads these fixed pools.
  function drift(car, dt, drifting, now) {
    if (!st.active || !effects) return;
    if (!drifting) {
      effects.connected = false;
      return;
    }
    var kx = 111320 * Math.cos(car.lat * Math.PI / 180);
    var back = 1.6;
    var lon = car.lng - Math.sin(car.heading) * back / kx;
    var lat = car.lat - Math.cos(car.heading) * back / 111320;
    var moved = Math.hypot((lon - effects.lastX) * kx, (lat - effects.lastY) * 111320);
    if (!effects.connected || moved > 15) {
      effects.connected = true; effects.lastX = lon; effects.lastY = lat;
    } else if (moved >= .8) {
      var sk = effects.skids[effects.si];
      effects.si = (effects.si + 1) % effects.skids.length;
      sk.x1 = effects.lastX; sk.y1 = effects.lastY; sk.x2 = lon; sk.y2 = lat;
      sk.ux = Math.cos(car.heading); sk.uy = -Math.sin(car.heading);
      sk.life = 1;
      effects.lastX = lon; effects.lastY = lat;
    }
    if (now - effects.smokeAt > (quality.level >= 4 ? 240 : 120)) {
      effects.smokeAt = now;
      for (var tire = -1; tire <= 1; tire += 2) {
        var p = effects.smoke[effects.pi];
        effects.pi = (effects.pi + 1) % smokeLimit();
        var side = tire * (1.35 + rnd() * .25);
        p.x = lon + Math.cos(car.heading) * side / kx;
        p.y = lat - Math.sin(car.heading) * side / 111320;
        p.vx = Math.cos(car.heading) * tire * (.45 + rnd() * .45) + (rnd() - .5) * .35;
        p.vy = -Math.sin(car.heading) * tire * (.45 + rnd() * .45) + (rnd() - .5) * .35;
        p.life = p.max = 1.05 + rnd() * .40;
        p.size = .8 + rnd() * .5;
        p.dust = !car.onRoad;
        p.rot = rnd();
        p.spin = (rnd() < .5 ? -1 : 1) * (.55 + rnd() * .5);
      }
    }
  }

  var sprites = null;
  function makeSprite(stops) {
    var c = makeCanvas(64, 64), x = c.getContext('2d');
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c;
  }
  function ensureSprites() {
    if (sprites) return;
    sprites = {
      shadow: makeSprite([[0,'rgba(10,12,12,.58)'],[.48,'rgba(10,12,12,.36)'],[1,'rgba(10,12,12,0)']]),
      smoke: makeSprite([[0,'rgba(235,233,224,.65)'],[.45,'rgba(235,233,224,.34)'],[1,'rgba(235,233,224,0)']]),
      dust: makeSprite([[0,'rgba(177,157,124,.62)'],[.45,'rgba(177,157,124,.30)'],[1,'rgba(177,157,124,0)']]),
      light: makeSprite([[0,'rgba(255,225,166,.85)'],[.3,'rgba(255,218,150,.40)'],[1,'rgba(255,218,150,0)']]),
      lowPoly: []
    };
  }

  var overlayMatrix = new Float64Array(16);
  var overlayOrigin = { lng:0, lat:0, mx:0, my:0, scale:1 };
  var outPoint = { x:0, y:0, ok:false };
  function projectRelative(east, north) {
    var M = overlayMatrix;
    var x = M[0]*east + M[4]*north + M[12];
    var y = M[1]*east + M[5]*north + M[13];
    var w = M[3]*east + M[7]*north + M[15];
    if (w <= .001) { outPoint.ok = false; return outPoint; }
    outPoint.x = (x / w + 1) * .5 * overlayW;
    outPoint.y = (1 - y / w) * .5 * overlayH;
    outPoint.ok = isFinite(outPoint.x) && isFinite(outPoint.y);
    return outPoint;
  }
  var overlayW = 412, overlayH = 915;
  function projectLL(lon, lat) {
    var dx = lon - overlayOrigin.lng;
    if (dx > 180) dx -= 360; else if (dx < -180) dx += 360;
    return projectRelative(dx / 360 / overlayOrigin.scale, -(mercY(lat) - overlayOrigin.my) / overlayOrigin.scale);
  }
  function horizonY(m) {
    var tr = m.transform;
    if (!tr || !tr.getHorizon) return 0;
    return tr.height / 2 - tr.getHorizon();
  }
  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  // Sky decorations are generated once per game session and reused every frame.
  var skyDecor = null;
  var cloudDefs = [
    { x: .08, y: .25, w: .58, v: 0, speed: .0020 },
    { x: .66, y: .16, w: .46, v: 1, speed: .0015 },
    { x: .82, y: .49, w: .64, v: 0, speed: .0024 },
    { x: .30, y: .65, w: .50, v: 1, speed: .0018 },
    { x: .57, y: .84, w: .34, v: 0, speed: .0012 }
  ];
  function makeCloud(color, variant) {
    var c = makeCanvas(192, 80), x = c.getContext('2d');
    var puffs = variant ? [[40,47,27],[65,36,30],[94,31,34],[123,42,28],[151,49,23],[96,49,31]]
                        : [[34,49,23],[58,43,27],[83,29,32],[111,35,30],[139,44,28],[160,51,19],[96,50,32]];
    var rgb = hexToRgb(color).join(',');
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i], r = p[2];
      x.save();
      x.translate(p[0], p[1]); x.scale(1.25, .72);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(' + rgb + ',.72)');
      g.addColorStop(.45, 'rgba(' + rgb + ',.52)');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2);
      x.restore();
    }
    return c;
  }
  function ensureSkyDecor() {
    if (skyDecor) return;
    var colors = ['#FFF9EE', '#F8C4B6', '#52688F'];
    var clouds = [];
    for (var i = 0; i < 3; i++) clouds.push([makeCloud(colors[i], 0), makeCloud(colors[i], 1)]);
    var stars = makeCanvas(512, 512), sx = stars.getContext('2d');
    for (var j = 0; j < 46; j++) {
      var a = groveHash(j, 3, 19), b = groveHash(j, 7, 23);
      sx.fillStyle = 'rgba(224,232,255,' + (.25 + .4 * groveHash(j, 11, 29) * (1 - b * .65)).toFixed(3) + ')';
      sx.beginPath(); sx.arc(4 + a * 504, 4 + b * 504, .65 + groveHash(j, 2, 31) * .85, 0, Math.PI * 2); sx.fill();
    }
    skyDecor = { clouds: clouds, stars: stars };
  }
  function drawSkyDecor(ctx, m, hy, tilt, now) {
    if (hy <= 0) return;
    ensureSkyDecor();
    var previousAlpha = ctx.globalAlpha;
    var n = st.nightT, dk = st.duskT * (1 - n), dy = (1 - n) - dk;
    var starA = n * tilt * (1 - st.rainT * .85);
    if (starA > .01) {
      ctx.globalAlpha = starA;
      ctx.drawImage(skyDecor.stars, 0, 0, overlayW, hy * .88);
    }
    var bearing = m.getBearing() / 360;
    for (var q = 0; q < quality.clouds; q++) {
      // Spread the reduced set across the sky: clouds 1 and 4 of the original five.
      var i = quality.level >= 3 ? (q === 0 ? 0 : 3) : q;
      var c = cloudDefs[i];
      var cw = Math.max(150, overlayW * c.w), ch = cw * .4167;
      var span = overlayW + cw;
      var pos = (c.x + now * .001 * c.speed - bearing * (.35 + i * .04)) % 1;
      if (pos < 0) pos += 1;
      var cx = pos * span - cw;
      var cy = hy * c.y - ch * .5;
      if (cy + ch > hy - 3) cy = hy - ch - 3;
      var alpha = tilt * (.46 + st.rainT * .16);
      if (dy > .01) { ctx.globalAlpha = alpha * dy; ctx.drawImage(skyDecor.clouds[0][c.v], cx, cy, cw, ch); }
      if (dk > .01) { ctx.globalAlpha = alpha * dk; ctx.drawImage(skyDecor.clouds[1][c.v], cx, cy, cw, ch); }
      if (n > .01) { ctx.globalAlpha = alpha * n * .65; ctx.drawImage(skyDecor.clouds[2][c.v], cx, cy, cw, ch); }
    }
    ctx.globalAlpha = previousAlpha;
  }

  // Cache the gradient and slow-moving decorations; most frames draw one image.
  function drawCachedSky(ctx, m, hy, tilt, now) {
    var dec = effects.skyCache;
    var h = Math.ceil(Math.min(hy, overlayH));
    if (h <= 0) return;
    var scale = quality.level >= 1 ? Math.min(window.devicePixelRatio || 1, 2, .75) : Math.min(2, window.devicePixelRatio || 1);
    var wpx = Math.ceil(overlayW * scale), hpx = Math.ceil(h * scale);
    if (!dec) {
      dec = effects.skyCache = { canvas:makeCanvas(wpx, hpx), ctx:null, key:'', at:-1000, bearing:0 };
      dec.ctx = dec.canvas.getContext('2d');
    }
    var bearing = m.getBearing();
    if (dec.canvas.width !== wpx || dec.canvas.height !== hpx) {
      dec.canvas.width = wpx; dec.canvas.height = hpx; dec.key = '';
    }
    var skyKey = st.skyKey + '|' + Math.round(hy) + '|' + st.nightT.toFixed(2) + '|' + st.duskT.toFixed(2) + '|' + st.rainT.toFixed(2);
    if (dec.key !== skyKey || now - dec.at > 250 || now < dec.at || Math.abs(bearing - dec.bearing) > 2) {
      var c = dec.ctx;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.globalAlpha = 1;
      c.fillStyle = effects.upperSky;
      c.fillRect(0, 0, overlayW, h);
      drawSkyDecor(c, m, hy, 1, now);
      dec.key = skyKey; dec.at = now; dec.bearing = bearing;
    }
    ctx.globalAlpha = tilt;
    var visibleH = Math.min(hy, overlayH);
    ctx.drawImage(dec.canvas, 0, 0, overlayW * scale, visibleH * scale, 0, 0, overlayW, visibleH);
  }

  // Flat-shaded icosahedron puffs, prerendered at several rotation angles.
  var SMOKE_COLORS = {
    smoke: ['#EEECE3', '#D6B6BE', '#9299AA'],
    dust: ['#C2B39A', '#A98E91', '#777987']
  };
  function makeLowPolySmoke(color, frame) {
    var c = makeCanvas(64, 64), x = c.getContext('2d');
    var phi = (1 + Math.sqrt(5)) / 2;
    var raw = [[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],
               [0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]];
    var norm = Math.sqrt(1 + phi * phi);
    var ay = frame / 8 * Math.PI * 2, ax = .35 + frame / 8 * Math.PI * .7;
    var v = raw.map(function (p) {
      var a = p[0] / norm, b = p[1] / norm, z = p[2] / norm;
      var xx = a * Math.cos(ay) + z * Math.sin(ay), zz = -a * Math.sin(ay) + z * Math.cos(ay);
      return [xx, b * Math.cos(ax) - zz * Math.sin(ax), b * Math.sin(ax) + zz * Math.cos(ax)];
    });
    // Find the twenty triangles whose three edges are the shortest icosahedron edges.
    var edge = 2 / norm, faces = [];
    function near(a, b) {
      var q = 0;
      for (var k = 0; k < 3; k++) q += Math.pow((raw[a][k] - raw[b][k]) / norm, 2);
      return Math.abs(Math.sqrt(q) - edge) < .01;
    }
    for (var i = 0; i < 12; i++) for (var j = i + 1; j < 12; j++) for (var k = j + 1; k < 12; k++) {
      if (!near(i,j) || !near(j,k) || !near(k,i)) continue;
      var a = v[i], b = v[j], e = v[k];
      var nx = a[0] + b[0] + e[0], ny = a[1] + b[1] + e[1], nz = a[2] + b[2] + e[2];
      if (nz <= 0) continue;
      var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      faces.push({ a:a, b:b, e:e, light:(-.35 * nx + .65 * ny + .68 * nz) / len });
    }
    // A faint soft halo keeps the faceted puff from looking like a solid rock.
    var halo = x.createRadialGradient(32,32,8,32,32,32);
    var rgb = hexToRgb(color).join(',');
    halo.addColorStop(0,'rgba(' + rgb + ',.24)');
    halo.addColorStop(.65,'rgba(' + rgb + ',.13)');
    halo.addColorStop(1,'rgba(' + rgb + ',0)');
    x.fillStyle = halo; x.fillRect(0,0,64,64);
    for (var f = 0; f < faces.length; f++) {
      var face = faces[f];
      var shadeAmount = Math.max(-.20, Math.min(.28, face.light * .32 - .06));
      var fill = shadeAmount < 0 ? mixHex(color, '#33343D', -shadeAmount) : mixHex(color, '#FFFFFF', shadeAmount);
      x.beginPath();
      x.moveTo(32 + face.a[0] * 23, 32 - face.a[1] * 21);
      x.lineTo(32 + face.b[0] * 23, 32 - face.b[1] * 21);
      x.lineTo(32 + face.e[0] * 23, 32 - face.e[1] * 21);
      x.closePath();
      x.fillStyle = fill; x.strokeStyle = fill; x.lineWidth = .7;
      x.globalAlpha = .64; x.fill(); x.stroke();
    }
    return c;
  }
  function smokeFrame(dust, mode, frame) {
    var group = sprites.lowPoly;
    var index = (dust ? 3 : 0) + mode;
    var list = group[index];
    if (!list) {
      list = group[index] = [];
    }
    if (!list[frame]) list[frame] = makeLowPolySmoke((dust ? SMOKE_COLORS.dust : SMOKE_COLORS.smoke)[mode], frame);
    return list[frame];
  }

  function drawBehind(ctx, m, car, now) {
    if (!st.active || !effects) return false;
    ensureSprites();
    var tr = m.transform;
    overlayW = tr && tr.width || window.innerWidth;
    overlayH = tr && tr.height || window.innerHeight;
    overlayOrigin.lng = car.lng; overlayOrigin.lat = car.lat;
    overlayOrigin.mx = mercX(car.lng); overlayOrigin.my = mercY(car.lat);
    overlayOrigin.scale = mercScale(car.lat);
    var projected = localMatrix(m, overlayOrigin, overlayMatrix);

    var dt = effects.last ? Math.min(.1, Math.max(0, (now - effects.last) / 1000)) : 0;
    effects.last = now;
    var hy = horizonY(m);
    var tilt = Math.max(0, Math.min(1, (m.getPitch() - 60) / 15));
    var wet = st.wet || 0;
    var key = (st.skyKey || '') + '|' + Math.round(hy) + '|' + overlayW + '|' + overlayH + '|' + wet.toFixed(2);
    if (tilt > 0 && st.sky) {
      if (key !== effects.key || !effects.bg) {
        effects.key = key;
        var top = Math.max(0, Math.min(overlayH, hy));
        var depth, g;
        if (quality.level >= 2) {
          // Restore the fog used by 700da4a.
          depth = Math.max(100, overlayH * .17);
          g = ctx.createLinearGradient(0, top - 8, 0, top + depth);
          g.addColorStop(0, rgba(st.sky.fog, 1));
          g.addColorStop(.08, rgba(st.sky.fog, .97));
          g.addColorStop(.28, rgba(st.sky.fog, .43));
          g.addColorStop(.62, rgba(st.sky.fog, .13));
          g.addColorStop(1, rgba(st.sky.fog, 0));
          effects.seam = null;
        } else {
          var depth = Math.max(60, overlayH * .11);
          var g = ctx.createLinearGradient(0, top, 0, top + depth);
          var density = 1 + (st.wet || 0) * .18;
          g.addColorStop(0, rgba(st.sky.fog, Math.min(1, .78 * density)));
          g.addColorStop(.08, rgba(st.sky.fog, .58 * density));
          g.addColorStop(.20, rgba(st.sky.fog, .34 * density));
          g.addColorStop(.40, rgba(st.sky.fog, .16 * density));
          g.addColorStop(.70, rgba(st.sky.fog, .05 * density));
          g.addColorStop(1, rgba(st.sky.fog, 0));
          effects.bg = g;
          effects.depth = depth;
          var seam = ctx.createLinearGradient(0, top, 0, top + 16);
          seam.addColorStop(0, rgba(st.sky.horizon, .95));
          seam.addColorStop(.35, rgba(st.sky.horizon, .45));
          seam.addColorStop(1, rgba(st.sky.horizon, 0));
          effects.seam = seam;
        }
        var rg = ctx.createLinearGradient(0, top, 0, overlayH);
        rg.addColorStop(0, 'rgba(190,207,215,0)');
        rg.addColorStop(.18, 'rgba(190,207,215,' + (.15*wet).toFixed(3) + ')');
        rg.addColorStop(.55, 'rgba(190,207,215,' + (.055*wet).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(190,207,215,0)');
        effects.rain = rg;
        if (hy > 0) {
          var sg = ctx.createLinearGradient(0, 0, 0, top);
          sg.addColorStop(0, st.sky.top);
          sg.addColorStop(.48, st.sky.middle);
          sg.addColorStop(.82, mixHex(st.sky.middle, st.sky.horizon, .72));
          sg.addColorStop(1, st.sky.horizon);
          effects.upperSky = sg;
        } else effects.upperSky = null;
      }
      ctx.save();
      ctx.globalAlpha = tilt;
      var start = Math.max(0, quality.level >= 2 ? hy - 8 : hy);
      var end = Math.min(overlayH, Math.max(0, hy) + effects.depth);
      if (end > start) {
        ctx.fillStyle = effects.bg;
        ctx.fillRect(0, start, overlayW, end - start);
      }
      if (effects.seam && hy < overlayH) {
        ctx.fillStyle = effects.seam;
        ctx.fillRect(0, Math.max(0, hy), overlayW, 16);
      }
      if (effects.upperSky && hy > 0) {
        drawCachedSky(ctx, m, hy, tilt, now);
      }
      if (wet > .01) {
        ctx.fillStyle = effects.rain;
        ctx.fillRect(0, start, overlayW, overlayH - start);
      }
      ctx.restore();
    }

    var night = st.nightT > .5;
    if (projected) {
      var kx = 111320 * Math.cos(car.lat * Math.PI / 180);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = night ? 'rgb(5,7,10)' : 'rgb(35,34,32)';
      // Group fading skid segments into four batches.
      for (var bucket = 0; bucket < 4; bucket++) {
        ctx.beginPath();
        var any = false;
        for (var i = 0; i < effects.skids.length; i++) {
          var sk = effects.skids[i];
          if (sk.life <= 0) continue;
          var b = Math.min(3, Math.floor(sk.life * 4));
          if (b !== bucket) continue;
          for (var side = -1; side <= 1; side += 2) {
            var ox = sk.ux * side * 1.35 / kx, oy = sk.uy * side * 1.35 / 111320;
            var a1 = projectLL(sk.x1 + ox, sk.y1 + oy);
            if (!a1.ok) continue;
            var ax = a1.x, ay = a1.y;
            var a2 = projectLL(sk.x2 + ox, sk.y2 + oy);
            if (!a2.ok) continue;
            if ((ay < hy && a2.y < hy) || (ay > overlayH + 50 && a2.y > overlayH + 50)) continue;
            ctx.moveTo(ax, ay); ctx.lineTo(a2.x, a2.y); any = true;
          }
        }
        if (any) {
          ctx.globalAlpha = (.16 + bucket * .12) * (night ? 1.1 : 1);
          ctx.lineWidth = Math.max(2, overlayW / 110);
          ctx.stroke();
        }
      }
      ctx.restore();
      for (var k = 0; k < effects.skids.length; k++) {
        var s = effects.skids[k];
        if (s.life > 0) s.life = Math.max(0, s.life - dt / 4.5);
      }

      // Fake wet reflections: stretched pre-rendered gradients, no additional render pass.
      if (wet > .01) {
        var fh = Math.sin(car.heading), fn = Math.cos(car.heading);
        var beam = night ? 1 : (.30 + .40 * st.duskT);
        ctx.save();
        for (var wi = 0; wi < 2; wi++) {
          var sideW = wi ? 1 : -1;
          var forward = 13;
          var p = projectRelative(fh * forward + fn * sideW * 1.6, fn * forward - fh * sideW * 1.6);
          if (!p.ok) continue;
          var px = p.x, py = p.y;
          var near = projectRelative(fh * 3 + fn * sideW * 1.3, fn * 3 - fh * sideW * 1.3);
          if (!near.ok) continue;
          var length = Math.abs(near.y - py);
          ctx.globalAlpha = wet * beam * .48;
          ctx.drawImage(sprites.light, (px + near.x) / 2 - overlayW * .035, Math.min(py, near.y),
            overlayW * .07, Math.max(12, length));
        }
        ctx.restore();
      }
    }
    return true;
  }

  function groundObjectVisible(m, lon, lat, point) {
    if (!st.active || !m || m.getPitch() <= 65) return true;
    var hy = horizonY(m);
    if (point.y < hy + 2) return false;
    var q = projectLL(lon, lat);
    if (!q.ok) return false;
    var east = (lon - overlayOrigin.lng) * 111320 * Math.cos(overlayOrigin.lat * Math.PI / 180);
    var north = (lat - overlayOrigin.lat) * 111320;
    return east * east + north * north < 180 * 180;
  }

  function drawContactShadow(ctx, w, h, t) {
    ensureSprites();
    var rx = w * .72, ry = (h * (.57 - .34 * Math.max(0, Math.min(1, t))));
    ctx.drawImage(sprites.shadow, -rx + 1, -ry + 2, rx * 2, ry * 2);
  }

  function drawFront(ctx, m, car, now, dtIgnored) {
    if (!st.active || !effects || !sprites) return;
    var kx = 111320 * Math.cos(car.lat * Math.PI / 180);
    var dt = Math.min(.25, Math.max(0, car.cameraDt || .016));
    var ppm = car.pxPerM || 8;
    ctx.save();
    for (var i = 0; i < smokeLimit(); i++) {
      var p = effects.smoke[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.life = 0; continue; }
      p.x += p.vx * dt / kx;
      p.y += p.vy * dt / 111320;
      var age = 1 - p.life / p.max;
      var q = projectLL(p.x, p.y);
      if (!q.ok || q.x < -80 || q.x > overlayW + 80 || q.y < -80 || q.y > overlayH + 80) continue;
      // Perspective scale relative to the car, using clip-space w.
      var dx = (p.x - overlayOrigin.lng) / 360 / overlayOrigin.scale;
      var dy = -(mercY(p.y) - overlayOrigin.my) / overlayOrigin.scale;
      var M = overlayMatrix;
      var wc = M[3] * dx + M[7] * dy + M[15];
      var ratio = wc > 0 ? M[15] / wc : 1;
      var size = Math.min(150, (.75 + age * 2.25) * p.size * Math.max(3, ppm) * ratio);
      var alpha = Math.sin(Math.PI * Math.min(1, age * .85 + .04)) * .78 * (1 - st.nightT * .38);
      var turn = (p.rot + age * p.spin * p.max) % 1;
      if (turn < 0) turn += 1;
      var frame = Math.floor(turn * 8) & 7;
      var sx = q.x - size / 2, sy = q.y - size * .65 - age * 12;
      var sn = st.nightT, sd = st.duskT * (1 - sn), sday = 1 - sn - sd;
      if (sday > .01) { ctx.globalAlpha = alpha * sday; ctx.drawImage(smokeFrame(p.dust, 0, frame), sx, sy, size, size); }
      if (sd > .01) { ctx.globalAlpha = alpha * sd; ctx.drawImage(smokeFrame(p.dust, 1, frame), sx, sy, size, size); }
      if (sn > .01) { ctx.globalAlpha = alpha * sn; ctx.drawImage(smokeFrame(p.dust, 2, frame), sx, sy, size, size); }
    }
    ctx.restore();
  }

  function clearEffects() {
    if (groveWorker) { try { groveWorker.return(); } catch (e) {} groveWorker = null; }
    groveWork = 0;
    st.featureCache = null;
    effects = null;
    skyDecor = null;
    sprites = null;
    st.scene = null;
    st.groveAt = null;
  }


  // ---- Add Game Theme Layers ----
  function addGtLayer(m, def, beforeId) {
    if (m.getLayer(def.id)) return;
    try {
      if (beforeId && m.getLayer(beforeId)) m.addLayer(def, beforeId);
      else m.addLayer(def);
      st.addedLayers.push(def.id);
    } catch (e) {}
  }

  function buildGameLayers(m, pal) {
    var src = st.srcId;
    if (!src) return;

    var lineGeom = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
    var minorFilter = ['all', lineGeom, ['match', ['get', 'class'], ['minor', 'service', 'living_street', 'unclassified', 'road', 'track'], true, false]];
    var majorFilter = ['all', lineGeom, ['match', ['get', 'class'], ['primary', 'secondary', 'tertiary', 'trunk'], true, false]];
    var multiLaneFilter = ['all', lineGeom, ['match', ['get', 'class'], ['primary', 'trunk', 'secondary'], true, false]];
    var motoFilter = ['all', lineGeom, ['==', ['get', 'class'], 'motorway']];

    // Find anchor layers for clean z-ordering:
    // Land/park patterns go above park/landcover_wood, below water/building
    var beforeWater = m.getLayer('water') ? 'water' : undefined;
    var beforeBldg = m.getLayer('building') ? 'building' : undefined;
    var firstLabel = null;
    try {
      var layers = (m.getStyle() && m.getStyle().layers) || [];
      for (var i = 0; i < layers.length; i++) {
        if (layers[i].type === 'symbol') { firstLabel = layers[i].id; break; }
      }
    } catch (e) {}

    // 1. Soft grass variation on open landcover
    addGtLayer(m, {
      id: GT_PREFIX + 'land-grass',
      type: 'fill',
      source: src,
      'source-layer': 'landcover',
      filter: ['match', ['get', 'class'], ['grass', 'wetland', 'farmland'], true, false],
      paint: { 'fill-color': pal.grassAlt, 'fill-opacity': 0.85 }
    }, beforeWater);

    // 2. Tileable low-poly tree clusters over parks & woods (1 GPU draw call, 120 Hz friendly)
    var parkPat = st.nightT > 0.5 ? (GT_PREFIX + 'park-pat-night') : (GT_PREFIX + 'park-pat-day');
    addGtLayer(m, {
      id: GT_PREFIX + 'park-trees',
      type: 'fill',
      source: src,
      'source-layer': 'park',
      minzoom: 14,
      paint: {
        'fill-pattern': parkPat,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 0.92]
      }
    }, beforeBldg);

    addGtLayer(m, {
      id: GT_PREFIX + 'wood-trees',
      type: 'fill',
      source: src,
      'source-layer': 'landcover',
      filter: ['==', ['get', 'class'], 'wood'],
      minzoom: 14,
      paint: {
        'fill-pattern': parkPat,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 0.95]
      }
    }, beforeBldg);

    // 3. Game Road Stack — wide, crisp slate asphalt, warm terracotta/sand curbs, dashed white centerlines, multi-lane dividers, distinct highways
    var W = {
      minorCurb: ['interpolate', ['exponential', 1.45], ['zoom'], 14, 9, 17, 32, 18.6, 68, 20, 110],
      minorFill: ['interpolate', ['exponential', 1.45], ['zoom'], 14, 7, 17, 26, 18.6, 58, 20, 96],
      majorCurb: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 13, 17, 46, 18.6, 98, 20, 152],
      majorFill: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 10, 17, 38, 18.6, 84, 20, 134],
      motoCurb: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 16, 17, 58, 18.6, 122, 20, 188],
      motoFill: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 13, 17, 49, 18.6, 106, 20, 166],
      dashW: ['interpolate', ['linear'], ['zoom'], 15, 1.0, 17, 1.8, 18.6, 2.8, 20, 4.0],
      laneW: ['interpolate', ['linear'], ['zoom'], 16, 0.8, 17.5, 1.3, 18.6, 1.8, 20, 2.6]
    };

    var roundLayout = { 'line-cap': 'round', 'line-join': 'round' };
    var buttLayout = { 'line-cap': 'butt', 'line-join': 'round' };

    // Minor streets
    addGtLayer(m, {
      id: GT_PREFIX + 'road-curb-minor', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 13.5,
      filter: minorFilter, layout: roundLayout,
      paint: { 'line-color': pal.curbMinor, 'line-width': W.minorCurb, 'line-opacity': 1 }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-fill-minor', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 13.5,
      filter: minorFilter, layout: roundLayout,
      paint: { 'line-color': pal.asphaltMinor, 'line-width': W.minorFill, 'line-opacity': 1 }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-dash-minor', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 16,
      filter: minorFilter, layout: buttLayout,
      paint: {
        'line-color': pal.lane,
        'line-width': ['interpolate', ['linear'], ['zoom'], 16, 0.7, 18.6, 1.4, 20, 2.0],
        'line-dasharray': [2.6, 3.2]
      }
    }, firstLabel);

    // Major arterials
    addGtLayer(m, {
      id: GT_PREFIX + 'road-curb-major', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 12,
      filter: majorFilter, layout: roundLayout,
      paint: { 'line-color': pal.curb, 'line-width': W.majorCurb, 'line-opacity': 1 }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-fill-major', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 12,
      filter: majorFilter, layout: roundLayout,
      paint: { 'line-color': pal.asphaltMajor, 'line-width': W.majorFill, 'line-opacity': 1 }
    }, firstLabel);
    // Multi-lane subtle dashed dividers on wide arterials (offset left & right of center)
    addGtLayer(m, {
      id: GT_PREFIX + 'road-lane-major-l', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 16,
      filter: multiLaneFilter, layout: buttLayout,
      paint: {
        'line-color': pal.lane,
        'line-width': W.laneW,
        'line-offset': ['interpolate', ['linear'], ['zoom'], 16, -8, 18.6, -21, 20, -34],
        'line-dasharray': [2.2, 3.6]
      }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-lane-major-r', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 16,
      filter: multiLaneFilter, layout: buttLayout,
      paint: {
        'line-color': pal.lane,
        'line-width': W.laneW,
        'line-offset': ['interpolate', ['linear'], ['zoom'], 16, 8, 18.6, 21, 20, 34],
        'line-dasharray': [2.2, 3.6]
      }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-dash-major', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 14.5,
      filter: majorFilter, layout: buttLayout,
      paint: { 'line-color': pal.dash, 'line-width': W.dashW, 'line-dasharray': [2.8, 3.0] }
    }, firstLabel);

    // Distinct highways / motorways
    addGtLayer(m, {
      id: GT_PREFIX + 'road-curb-moto', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 11,
      filter: motoFilter, layout: roundLayout,
      paint: { 'line-color': pal.curbMoto, 'line-width': W.motoCurb, 'line-opacity': 1 }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-fill-moto', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 11,
      filter: motoFilter, layout: roundLayout,
      paint: { 'line-color': pal.asphaltMoto, 'line-width': W.motoFill, 'line-opacity': 1 }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-lane-moto-l', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 15.5,
      filter: motoFilter, layout: buttLayout,
      paint: {
        'line-color': pal.lane,
        'line-width': W.laneW,
        'line-offset': ['interpolate', ['linear'], ['zoom'], 15.5, -10, 18.6, -27, 20, -42],
        'line-dasharray': [2.8, 3.8]
      }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-lane-moto-r', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 15.5,
      filter: motoFilter, layout: buttLayout,
      paint: {
        'line-color': pal.lane,
        'line-width': W.laneW,
        'line-offset': ['interpolate', ['linear'], ['zoom'], 15.5, 10, 18.6, 27, 20, 42],
        'line-dasharray': [2.8, 3.8]
      }
    }, firstLabel);
    addGtLayer(m, {
      id: GT_PREFIX + 'road-dash-moto', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 14,
      filter: motoFilter, layout: buttLayout,
      paint: { 'line-color': pal.dashMoto, 'line-width': W.dashW, 'line-dasharray': [3.4, 2.8] }
    }, firstLabel);

    [['minor', minorFilter, W.minorFill], ['major', majorFilter, W.majorFill], ['moto', motoFilter, W.motoFill]].forEach(function (road) {
      addGtLayer(m, {
        id: GT_PREFIX + 'wet-' + road[0], type: 'line', source: src, 'source-layer': 'transportation', minzoom: 14,
        filter: road[1], layout: roundLayout,
        paint: { 'line-color': '#C4D5DC', 'line-width': road[2], 'line-blur': 2, 'line-opacity': 0 }
      }, firstLabel);
    });

    // 4. Chunky Flat-Shaded Low-Poly 3D Buildings (reuses 'castle-drive-buildings' ID for test compatibility)
    if (!m.getLayer(GAME_BUILDINGS_ID)) {
      var orig3d = m.getLayer('3d-buildings');
      var bSrcLayer = orig3d ? (orig3d.sourceLayer || 'building') : 'building';
      m.addLayer({
        id: GAME_BUILDINGS_ID,
        type: 'fill-extrusion',
        source: src,
        'source-layer': bSrcLayer,
        minzoom: 14.5,
        paint: {
          'fill-extrusion-color': buildingColorExpr(pal.buildings),
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.1, ['coalesce', ['get', 'render_height'], ['get', 'height'], 9]],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], ['get', 'min_height'], 0],
          'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.2, 0.96],
          'fill-extrusion-vertical-gradient': true
        }
      }, firstLabel);
    }

    // 5. Night Lit-Window Accents on a deterministic subset of taller buildings
    addGtLayer(m, {
      id: GT_PREFIX + 'night-windows',
      type: 'fill-extrusion',
      source: src,
      'source-layer': 'building',
      minzoom: 15.5,
      filter: ['all',
        ['>=', ['coalesce', ['get', 'render_height'], ['get', 'height'], 0], 8],
        ['==', ['%', ['abs', ['round', ['to-number', ['coalesce', ['id'], 3], 3]]], 3], 0]
      ],
      layout: { visibility: st.nightT > 0.25 ? 'visible' : 'none' },
      paint: {
        'fill-extrusion-pattern': GT_PREFIX + 'windows-night',
        'fill-extrusion-height': ['+', ['coalesce', ['get', 'render_height'], ['get', 'height'], 9], 0.12],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], ['get', 'min_height'], 0],
        'fill-extrusion-opacity': Math.max(0, Math.min(0.82, (st.nightT - 0.25) * 1.1)),
        'fill-extrusion-vertical-gradient': false
      }
    }, firstLabel);

    // 6. Upright Low-Poly 3D Billboard Trees along Park & Wood perimeters (viewport-pitched)
    var tPrefix = st.nightT > 0.5 ? (GT_PREFIX + 'tree-night-') : (GT_PREFIX + 'tree-day-');
    addGtLayer(m, {
      id: GT_PREFIX + 'trees-upright',
      type: 'symbol',
      source: src,
      'source-layer': 'park',
      minzoom: 15.5,
      layout: {
        'symbol-placement': 'line',
        'symbol-spacing': 95,
        'icon-image': ['match', ['%', ['abs', ['round', ['to-number', ['coalesce', ['id'], 0], 0]]], 3], 0, tPrefix + '0', 1, tPrefix + '1', tPrefix + '2'],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 15.5, 0.55, 18.5, 0.92, 20, 1.12],
        'icon-anchor': 'bottom',
        'icon-pitch-alignment': 'viewport',
        'icon-rotation-alignment': 'viewport',
        'icon-allow-overlap': false,
        'icon-ignore-placement': false
      },
      paint: {
        'icon-opacity': ['interpolate', ['linear'], ['zoom'], 15.5, 0, 16.2, 0.96]
      }
    }, firstLabel);
    addGroveLayers(m, firstLabel, beforeBldg);
  }

  // ---- Apply Current Palette to All Game Layers ----
  function applyPalette(m, pal) {
    // Base layers
    setPaint(m, 'background', 'background-color', pal.grass);
    setPaint(m, 'landuse_residential', 'fill-color', pal.residential);
    setPaint(m, 'landuse_residential', 'fill-opacity', 0.9);
    setPaint(m, 'park', 'fill-color', pal.park);
    setPaint(m, 'park', 'fill-opacity', 1);
    setPaint(m, 'landcover_wood', 'fill-color', pal.wood);
    setPaint(m, 'landcover_wood', 'fill-opacity', 1);
    setPaint(m, 'water', 'fill-color', pal.water);
    setPaint(m, 'water', 'fill-outline-color', pal.waterLine);
    setPaint(m, 'waterway', 'line-color', pal.waterLine);
    setPaint(m, 'building', 'fill-color', pal.bldgShadow);
    setPaint(m, 'building', 'fill-opacity', 0.42);
    setPaint(m, 'building', 'fill-outline-color', 'rgba(0,0,0,0)');
    if (m.getLayer('cm-green')) {
      setPaint(m, 'cm-green', 'fill-color', pal.park);
      setPaint(m, 'cm-green', 'fill-opacity', 0.85);
    }
    if (m.getLayer('cm-pitch')) {
      setPaint(m, 'cm-pitch', 'fill-color', pal.park);
      setPaint(m, 'cm-pitch', 'fill-opacity', 0.9);
    }

    // Minimal faint street names (only high zoom, zero POI clutter)
    ['highway-name-minor', 'highway-name-major'].forEach(function (id) {
      if (!m.getLayer(id)) return;
      setVis(m, id, 'visible');
      setPaint(m, id, 'text-color', pal.label);
      setPaint(m, id, 'text-halo-color', pal.labelHalo);
      setPaint(m, id, 'text-halo-width', 1.2);
    });

    // Added game layers
    if (m.getLayer(GT_PREFIX + 'land-grass')) m.setPaintProperty(GT_PREFIX + 'land-grass', 'fill-color', pal.grassAlt);
    if (m.getLayer(GT_PREFIX + 'road-curb-minor')) m.setPaintProperty(GT_PREFIX + 'road-curb-minor', 'line-color', pal.curbMinor);
    if (m.getLayer(GT_PREFIX + 'road-fill-minor')) m.setPaintProperty(GT_PREFIX + 'road-fill-minor', 'line-color', pal.asphaltMinor);
    if (m.getLayer(GT_PREFIX + 'road-dash-minor')) m.setPaintProperty(GT_PREFIX + 'road-dash-minor', 'line-color', pal.lane);

    if (m.getLayer(GT_PREFIX + 'road-curb-major')) m.setPaintProperty(GT_PREFIX + 'road-curb-major', 'line-color', pal.curb);
    if (m.getLayer(GT_PREFIX + 'road-fill-major')) m.setPaintProperty(GT_PREFIX + 'road-fill-major', 'line-color', pal.asphaltMajor);
    if (m.getLayer(GT_PREFIX + 'road-lane-major-l')) m.setPaintProperty(GT_PREFIX + 'road-lane-major-l', 'line-color', pal.lane);
    if (m.getLayer(GT_PREFIX + 'road-lane-major-r')) m.setPaintProperty(GT_PREFIX + 'road-lane-major-r', 'line-color', pal.lane);
    if (m.getLayer(GT_PREFIX + 'road-dash-major')) m.setPaintProperty(GT_PREFIX + 'road-dash-major', 'line-color', pal.dash);

    if (m.getLayer(GT_PREFIX + 'road-curb-moto')) m.setPaintProperty(GT_PREFIX + 'road-curb-moto', 'line-color', pal.curbMoto);
    if (m.getLayer(GT_PREFIX + 'road-fill-moto')) m.setPaintProperty(GT_PREFIX + 'road-fill-moto', 'line-color', pal.asphaltMoto);
    if (m.getLayer(GT_PREFIX + 'road-lane-moto-l')) m.setPaintProperty(GT_PREFIX + 'road-lane-moto-l', 'line-color', pal.lane);
    if (m.getLayer(GT_PREFIX + 'road-lane-moto-r')) m.setPaintProperty(GT_PREFIX + 'road-lane-moto-r', 'line-color', pal.lane);
    if (m.getLayer(GT_PREFIX + 'road-dash-moto')) m.setPaintProperty(GT_PREFIX + 'road-dash-moto', 'line-color', pal.dashMoto);

    // 3D buildings palette
    if (m.getLayer(GAME_BUILDINGS_ID)) {
      m.setPaintProperty(GAME_BUILDINGS_ID, 'fill-extrusion-color', buildingColorExpr(pal.buildings));
      m.setLayoutProperty(GAME_BUILDINGS_ID, 'visibility', 'visible');
    }

    // Night lit-windows layer
    if (m.getLayer(GT_PREFIX + 'night-windows')) {
      var showWin = st.nightT > 0.25 || st.duskT > 0.08;
      m.setLayoutProperty(GT_PREFIX + 'night-windows', 'visibility', showWin ? 'visible' : 'none');
      if (showWin) {
        var nightWin = Math.max(0, Math.min(0.82, (st.nightT - 0.25) * 1.1));
        var duskWin = 0.20 * st.duskT * (1 - st.nightT);
        m.setPaintProperty(GT_PREFIX + 'night-windows', 'fill-extrusion-opacity', +Math.max(nightWin, duskWin).toFixed(3));
      }
    }

    // Switch pre-generated day/night tree icons only when crossing 0.5 threshold
    var wantNightIcons = st.nightT > 0.5;
    if (st.usingNightIcons !== wantNightIcons) {
      st.usingNightIcons = wantNightIcons;
      var parkPat = wantNightIcons ? (GT_PREFIX + 'park-pat-night') : (GT_PREFIX + 'park-pat-day');
      if (m.getLayer(GT_PREFIX + 'park-trees')) m.setPaintProperty(GT_PREFIX + 'park-trees', 'fill-pattern', parkPat);
      if (m.getLayer(GT_PREFIX + 'wood-trees')) m.setPaintProperty(GT_PREFIX + 'wood-trees', 'fill-pattern', parkPat);
      if (m.getLayer(GT_PREFIX + 'trees-upright')) {
        var tp = wantNightIcons ? (GT_PREFIX + 'tree-night-') : (GT_PREFIX + 'tree-day-');
        m.setLayoutProperty(GT_PREFIX + 'trees-upright', 'icon-image',
          ['match', ['%', ['abs', ['round', ['to-number', ['coalesce', ['id'], 0], 0]]], 3], 0, tp + '0', 1, tp + '1', tp + '2']
        );
      }
    }

    applyBuildingScale(m, false);
    applyGrovePalette(m);

    // Directional low-poly shading light
    try {
      if (typeof m.setLight === 'function') {
        m.setLight({
          anchor: 'viewport',
          color: pal.lightColor,
          intensity: pal.lightIntensity,
          position: pal.lightPos
        });
      }
    } catch (e) {}
  }

  // ---- Hide Cluttered Base Layers ----
  function hideClutterLayers(m) {
    try {
      var style = m.getStyle();
      var layers = (style && style.layers) || [];
      for (var i = 0; i < layers.length; i++) {
        if (shouldHideBaseLayer(layers[i])) {
          setVis(m, layers[i].id, 'none');
        }
      }
    } catch (e) {}
  }

  // ---- Public API ----
  function enter(m) {
    if (!m) return false;
    if (st.active && st.map === m) {
      tick(m, performance.now(), true);
      return true;
    }

    injectCss();
    st.map = m;
    st.srcId = findVectorSource(m);
    if (!st.srcId) return false;

    st.targets = null;
    lastBuildingKey = '';
    st.groveAt = null; st.groveCheck = 0; st.groveCount = 0; st.groveError = null;
    st.savedVis = {};
    st.savedPaint = {};
    st.addedLayers = [];
    st.usingNightIcons = null;
    st.lastKey = '';

    try { st.savedLight = typeof m.getLight === 'function' ? m.getLight() : null; } catch (e) { st.savedLight = null; }
    try { st.savedFog = typeof m.getFog === 'function' ? m.getFog() : undefined; } catch (e) { st.savedFog = undefined; }

    var targets = readLightTargets();
    st.targets = targets;
    st.wet = (targets.rainKind === 'rain' || targets.rainKind === 'storm') ? 1 : 0;
    st.nightT = targets.night;
    st.duskT = targets.dusk;
    st.rainT = targets.rain;
    st.lastTickAt = performance.now();
    st.lastCheckAt = st.lastTickAt;

    pulseVeil(st.nightT > 0.5, true);

    installGuard(m);
    installLowCamera(m);
    resetEffects();
    withOwnWrite(function () {
      ensureImages(m);
      hideClutterLayers(m);
      var pal = computePalette(st.nightT, st.duskT, st.rainT);
      buildGameLayers(m, pal);
      applyPalette(m, pal);
      applyBuildingScale(m, true);
    });
    st.lastKey = [st.nightT.toFixed(2), st.duskT.toFixed(2), st.rainT.toFixed(2)].join('|');
    st.active = true;

    // Watch body.night class changes (auto day/night switch while playing)
    if (!st.bodyObserver && typeof MutationObserver === 'function') {
      st.bodyObserver = new MutationObserver(function () {
        if (st.active && st.map) {
          // Automatic day/night changes must blend smoothly too.
          st.targets = null;
          st.lastCheckAt = 0;
        }
      });
      try {
        st.bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      } catch (e) {}
    }

    return true;
  }

  function tick(m, now, force) {
    if (!st.active || !m) return;
    now = now || performance.now();
    var dt = Math.min(0.25, Math.max(0.001, (now - (st.lastTickAt || now)) / 1000));
    st.lastTickAt = now;

    updateGroves(m, now, false);

    // Cache preference and weather reads so normal frames do no storage work.
    if (force || !st.targets || now - (st.targetAt || 0) >= 300 || now < (st.targetAt || 0)) {
      st.targets = readLightTargets();
      st.targetAt = now;
    }
    var targets = st.targets;
    var wetTarget = (targets.rainKind === 'rain' || targets.rainKind === 'storm') ? 1 : 0;
    var wetChanged = Math.abs((st.wet || 0) - wetTarget) > .005;
    if (wetChanged) {
      st.wet = force ? wetTarget : (st.wet || 0) + (wetTarget - (st.wet || 0)) * (1 - Math.exp(-dt * 2.6));
      if (Math.abs(st.wet - wetTarget) < .01) st.wet = wetTarget;
    }
    var blending = wetChanged || Math.abs(targets.night - st.nightT) > 0.005 ||
                   Math.abs(targets.dusk - st.duskT) > 0.005 ||
                   Math.abs(targets.rain - st.rainT) > 0.005;

    if (!force && !blending && now - st.lastCheckAt < 450) return;
    st.lastCheckAt = now;

    if (force && !blending) {
      var palCheck = computePalette(st.nightT, st.duskT, st.rainT);
      var keyCheck = [st.nightT.toFixed(2), st.duskT.toFixed(2), st.rainT.toFixed(2)].join('|');
      var bg = null;
      try { bg = m.getLayer('background') ? m.getPaintProperty('background', 'background-color') : null; } catch (e) {}
      if (keyCheck !== st.lastKey || bg !== palCheck.grass) {
        st.lastKey = keyCheck;
        withOwnWrite(function () {
          hideClutterLayers(m);
          applyPalette(m, palCheck);
        });
      }
      return;
    }

    // Smooth non-snapping ease (approx 1.2s full transition)
    var step = force ? 1 : (1 - Math.exp(-dt * 2.6));
    st.nightT += (targets.night - st.nightT) * step;
    st.duskT += (targets.dusk - st.duskT) * step;
    st.rainT += (targets.rain - st.rainT) * step;
    if (Math.abs(targets.night - st.nightT) < 0.01) st.nightT = targets.night;
    if (Math.abs(targets.dusk - st.duskT) < 0.01) st.duskT = targets.dusk;
    if (Math.abs(targets.rain - st.rainT) < 0.01) st.rainT = targets.rain;

    var key = [st.nightT.toFixed(2), st.duskT.toFixed(2), st.rainT.toFixed(2), (st.wet || 0).toFixed(2)].join('|');
    if (key !== st.lastKey || force) {
      st.lastKey = key;
      var pal = computePalette(st.nightT, st.duskT, st.rainT);
      withOwnWrite(function () { applyPalette(m, pal); });
    }
  }

  function exit(m) {
    m = m || st.map;
    if (!st.active && !st.savedVis) return;

    var wasNight = st.nightT > 0.5;
    st.active = false;
    st.lastKey = '';
    st.usingNightIcons = null;

    if (st.bodyObserver) {
      try { st.bodyObserver.disconnect(); } catch (e) {}
      st.bodyObserver = null;
    }

    pulseVeil(wasNight, false);

    if (m) {
      uninstallGuard(m);
      // 1. Remove all added game theme layers + game buildings layer
      for (var i = st.addedLayers.length - 1; i >= 0; i--) {
        try {
          if (m.getLayer(st.addedLayers[i])) m.removeLayer(st.addedLayers[i]);
        } catch (e) {}
      }
      st.addedLayers = [];
      try {
        if (m.getLayer(GAME_BUILDINGS_ID)) m.removeLayer(GAME_BUILDINGS_ID);
      } catch (e) {}

      try { if (m.getSource(GROVE_SRC)) m.removeSource(GROVE_SRC); } catch (e) {}
      restoreLowCamera(m);
      clearEffects();
      st.groveAt = null; st.groveCount = 0;

      // 2. Restore exact saved paint properties
      var savedPaint = st.savedPaint || {};
      Object.keys(savedPaint).forEach(function (id) {
        if (!m.getLayer(id)) return;
        var props = savedPaint[id];
        Object.keys(props).forEach(function (prop) {
          try { m.setPaintProperty(id, prop, props[prop]); } catch (e) {}
        });
      });

      // 3. Restore exact saved layer visibilities
      var savedVis = st.savedVis || {};
      Object.keys(savedVis).forEach(function (id) {
        if (!m.getLayer(id)) return;
        try {
          var v = savedVis[id];
          m.setLayoutProperty(id, 'visibility', v === undefined ? 'visible' : v);
        } catch (e) {}
      });

      // 4. Restore exact light & fog (explicit defaults so omitted keys reset cleanly)
      try {
        if (typeof m.setLight === 'function') {
          var sl = st.savedLight || {};
          m.setLight({
            anchor: sl.anchor || 'viewport',
            color: sl.color || '#ffffff',
            intensity: sl.intensity !== undefined ? sl.intensity : 0.5,
            position: sl.position || [1.15, 210, 30]
          });
        }
      } catch (e) {}
      try {
        if (st.savedFog !== undefined && typeof m.setFog === 'function') m.setFog(st.savedFog);
      } catch (e) {}
    }

    st.savedVis = null;
    st.savedPaint = null;
    st.savedLight = null;
    st.savedFog = undefined;
    restoreQuality(m);
    st.map = null;

    // 5. Re-apply user's active Castle Maps theme / Map Builder custom style if present
    try { if (typeof window.applyMapTheme === 'function') window.applyMapTheme(); } catch (e) {}
    try {
      if (window.CastleBuilder && typeof window.CastleBuilder.applyMap === 'function') {
        window.CastleBuilder.applyMap();
      }
    } catch (e) {}
  }

  function setLightOverride(mode, opts) {
    st.lightOverride = mode || null;
    st.targets = null;
    if (st.active && st.map) {
      if (opts && opts.instant) {
        var t = readLightTargets();
        st.nightT = t.night;
        st.duskT = t.dusk;
        st.rainT = t.rain;
        st.lastKey = '';
      }
      tick(st.map, performance.now(), !!(opts && opts.instant));
    }
  }

  window.CastleGameTheme = {
    version: 1,
    TIME_KEY: TIME_KEY,
    enter: enter,
    exit: exit,
    tick: tick,
    cameraTargets: cameraTargets,
    chasePitch: CHASE_PITCH,
    collisionCamera: collisionCamera,
    collision: collision,
    drift: drift,
    // Merge hook: when true, render smoke only through CastleGameTheme.
    ownsSmoke: function () { return !!st.active; },
    qualityFrame: qualityFrame,
    pixelRatio: pixelRatio,
    configureQuality: configureQuality,
    qualityState: qualityState,
    simulateQualityFrame: function (now) { if (!qualityConfig.automatic) sampleQuality(now, false); return quality.level; },
    holdQualityForTest: function (level) {
      if (!st.active) return false;
      configureQuality({ automatic: false });
      level = Math.max(0, Math.min(4, Math.floor(Number(level) || 0)));
      while (quality.level < level) lowerQuality();
      return quality.level;
    },
    drawBehind: drawBehind,
    drawFront: drawFront,
    drawContactShadow: drawContactShadow,
    groundObjectVisible: groundObjectVisible,
    resetEffects: function () { if (st.active) resetEffects(); },
    isActive: function () { return st.active; },
    getTimeMode: getTimeMode,
    setTimeMode: setTimeMode,
    isEffectiveNight: isEffectiveNight,
    mountTimeControl: mountTimeControl,
    setLightOverride: setLightOverride,
    state: function () {
      return {
        active: st.active,
        timeMode: getTimeMode(),
        effectiveNight: isEffectiveNight(),
        nightT: +st.nightT.toFixed(3),
        duskT: +st.duskT.toFixed(3),
        rainT: +st.rainT.toFixed(3),
        addedLayers: st.addedLayers.slice(),
        lightOverride: st.lightOverride,
        groves: st.groveCount || 0,
        groveMs: st.groveMs || 0,
        groveMaxMs: st.groveMaxMs || 0,
        groveError: st.groveError || null,
        lamps: st.lampCount || 0,
        wet: +(st.wet || 0).toFixed(3),
        skids: effects ? effects.skids.filter(function (x) { return x.life > 0; }).length : 0,
        smoke: effects ? effects.smoke.filter(function (x) { return x.life > 0; }).length : 0,
        shake: +shake(performance.now()).toFixed(4)
      };
    }
  };
})();
