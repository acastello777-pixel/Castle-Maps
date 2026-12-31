/* Castle Maps — Secret Bird's-Eye Driving Game (lazy-loaded) */
(function() {
  'use strict';
  if (window.CastleDrive) return;

  var STYLE_ID = 'castleDriveStyles';
  var OVERLAY_ID = 'castleDriveOverlay';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      'body.castle-drive-active #topHud,',
      'body.castle-drive-active #bottomHud,',
      'body.castle-drive-active #scaleBox,',
      'body.castle-drive-active #fixedCenterDot,',
      'body.castle-drive-active #mapSearchStripWrap,',
      'body.castle-drive-active #mapPlaceCard,',
      'body.castle-drive-active #pinSheet,',
      'body.castle-drive-active #routePanel,',
      'body.castle-drive-active #mainMenuPanel,',
      'body.castle-drive-active #routeBackdrop,',
      'body.castle-drive-active #err,',
      'body.castle-drive-active .maplibregl-ctrl-attrib,',
      'body.castle-drive-active .maplibregl-ctrl-bottom-left,',
      'body.castle-drive-active .maplibregl-ctrl-bottom-right,',
      'body.castle-drive-active .maplibregl-marker {',
      '  visibility: hidden !important;',
      '  pointer-events: none !important;',
      '}',
      '#castleDriveOverlay {',
      '  position: fixed; inset: 0; z-index: 165;',
      '  pointer-events: none;',
      '  user-select: none; -webkit-user-select: none;',
      '  touch-action: none;',
      '  font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;',
      '  --cd-bg: rgba(248, 244, 236, 0.82);',
      '  --cd-bg-strong: rgba(248, 244, 236, 0.94);',
      '  --cd-ink: #241F1A;',
      '  --cd-muted: rgba(36, 31, 26, 0.56);',
      '  --cd-border: rgba(36, 31, 26, 0.14);',
      '  --cd-gold: #B88A3B;',
      '  --cd-gold-soft: rgba(184, 138, 59, 0.18);',
      '  --cd-shadow: 0 8px 24px rgba(20, 16, 12, 0.14);',
      '}',
      'body.night #castleDriveOverlay {',
      '  --cd-bg: rgba(20, 17, 14, 0.78);',
      '  --cd-bg-strong: rgba(22, 18, 14, 0.92);',
      '  --cd-ink: #F2E7CF;',
      '  --cd-muted: rgba(242, 231, 207, 0.54);',
      '  --cd-border: rgba(212, 175, 98, 0.24);',
      '  --cd-gold: #D9B362;',
      '  --cd-gold-soft: rgba(217, 179, 98, 0.18);',
      '  --cd-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);',
      '}',
      '#cdCanvas {',
      '  position: absolute; inset: 0; width: 100%; height: 100%;',
      '  display: block; pointer-events: none;',
      '}',
      '.cd-hud-top {',
      '  position: absolute;',
      '  top: max(14px, env(safe-area-inset-top, 14px));',
      '  left: 14px; right: 14px;',
      '  display: flex; align-items: flex-start; justify-content: space-between;',
      '  gap: 10px;',
      '  opacity: 0; transform: translateY(-6px);',
      '  transition: opacity 0.28s ease, transform 0.28s ease;',
      '  pointer-events: none;',
      '}',
      '#castleDriveOverlay.cd-controls-on .cd-hud-top,',
      '#castleDriveOverlay.cd-picking .cd-hud-top {',
      '  opacity: 1; transform: translateY(0);',
      '}',
      '.cd-pill {',
      '  display: inline-flex; align-items: center; gap: 12px;',
      '  padding: 8px 14px; border-radius: 999px;',
      '  background: var(--cd-bg); color: var(--cd-ink);',
      '  border: 1px solid var(--cd-border);',
      '  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);',
      '  box-shadow: var(--cd-shadow);',
      '  pointer-events: auto;',
      '}',
      '.cd-speed-wrap { display: flex; align-items: baseline; gap: 4px; }',
      '.cd-speed-num {',
      '  font-size: 20px; font-weight: 400; letter-spacing: -0.02em;',
      '  font-variant-numeric: tabular-nums; min-width: 26px; text-align: right;',
      '}',
      '.cd-speed-unit { font-size: 10px; font-weight: 400; letter-spacing: 0.09em; color: var(--cd-muted); }',
      '.cd-div { width: 1px; height: 16px; background: var(--cd-border); }',
      '.cd-score-wrap { display: flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 400; font-variant-numeric: tabular-nums; }',
      '.cd-coin-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--cd-gold); box-shadow: 0 0 8px var(--cd-gold); }',
      '.cd-road-tag { font-size: 10px; letter-spacing: 0.06em; color: var(--cd-muted); text-transform: uppercase; display: none; }',
      '.cd-road-tag.off { display: inline; color: var(--cd-gold); }',
      '.cd-actions { display: flex; align-items: center; gap: 8px; pointer-events: auto; }',
      '.cd-btn {',
      '  width: 38px; height: 38px; border-radius: 50%;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  background: var(--cd-bg); color: var(--cd-ink);',
      '  border: 1px solid var(--cd-border);',
      '  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);',
      '  box-shadow: var(--cd-shadow);',
      '  font-family: inherit; font-size: 13px; font-weight: 400;',
      '  cursor: pointer; padding: 0; -webkit-tap-highlight-color: transparent;',
      '  transition: transform 0.12s ease, background 0.15s ease, border-color 0.15s ease;',
      '}',
      '.cd-btn:active { transform: scale(0.92); }',
      '.cd-btn.active { border-color: var(--cd-gold); color: var(--cd-gold); }',
      '.cd-btn svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }',
      '.cd-exit { font-size: 18px; line-height: 1; opacity: 0.86; }',
      /* Controls layer */
      '.cd-controls {',
      '  position: absolute; left: 0; right: 0;',
      '  bottom: max(22px, env(safe-area-inset-bottom, 22px));',
      '  padding: 0 20px;',
      '  display: flex; align-items: flex-end; justify-content: space-between;',
      '  opacity: 0; transform: translateY(10px);',
      '  transition: opacity 0.3s ease, transform 0.3s ease;',
      '  pointer-events: none;',
      '}',
      '#castleDriveOverlay.cd-controls-on .cd-controls { opacity: 1; transform: translateY(0); }',
      '#castleDriveOverlay.cd-picking .cd-controls { opacity: 0; pointer-events: none; }',
      '.cd-stick-base {',
      '  position: relative; width: 122px; height: 122px; border-radius: 50%;',
      '  background: var(--cd-bg);',
      '  border: 1px solid var(--cd-border);',
      '  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);',
      '  box-shadow: var(--cd-shadow);',
      '  pointer-events: auto; touch-action: none;',
      '}',
      '#castleDriveOverlay.cd-picking .cd-stick-base,',
      '#castleDriveOverlay.cd-picking .cd-pedals { pointer-events: none; }',
      '.cd-stick-ring {',
      '  position: absolute; inset: 18px; border-radius: 50%;',
      '  border: 1px dashed var(--cd-border); pointer-events: none;',
      '}',
      '.cd-stick-knob {',
      '  position: absolute; left: 50%; top: 50%;',
      '  width: 48px; height: 48px; margin: -24px 0 0 -24px;',
      '  border-radius: 50%;',
      '  background: var(--cd-bg-strong);',
      '  border: 1.5px solid var(--cd-gold);',
      '  box-shadow: 0 4px 14px rgba(0,0,0,0.22), inset 0 1px 1px rgba(255,255,255,0.2);',
      '  pointer-events: none; will-change: transform;',
      '}',
      '.cd-pedals {',
      '  display: flex; flex-direction: column; gap: 10px;',
      '  pointer-events: auto; touch-action: none;',
      '}',
      '.cd-pedal {',
      '  width: 58px; height: 58px; border-radius: 18px;',
      '  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;',
      '  background: var(--cd-bg); color: var(--cd-ink);',
      '  border: 1px solid var(--cd-border);',
      '  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);',
      '  box-shadow: var(--cd-shadow);',
      '  font-family: inherit; font-size: 9px; font-weight: 500; letter-spacing: 0.08em;',
      '  cursor: pointer; touch-action: none; -webkit-tap-highlight-color: transparent;',
      '  transition: background 0.1s ease, border-color 0.1s ease, transform 0.08s ease;',
      '}',
      '.cd-pedal.pressed {',
      '  background: var(--cd-gold-soft); border-color: var(--cd-gold); color: var(--cd-gold);',
      '  transform: scale(0.95);',
      '}',
      '.cd-pedal-icon { font-size: 13px; line-height: 1; }',
      /* Intro skip hint */
      '.cd-intro-skip {',
      '  position: absolute; inset: 0; pointer-events: auto;',
      '  display: none; align-items: flex-end; justify-content: center;',
      '  padding-bottom: max(28px, env(safe-area-inset-bottom, 28px));',
      '}',
      '#castleDriveOverlay.cd-intro .cd-intro-skip { display: flex; }',
      '.cd-skip-chip {',
      '  padding: 6px 14px; border-radius: 999px;',
      '  background: var(--cd-bg); color: var(--cd-muted);',
      '  border: 1px solid var(--cd-border);',
      '  font-size: 11px; font-weight: 300; letter-spacing: 0.06em;',
      '  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);',
      '}',
      /* Teleport / Drop anywhere mode */
      '.cd-pick-reticle {',
      '  position: absolute; left: 50%; top: 50%;',
      '  width: 34px; height: 34px; margin: -17px 0 0 -17px;',
      '  border-radius: 50%; border: 1.5px solid var(--cd-gold);',
      '  box-shadow: 0 0 18px rgba(217, 179, 98, 0.35);',
      '  display: none; align-items: center; justify-content: center;',
      '  pointer-events: none;',
      '}',
      '.cd-pick-reticle::after {',
      '  content: ""; width: 6px; height: 6px; border-radius: 50%;',
      '  background: var(--cd-gold);',
      '}',
      '#castleDriveOverlay.cd-picking .cd-pick-reticle { display: flex; }',
      '.cd-pick-bar {',
      '  position: absolute; left: 16px; right: 16px;',
      '  bottom: max(22px, env(safe-area-inset-bottom, 22px));',
      '  max-width: 420px; margin: 0 auto;',
      '  padding: 12px; border-radius: 18px;',
      '  background: var(--cd-bg-strong); color: var(--cd-ink);',
      '  border: 1px solid var(--cd-border);',
      '  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);',
      '  box-shadow: var(--cd-shadow);',
      '  display: none; flex-direction: column; gap: 10px;',
      '  pointer-events: auto;',
      '}',
      '#castleDriveOverlay.cd-picking .cd-pick-bar { display: flex; }',
      '.cd-pick-search-row { display: flex; gap: 6px; }',
      '.cd-pick-input {',
      '  flex: 1; min-width: 0; padding: 8px 11px; border-radius: 10px;',
      '  border: 1px solid var(--cd-border); background: transparent; color: var(--cd-ink);',
      '  font-family: inherit; font-size: 13px; font-weight: 300; outline: none;',
      '}',
      '.cd-pick-input:focus { border-color: var(--cd-gold); }',
      '.cd-pick-results { display: flex; flex-direction: column; gap: 4px; max-height: 120px; overflow-y: auto; }',
      '.cd-pick-res-btn {',
      '  text-align: left; padding: 6px 8px; border-radius: 8px;',
      '  border: 0; background: transparent; color: var(--cd-ink);',
      '  font-family: inherit; font-size: 12px; font-weight: 300; cursor: pointer;',
      '}',
      '.cd-pick-res-btn:hover { background: var(--cd-gold-soft); }',
      '.cd-pick-actions { display: flex; gap: 8px; }',
      '.cd-pick-btn {',
      '  flex: 1; padding: 10px 12px; border-radius: 11px;',
      '  border: 1px solid var(--cd-border); background: transparent; color: var(--cd-ink);',
      '  font-family: inherit; font-size: 13px; font-weight: 400; letter-spacing: 0.02em;',
      '  cursor: pointer;',
      '}',
      '.cd-pick-btn.primary {',
      '  background: var(--cd-gold); border-color: var(--cd-gold); color: #16120D; font-weight: 500;',
      '}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function wrapLng(lng) { return ((lng + 180) % 360 + 360) % 360 - 180; }
  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function isNightMode() { return document.body.classList.contains('night'); }

  var HANDLERS = ['dragPan', 'scrollZoom', 'boxZoom', 'dragRotate', 'keyboard', 'doubleClickZoom', 'touchZoomRotate', 'touchPitch'];
  var ROAD_RE = /(road|highway|street|motorway|trunk|primary|secondary|tertiary|residential|service|link|bridge|tunnel|transportation|path|track)/i;

  var st = {
    open: false,
    phase: 'idle', // 'intro' | 'drive' | 'pick'
    raf: 0,
    lastTs: 0,
    fps: 0,
    fpsFrames: 0,
    fpsAccum: 0,
    historyPushed: false,
    closingFromPop: false,
    savedCamera: null,
    savedHandlers: null,
    // Car world state
    lng: -80.43,
    lat: 25.70,
    heading: 0, // radians: 0 = North, PI/2 = East
    speed: 0,   // m/s
    vx: 0,      // m/s East
    vy: 0,      // m/s North
    steerVisual: 0,
    braking: false,
    onRoad: true,
    grade: 0,
    hasTerrain: false,
    envCheckAt: 0,
    safetyCheckAt: 0,
    pausedForSafety: false,
    // Camera
    cameraMode: 'car', // 'car' (chase) | 'north' (top-down)
    camOffset: 0,
    bearingVelocity: 0,
    savedBuildings: null,
    buildingCheckAt: 0,
    camBearing: 0,
    camPitch: 0,
    camZoom: 17.8,
    // Intro
    introT: 0,
    introStartTs: 0,
    introDur: 2.65,
    headlightBlink: 0,
    // Collectibles & effects
    score: 0,
    coins: [],
    coinSpawnAt: 0,
    bursts: [],
    skids: [],
    // Inputs
    keys: {},
    stick: { active: false, id: null, dx: 0, dy: 0 },
    pedal: { gas: false, brake: false },
    extInput: null, // for tests
    // DOM refs
    overlay: null,
    canvas: null,
    ctx: null,
    speedEl: null,
    scoreEl: null,
    roadEl: null,
    camBtn: null,
    teleBtn: null,
    knobEl: null,
    gasEl: null,
    brakeEl: null,
    pickInput: null,
    pickResults: null,
    pickSearchTimer: null
  };

  function getMap() { return window.map; }

  function saveMapState(m) {
    var c = m.getCenter();
    st.savedCamera = {
      center: [c.lng, c.lat],
      zoom: m.getZoom(),
      pitch: m.getPitch(),
      bearing: m.getBearing(),
      padding: m.getPadding ? m.getPadding() : { top: 0, bottom: 0, left: 0, right: 0 }
    };
    st.savedHandlers = {};
    for (var i = 0; i < HANDLERS.length; i++) {
      var h = HANDLERS[i];
      try {
        st.savedHandlers[h] = !!(m[h] && m[h].isEnabled && m[h].isEnabled());
      } catch (e) {
        st.savedHandlers[h] = true;
      }
    }
  }

  var GAME_BUILDINGS = 'castle-drive-buildings';
  function ensureGameBuildings(m, now, force) {
    if (!force && now - st.buildingCheckAt < 700) return;
    st.buildingCheckAt = now;
    try {
      var night = isNightMode();
      var id = '3d-buildings';
      if (!m.getLayer(id)) {
        id = GAME_BUILDINGS;
        if (!m.getLayer(id)) {
          var style = m.getStyle();
          var src = style && style.sources ? Object.keys(style.sources).find(function(k) { return style.sources[k].type === 'vector'; }) : null;
          if (!src) return;
          m.addLayer({ id: id, type: 'fill-extrusion', source: src, 'source-layer': 'building', minzoom: 14,
            paint: { 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], ['get', 'height'], 10] } });
        }
      }
      if (!st.savedBuildings || st.savedBuildings.id !== id) {
        st.savedBuildings = {
          id: id, added: id === GAME_BUILDINGS,
          visibility: m.getLayoutProperty(id, 'visibility'),
          color: m.getPaintProperty(id, 'fill-extrusion-color'),
          opacity: m.getPaintProperty(id, 'fill-extrusion-opacity'),
          night: night, theme: document.documentElement.getAttribute('data-color-theme')
        };
      }
      var theme = document.documentElement.getAttribute('data-color-theme');
      if (st.savedBuildings.night !== night || st.savedBuildings.theme !== theme) {
        var current = m.getPaintProperty(id, 'fill-extrusion-color');
        if (current !== st.savedBuildings.appliedColor) st.savedBuildings.color = current;
        var currentOpacity = m.getPaintProperty(id, 'fill-extrusion-opacity');
        if (currentOpacity !== st.savedBuildings.appliedOpacity) st.savedBuildings.opacity = currentOpacity;
        st.savedBuildings.night = night;
        st.savedBuildings.theme = theme;
      }
      if (m.getLayoutProperty(id, 'visibility') === 'none') m.setLayoutProperty(id, 'visibility', 'visible');
      var color = night ? '#51402D' : '#D8CEBC';
      var opacity = 0.94;
      if (m.getPaintProperty(id, 'fill-extrusion-color') !== color) m.setPaintProperty(id, 'fill-extrusion-color', color);
      if (m.getPaintProperty(id, 'fill-extrusion-opacity') !== opacity) m.setPaintProperty(id, 'fill-extrusion-opacity', opacity);
      st.savedBuildings.appliedColor = color;
      st.savedBuildings.appliedOpacity = opacity;
    } catch (e) {}
  }
  function restoreGameBuildings(m) {
    var b = st.savedBuildings;
    st.savedBuildings = null;
    if (!b) return;
    try {
      if (!m.getLayer(b.id)) return;
      if (b.added) { m.removeLayer(b.id); return; }
      m.setLayoutProperty(b.id, 'visibility', b.visibility === undefined ? null : b.visibility);
      if (m.getPaintProperty(b.id, 'fill-extrusion-color') === b.appliedColor) m.setPaintProperty(b.id, 'fill-extrusion-color', b.color === undefined ? null : b.color);
      if (m.getPaintProperty(b.id, 'fill-extrusion-opacity') === b.appliedOpacity) m.setPaintProperty(b.id, 'fill-extrusion-opacity', b.opacity === undefined ? null : b.opacity);
    } catch (e) {}
  }

  function chooseCamera(mode) {
    st.cameraMode = mode === 'north' || mode === 'top' ? 'north' : 'car';
    var b = st.camBtn;
    if (!b) return;
    b.textContent = st.cameraMode === 'north' ? 'N' : '↑';
    b.classList.toggle('active', st.cameraMode === 'car');
    var label = st.cameraMode === 'car' ? 'Chase view. Switch to top-down' : 'Top-down view. Switch to chase view';
    b.title = label;
    b.setAttribute('aria-label', label);
  }
  function toggleCamera() { chooseCamera(st.cameraMode === 'north' ? 'car' : 'north'); }

  function setMapInteraction(m, allowPanZoom) {
    for (var i = 0; i < HANDLERS.length; i++) {
      var h = HANDLERS[i];
      if (!m[h]) continue;
      var enable = allowPanZoom && (h === 'dragPan' || h === 'scrollZoom' || h === 'touchZoomRotate' || h === 'doubleClickZoom');
      try {
        if (enable) m[h].enable(); else m[h].disable();
      } catch (e) {}
    }
  }

  function restoreMapState(m) {
    restoreGameBuildings(m);
    try { m.stop(); } catch (e) {}
    if (st.savedHandlers) {
      for (var i = 0; i < HANDLERS.length; i++) {
        var h = HANDLERS[i];
        if (!m[h]) continue;
        try {
          if (st.savedHandlers[h]) m[h].enable(); else m[h].disable();
        } catch (e) {}
      }
    }
    if (st.savedCamera) {
      try {
        m.jumpTo({
          center: st.savedCamera.center,
          zoom: st.savedCamera.zoom,
          pitch: st.savedCamera.pitch,
          bearing: st.savedCamera.bearing,
          padding: st.savedCamera.padding
        });
      } catch (e) {}
    }
  }

  function buildDom() {
    var el = document.createElement('div');
    el.id = OVERLAY_ID;
    el.innerHTML = [
      '<canvas id="cdCanvas" aria-hidden="true"></canvas>',
      '<div class="cd-hud-top">',
      '  <div class="cd-pill">',
      '    <div class="cd-speed-wrap"><span class="cd-speed-num" id="cdSpeed">0</span><span class="cd-speed-unit">MPH</span></div>',
      '    <span class="cd-div"></span>',
      '    <div class="cd-score-wrap"><span class="cd-coin-dot"></span><span id="cdScore">0</span></div>',
      '    <span class="cd-road-tag" id="cdRoadTag">OFF-ROAD</span>',
      '  </div>',
      '  <div class="cd-actions">',
      '    <button type="button" class="cd-btn" id="cdTeleBtn" title="Drop anywhere" aria-label="Drop car anywhere">',
      '      <svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5.4 8 12 8 12s8-6.6 8-12a8 8 0 0 0-8-8z"/></svg>',
      '    </button>',
      '    <button type="button" class="cd-btn" id="cdCamBtn" title="Toggle chase / top-down view" aria-label="Camera orientation">N</button>',
      '    <button type="button" class="cd-btn cd-exit" id="cdExitBtn" title="Exit game" aria-label="Exit driving game">&times;</button>',
      '  </div>',
      '</div>',
      '<div class="cd-intro-skip" id="cdIntroSkip"><span class="cd-skip-chip">Tap to skip</span></div>',
      '<div class="cd-pick-reticle" aria-hidden="true"></div>',
      '<div class="cd-pick-bar" id="cdPickBar">',
      '  <div class="cd-pick-search-row">',
      '    <input type="search" class="cd-pick-input" id="cdPickInput" placeholder="Search any city or place on Earth..." autocomplete="off" />',
      '  </div>',
      '  <div class="cd-pick-results" id="cdPickResults"></div>',
      '  <div class="cd-pick-actions">',
      '    <button type="button" class="cd-pick-btn" id="cdPickCancel">Cancel</button>',
      '    <button type="button" class="cd-pick-btn primary" id="cdPickConfirm">Drive here</button>',
      '  </div>',
      '</div>',
      '<div class="cd-controls">',
      '  <div class="cd-stick-base" id="cdStickBase" aria-label="Steering joystick">',
      '    <div class="cd-stick-ring"></div>',
      '    <div class="cd-stick-knob" id="cdStickKnob"></div>',
      '  </div>',
      '  <div class="cd-pedals">',
      '    <button type="button" class="cd-pedal" id="cdGasBtn" aria-label="Gas"><span class="cd-pedal-icon">&#9650;</span><span>GAS</span></button>',
      '    <button type="button" class="cd-pedal" id="cdBrakeBtn" aria-label="Brake or reverse"><span class="cd-pedal-icon">&#9660;</span><span>BRK</span></button>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(el);

    st.overlay = el;
    st.canvas = el.querySelector('#cdCanvas');
    st.ctx = st.canvas.getContext('2d');
    st.speedEl = el.querySelector('#cdSpeed');
    st.scoreEl = el.querySelector('#cdScore');
    st.roadEl = el.querySelector('#cdRoadTag');
    st.camBtn = el.querySelector('#cdCamBtn');
    st.teleBtn = el.querySelector('#cdTeleBtn');
    st.knobEl = el.querySelector('#cdStickKnob');
    st.gasEl = el.querySelector('#cdGasBtn');
    st.brakeEl = el.querySelector('#cdBrakeBtn');
    st.pickInput = el.querySelector('#cdPickInput');
    st.pickResults = el.querySelector('#cdPickResults');

    bindDomEvents();
    resizeCanvas();
  }

  function resizeCanvas() {
    if (!st.canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth;
    var h = window.innerHeight;
    if (st.canvas.width !== Math.round(w * dpr) || st.canvas.height !== Math.round(h * dpr)) {
      st.canvas.width = Math.round(w * dpr);
      st.canvas.height = Math.round(h * dpr);
    }
  }

  function finishIntro() {
    if (st.phase !== 'intro') return;
    st.phase = 'drive';
    st.introT = st.introDur;
    if (st.overlay) {
      st.overlay.classList.remove('cd-intro');
      st.overlay.classList.add('cd-controls-on');
    }
  }

  function enterPickMode() {
    var m = getMap();
    if (!m || !st.open) return;
    st.phase = 'pick';
    st.speed = 0; st.vx = 0; st.vy = 0;
    st.stick.active = false; st.stick.dx = 0; st.stick.dy = 0;
    st.pedal.gas = false; st.pedal.brake = false;
    updateKnobVisual();
    setMapInteraction(m, true);
    if (st.overlay) {
      st.overlay.classList.remove('cd-intro', 'cd-controls-on');
      st.overlay.classList.add('cd-picking');
    }
    if (st.teleBtn) st.teleBtn.classList.add('active');
    st.camOffset = 0; st.camPitch = 0; st.camBearing = 0; st.bearingVelocity = 0;
    try { m.easeTo({ zoom: Math.min(m.getZoom(), 14.5), pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 350 }); } catch (e) {}
  }

  function exitPickMode(confirmDrop) {
    var m = getMap();
    if (!m || !st.open) return;
    if (confirmDrop) {
      var c = m.getCenter();
      st.lng = wrapLng(c.lng);
      st.lat = clamp(c.lat, -82, 82);
      st.speed = 0; st.vx = 0; st.vy = 0;
      st.skids = [];
      st.coins = [];
      st.coinSpawnAt = 0;
      st.headlightBlink = 0.6;
    }
    try { m.stop(); } catch (e) {}
    setMapInteraction(m, false);
    if (st.pickResults) st.pickResults.innerHTML = '';
    if (st.pickInput) st.pickInput.value = '';
    if (st.teleBtn) st.teleBtn.classList.remove('active');
    st.phase = 'drive';
    if (st.overlay) {
      st.overlay.classList.remove('cd-picking', 'cd-intro');
      st.overlay.classList.add('cd-controls-on');
    }
    syncCamera(m);
  }

  function runPickSearch(q) {
    if (!st.pickResults) return;
    q = (q || '').trim();
    if (q.length < 2) { st.pickResults.innerHTML = ''; return; }
    fetch('https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&limit=4')
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (st.phase !== 'pick' || !st.pickResults) return;
        st.pickResults.innerHTML = '';
        var feats = (data && data.features) || [];
        for (var i = 0; i < feats.length; i++) {
          (function(f) {
            var p = f.properties || {};
            var label = [p.name, p.city || p.county, p.state, p.country].filter(Boolean).join(', ');
            if (!label || !f.geometry || !f.geometry.coordinates) return;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cd-pick-res-btn';
            btn.textContent = label;
            btn.addEventListener('click', function() {
              var m = getMap();
              if (m) m.flyTo({ center: f.geometry.coordinates, zoom: 16, pitch: 0, duration: 600 });
              st.pickResults.innerHTML = '';
            });
            st.pickResults.appendChild(btn);
          })(feats[i]);
        }
      })
      .catch(function() {});
  }

  function updateKnobVisual() {
    if (!st.knobEl) return;
    var maxR = 37;
    var x = st.stick.dx * maxR;
    var y = st.stick.dy * maxR;
    st.knobEl.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
  }

  function bindDomEvents() {
    var el = st.overlay;
    el.querySelector('#cdExitBtn').addEventListener('click', function(e) {
      e.stopPropagation();
      close(false);
    });
    st.camBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      toggleCamera(); });
    st.teleBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      if (st.phase === 'pick') exitPickMode(false);
      else enterPickMode();
    });
    el.querySelector('#cdIntroSkip').addEventListener('pointerdown', function(e) {
      e.stopPropagation();
      finishIntro();
    });
    el.querySelector('#cdPickCancel').addEventListener('click', function() { exitPickMode(false); });
    el.querySelector('#cdPickConfirm').addEventListener('click', function() { exitPickMode(true); });
    st.pickInput.addEventListener('input', function() {
      clearTimeout(st.pickSearchTimer);
      var val = st.pickInput.value;
      st.pickSearchTimer = setTimeout(function() { runPickSearch(val); }, 320);
    });

    // Virtual Joystick
    var stickBase = el.querySelector('#cdStickBase');
    function updateStickFromEvent(e) {
      var rect = stickBase.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var maxR = rect.width * 0.36;
      var dx = (e.clientX - cx) / maxR;
      var dy = (e.clientY - cy) / maxR;
      var mag = Math.hypot(dx, dy);
      if (mag > 1) { dx /= mag; dy /= mag; }
      st.stick.dx = dx;
      st.stick.dy = dy;
      updateKnobVisual();
    }
    stickBase.addEventListener('pointerdown', function(e) {
      if (st.phase !== 'drive') return;
      e.preventDefault();
      stickBase.setPointerCapture(e.pointerId);
      st.stick.active = true;
      st.stick.id = e.pointerId;
      updateStickFromEvent(e);
    });
    stickBase.addEventListener('pointermove', function(e) {
      if (!st.stick.active || e.pointerId !== st.stick.id) return;
      e.preventDefault();
      updateStickFromEvent(e);
    });
    function releaseStick(e) {
      if (!st.stick.active || (e && e.pointerId !== st.stick.id)) return;
      st.stick.active = false;
      st.stick.id = null;
      st.stick.dx = 0;
      st.stick.dy = 0;
      updateKnobVisual();
    }
    stickBase.addEventListener('pointerup', releaseStick);
    stickBase.addEventListener('pointercancel', releaseStick);

    // Pedals
    function bindPedal(btn, key) {
      btn.addEventListener('pointerdown', function(e) {
        if (st.phase !== 'drive') return;
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        st.pedal[key] = true;
        btn.classList.add('pressed');
      });
      function up() {
        st.pedal[key] = false;
        btn.classList.remove('pressed');
      }
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
    }
    bindPedal(st.gasEl, 'gas');
    bindPedal(st.brakeEl, 'brake');
  }

  function onKeyDown(e) {
    if (!st.open) return;
    if (st.phase === 'pick' && document.activeElement === st.pickInput) {
      if (e.key === 'Escape') { exitPickMode(false); e.preventDefault(); }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (st.phase === 'pick') exitPickMode(false);
      else close(false);
      return;
    }
    if (st.phase === 'intro') {
      finishIntro();
      return;
    }
    if (e.key === 'c' || e.key === 'C') {
      toggleCamera();
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
    }
    st.keys[e.key.toLowerCase()] = true;
  }

  function onKeyUp(e) {
    st.keys[e.key.toLowerCase()] = false;
  }

  function onPopState() {
    if (!st.open) return;
    st.historyPushed = false;
    close(true);
  }

  function checkRoadAndTerrain(m, now) {
    if (now - st.envCheckAt < 120) return;
    st.envCheckAt = now;
    try {
      var w = window.innerWidth, h = window.innerHeight;
      var carPt = m.project([st.lng, st.lat]);
      var cx = carPt.x, cy = carPt.y;
      var feats = m.queryRenderedFeatures([[cx - 8, cy - 8], [cx + 8, cy + 8]]);
      if (feats && feats.length > 0) {
        var foundRoad = false;
        for (var i = 0; i < feats.length; i++) {
          var f = feats[i];
          var sl = f.sourceLayer || '';
          var lid = (f.layer && f.layer.id) || '';
          if (sl === 'transportation' || ROAD_RE.test(lid)) {
            foundRoad = true;
            break;
          }
        }
        st.onRoad = foundRoad;
      } else {
        st.onRoad = true;
      }
      if (st.roadEl) st.roadEl.classList.toggle('off', !st.onRoad);
    } catch (e) {
      st.onRoad = true;
    }

    // Optional terrain elevation hook (degrades gracefully when terrain is absent)
    try {
      var hasT = !!(typeof m.getTerrain === 'function' && m.getTerrain() && typeof m.queryTerrainElevation === 'function');
      st.hasTerrain = hasT;
      if (hasT) {
        var eNow = m.queryTerrainElevation([st.lng, st.lat]);
        var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
        var dAhead = 12;
        var aLng = wrapLng(st.lng + (Math.sin(st.heading) * dAhead) / (111320 * cosLat));
        var aLat = clamp(st.lat + (Math.cos(st.heading) * dAhead) / 111320, -82, 82);
        var eAhead = m.queryTerrainElevation([aLng, aLat]);
        if (typeof eNow === 'number' && typeof eAhead === 'number' && isFinite(eNow) && isFinite(eAhead)) {
          st.grade = clamp((eAhead - eNow) / dAhead, -0.35, 0.35);
        } else {
          st.grade = 0;
        }
      } else {
        st.grade = 0;
      }
    } catch (e) {
      st.hasTerrain = false;
      st.grade = 0;
    }
  }

  function spawnCoins(m, now) {
    if (now - st.coinSpawnAt < 1800 && st.coins.length >= 4) return;
    st.coinSpawnAt = now;
    // Prune far coins (> 450m)
    var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
    st.coins = st.coins.filter(function(c) {
      var dx = (c.lng - st.lng) * 111320 * cosLat;
      var dy = (c.lat - st.lat) * 111320;
      return (dx * dx + dy * dy) < 450 * 450;
    });
    if (st.coins.length >= 7) return;

    // Try sampling real road points from rendered features in viewport
    var candidates = [];
    try {
      var w = window.innerWidth, h = window.innerHeight;
      var feats = m.queryRenderedFeatures([[24, 24], [w - 24, h - 24]]);
      for (var i = 0; i < feats.length && candidates.length < 24; i++) {
        var f = feats[i];
        var sl = f.sourceLayer || '';
        var lid = (f.layer && f.layer.id) || '';
        if (sl !== 'transportation' && !ROAD_RE.test(lid)) continue;
        if (!f.geometry) continue;
        var pt = null;
        if (f.geometry.type === 'LineString' && f.geometry.coordinates.length > 0) {
          pt = f.geometry.coordinates[Math.floor(f.geometry.coordinates.length / 2)];
        } else if (f.geometry.type === 'MultiLineString' && f.geometry.coordinates.length > 0) {
          var line = f.geometry.coordinates[0];
          if (line && line.length > 0) pt = line[Math.floor(line.length / 2)];
        }
        if (pt && pt.length >= 2) candidates.push(pt);
      }
    } catch (e) {}

    var tries = 0;
    while (st.coins.length < 7 && tries < 18) {
      tries++;
      var lng, lat;
      if (candidates.length > 0) {
        var pick = candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0];
        lng = pick[0]; lat = pick[1];
      } else {
        var ang = Math.random() * Math.PI * 2;
        var dist = 55 + Math.random() * 140;
        lng = wrapLng(st.lng + (Math.sin(ang) * dist) / (111320 * cosLat));
        lat = clamp(st.lat + (Math.cos(ang) * dist) / 111320, -82, 82);
      }
      var dx = (lng - st.lng) * 111320 * cosLat;
      var dy = (lat - st.lat) * 111320;
      var d2 = dx * dx + dy * dy;
      if (d2 < 35 * 35 || d2 > 260 * 260) continue;
      var tooClose = false;
      for (var j = 0; j < st.coins.length; j++) {
        var cdx = (st.coins[j].lng - lng) * 111320 * cosLat;
        var cdy = (st.coins[j].lat - lat) * 111320;
        if (cdx * cdx + cdy * cdy < 36 * 36) { tooClose = true; break; }
      }
      if (!tooClose) st.coins.push({ lng: lng, lat: lat, phase: Math.random() * Math.PI * 2 });
    }
  }

  function stepPhysics(dt, m, now) {
    var gas = 0, brake = 0, steer = 0, handbrake = false;
    var k = st.keys;
    if (k.arrowup || k.w) gas = 1;
    if (k.arrowdown || k.s) brake = 1;
    if (k.arrowleft || k.a) steer -= 1;
    if (k.arrowright || k.d) steer += 1;
    if (k[' ']) handbrake = true;

    if (st.pedal.gas) gas = 1;
    if (st.pedal.brake) brake = 1;

    if (st.extInput) {
      if (typeof st.extInput.gas === 'number') gas = Math.max(gas, st.extInput.gas);
      if (typeof st.extInput.brake === 'number') brake = Math.max(brake, st.extInput.brake);
      if (typeof st.extInput.steer === 'number') steer = clamp(steer + st.extInput.steer, -1, 1);
    }

    if (st.stick.active) {
      var sdx = st.stick.dx, sdy = st.stick.dy;
      var smag = Math.hypot(sdx, sdy);
      if (smag > 0.12) {
        if (st.cameraMode === 'north') {
          // 360-degree intuitive bird's-eye stick: car turns smoothly toward stick vector!
          var targetHeading = Math.atan2(sdx, -sdy);
          var diff = normAngle(targetHeading - st.heading);
          steer = clamp(diff * 2.1, -1, 1);
          if (!st.pedal.brake) {
            gas = Math.max(gas, clamp((smag - 0.1) / 0.85, 0, 1));
          }
        } else {
          // Car-up mode: X steers, Y up = gas, Y down = brake/reverse
          steer = clamp(sdx * 1.25, -1, 1);
          if (sdy < -0.15) gas = Math.max(gas, clamp((-sdy - 0.15) / 0.8, 0, 1));
          else if (sdy > 0.25) brake = Math.max(brake, clamp((sdy - 0.25) / 0.7, 0, 1));
        }
      }
    }

    st.braking = brake > 0.1 || handbrake;
    st.steerVisual += (steer - st.steerVisual) * Math.min(1, dt * 12);

    var maxFwd = st.onRoad ? 26.5 : 10.5; // ~59 mph on road, ~23 mph off-road
    var maxRev = -7.5;
    var accel = st.onRoad ? 19.0 : 11.0;
    var brakeDecel = 27.0;
    var drag = st.onRoad ? 0.55 : 2.2;

    if (gas > 0) {
      st.speed += gas * accel * dt;
    }
    if (brake > 0) {
      if (st.speed > 0.8) st.speed = Math.max(0, st.speed - brake * brakeDecel * dt);
      else st.speed -= brake * 10.0 * dt;
    }
    if (handbrake) {
      st.speed *= Math.exp(-dt * 3.8);
    }

    // Terrain grade gravity (0 when terrain is absent)
    if (st.hasTerrain && Math.abs(st.grade) > 0.005) {
      st.speed -= st.grade * 14.0 * dt;
    }

    // Rolling drag
    st.speed *= Math.exp(-dt * drag);
    if (Math.abs(st.speed) < 0.06 && gas === 0 && brake === 0) st.speed = 0;
    st.speed = clamp(st.speed, maxRev, maxFwd);

    // Steering rate scales cleanly with speed
    var speedFactor = clamp(Math.abs(st.speed) / 5.5, 0, 1);
    var dirSign = st.speed >= -0.05 ? 1 : -1;
    var turnRate = (handbrake ? 3.4 : 2.65) * speedFactor * dirSign;
    st.heading = normAngle(st.heading + steer * turnRate * dt);

    // Arcade drift velocity blend
    var targetVx = Math.sin(st.heading) * st.speed;
    var targetVy = Math.cos(st.heading) * st.speed;
    var grip = handbrake ? 2.4 : (st.onRoad ? 6.8 : 4.2);
    var blend = 1 - Math.exp(-grip * dt);
    st.vx += (targetVx - st.vx) * blend;
    st.vy += (targetVy - st.vy) * blend;

    // Lateral slip for subtle tire marks
    var slip = Math.abs(st.vx * Math.cos(st.heading) - st.vy * Math.sin(st.heading));
    if (slip > 3.2 && Math.abs(st.speed) > 7 && st.onRoad) {
      st.skids.push({ lng: st.lng, lat: st.lat, heading: st.heading, alpha: 0.42 });
      if (st.skids.length > 65) st.skids.shift();
    }
    for (var s = st.skids.length - 1; s >= 0; s--) {
      st.skids[s].alpha -= dt * 0.14;
      if (st.skids[s].alpha <= 0) st.skids.splice(s, 1);
    }

    // Move car in world coordinates (no boundaries — free roam anywhere on Earth!)
    var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
    st.lng = wrapLng(st.lng + (st.vx * dt) / (111320 * cosLat));
    st.lat = clamp(st.lat + (st.vy * dt) / 111320, -82, 82);

    // Collect coins
    for (var i = st.coins.length - 1; i >= 0; i--) {
      var c = st.coins[i];
      var dx = (c.lng - st.lng) * 111320 * cosLat;
      var dy = (c.lat - st.lat) * 111320;
      if (dx * dx + dy * dy < 16 * 16) {
        st.score++;
        if (st.scoreEl) st.scoreEl.textContent = String(st.score);
        st.bursts.push({ lng: c.lng, lat: c.lat, t: 0 });
        st.coins.splice(i, 1);
      }
    }
    for (var b = st.bursts.length - 1; b >= 0; b--) {
      st.bursts[b].t += dt;
      if (st.bursts[b].t >= 0.55) st.bursts.splice(b, 1);
    }

    if (st.headlightBlink > 0) st.headlightBlink = Math.max(0, st.headlightBlink - dt);

    updateCamera(st.cameraDt || dt, m, now);

    if (st.speedEl) st.speedEl.textContent = String(Math.round(Math.abs(st.speed) * 2.23694));

    syncCamera(m);
    checkRoadAndTerrain(m, now);
    spawnCoins(m, now);
  }

  function cameraTargets() {
    var chase = st.cameraMode === 'car';
    var speedPart = clamp(Math.abs(st.speed) / 30, 0, 1);
    return {
      bearing: chase ? st.heading * 180 / Math.PI : 0,
      pitch: chase ? 57 + (st.hasTerrain ? clamp(Math.abs(st.grade) * 12, 0, 3) : 0) :
        (st.hasTerrain ? clamp(12 + Math.abs(st.grade) * 38, 10, 26) : 0),
      zoom: chase ? 17.5 - speedPart * 0.35 : 17.85 - speedPart * 0.55,
      offset: chase ? 1 : 0
    };
  }
  function updateCamera(dt, m, now) {
    var target = cameraTargets();
    // Critically damped follow: shortest turn, continuous angular velocity.
    var diff = ((target.bearing - st.camBearing + 540) % 360) - 180;
    var omega = 5.0;
    var c = st.bearingVelocity - omega * diff;
    var decay = Math.exp(-omega * dt);
    var nextDiff = (diff + c * dt) * decay;
    st.bearingVelocity = (st.bearingVelocity - omega * c * dt) * decay;
    st.camBearing += diff - nextDiff;
    st.camBearing = ((st.camBearing + 540) % 360) - 180;
    if (Math.abs(nextDiff) < 0.005 && Math.abs(st.bearingVelocity) < 0.005) {
      st.camBearing = target.bearing;
      st.bearingVelocity = 0;
    }
    var ease = 1 - Math.exp(-dt * 5.5);
    st.camPitch += (target.pitch - st.camPitch) * ease;
    st.camZoom += (target.zoom - st.camZoom) * (1 - Math.exp(-dt * 3.5));
    st.camOffset += (target.offset - st.camOffset) * ease;
    if (Math.abs(target.pitch - st.camPitch) < 0.01) st.camPitch = target.pitch;
    if (Math.abs(target.offset - st.camOffset) < 0.001) st.camOffset = target.offset;
    syncCamera(m);
  }

  function syncCamera(m) {
    try {
      var height = m.getContainer ? m.getContainer().clientHeight : window.innerHeight;
      m.jumpTo({
        center: [st.lng, st.lat],
        zoom: st.camZoom,
        pitch: st.camPitch,
        bearing: st.camBearing,
        padding: { top: height * 0.40 * st.camOffset, bottom: 0, left: 0, right: 0 }
      });
    } catch (e) {}
  }

  /* ---- Rendering ---- */
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStickFigure(ctx, x, y, stepPhase, scale, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    var swing = Math.sin(stepPhase) * 4.5;

    // Ground drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 5, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (soft-shaded grey 3D capsules)
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#6E737A';
    ctx.beginPath();
    ctx.moveTo(-2.5, 2); ctx.lineTo(-3 - swing * 0.6, 5 + swing * 0.7);
    ctx.moveTo(2.5, 2); ctx.lineTo(3 + swing * 0.6, 5 - swing * 0.7);
    ctx.stroke();

    // Arms swinging softly
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#8F959E';
    ctx.beginPath();
    ctx.moveTo(-5.5, -1); ctx.lineTo(-7.2 + swing * 0.5, 1 - swing * 0.6);
    ctx.moveTo(5.5, -1); ctx.lineTo(7.2 - swing * 0.5, 1 + swing * 0.6);
    ctx.stroke();

    // Shoulders / torso (3D shaded pill)
    var torsoGrad = ctx.createLinearGradient(-7, -4, 7, 4);
    torsoGrad.addColorStop(0, '#C4C8CE');
    torsoGrad.addColorStop(0.55, '#8B9098');
    torsoGrad.addColorStop(1, '#585D64');
    ctx.fillStyle = torsoGrad;
    roundRectPath(ctx, -6.5, -3.5, 13, 6.8, 3.4);
    ctx.fill();

    // 3D sphere head with soft specular highlight
    var headGrad = ctx.createRadialGradient(-2, -3.2, 0.8, 0, -1, 5.6);
    headGrad.addColorStop(0, '#EAECEF');
    headGrad.addColorStop(0.45, '#AEB3BA');
    headGrad.addColorStop(1, '#5E636B');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(0, -1, 5.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCar(ctx, cx, cy, angleRad, doorOpenAmt, blinkPower) {
    var night = isNightMode();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);

    var w = 22, h = 44;

    // Headlight cones (at night or during intro blink)
    var beamStrength = night ? 1.0 : (blinkPower > 0 ? blinkPower * 0.75 : 0.16);
    if (blinkPower > 0 && night) beamStrength = 0.25 + blinkPower * 1.15;
    if (beamStrength > 0.05) {
      ctx.save();
      for (var side = -1; side <= 1; side += 2) {
        var hx = side * 6.8, hy = -h / 2 + 1;
        var len = night ? 135 : 68;
        var spread = night ? 34 : 20;
        var g = ctx.createLinearGradient(hx, hy, hx, hy - len);
        g.addColorStop(0, 'rgba(255, 240, 200, ' + (0.48 * beamStrength).toFixed(3) + ')');
        g.addColorStop(0.35, 'rgba(255, 232, 175, ' + (0.18 * beamStrength).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255, 232, 175, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(hx - 2.5, hy);
        ctx.lineTo(hx - spread, hy - len);
        ctx.lineTo(hx + spread, hy - len);
        ctx.lineTo(hx + 2.5, hy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Soft ground shadow
    ctx.save();
    ctx.fillStyle = night ? 'rgba(0, 0, 0, 0.55)' : 'rgba(20, 16, 12, 0.26)';
    roundRectPath(ctx, -w / 2 + 2.5, -h / 2 + 3.5, w, h, 7);
    ctx.fill();
    ctx.restore();

    // Subtle wheel edges (front wheels turn visually with steer)
    ctx.fillStyle = '#181614';
    var fAngle = st.steerVisual * 0.32;
    for (var ws = -1; ws <= 1; ws += 2) {
      ctx.save();
      ctx.translate(ws * (w / 2 - 0.5), -h * 0.27);
      ctx.rotate(fAngle);
      roundRectPath(ctx, -1.8, -4, 3.6, 8, 1.4);
      ctx.fill();
      ctx.restore();
      roundRectPath(ctx, ws * (w / 2 - 0.5) - 1.6, h * 0.22 - 4, 3.2, 8, 1.4);
      ctx.fill();
    }

    // Driver-side open door (left side of car = -w/2)
    if (doorOpenAmt > 0.01) {
      ctx.save();
      ctx.translate(-w / 2 + 1, -7);
      ctx.rotate(doorOpenAmt * 0.96); // swings outward
      ctx.fillStyle = night ? '#C9A86A' : '#35312C';
      roundRectPath(ctx, -2.4, 0, 3.2, 15, 1.4);
      ctx.fill();
      ctx.strokeStyle = night ? '#F2DFB2' : '#B88A3B';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    }

    // Main car body (sleek metallic coupe)
    var bodyGrad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    if (night) {
      bodyGrad.addColorStop(0, '#E8CE93');
      bodyGrad.addColorStop(0.5, '#C8A45D');
      bodyGrad.addColorStop(1, '#8C6C34');
    } else {
      bodyGrad.addColorStop(0, '#3C3731');
      bodyGrad.addColorStop(0.5, '#25211D');
      bodyGrad.addColorStop(1, '#14110E');
    }
    ctx.fillStyle = bodyGrad;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 7);
    ctx.fill();

    // Subtle body trim border
    ctx.strokeStyle = night ? 'rgba(255, 244, 214, 0.55)' : 'rgba(184, 138, 59, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Hood crease lines
    ctx.strokeStyle = night ? 'rgba(255, 248, 228, 0.25)' : 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-5.5, -h / 2 + 4); ctx.lineTo(-4.5, -7);
    ctx.moveTo(5.5, -h / 2 + 4); ctx.lineTo(4.5, -7);
    ctx.stroke();

    // Panoramic dark glass cabin (windshield + roof + rear glass)
    ctx.fillStyle = night ? '#15120F' : '#101317';
    roundRectPath(ctx, -w / 2 + 3.2, -9.5, w - 6.4, 22.5, 4.5);
    ctx.fill();

    // Subtle roof panel inset
    ctx.fillStyle = night ? 'rgba(200, 164, 93, 0.28)' : 'rgba(60, 55, 49, 0.55)';
    roundRectPath(ctx, -w / 2 + 4.8, -2.5, w - 9.6, 10.5, 2.5);
    ctx.fill();

    // Windshield specular glint
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5.2, -7.8); ctx.lineTo(5.2, -7.8);
    ctx.stroke();

    // Side mirrors
    ctx.fillStyle = night ? '#D9B873' : '#2C2824';
    roundRectPath(ctx, -w / 2 - 2.4, -7.5, 2.6, 4.2, 1.1); ctx.fill();
    roundRectPath(ctx, w / 2 - 0.2, -7.5, 2.6, 4.2, 1.1); ctx.fill();

    // Headlight lenses
    ctx.fillStyle = blinkPower > 0.2 ? '#FFF9E0' : (night ? '#FFF2C6' : '#E9DFC5');
    roundRectPath(ctx, -w / 2 + 2.4, -h / 2 + 0.6, 5.2, 2.4, 1.1); ctx.fill();
    roundRectPath(ctx, w / 2 - 7.6, -h / 2 + 0.6, 5.2, 2.4, 1.1); ctx.fill();

    // Tail / brake lights
    var tailColor = st.braking ? '#FF3B30' : (night ? '#B8322A' : '#7A2520');
    ctx.fillStyle = tailColor;
    roundRectPath(ctx, -w / 2 + 2.6, h / 2 - 2.4, 5.4, 2.0, 0.9); ctx.fill();
    roundRectPath(ctx, w / 2 - 8.0, h / 2 - 2.4, 5.4, 2.0, 0.9); ctx.fill();
    if (st.braking) {
      ctx.fillStyle = 'rgba(255, 59, 48, 0.35)';
      ctx.beginPath();
      ctx.arc(-6, h / 2, 6, 0, Math.PI * 2);
      ctx.arc(6, h / 2, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function render(m, now) {
    var ctx = st.ctx;
    if (!ctx || !st.canvas) return;
    resizeCanvas();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (st.phase === 'pick') {
      ctx.restore();
      return;
    }

    var projectedCar = m.project([st.lng, st.lat]);
    var cx = projectedCar.x, cy = projectedCar.y;
    var camRad = st.camBearing * Math.PI / 180;
    var carScreenAngle = st.heading - camRad;
    var night = isNightMode();

    // Tire drift marks
    if (st.skids.length > 0) {
      for (var s = 0; s < st.skids.length; s++) {
        var sk = st.skids[s];
        var pt = m.project([sk.lng, sk.lat]);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(sk.heading - camRad);
        ctx.fillStyle = night ? ('rgba(0,0,0,' + (sk.alpha * 0.8).toFixed(2) + ')') : ('rgba(30,26,22,' + (sk.alpha * 0.55).toFixed(2) + ')');
        ctx.fillRect(-8, -3, 2.4, 6);
        ctx.fillRect(5.6, -3, 2.4, 6);
        ctx.restore();
      }
    }

    // Collectible gold castle coins
    var pulse = Math.sin(now * 0.004);
    for (var i = 0; i < st.coins.length; i++) {
      var c = st.coins[i];
      var cp = m.project([c.lng, c.lat]);
      if (cp.x < -30 || cp.x > w + 30 || cp.y < -30 || cp.y > h + 30) continue;
      var r = 8.5 + Math.sin(now * 0.005 + c.phase) * 1.1;
      ctx.save();
      ctx.translate(cp.x, cp.y);
      var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
      glow.addColorStop(0, night ? 'rgba(232, 198, 118, 0.55)' : 'rgba(184, 138, 59, 0.42)');
      glow.addColorStop(1, 'rgba(217, 179, 98, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = night ? '#E8C676' : '#C5963E';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF5D6';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Tiny castle battlement glyph inside coin
      ctx.fillStyle = night ? '#1E1811' : '#FFF8E8';
      ctx.fillRect(-3.6, -1.2, 7.2, 4.4);
      ctx.fillRect(-3.6, -3.4, 1.8, 2.4);
      ctx.fillRect(-0.9, -3.4, 1.8, 2.4);
      ctx.fillRect(1.8, -3.4, 1.8, 2.4);
      ctx.restore();
    }

    // Coin pickup bursts
    for (var b = 0; b < st.bursts.length; b++) {
      var bu = st.bursts[b];
      var bp = m.project([bu.lng, bu.lat]);
      var prog = bu.t / 0.55;
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 198, 118, ' + (1 - prog).toFixed(2) + ')';
      ctx.lineWidth = 2.2 * (1 - prog);
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 10 + prog * 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Intro choreography vs normal car
    var doorOpen = 0;
    var blinkPower = 0;
    if (st.phase === 'intro') {
      var t = st.introT;
      // 0.00-1.10 walk up, 1.10-1.45 door open, 1.45-1.90 get in, 1.90-2.20 door close, 2.20-2.65 headlights blink
      if (t >= 1.10 && t < 1.45) {
        doorOpen = (t - 1.10) / 0.35;
      } else if (t >= 1.45 && t < 1.90) {
        doorOpen = 1;
      } else if (t >= 1.90 && t < 2.20) {
        doorOpen = 1 - (t - 1.90) / 0.30;
      }
      if (t >= 2.20 && t <= 2.65) {
        var bt = (t - 2.20) / 0.45; // two crisp blinks
        blinkPower = (bt < 0.28 || (bt > 0.48 && bt < 0.82)) ? 1 : 0;
      }
      drawCar(ctx, cx, cy, carScreenAngle, clamp(doorOpen, 0, 1), blinkPower);

      // Draw grey 3D-looking stick figure walking to driver door (-x side of car)
      if (t < 1.92) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(carScreenAngle);
        if (t < 1.10) {
          var wp = t / 1.10;
          var eased = wp < 0.5 ? 2 * wp * wp : 1 - Math.pow(-2 * wp + 2, 2) / 2;
          var fx = -58 + eased * 37; // walks from -58 to -21
          drawStickFigure(ctx, fx, 0, t * 10.5, 1.18, 1.0);
        } else if (t < 1.45) {
          drawStickFigure(ctx, -21, 0, 0, 1.18, 1.0);
        } else {
          var gp = (t - 1.45) / 0.45;
          var gx = -21 + gp * 17;
          drawStickFigure(ctx, gx, -1, gp * 4, 1.18 * (1 - gp * 0.35), 1 - gp);
        }
        ctx.restore();
      }
    } else {
      if (st.headlightBlink > 0) {
        var hb = st.headlightBlink / 0.6;
        blinkPower = (hb > 0.65 || (hb > 0.2 && hb < 0.45)) ? 1 : 0;
      }
      drawCar(ctx, cx, cy, carScreenAngle, 0, blinkPower);
    }

    // Suppress unused warning
    void pulse;
    ctx.restore();
  }

  function loop(now) {
    st.raf = 0;
    if (!st.open) return;
    var m = getMap();
    if (!m) { close(false); return; }

    var rawDt = st.lastTs ? Math.max(0.001, (now - st.lastTs) / 1000) : 0.016;
    var dt = Math.min(rawDt, 0.1);
    st.cameraDt = Math.min(rawDt, 0.25);
    ensureGameBuildings(m, now, false);
    st.lastTs = now;

    // FPS tracking
    st.fpsFrames++;
    st.fpsAccum += dt;
    if (st.fpsAccum >= 0.5) {
      st.fps = Math.round(st.fpsFrames / st.fpsAccum);
      st.fpsFrames = 0;
      st.fpsAccum = 0;
    }

    if (st.phase === 'intro') {
      if (!st.introStartTs) st.introStartTs = now;
      st.introT = (now - st.introStartTs) / 1000;
      // Keep boarding overhead and readable, then ease down behind the car.
      var ip = clamp((st.introT - 2.20) / 0.45, 0, 1);
      ip = ip * ip * (3 - 2 * ip);
      var it = cameraTargets();
      st.camZoom = 18.45 + (it.zoom - 18.45) * ip;
      st.camPitch = it.pitch * ip * 0.65;
      st.camOffset = it.offset * ip * 0.65;
      var introDiff = ((it.bearing - st.camBearing + 540) % 360) - 180;
      if (ip > 0) st.camBearing += introDiff * (1 - Math.exp(-dt * 8));
      syncCamera(m);
      if (st.introT >= st.introDur) {
        finishIntro();
      }
    } else if (st.phase === 'drive') {
      if (!st.pausedForSafety && now - st.safetyCheckAt >= 400) {
        st.safetyCheckAt = now;
        if (window.CastleDriveBoot && !window.CastleDriveBoot.isPassengerConfirmed() && window.CastleDriveBoot.isMoving()) {
          st.pausedForSafety = true;
          st.speed = 0; st.vx = 0; st.vy = 0;
          window.CastleDriveBoot.showSafetyPrompt(
            function() { st.pausedForSafety = false; },
            function() { st.pausedForSafety = false; close(false); }
          );
        }
      }
      if (!st.pausedForSafety) stepPhysics(dt, m, now);
    }

    render(m, now);
    if (st.open) st.raf = requestAnimationFrame(loop);
  }

  function open(opts) {
    opts = opts || {};
    var m = getMap();
    if (!m) return false;
    if (st.open) return true;

    injectStyles();
    try { if (typeof window.closeRoutePanel === 'function') window.closeRoutePanel(); } catch (e) {}
    try { if (typeof window.dismissSplash === 'function') window.dismissSplash(true); } catch (e) {}

    try { m.stop(); } catch (e) {} 
    saveMapState(m);

    // Starting location: opts > userCoords > map center
    var startLng, startLat;
    if (typeof opts.lon === 'number' && typeof opts.lat === 'number') {
      startLng = opts.lon; startLat = opts.lat;
    } else if (window.userCoords && typeof window.userCoords.lon === 'number' && typeof window.userCoords.lat === 'number') {
      startLng = window.userCoords.lon; startLat = window.userCoords.lat;
    } else {
      var c = m.getCenter();
      startLng = c.lng; startLat = c.lat;
    }

    st.open = true;
    st.lng = wrapLng(startLng);
    st.lat = clamp(startLat, -82, 82);
    st.heading = typeof opts.heading === 'number' ? opts.heading : 0;
    st.speed = 0; st.vx = 0; st.vy = 0; st.steerVisual = 0; st.braking = false;
    st.onRoad = true; st.grade = 0; st.hasTerrain = false; st.envCheckAt = 0;
    st.safetyCheckAt = 0; st.pausedForSafety = false;
    st.cameraMode = opts.cameraMode === 'north' ? 'north' : 'car';
    st.camBearing = st.cameraMode === 'car' ? (st.heading * 180 / Math.PI) : 0;
    st.camPitch = 0;
    st.camZoom = opts.skipIntro ? (st.cameraMode === 'car' ? 17.5 : 17.85) : 18.45;
    st.camOffset = opts.skipIntro && st.cameraMode === 'car' ? 1 : 0;
    st.camPitch = st.camOffset ? 57 : 0;
    st.bearingVelocity = 0;
    st.introT = 0;
    st.introStartTs = 0;
    st.headlightBlink = 0;
    st.score = 0;
    st.coins = [];
    st.coinSpawnAt = 0;
    st.bursts = [];
    st.skids = [];
    st.keys = {};
    st.stick = { active: false, id: null, dx: 0, dy: 0 };
    st.pedal = { gas: false, brake: false };
    st.extInput = null;
    st.lastTs = 0;
    st.fps = 0; st.fpsFrames = 0; st.fpsAccum = 0;

    document.body.classList.add('castle-drive-active');
    st.savedBuildings = null;
    ensureGameBuildings(m, performance.now(), true);
    buildDom();
    chooseCamera(st.cameraMode);
    

    setMapInteraction(m, false);
    syncCamera(m);

    if (opts.skipIntro) {
      st.phase = 'drive';
      st.overlay.classList.add('cd-controls-on');
    } else {
      st.phase = 'intro';
      st.overlay.classList.add('cd-intro');
    }

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('popstate', onPopState);

    try {
      history.pushState({ castleDriveGame: true }, '');
      st.historyPushed = true;
    } catch (e) {
      st.historyPushed = false;
    }

    st.raf = requestAnimationFrame(loop);
    return true;
  }

  function close(fromPopstate) {
    if (!st.open) return;
    st.open = false;
    st.phase = 'idle';
    if (st.raf) {
      cancelAnimationFrame(st.raf);
      st.raf = 0;
    }
    clearTimeout(st.pickSearchTimer);

    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', resizeCanvas);
    window.removeEventListener('popstate', onPopState);

    if (st.overlay && st.overlay.parentNode) {
      st.overlay.parentNode.removeChild(st.overlay);
    }
    st.overlay = null; st.canvas = null; st.ctx = null;
    st.keys = {}; st.extInput = null;
    document.body.classList.remove('castle-drive-active');

    var m = getMap();
    if (m) restoreMapState(m);

    if (!fromPopstate && st.historyPushed) {
      st.historyPushed = false;
      try { history.back(); } catch (e) {}
    }
  }

  window.CastleDrive = {
    open: open,
    close: function() { close(false); },
    isOpen: function() { return st.open; },
    skipIntro: finishIntro,
    enterPickMode: enterPickMode,
    confirmPick: function() { exitPickMode(true); },
    cancelPick: function() { exitPickMode(false); },
    setInput: function(inp) { st.extInput = inp || null; },
    setCameraMode: function(mode) {
      chooseCamera(mode);
      
    },
    state: function() {
      return {
        open: st.open,
        phase: st.phase,
        lng: st.lng,
        lat: st.lat,
        heading: st.heading,
        speedMph: Math.round(Math.abs(st.speed) * 2.23694),
        onRoad: st.onRoad,
        grade: st.grade,
        hasTerrain: st.hasTerrain,
        score: st.score,
        coinsCount: st.coins.length,
        cameraMode: st.cameraMode,
        pausedForSafety: st.pausedForSafety,
        rafActive: st.raf !== 0,
        fps: st.fps,
        introT: st.introT
      };
    }
  };
})();
