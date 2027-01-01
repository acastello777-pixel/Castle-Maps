/* Castle Maps — Minimalist Low-Poly Game Map Theme (game-only, lazy-loaded) */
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
    grass: '#82A35C',
    grassAlt: '#8CAC66',
    residential: '#8BA968',
    park: '#668E48',
    wood: '#567E3E',
    water: '#6EA8C4',
    waterLine: '#5B95B2',
    asphaltMinor: '#625F6E',
    asphaltMajor: '#575464',
    asphaltMoto: '#4B4859',
    curb: '#C48468',
    curbMinor: '#B58972',
    curbMoto: '#D4A56A',
    dash: [242, 238, 228, 0.86],
    lane: [242, 238, 228, 0.46],
    dashMoto: [246, 214, 126, 0.88],
    bldgShadow: '#6A844B',
    label: [255, 252, 245, 0.48],
    labelHalo: [44, 42, 52, 0.55],
    lightColor: '#FFF7E8',
    lightIntensity: 0.42,
    lightPos: [1.3, 145, 55],
    // 7 curated muted pastel/terracotta low-poly building colors
    buildings: [
      '#C9953B', // warm ochre / industrial orange-gold
      '#C67B5C', // muted terracotta coral
      '#D4C4A4', // warm sand cream
      '#849F82', // dusty sage green
      '#7C94A8', // soft slate blue
      '#A68C9B', // muted dusty mauve
      '#C4AE8E'  // warm limestone putty
    ]
  };

  var PAL_DUSK = {
    grass: '#758A4D',
    grassAlt: '#7E9154',
    residential: '#7D8E56',
    park: '#58723E',
    wood: '#496334',
    water: '#5A7D98',
    waterLine: '#4C6E88',
    asphaltMinor: '#554E5E',
    asphaltMajor: '#4B4555',
    asphaltMoto: '#403B4B',
    curb: '#C97D56',
    curbMinor: '#B37B60',
    curbMoto: '#D69A5A',
    dash: [248, 232, 206, 0.82],
    lane: [248, 232, 206, 0.40],
    dashMoto: [248, 200, 112, 0.85],
    bldgShadow: '#58683C',
    label: [255, 240, 218, 0.45],
    labelHalo: [38, 32, 42, 0.6],
    lightColor: '#FFD099',
    lightIntensity: 0.50,
    lightPos: [1.5, 205, 32],
    buildings: [
      '#C28238',
      '#BC6E54',
      '#C7B191',
      '#748B73',
      '#6E8298',
      '#9A7C8E',
      '#B69C7D'
    ]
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
    curb: '#4E4046',
    curbMinor: '#423940',
    curbMoto: '#69533E',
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

    function blendColor(key) {
      var c = PAL_DAY[key];
      if (d > 0.001) c = mixHex(c, PAL_DUSK[key], d);
      if (n > 0.001) c = mixHex(c, PAL_NIGHT[key], n);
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
      var bc = PAL_DAY.buildings[i];
      if (d > 0.001) bc = mixHex(bc, PAL_DUSK.buildings[i], d);
      if (n > 0.001) bc = mixHex(bc, PAL_NIGHT.buildings[i], n);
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

    return { night: night ? 1 : 0, dusk: dusk ? 1 : 0, rain: rain };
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
      var showWin = st.nightT > 0.25;
      m.setLayoutProperty(GT_PREFIX + 'night-windows', 'visibility', showWin ? 'visible' : 'none');
      if (showWin) {
        m.setPaintProperty(GT_PREFIX + 'night-windows', 'fill-extrusion-opacity', Math.max(0, Math.min(0.82, (st.nightT - 0.25) * 1.1)));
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

    st.savedVis = {};
    st.savedPaint = {};
    st.addedLayers = [];
    st.usingNightIcons = null;
    st.lastKey = '';

    try { st.savedLight = typeof m.getLight === 'function' ? m.getLight() : null; } catch (e) { st.savedLight = null; }
    try { st.savedFog = typeof m.getFog === 'function' ? m.getFog() : undefined; } catch (e) { st.savedFog = undefined; }

    var targets = readLightTargets();
    st.nightT = targets.night;
    st.duskT = targets.dusk;
    st.rainT = targets.rain;
    st.lastTickAt = performance.now();
    st.lastCheckAt = st.lastTickAt;

    pulseVeil(st.nightT > 0.5, true);

    installGuard(m);
    withOwnWrite(function () {
      ensureImages(m);
      hideClutterLayers(m);
      var pal = computePalette(st.nightT, st.duskT, st.rainT);
      buildGameLayers(m, pal);
      applyPalette(m, pal);
    });
    st.lastKey = [st.nightT.toFixed(2), st.duskT.toFixed(2), st.rainT.toFixed(2)].join('|');
    st.active = true;

    // Watch body.night class changes (auto day/night switch while playing)
    if (!st.bodyObserver && typeof MutationObserver === 'function') {
      st.bodyObserver = new MutationObserver(function () {
        if (st.active && st.map) {
          // Re-assert game theme if applyMapTheme() repainted base layers
          st.lastCheckAt = 0;
          tick(st.map, performance.now(), true);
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

    // Throttle polling to ~250 ms unless forced or actively blending
    var targets = readLightTargets();
    var blending = Math.abs(targets.night - st.nightT) > 0.005 ||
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

    var key = [st.nightT.toFixed(2), st.duskT.toFixed(2), st.rainT.toFixed(2)].join('|');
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
        lightOverride: st.lightOverride
      };
    }
  };
})();
