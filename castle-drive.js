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
      '  font-variant-numeric: tabular-nums; min-width: 40px; text-align: right;',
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
    s.textContent += "\n#castleDriveOverlay .cd-garage-toggle { opacity:.72; font-size:16px; letter-spacing:1px; }\n#castleDriveOverlay .cd-garage-backdrop { position:absolute; inset:0; pointer-events:auto; background:rgba(12,10,8,.28); display:none; align-items:flex-end; justify-content:center; padding:14px; padding-bottom:max(14px,env(safe-area-inset-bottom,14px)); }\n#castleDriveOverlay.cd-garage-open .cd-garage-backdrop { display:flex; }\n#castleDriveOverlay .cd-garage { width:100%; max-width:420px; max-height:calc(100% - 60px); overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; padding:18px; border-radius:22px; background:var(--cd-bg-strong); color:var(--cd-ink); border:1px solid var(--cd-border); box-shadow:var(--cd-shadow); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); font-weight:300; }\n#castleDriveOverlay .cd-garage-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }\n#castleDriveOverlay .cd-garage-title { font-size:19px; font-weight:300; }\n#castleDriveOverlay .cd-garage-done { border:0; background:transparent; color:var(--cd-ink); font:300 13px Inter,sans-serif; cursor:pointer; padding:8px 2px; }\n#castleDriveOverlay .cd-garage-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }\n#castleDriveOverlay .cd-car-option { min-width:0; display:flex; flex-direction:column; align-items:center; gap:3px; padding:9px 4px 10px; border-radius:13px; border:1px solid var(--cd-border); background:transparent; color:var(--cd-ink); cursor:pointer; font:300 11px/1.25 Inter,sans-serif; }\n#castleDriveOverlay .cd-car-option[aria-checked=true] { border-color:var(--cd-gold); background:var(--cd-gold-soft); }\n#castleDriveOverlay .cd-car-option canvas { width:100%; height:66px; display:block; }\n#castleDriveOverlay .cd-garage-note { min-height:16px; margin:10px 0 14px; color:var(--cd-muted); font-size:11px; text-align:center; }\n#castleDriveOverlay .cd-paints { display:flex; justify-content:space-between; gap:4px; }\n#castleDriveOverlay .cd-paint { flex:0 1 36px; min-width:0; aspect-ratio:1; padding:3px; border-radius:50%; border:1px solid transparent; background:transparent; cursor:pointer; }\n#castleDriveOverlay .cd-paint span { display:block; width:100%; height:100%; border-radius:50%; border:1px solid var(--cd-border); }\n#castleDriveOverlay .cd-paint[aria-checked=true] { border-color:var(--cd-gold); box-shadow:0 0 0 1px var(--cd-gold); }\n#castleDriveOverlay .cd-paint-label { margin-bottom:10px; font-size:12px; color:var(--cd-muted); }\n#castleDriveOverlay .cd-sound { margin-top:16px; border-top:1px solid var(--cd-border); padding-top:10px; }\n#castleDriveOverlay .cd-sound-label { font-size:12px; color:var(--cd-muted); margin-bottom:2px; }\n#castleDriveOverlay .cd-sound-row { width:100%; display:flex; justify-content:space-between; align-items:center; padding:9px 2px; border:0; background:transparent; color:var(--cd-ink); font:300 14px Inter,sans-serif; cursor:pointer; }\n#castleDriveOverlay .cd-switch { width:34px; height:20px; border-radius:10px; border:1px solid var(--cd-border); position:relative; transition:background-color .35s cubic-bezier(.22,.61,.36,1), border-color .35s cubic-bezier(.22,.61,.36,1); }\n#castleDriveOverlay .cd-switch::after { content:''; position:absolute; top:2px; left:2px; width:14px; height:14px; border-radius:50%; background:var(--cd-muted); transition:transform .4s cubic-bezier(.22,.61,.36,1), background-color .35s ease; }\n#castleDriveOverlay .cd-sound-row[aria-checked=true] .cd-switch { background:var(--cd-gold-soft); border-color:var(--cd-gold); }\n#castleDriveOverlay .cd-sound-row[aria-checked=true] .cd-switch::after { transform:translateX(14px); background:var(--cd-gold); }\n#castleDriveOverlay .cd-wx-seg { display:flex; gap:4px; margin:8px 0 6px; padding:3px; border-radius:12px; border:1px solid var(--cd-border); }\n#castleDriveOverlay .cd-wx-seg button, #castleDriveOverlay .cd-wx-kinds button { border:0; background:transparent; color:var(--cd-muted); font:300 13px Inter,sans-serif; cursor:pointer; border-radius:9px; padding:7px 4px; transition:background-color .3s ease, color .3s ease; }\n#castleDriveOverlay .cd-wx-seg button { flex:1; }\n#castleDriveOverlay .cd-wx-kinds { display:flex; flex-wrap:wrap; gap:6px; margin:4px 0 2px; }\n#castleDriveOverlay .cd-wx-kinds[hidden] { display:none; }\n#castleDriveOverlay .cd-wx-kinds button { flex:1 1 28%; border:1px solid var(--cd-border); }\n#castleDriveOverlay .cd-wx-seg button[aria-checked=true], #castleDriveOverlay .cd-wx-kinds button[aria-checked=true] { background:var(--cd-gold-soft); color:var(--cd-ink); box-shadow:inset 0 0 0 1px var(--cd-gold); }\n#castleDriveOverlay .cd-wx-note { min-height:14px; margin-top:6px; font-size:11px; color:var(--cd-muted); }\n";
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


  // ---- Game roads, weather light and calm sound (game only) ----
  var GR_PREFIX = 'castle-drive-road-';
  var gr = { saved: null, added: [], key: '', checkAt: 0, golden: 0, night: false, raining: false, phase: '' };

  function grKindOf(c) {
    if (c === 95 || c === 96 || c === 99) return 'storm';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
    if (c === 45 || c === 48) return 'fog';
    return 'other';
  }

  // ---- Game weather setting: Auto follows live weather (incl. radar) at the player's location ----
  var GAME_WX_KEY = 'castle_maps_game_weather_v1';
  var GAME_WX_KINDS = ['clear', 'rain', 'snow', 'fog', 'storm'];
  var gwx = { mode: 'auto', kind: 'clear', current: null };
  function loadGameWeather() {
    gwx.mode = 'auto'; gwx.kind = 'clear';
    try {
      var v = JSON.parse(localStorage.getItem(GAME_WX_KEY) || 'null');
      if (v && typeof v === 'object') {
        if (v.mode === 'manual') gwx.mode = 'manual';
        if (GAME_WX_KINDS.indexOf(v.kind) !== -1) gwx.kind = v.kind;
      }
    } catch (e) {}
  }
  function saveGameWeather() {
    try { localStorage.setItem(GAME_WX_KEY, JSON.stringify({ mode: gwx.mode, kind: gwx.kind })); } catch (e) {}
  }
  function liveGameWeather() {
    var k = grReadWeather();
    return GAME_WX_KINDS.indexOf(k) !== -1 ? k : 'clear';
  }
  function resolveGameWeather() {
    return gwx.mode === 'manual' ? gwx.kind : liveGameWeather();
  }
  function publishGameWeather() {
    var k = resolveGameWeather();
    if (k === gwx.current) return k;
    gwx.current = k;
    try { window.dispatchEvent(new CustomEvent('castlegameweatherchange', { detail: { kind: k, mode: gwx.mode } })); } catch (e) {}
    return k;
  }
  loadGameWeather();
  window.CastleGameWeather = {
    current: function() { loadGameWeather(); return resolveGameWeather(); },
    mode: function() { loadGameWeather(); return gwx.mode; },
    setting: function() { loadGameWeather(); return { mode: gwx.mode, kind: gwx.kind }; },
    set: function(mode, kind) { setGameWeather(mode, kind); }
  };
  function grReadWeather() {
    var forced = null;
    try { forced = new URLSearchParams(location.search).get('fxWeather'); } catch (e) {}
    if (forced) return forced === 'thunder' ? 'storm' : forced;
    try {
      var w = JSON.parse(localStorage.getItem('castle_maps_weather_v1') || 'null');
      if (w && typeof w.code === 'number' && !(typeof w.time === 'number' && Date.now() - w.time > 12 * 3600 * 1000)) return grKindOf(w.code);
    } catch (e) {}
    return 'clear';
  }
  function grSkyPhase() {
    try { var s = document.getElementById('splashScreen'); return (s && s.dataset && s.dataset.sky) || ''; } catch (e) { return ''; }
  }
  function grMix(a, b, t) {
    function p(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    var x = p(a), y = p(b);
    return '#' + x.map(function(v, i) { var n = Math.round(v + (y[i] - v) * t); return (n < 16 ? '0' : '') + n.toString(16); }).join('');
  }
  function grPalette() {
    var night = gr.night, gold = gr.golden;
    var asphalt = night ? '#34302B' : '#8A837A';
    var minor = night ? '#393530' : '#948D83';
    var curb = night ? '#47423B' : '#B3ABA0';
    if (gold > 0 && !night) { asphalt = grMix(asphalt, '#8E7A64', gold); minor = grMix(minor, '#98846E', gold); curb = grMix(curb, '#D9C6A6', gold); }
    return {
      asphalt: asphalt, minor: minor, curb: curb,
      lane: night ? 'rgba(214,184,116,0.4)' : 'rgba(246,241,231,0.68)',
      label: night ? '#E8DDC6' : '#F4EEE2',
      halo: night ? 'rgba(20,18,15,0.85)' : 'rgba(58,53,47,0.8)'
    };
  }

  var GR_ASPHALT = ['highway_minor', 'highway_major_inner', 'highway_motorway_inner', 'tunnel_motorway_inner', 'highway_motorway_bridge_inner', 'highway_major_subtle', 'highway_motorway_subtle'];
  var GR_CURB = ['highway_major_casing', 'highway_motorway_casing', 'tunnel_motorway_casing', 'highway_motorway_bridge_casing'];
  var GR_LABELS = ['highway-name-minor', 'highway-name-major'];
  var GR_PROPS = { line: ['line-color', 'line-opacity', 'line-width'], symbol: ['text-color', 'text-halo-color', 'text-halo-width'] };

  function grSave(m, id, type) {
    if (!m.getLayer(id) || gr.saved[id]) return;
    var o = { type: type };
    GR_PROPS[type].forEach(function(k) { try { o[k] = m.getPaintProperty(id, k); } catch (e) {} });
    gr.saved[id] = o;
  }
  function grSet(m, id, k, v) {
    if (!m.getLayer(id)) return;
    try { if (JSON.stringify(m.getPaintProperty(id, k)) !== JSON.stringify(v)) m.setPaintProperty(id, k, v); } catch (e) {}
  }
  function grWiden(wd, px) {
    if (typeof wd === 'number') return wd + px;
    if (Array.isArray(wd)) return ['+', wd, px];
    return wd;
  }

  function grAddLayers(m) {
    var src = roadSourceId(m);
    if (!src) return;
    var minor = m.getLayer('highway_minor');
    var minorW = minor ? (m.getPaintProperty('highway_minor', 'line-width') || 4) : 4;
    var lineGeom = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
    var defs = [];
    if (minor) {
      defs.push({ before: 'highway_minor', layer: { id: GR_PREFIX + 'curb-minor', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 14,
        filter: minor.filter || ['all', lineGeom, ['match', ['get', 'class'], ['minor', 'service', 'track'], true, false]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-width': grWiden(typeof minorW === 'number' ? minorW * 2 : (Array.isArray(minorW) ? ['*', 2, minorW] : minorW), ['interpolate', ['linear'], ['zoom'], 14, 1.4, 17, 3, 20, 5]) } } });
    }
    var top = null;
    ['highway_motorway_bridge_inner', 'highway_motorway_inner', 'highway_major_inner', 'highway_minor'].some(function(id) { if (m.getLayer(id)) { top = id; return true; } return false; });
    var order = (m.style && m.style._order) || [];
    var after = top ? order[order.indexOf(top) + 1] : undefined;
    var majorF = ['all', lineGeom, ['match', ['get', 'class'], ['primary', 'secondary', 'tertiary', 'trunk'], true, false]];
    var motoF = ['all', lineGeom, ['==', ['get', 'class'], 'motorway']];
    // Wide road surfaces drawn over the base roads (MapLibre ignores ['*', k, <zoom interpolate>] width writes).
    var minorCls = ['all', lineGeom, ['match', ['get', 'class'], ['minor', 'service', 'living_street', 'unclassified', 'road'], true, false]];
    var W = {
      minor: ['interpolate', ['exponential', 1.5], ['zoom'], 14, 5, 17, 13, 18.6, 23, 20, 40],
      minorEdge: ['interpolate', ['exponential', 1.5], ['zoom'], 14, 6.5, 17, 16, 18.6, 27, 20, 46],
      major: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 8, 17, 24, 18.6, 36, 20, 58],
      majorEdge: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 9.5, 17, 27.5, 18.6, 40, 20, 64],
      moto: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 10, 17, 30, 18.6, 46, 20, 74],
      motoEdge: ['interpolate', ['exponential', 1.4], ['zoom'], 14, 11.5, 17, 34, 18.6, 51, 20, 80]
    };
    gr.W = W;
    function roadLayer(name, filter, width, extra) {
      var paint = { 'line-width': width };
      if (extra) Object.keys(extra).forEach(function(k) { paint[k] = extra[k]; });
      return { before: after, layer: { id: GR_PREFIX + name, type: 'line', source: src, 'source-layer': 'transportation', minzoom: 13, filter: filter,
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: paint } };
    }
    defs.push(roadLayer('edge-minor', minorCls, W.minorEdge));
    defs.push(roadLayer('edge-major', majorF, W.majorEdge));
    defs.push(roadLayer('edge-motorway', motoF, W.motoEdge));
    defs.push(roadLayer('fill-minor', minorCls, W.minor));
    defs.push(roadLayer('fill-major', majorF, W.major));
    defs.push(roadLayer('fill-motorway', motoF, W.moto));
    var laneW = ['interpolate', ['linear'], ['zoom'], 15, 0.5, 17, 0.9, 19, 1.5, 20, 2];
    defs.push({ before: after, layer: { id: GR_PREFIX + 'lane-major', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 15.5, filter: majorF,
      layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-width': laneW, 'line-dasharray': [3, 4] } } });
    defs.push({ before: after, layer: { id: GR_PREFIX + 'lane-motorway', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 15.5, filter: motoF,
      layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-width': laneW, 'line-dasharray': [3, 4] } } });
    defs.forEach(function(d) {
      try {
        if (m.getLayer(d.layer.id)) return;
        if (d.before && !m.getLayer(d.before)) d.before = undefined;
        m.addLayer(d.layer, d.before);
        gr.added.push(d.layer.id);
      } catch (e) {}
    });
  }


  // The app theme repaints every transportation line (and anything with "road" in its id)
  // whenever the style changes, which wiped the game asphalt right after it was applied.
  // While the game is open, swap those writes for the game palette instead.
  function grGuardColor(id, k) {
    if (!gr.saved || !st.open || !id) return undefined;
    var p = grPalette();
    if (k === 'line-color') {
      if (GR_ASPHALT.indexOf(id) !== -1) return id === 'highway_minor' ? p.minor : p.asphalt;
      if (GR_CURB.indexOf(id) !== -1 || id === GR_PREFIX + 'curb-minor') return p.curb;
      if (id === GR_PREFIX + 'lane-major' || id === GR_PREFIX + 'lane-motorway') return p.lane;
      if (id.indexOf(GR_PREFIX + 'edge-') === 0) return p.curb;
      if (id.indexOf(GR_PREFIX + 'fill-') === 0) return id === GR_PREFIX + 'fill-minor' ? p.minor : p.asphalt;
    } else if (k === 'line-opacity') {
      if (GR_ASPHALT.indexOf(id) !== -1 || GR_CURB.indexOf(id) !== -1) return 1;
    }
    return undefined;
  }
  function grInstallGuard(m) {
    if (!m || m.__grGuarded) return;
    var orig = m.setPaintProperty;
    if (typeof orig !== 'function') return;
    m.__grGuarded = true;
    m.setPaintProperty = function(id, k, v, o) {
      try { var g = grGuardColor(id, k); if (g !== undefined) v = g; } catch (e) {}
      return orig.call(this, id, k, v, o);
    };
  }

  // Game mode: drivable roads read as real roads, so widen them (main ~2.5x, minor ~2x).
  var GR_WIDEN = {
    highway_minor: 2.0,
    highway_major_inner: 2.5, highway_major_subtle: 2.5, highway_major_casing: 2.35,
    highway_motorway_inner: 2.5, highway_motorway_subtle: 2.5, highway_motorway_casing: 2.35,
    tunnel_motorway_inner: 2.5, tunnel_motorway_casing: 2.35,
    highway_motorway_bridge_inner: 2.5, highway_motorway_bridge_casing: 2.35
  };
  function grScaledWidth(id) {
    var o = gr.saved && gr.saved[id];
    if (!o || o['line-width'] === undefined || !GR_WIDEN[id]) return undefined;
    var wd = o['line-width'];
    if (typeof wd === 'number') return wd * GR_WIDEN[id];
    if (Array.isArray(wd)) return ['*', GR_WIDEN[id], wd];
    return undefined;
  }

  function grApply(m) {
    var p = grPalette();
    GR_ASPHALT.forEach(function(id) {
      grSave(m, id, 'line');
      var sw = grScaledWidth(id); if (sw !== undefined) grSet(m, id, 'line-width', sw);
      grSet(m, id, 'line-color', id === 'highway_minor' ? p.minor : p.asphalt);
      grSet(m, id, 'line-opacity', 1);
    });
    GR_CURB.forEach(function(id) { grSave(m, id, 'line'); var sw = grScaledWidth(id); if (sw !== undefined) grSet(m, id, 'line-width', sw); grSet(m, id, 'line-color', p.curb); grSet(m, id, 'line-opacity', 1); });
    ['minor', 'major', 'motorway'].forEach(function(c) {
      grSet(m, GR_PREFIX + 'edge-' + c, 'line-color', p.curb);
      grSet(m, GR_PREFIX + 'fill-' + c, 'line-color', c === 'minor' ? p.minor : p.asphalt);
    });
    grSet(m, GR_PREFIX + 'curb-minor', 'line-color', p.curb);
    grSet(m, GR_PREFIX + 'lane-major', 'line-color', p.lane);
    grSet(m, GR_PREFIX + 'lane-motorway', 'line-color', p.lane);
    if (gr.W) {
      grSet(m, GR_PREFIX + 'lane-major', 'line-width', ['interpolate', ['linear'], ['zoom'], 15, 0.7, 17, 1.2, 18.6, 1.8, 20, 2.6]);
      grSet(m, GR_PREFIX + 'lane-motorway', 'line-width', ['interpolate', ['linear'], ['zoom'], 15, 0.7, 17, 1.2, 18.6, 1.8, 20, 2.6]);
    }
    GR_LABELS.forEach(function(id) {
      grSave(m, id, 'symbol');
      grSet(m, id, 'text-color', p.label);
      grSet(m, id, 'text-halo-color', p.halo);
      grSet(m, id, 'text-halo-width', 1);
    });
  }

  function updateGameRoads(m, now, force) {
    if (!force && now - gr.checkAt < 900) return;
    gr.checkAt = now;
    try {
      grInstallGuard(m);
      if (!gr.saved) { gr.saved = {}; gr.added = []; grAddLayers(m); }
      else if (!m.getLayer(GR_PREFIX + 'lane-major')) grAddLayers(m);
      var night = isNightMode();
      var kind = publishGameWeather();
      var raining = kind === 'rain' || kind === 'storm';
      var phase = grSkyPhase();
      try { var fl = new URLSearchParams(location.search).get('gameLight'); if (fl) phase = fl; } catch (e) {}
      var golden = !night && (phase === 'golden' || phase === 'sunrise' || phase === 'sunset');
      // Ease the golden-hour tint so light changes fade rather than snap.
      var goldT = golden ? 1 : 0;
      if (force) { gr.golden = goldT; }
      else { gr.golden += (goldT - gr.golden) * 0.5; if (Math.abs(goldT - gr.golden) < 0.02) gr.golden = goldT; }
      gr.night = night; gr.raining = raining; gr.phase = phase;
      var key = [night, gr.golden.toFixed(2)].join('|');
      if (key !== gr.key || force) { gr.key = key; grApply(m); }
      else {
        // Theme code may repaint roads; put the asphalt back if it did.
        var c = m.getLayer('highway_minor') ? m.getPaintProperty('highway_minor', 'line-color') : null;
        if (c !== grPalette().minor) grApply(m);
      }
      soundWeather(raining);
    } catch (e) {}
  }

  function restoreGameRoads(m) {
    var saved = gr.saved;
    gr.saved = null; gr.key = '';
    if (!saved || !m) return;
    gr.added.forEach(function(id) { try { if (m.getLayer(id)) m.removeLayer(id); } catch (e) {} });
    gr.added = [];
    Object.keys(saved).forEach(function(id) {
      if (!m.getLayer(id)) return;
      var o = saved[id];
      GR_PROPS[o.type].forEach(function(k) { try { if (o[k] !== undefined) m.setPaintProperty(id, k, o[k]); } catch (e) {} });
    });
    try { if (typeof window.applyMapTheme === 'function') window.applyMapTheme(); } catch (e) {}
  }

  // ---- Calm sound: all off by default ----
  var SOUND_KEY = 'castle_maps_game_sound_v1';
  var snd = { engine: false, rain: false, radio: false, ctx: null, master: null, eng: null, rainN: null, radioN: null, noise: null, raining: false, lastVol: -1 };

  function loadSoundPrefs() {
    try {
      var s = JSON.parse(localStorage.getItem(SOUND_KEY) || 'null');
      if (s && typeof s === 'object') { snd.engine = s.engine === true; snd.rain = s.rain === true; snd.radio = s.radio === true; }
    } catch (e) {}
  }
  function saveSoundPrefs() {
    try { localStorage.setItem(SOUND_KEY, JSON.stringify({ engine: snd.engine, rain: snd.rain, radio: snd.radio })); } catch (e) {}
  }
  function soundAny() { return snd.engine || snd.rain || snd.radio; }

  function noiseBuffer(ctx) {
    if (snd.noise) return snd.noise;
    var len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 2.2; }
    snd.noise = buf;
    return buf;
  }
  function noiseSource(ctx) { var s = ctx.createBufferSource(); s.buffer = noiseBuffer(ctx); s.loop = true; s.start(); return s; }


  // ---- Engine voice: per-car synthesized engines (AudioWorklet, ScriptProcessor fallback) ----
  // Pulse-train exhaust model: one pulse per cylinder firing, shaped by an exhaust resonance,
  // driven through a waveshaper, with intake/mechanical noise. Muscle car = cross-plane V8.
  // Keyed by the new roster ids. Existing v65 car ids are mapped onto it below.
  // cyl/stroke set the firing rate (rpm/60*cyl/2 for 4-stroke, rpm/60 for a 2-stroke single).
  // pattern = per-cylinder firing interval multipliers (cross-plane V8 is uneven); lope = idle lope depth.
  var ENGINE_PROFILES = {
    sports:  { cyl: 6, stroke: 4, pattern: [1.0, 0.92, 1.08, 1.0, 0.92, 1.08], idle: 850, red: 7800, decay: 0.011, body: 88, r1: 165, r2: 390, bright: 0.85, drive: 2.4, lope: 0.10, noise: 0.14, crackle: 0.4, whine: 0, lvl: 0.85, tone: 0.32, h1: 0.55, h2: 0.35, h3: 0.30, half: 0.55, quarter: 0.10, gears: [4.666, 3.208, 2.387, 1.901, 1.555, 1.299, 1] }, // flat-6 wail, slightly throaty boxer beat
    monster: { cyl: 8, stroke: 4, pattern: [1.0, 0.86, 1.14, 1.0, 0.86, 1.14, 1.0, 1.0], idle: 600, red: 5200, decay: 0.030, body: 42, r1: 68, r2: 150, bright: 0.35, drive: 3.0, lope: 0.35, noise: 0.12, crackle: 0.3, whine: 0.16, lvl: 1.0, tone: 0.34, h1: 0.75, h2: 0.25, h3: 0.10, half: 0.70, quarter: 0.55, gears: [5.319, 2.731, 1.657, 1] },
    kart:    { cyl: 1, stroke: 2, pattern: [1], idle: 1800, red: 12500, decay: 0.006, body: 160, r1: 420, r2: 1150, bright: 1.0, drive: 2.6, lope: 0.0, noise: 0.18, crackle: 0.15, whine: 0, lvl: 0.8, tone: 0.42, h1: 0.75, h2: 0.15, h3: 0.55, half: 0.0, quarter: 0.20, gears: [1] },
    race:    { cyl: 12, stroke: 4, pattern: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], idle: 1100, red: 9000, decay: 0.006, body: 150, r1: 330, r2: 820, bright: 1.0, drive: 2.1, lope: 0.0, noise: 0.13, crackle: 0.9, whine: 0, lvl: 0.9, tone: 0.40, h1: 0.80, h2: 0.48, h3: 0.22, half: 0.10, quarter: 0.0, gears: [4.51, 3.143, 2.357, 1.886, 1.548, 1.297, 1] }, // naturally aspirated V12 shriek, sharp lift-off crackle
    classic: { cyl: 8, stroke: 4, pattern: [1.0, 0.94, 1.06, 1.0, 0.94, 1.06, 1.0, 1.0], idle: 650, red: 6000, decay: 0.018, body: 60, r1: 105, r2: 240, bright: 0.5, drive: 1.7, lope: 0.14, noise: 0.06, crackle: 0.15, whine: 0, lvl: 0.8, tone: 0.28, h1: 0.65, h2: 0.20, h3: 0.05, half: 0.45, quarter: 0.25, gears: [4.762, 2.857, 1.923, 1.389, 1] },
    muscle:  { cyl: 8, stroke: 4, pattern: [1.0, 0.76, 1.24, 1.0, 0.76, 1.24, 1.0, 1.0], idle: 720, red: 6500, decay: 0.022, body: 55, r1: 88, r2: 230, bright: 0.7, drive: 3.8, lope: 0.6, noise: 0.12, crackle: 1.0, whine: 0, lvl: 1.05, tone: 0.34, h1: 0.65, h2: 0.40, h3: 0.22, half: 0.80, quarter: 0.60, gears: [4.085, 2.321, 1.524, 1] }
  };
  // v65 ids: coupe (Sports coupe), convertible (Classic convertible), muscle; suv/pickup borrow the nearest voice.
  var ENGINE_CAR_MAP = { sports: 'sports', coupe: 'sports', monster: 'monster', suv: 'monster', pickup: 'monster', kart: 'kart', race: 'race', classic: 'classic', convertible: 'classic', muscle: 'muscle' };
  // Gearbox character. Cut times are in seconds; only sporty cars pop on lift-off.
  var ENGINE_GEARBOXES = {
    sports:  { light: 0.49, full: 0.965, cut: 0.075, dip: 0.55, drop: 38, track: 20, gap: 0.18, blip: 0.065, fx: 'chirp', fxAmt: 0.16, pops: true },
    race:    { light: 0.52, full: 0.975, cut: 0.060, dip: 0.65, drop: 55, track: 25, gap: 0.13, blip: 0.085, fx: 'crack', fxAmt: 0.30, pops: true },
    classic: { light: 0.36, full: 0.940, cut: 0.110, dip: 0.18, drop: 13, track: 10, gap: 0.38, blip: 0.025, fx: 'thunk', fxAmt: 0.035, pops: false },
    muscle:  { light: 0.45, full: 0.960, cut: 0.150, dip: 0.48, drop: 6.5, track: 14, gap: 0.48, blip: 0.070, fx: 'burble', fxAmt: 0.22, pops: true },
    monster: { light: 0.40, full: 0.950, cut: 0.135, dip: 0.42, drop: 11, track: 10, gap: 0.40, blip: 0.035, fx: 'thunk', fxAmt: 0.27, pops: false },
    kart:    { light: 0.50, full: 0.970, cut: 0.060, dip: 0, drop: 20, track: 16, gap: 0.20, blip: 0, fx: 'none', fxAmt: 0, pops: false }
  };
  for (var eb in ENGINE_GEARBOXES) ENGINE_PROFILES[eb].box = ENGINE_GEARBOXES[eb];
  var ENGINE_WORKLET_SRC = [
    'class CastleEngine extends AudioWorkletProcessor {',
    ' static get parameterDescriptors() { return [',
    '  { name: "rpm", defaultValue: 700, minValue: 0, maxValue: 20000, automationRate: "k-rate" },',
    '  { name: "thr", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },',
    '  { name: "load", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },',
    '  { name: "lvl", defaultValue: 0, minValue: 0, maxValue: 2, automationRate: "k-rate" },',
    '  { name: "crackle", defaultValue: 0, minValue: 0, maxValue: 2, automationRate: "k-rate" },',
    '  { name: "shiftFx", defaultValue: 0, minValue: 0, maxValue: 100000, automationRate: "k-rate" }',
    ' ]; }',
    ' constructor() { super(); this.cyc = 0; this.p = null; this.rpm = 700; this.thr = 0; this.load = 0; this.lvl = 0; this.shift = 0;',
    '  this.until = 0; this.cyl = 0; this.env = 0; this.ph = 0; this.exc = 0; this.jit = 1; this.y1 = [0,0]; this.y2 = [0,0]; this.lp = 0;',
    '  this.fxInit = true; this.fxLast = 0; this.fxT = 10; this.fxDir = 0; this.fxPh = 0; this.fxLp = 0; this.fxEnv = 0;',
    '  this.crack = 0; this.crackleAmt = 0; this.wph = 0; this.rnd = 12345; this.dc = 0; this.dcx = 0; this.out = 0;',
    '  this.port.onmessage = (e) => { const d = e.data; if (d.profile) this.p = d.profile; if (d.rpm !== undefined) this.rpm = d.rpm;',
    '   if (d.thr !== undefined) this.thr = d.thr; if (d.load !== undefined) this.load = d.load; if (d.lvl !== undefined) this.lvl = d.lvl;',
    '   if (d.shift !== undefined) this.shift = d.shift; if (d.shiftFx !== undefined) this.trigger(d.shiftFx); if (d.crackle !== undefined) this.crackleAmt = d.crackle; }; }',
    ' trigger(v) { if (v !== this.fxLast) { this.fxLast = v; const dir = v % 4; if (dir) { this.fxDir = dir; this.fxT = 0; this.fxPh = 0; this.fxInit = true; } } }',
    ' rand() { this.rnd = (this.rnd * 16807) % 2147483647; return this.rnd / 2147483647; }',
    ' applyShift(o, P, sr, startOut) {',
    '  const cutA = P.box ? 1 - Math.exp(-6.283185 * (9000 - 3700 * P.box.dip) / sr) : 0;',
    ' // Apply shift effects after synthesis, only during the short shift interval.',
    ' const B = P.box;',
    ' if (this.fxT < 0.30 && B) {',
    '  let gain = startOut;',
    '  const dur = B.fx === "burble" ? 0.26 : B.fx === "thunk" ? 0.14 : 0.09;',
    '  for (let i = 0; i < o.length && this.fxT < 0.30; i++) {',
    '   gain += 0.002 * (this.lvl - gain);',
    '   const amp = gain * 0.36, ft = this.fxT;',
    '   let y = amp > 0.0000001 ? o[i] / amp : 0;',
    '   if (this.fxInit) { this.fxLp = y; this.fxInit = false; }',
    '   if (this.fxDir === 1 && ft < B.cut) {',
    '    const dip = B.dip * Math.sin(Math.PI * ft / B.cut);',
    '    this.fxLp += cutA * (y - this.fxLp);',
    '    y = this.fxLp * (1 - dip);',
    '   }',
    '   if (ft < dur) {',
    '    const q = ft / dur, env = Math.min(1, ft / 0.004) * (1 - q) * (1 - q);',
    '    let tr = 0;',
    '    if (B.fx === "chirp") { this.fxPh += 6.283185 * (620 - 300 * q) / sr; tr = Math.sin(this.fxPh) + 0.25 * Math.sin(this.fxPh * 2); }',
    '    else if (B.fx === "crack") { this.fxPh += 6.283185 * 115 / sr; tr = (this.rand() * 2 - 1) * 0.9 + 0.45 * Math.sin(this.fxPh); }',
    '    else if (B.fx === "thunk") { this.fxPh += 6.283185 * (B.dip < 0.3 ? 90 : 72 - 25 * q) / sr; tr = Math.sin(this.fxPh) + 0.25 * (this.rand() * 2 - 1); }',
    '    else if (B.fx === "burble") { this.fxPh += 6.283185 * 48 / sr; tr = (Math.sin(this.fxPh) + 0.5 * Math.sin(this.fxPh * 2)) * (0.6 + 0.4 * Math.sin(ft * 95)); }',
    '    y += tr * env * B.fxAmt * (this.fxDir === 1 ? 1 : 0.35);',
    '   }',
    '   o[i] = Math.max(-1, Math.min(1, y)) * amp;',
    '    if (ft + 1 / sr >= Math.max(B.cut, dur)) { this.fxT = 0.30; break; }',
    '   this.fxT += 1 / sr;',
    '  }',
    ' }',
    ' }',
    ' process(inputs, outputs, parameters) {',
    '  if (parameters && parameters.rpm) { this.rpm = parameters.rpm[0]; this.thr = parameters.thr[0]; this.load = parameters.load[0]; this.lvl = parameters.lvl[0]; this.crackleAmt = parameters.crackle[0]; }',
    '  const o = outputs[0][0]; if (!o) return true; const P = this.p; if (!P) { o.fill(0); return true; }',
    '  const sr = sampleRate;',
    '  if (parameters && parameters.shiftFx) this.trigger(parameters.shiftFx[0]);',
    '  const w1 = 2 * Math.PI * P.r1 / sr, w2 = 2 * Math.PI * P.r2 / sr;',
    '  const dec = Math.exp(-1 / (P.decay * sr * (1.25 - 0.5 * this.load)));',
    '  const lpA = 1 - Math.exp(-2 * Math.PI * (700 + 5200 * P.bright * (0.35 + 0.65 * this.load)) / sr);',
    '  const drive = P.drive * (0.75 + 0.6 * this.load);',
    '  const norm = Math.tanh(drive);',
    '  const startOut = this.out;',
    '  const res1 = 2 * 0.992 * Math.cos(w1), res2 = 2 * 0.955 * Math.cos(w2);',
    '  const intake = P.noise * (0.25 + 0.75 * this.thr);',
    '  const cycStep = this.rpm / (P.stroke === 2 ? 60 : 120) / sr;',
    '  const toneGain = P.tone * (0.45 + 0.55 * this.load);',
    '  const blockFh = Math.max(1, this.rpm / 60 * P.cyl / (P.stroke === 2 ? 1 : 2));',
    '  const pulseNorm = Math.min(1.15, Math.pow(P.idle / 60 * P.cyl / (P.stroke === 2 ? 1 : 2) / blockFh, 0.85));',
    '  for (let i = 0; i < o.length; i++) {',
    '   if (this.until <= 0) {',
    '    const fireHz = Math.max(1, this.rpm / 60 * P.cyl / (P.stroke === 2 ? 1 : 2));',
    '    const pat = P.pattern[this.cyl % P.cyl];',
    '    const jitter = 1 + (this.rand() - 0.5) * 0.05;',
    '    this.until += sr / fireHz * pat * jitter;',
    '    const ampJ = 1 + (this.rand() - 0.5) * 0.22;',
    '    const lope = 1 - P.lope * 0.5 * (1 - Math.cos(2 * Math.PI * (this.cyl % P.cyl) / P.cyl)) * (this.rpm < 1600 ? 1 : 0.35);',
    '    this.jit = ampJ * lope * (0.55 + 0.45 * this.load + 0.25 * (1 - this.thr));',
    '    this.env = 1; this.exc = 1;',
    '    this.cyl++;',
    '   }',
    '   this.until -= 1;',
    '   // excitation: short pulse plus a little noise',
    '   const n = this.rand() * 2 - 1;',
    '   const ex = this.exc * (1 + 0.35 * n); this.exc *= 0.86;',
    '   // two exhaust resonances (damped resonators)',
    '   const r1 = ex + res1 * this.y1[0] - 0.984064 * this.y1[1];',
    '   this.y1[1] = this.y1[0]; this.y1[0] = r1;',
    '   const r2 = ex + res2 * this.y2[0] - 0.912025 * this.y2[1];',
    '   this.y2[1] = this.y2[0]; this.y2[0] = r2;',
    '   // body thump at half firing rate-ish, follows pulse envelope',
    '   this.env *= dec;',
    '   let s = (r1 * 0.020 + r2 * 0.012 * (0.4 + 0.6 * P.bright)) * this.jit;',
    '   s += Math.sin(this.ph) * this.env * 0.35 * this.jit; this.ph += 2 * Math.PI * P.body / sr; if (this.ph > 6.2832) this.ph -= 6.2832;',
    '   // normalize pulse density so high-rpm pulses do not pile up and saturate',
    '   s *= pulseNorm;',
    '   // intake / mechanical noise, louder on throttle',
    '   this.lp += lpA * (n - this.lp);',
    '   s += this.lp * intake * (0.5 + this.env);',
    '   // overrun crackle and pops on lift-off',
    '   if (this.crackleAmt > 0.01) {',
    '    if (this.rand() < this.crackleAmt * 0.0016) this.crack = 0.6 + this.rand() * 0.9;',
    '    if (this.crack > 0.001) { s += (n * 0.9 + r2 * 0.01) * this.crack * 0.5; this.crack *= 0.9965; }',
    '   } else this.crack *= 0.99;',
    '   // supercharger whine (monster truck): tone that rises with rpm, louder on throttle\n   if (P.whine) { this.wph += 2 * Math.PI * (this.rpm / 60 * 9.5) / sr; if (this.wph > 6.2832) this.wph -= 6.2832; s += (Math.sin(this.wph) + 0.35 * Math.sin(2 * this.wph)) * P.whine * (0.25 + 0.75 * this.thr) * Math.min(1, this.rpm / 2500); }',
    '   // firing-order harmonics: pitch rises with rpm; each profile sets its own harmonic mix',
    '   this.cyc += cycStep; if (this.cyc >= 1) this.cyc -= Math.floor(this.cyc);',
    '   const cp = 6.283185 * this.cyc, cf = cp * P.cyl;',
    '   const tone = P.h1 * Math.sin(cf) + P.h2 * Math.sin(cf * 2 + 0.4) + P.h3 * Math.sin(cf * 3) + P.half * Math.sin(cf * 0.5) + P.quarter * Math.sin(cp);',
    '   s += tone * toneGain * (1 - 0.35 * P.lope * (0.5 + 0.5 * Math.sin(cp)));',
    '   // remove DC before distortion so overlapping pulses keep their rumble',
    '   const hp = s - (this.px || 0) + 0.996 * (this.py || 0); this.px = s; this.py = hp; s = hp * 1.35;',
    '   // waveshaper distortion for harmonics and growl',
    '   s = Math.tanh(s * drive) / norm;',
    '   // DC blocker',
    '   const y = s - this.dcx + 0.995 * this.dc; this.dcx = s; this.dc = y;',
    '   this.out += 0.002 * (this.lvl - this.out);',
    '   o[i] = y * this.out * 0.36;',
    '  }',
    '  if (this.fxT < 0.30) this.applyShift(o, P, sr, startOut);',
    '  if (outputs[0][1]) outputs[0][1].set(o);',
    '  return true;',
    ' }',
    '}',
    'registerProcessor("castle-engine", CastleEngine);'
  ].join('\n');

  var eng = { node: null, kind: '', ready: false, loading: false, failed: false, gear: 0, rpm: 700, shiftT: 0, prevThr: 0, crackle: 0, liftT: 0, car: '',
    shiftDir: 0, shiftAge: 10, cool: 0, thrSm: 0, slipHold: 0, fx: 0, fxSeq: 0, prevMph: 0, seed: 7919, popAt: 0, popT: 0, popsLeft: 0, downSpeed: 0 };

  function engineProfile() { return ENGINE_PROFILES[ENGINE_CAR_MAP[garage.car] || 'sports']; }

  function setupEngineNode(ctx) {
    if (eng.ready || eng.loading || eng.failed || !snd.eng) return;
    var attach = function(node, kind) {
      eng.node = node; eng.kind = kind; eng.ready = true; eng.sentFx = eng.fx;
      try { node.connect(snd.eng.gain); } catch (e) {}
      // Retire the old dull tones.
      try { snd.eng.o1.stop(); snd.eng.o2.stop(); } catch (e) {}
      postEngine({ profile: engineProfile() });
      if (st.open) updateSound(performance.now());
    };
    try {
      if (ctx.audioWorklet && window.AudioWorkletNode && window.Blob && window.URL) {
        var url = URL.createObjectURL(new Blob([ENGINE_WORKLET_SRC], { type: 'application/javascript' }));
        eng.loading = true;
        ctx.audioWorklet.addModule(url).then(function() {
          eng.loading = false;
          try { attach(new AudioWorkletNode(ctx, 'castle-engine', { outputChannelCount: [1], parameterData: { rpm: 700, thr: 0, load: 0, lvl: 0, crackle: 0 } }), 'worklet'); } catch (e) { fallback(); }
          try { URL.revokeObjectURL(url); } catch (e) {}
        }, function() { eng.loading = false; fallback(); });
        return;
      }
    } catch (e) {}
    fallback();
    function fallback() {
      try {
        if (!ctx.createScriptProcessor) { eng.failed = true; return; }
        var sp = ctx.createScriptProcessor(1024, 1, 1);
        var voice = makeEngineVoice(ctx.sampleRate);
        sp.onaudioprocess = function(ev) { voice.process(ev.outputBuffer.getChannelData(0)); };
        sp.port = { postMessage: function(d) { voice.set(d); } };
        attach(sp, 'script');
      } catch (e) { eng.failed = true; }
    }
  }
  // Same synthesis as the worklet, for browsers without AudioWorklet.
  function makeEngineVoice(sr) {
    var src = ENGINE_WORKLET_SRC.replace(/^registerProcessor.*$/m, '').replace('class CastleEngine extends AudioWorkletProcessor', 'class CastleEngine').replace('super();', '')
      .replace('this.port.onmessage = (e) => { const d = e.data;', 'this.set = (d) => {')
      .replace(/sampleRate/g, 'SR');
    var f = new Function('SR', src + '\nreturn new CastleEngine();');
    var v = f(sr);
    return { set: function(d) { v.set(d); }, process: function(out) { v.process([], [[out]]); } };
  }
  var engMsg = { rpm: 700, thr: 0, load: 0, lvl: 0, crackle: 0, shiftFx: 0 };
  function postEngine(d) {
    if (!eng.node) return;
    try { eng.node.port.postMessage(d); } catch (e) {}
  }
  // Worklet parameters avoid cloning a message on every frame.
  function sendEngine(rpm, thr, load, lvl, crackle) {
    if (!eng.node) return;
    try {
      if (eng.kind === 'worklet') {
        var ps = eng.node.parameters;
        ps.get('rpm').value = rpm;
        ps.get('thr').value = thr;
        ps.get('load').value = load;
        ps.get('lvl').value = lvl;
        ps.get('crackle').value = crackle;
        if (eng.sentFx !== eng.fx) {
          var fxParam = ps.get('shiftFx');
          fxParam.value = eng.fx;
          eng.sentFx = eng.fx;
        }
      } else {
        engMsg.rpm = rpm; engMsg.thr = thr; engMsg.load = load; engMsg.lvl = lvl; engMsg.crackle = crackle;
        engMsg.shiftFx = eng.fx;
        eng.node.port.postMessage(engMsg);
      }
    } catch (e) {}
  }

  function engineRpm(mph, thr, dt, P, slipping, braking, top) {
    var g = P.gears, n = g.length, B = P.box;
    var scale = P.red * 0.94 / (top || 160);
    eng.shiftAge += dt;
    if (eng.shiftT > 0) eng.shiftT = Math.max(0, eng.shiftT - dt);
    if (eng.cool > 0) eng.cool -= dt;
    eng.thrSm += (thr - eng.thrSm) * Math.min(1, dt * (thr > eng.thrSm ? 7 : 2.2));
    var up = P.red * (B.light + (B.full - B.light) * eng.thrSm);
    var gear = eng.gear, old = gear;

    if (eng.car !== garage.car) {
      eng.car = garage.car;
      gear = 0;
      // Match the current road speed silently when changing cars or starting audio.
      while (gear < n - 1 && mph * scale * g[gear] > P.red * 0.78) gear++;
      eng.gear = gear; old = gear;
      eng.shiftT = 0; eng.shiftDir = 0; eng.shiftAge = 10; eng.cool = 0; eng.downSpeed = 0;
      eng.liftT = 0; eng.popsLeft = 0; eng.popT = 0;
      postEngine({ profile: P });
    }

    if (slipping) eng.slipHold = 0.18;
    else if (eng.slipHold > 0) eng.slipHold = Math.max(0, eng.slipHold - dt);

    if (n === 1) {
      gear = 0;
    } else if (mph < 2) {
      gear = 0;
    } else if (eng.cool <= 0) {
      var coupled = mph * scale * g[gear];
      var holding = eng.slipHold > 0;
      // After a downshift, build some speed before changing back up.
      var settled = !eng.downSpeed || mph >= eng.downSpeed * 1.12 + 2;
      if (gear < n - 1 && (coupled >= P.red || (!holding && settled && thr > 0.08 && coupled >= up))) {
        // During a drift or wheelspin, only shift to keep the engine below the limiter.
        gear++;
      } else if (gear > 0 && !holding) {
        var lower = mph * scale * g[gear - 1];
        // Braking downshifts happen sooner, so rev matching is spread over the slowdown.
        var down = braking ? P.red * (n <= 4 ? 0.83 : 0.80) : (thr < 0.08 ? P.red * 0.48 : up * 0.62);
        if (lower < down) gear--;
      }
      if (gear !== eng.gear) {
        eng.shiftDir = gear > eng.gear ? 1 : -1;
        eng.downSpeed = eng.shiftDir < 0 ? mph : 0;
        eng.shiftAge = 0;
        eng.shiftT = B.cut;
        eng.cool = B.gap;
        eng.fxSeq = eng.fxSeq >= 20000 ? 1 : eng.fxSeq + 1;
        eng.fx = eng.fxSeq * 4 + (eng.shiftDir > 0 ? 1 : 2);
      }
    }
    eng.gear = gear;

    var rpm;
    if (n === 1) {
      rpm = mph < 1 ? P.idle + thr * (P.red - P.idle) * 0.35 : P.idle + (P.red - P.idle) * clamp(mph / (top || 160), 0, 1);
    } else if (mph < 1) {
      rpm = P.idle + thr * (P.red - P.idle) * 0.62; // standing rev
    } else {
      rpm = mph * scale * g[gear];
      if (gear === 0) rpm = Math.max(rpm, P.idle + (P.red - P.idle) * (0.04 + 0.18 * thr));
      rpm = clamp(rpm, P.idle, P.red * 1.02);
    }
    if (slipping && mph >= 1) rpm = Math.min(P.red, rpm + (P.red - P.idle) * 0.06 * thr);

    var rate = B.track;
    if (eng.shiftDir > 0 && eng.shiftAge < Math.max(B.cut, B.gap * 0.85) && rpm < eng.rpm) rate = B.drop;
    else if (eng.shiftDir < 0 && eng.shiftAge < 0.18) rate = Math.max(rate, 28);
    eng.rpm += (rpm - eng.rpm) * Math.min(1, dt * rate);

    if (eng.shiftDir < 0 && eng.shiftAge < 0.22) {
      // Quick rev-matching blip is layered over the tracked rpm.
      return Math.min(P.red, eng.rpm + P.red * B.blip * Math.sin(Math.PI * eng.shiftAge / 0.22));
    }
    return eng.rpm;
  }

  // Occasional, short exhaust pops after lifting off, on the sporty cars only.
  function engineCrackle(thr, mph, dt, P) {
    eng.seed = (eng.seed * 16807) % 2147483647;
    if (eng.prevThr > 0.5 && thr < 0.1 && (mph > 25 || eng.rpm > P.idle * 1.8)) {
      eng.seed = (eng.seed * 16807) % 2147483647;
      var chance = eng.seed / 2147483647;
      if (P.box.pops && chance < 0.72) {
        eng.liftT = 1.2;
        eng.popsLeft = chance < 0.30 ? 3 : 2;
        eng.popAt = 0.08 + chance * 0.12;
        eng.popT = 0;
      }
    }
    eng.prevThr = thr;
    if (!P.box.pops) { eng.liftT = 0; eng.popsLeft = 0; eng.popT = 0; return 0; }
    if (thr >= 0.1) {
      eng.liftT = 0; eng.popsLeft = 0; eng.popT = 0; return 0;
    }
    if (eng.liftT > 0) eng.liftT -= dt;
    if (eng.popT > 0) eng.popT -= dt;
    if (eng.popsLeft > 0) {
      eng.popAt -= dt;
      if (eng.popAt <= 0) {
        eng.popT = 0.055;
        eng.popsLeft--;
        eng.popAt = 0.20 + (eng.seed / 2147483647) * 0.18;
      }
    }
    return eng.popT > 0 && eng.liftT > 0 ? P.crackle : 0;
  }

  function ensureAudio() {
    if (snd.ctx) { resumeAudio(); return snd.ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      var ctx = new AC();
      snd.ctx = ctx;
      var master = ctx.createGain(); master.gain.value = 0.9;
      var soft = ctx.createDynamicsCompressor();
      master.connect(soft); soft.connect(ctx.destination);
      snd.master = master;

      // Engine: two soft low tones through a low-pass, pitch and level follow speed.
      var eg = ctx.createGain(); eg.gain.value = 0;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 0.7;
      var o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = 42;
      var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 84;
      var o2g = ctx.createGain(); o2g.gain.value = 0.35;
      o1.connect(lp); o2.connect(o2g); o2g.connect(lp); lp.connect(eg); eg.connect(master);
      o1.start(); o2.start();
      snd.eng = { gain: eg, o1: o1, o2: o2, lp: lp };
      setupEngineNode(ctx);

      // Rain: filtered noise, very gentle.
      var rg = ctx.createGain(); rg.gain.value = 0;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.45;
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
      var rn = noiseSource(ctx); rn.connect(hp); hp.connect(bp); bp.connect(rg); rg.connect(master);
      snd.rainN = { gain: rg };

      // Lo-fi radio: slow warm chords, low-passed, with a faint vinyl hush.
      var out = ctx.createGain(); out.gain.value = 0;
      var rlp = ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 1400; rlp.Q.value = 0.5;
      var trem = ctx.createGain(); trem.gain.value = 0.85;
      var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.18;
      var lfoG = ctx.createGain(); lfoG.gain.value = 0.12;
      lfo.connect(lfoG); lfoG.connect(trem.gain); lfo.start();
      rlp.connect(trem); trem.connect(out); out.connect(master);
      var voices = [];
      for (var v = 0; v < 4; v++) {
        var osc = ctx.createOscillator(); osc.type = v === 3 ? 'sine' : 'triangle';
        var vg = ctx.createGain(); vg.gain.value = v === 3 ? 0.5 : 0.22;
        osc.connect(vg); vg.connect(rlp); osc.start();
        voices.push(osc);
      }
      var hush = noiseSource(ctx), hg = ctx.createGain(); hg.gain.value = 0.035;
      var hbp = ctx.createBiquadFilter(); hbp.type = 'bandpass'; hbp.frequency.value = 3200; hbp.Q.value = 0.8;
      hush.connect(hbp); hbp.connect(hg); hg.connect(out);
      snd.radioN = { gain: out, voices: voices, chord: -1, nextAt: 0 };
      return ctx;
    } catch (e) { return null; }
  }

  function ramp(param, value, t) {
    if (!snd.ctx) return;
    try { param.setTargetAtTime(value, snd.ctx.currentTime, t || 0.25); } catch (e) {}
  }

  // Called from the frame loop; cheap, only touches audio params.
  function updateSound(now) {
    if (!snd.ctx) return;
    var ctx = snd.ctx, active = st.open && !document.hidden;
    if (snd.eng) {
      var mph = Math.abs(st.speed) * 2.23694;
      var on = active && snd.engine && st.phase !== 'pick';
      var P = engineProfile();
      if (!eng.ready && !eng.failed) setupEngineNode(ctx);
      if (eng.ready) {
        var thr = clamp(st.gasNow || 0, 0, 1);
        var dtS = snd.lastUpd ? Math.min(0.1, Math.max(0.005, (now - snd.lastUpd) / 1000)) : 0.016;
        snd.lastUpd = now;
        var slip = Math.abs((st.vx || 0) * Math.cos(st.heading) - (st.vy || 0) * Math.sin(st.heading));
        var slipping = !!(st.drifting || st.wheelspin) || (st.driftAmt || 0) > 0.25 || (mph > 11 && (slip > 3.2 || (st.keys && st.keys[' '])));
        // Sporty cars can spin their wheels just as they launch at full throttle.
        if (!slipping && P.box.pops && mph > 2 && mph < 12 && thr > 0.92 && eng.gear === 0) slipping = vehicle().grip < 0.8;
        var top = vehicle().speed * 160;
        var rpm = engineRpm(mph, thr, dtS, P, !!slipping, !!st.braking, top);
        // Load: throttle plus speed; off-throttle at speed is overrun.
        var load = clamp(thr * 0.8 + 0.2 * mph / 160, 0, 1);
        var soundThr = thr;
        if (eng.shiftDir > 0 && eng.shiftAge < P.box.cut) {
          var cut = 1 - P.box.dip * Math.sin(Math.PI * eng.shiftAge / P.box.cut);
          load *= cut;
        } else if (eng.shiftDir < 0 && eng.shiftAge < 0.18) {
          soundThr = Math.max(soundThr, P.box.blip > 0.03 ? 0.65 : 0.25);
          load = Math.max(load, soundThr * 0.65);
        }
        var crackle = engineCrackle(thr, mph, dtS, P);
        // Kept under the lo-fi radio: engine sits around the radio level, a bit louder on throttle.
        var lvl = on ? P.lvl * (0.16 + 0.16 * load + 0.05 * mph / 160) * (snd.radio ? 0.8 : 1) : 0;
        sendEngine(rpm, soundThr, load, lvl, crackle);
        ramp(snd.eng.gain.gain, eng.ready ? 1 : 0, 0.08);
      } else {
        // Fallback: original tones if neither engine synth could start.
        var lvl0 = on ? 0.035 + 0.075 * clamp(mph / 160, 0, 1) : 0;
        ramp(snd.eng.gain.gain, lvl0, 0.12);
      }
    }
    if (snd.rainN) ramp(snd.rainN.gain.gain, (active && snd.rain && snd.raining) ? 0.07 : 0, 0.6);
    if (snd.radioN) {
      var on = active && snd.radio;
      ramp(snd.radioN.gain.gain, on ? 0.05 : 0, 0.5);
      if (on && ctx.currentTime >= snd.radioN.nextAt) {
        // Fmaj7, Dm7, Bbmaj7, C6 — slow, four bars-ish each.
        var chords = [[174.61, 220.00, 261.63, 329.63], [146.83, 174.61, 220.00, 261.63], [116.54, 146.83, 174.61, 220.00], [130.81, 164.81, 196.00, 220.00]];
        snd.radioN.chord = (snd.radioN.chord + 1) % chords.length;
        var ch = chords[snd.radioN.chord];
        snd.radioN.voices.forEach(function(osc, i) { try { osc.frequency.setTargetAtTime(ch[i], ctx.currentTime, 0.08); } catch (e) {} });
        snd.radioN.nextAt = ctx.currentTime + 6.4;
      }
    }
  }
  function soundWeather(raining) { snd.raining = !!raining; }

  // Big storm: a soft thunder roll after each lightning flash, only if Rain sound is on.
  function thunderRoll(delay) {
    var ctx = snd.ctx;
    if (!ctx || !snd.rain || !st.open || document.hidden || ctx.state !== 'running') return;
    try {
      var t0 = ctx.currentTime + delay;
      var src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(160, t0); lp.frequency.exponentialRampToValueAtTime(55, t0 + 2.6);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.18);
      g.gain.exponentialRampToValueAtTime(0.08, t0 + 0.7);
      g.gain.exponentialRampToValueAtTime(0.14, t0 + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.0);
      src.connect(lp); lp.connect(g); g.connect(snd.master);
      src.start(t0); src.stop(t0 + 3.1);
    } catch (e) {}
  }

  // The game script loads after the unlock taps, so a context created at open can start suspended.
  // Resume it on the next touch or key press, and after the app comes back to the foreground.
  function resumeAudio() {
    var ctx = snd.ctx;
    if (!ctx || !soundAny()) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      try { var p = ctx.resume(); if (p && p.catch) p.catch(function() {}); } catch (e) {}
    }
  }
  var audioGestureHooked = false;
  function hookAudioGestures() {
    if (audioGestureHooked) return;
    audioGestureHooked = true;
    var h = function() { if (st.open && snd.ctx) resumeAudio(); };
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(function(ev) {
      window.addEventListener(ev, h, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', function() { if (!document.hidden && st.open) resumeAudio(); });
    window.addEventListener('pageshow', function() { if (st.open) resumeAudio(); });
  }

  function stopSound() {
    if (!snd.ctx) return;
    if (snd.eng) ramp(snd.eng.gain.gain, 0, 0.08);
    if (snd.rainN) ramp(snd.rainN.gain.gain, 0, 0.08);
    if (snd.radioN) ramp(snd.radioN.gain.gain, 0, 0.08);
    var ctx = snd.ctx;
    setTimeout(function() { if (!st.open && ctx.state === 'running') { try { ctx.suspend(); } catch (e) {} } }, 400);
  }

  function setSound(which, on) {
    if (['engine', 'rain', 'radio'].indexOf(which) === -1) return;
    snd[which] = !!on;
    saveSoundPrefs();
    if (snd[which]) { ensureAudio(); resumeAudio(); }
    updateSound(performance.now());
    refreshSoundToggles();
  }
  function refreshSoundToggles() {
    if (!st.garageEl) return;
    st.garageEl.querySelectorAll('[data-sound]').forEach(function(b) {
      b.setAttribute('aria-checked', String(!!snd[b.getAttribute('data-sound')]));
    });
  }
  function buildSoundToggles(panel) {
    var wrap = document.createElement('div');
    wrap.className = 'cd-sound';
    wrap.innerHTML = '<div class="cd-sound-label">Sound</div>';
    [['engine', 'Engine'], ['rain', 'Rain'], ['radio', 'Lo-fi radio']].forEach(function(item) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cd-sound-row'; b.setAttribute('role', 'switch');
      b.setAttribute('data-sound', item[0]); b.setAttribute('aria-checked', 'false');
      b.innerHTML = '<span>' + item[1] + '</span><span class="cd-switch" aria-hidden="true"></span>';
      b.addEventListener('click', function() { setSound(item[0], !snd[item[0]]); });
      wrap.appendChild(b);
    });
    panel.appendChild(wrap);
    refreshSoundToggles();
    buildWeatherControl(panel);
  }

  function setGameWeather(mode, kind) {
    gwx.mode = mode === 'manual' ? 'manual' : 'auto';
    if (GAME_WX_KINDS.indexOf(kind) !== -1) gwx.kind = kind;
    saveGameWeather();
    gwCache.dirty = true;
    gr.checkAt = -1e9;
    publishGameWeather();
    refreshWeatherControl();
  }
  function refreshWeatherControl() {
    if (!st.garageEl) return;
    var root = st.garageEl.querySelector('.cd-weather');
    if (!root) return;
    root.querySelectorAll('[data-wxmode]').forEach(function(b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-wxmode') === gwx.mode));
    });
    var kinds = root.querySelector('.cd-wx-kinds');
    kinds.hidden = gwx.mode !== 'manual';
    kinds.querySelectorAll('[data-wx]').forEach(function(b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-wx') === gwx.kind));
    });
    var note = root.querySelector('.cd-wx-note');
    var live = liveGameWeather();
    var names = { clear: 'clear', rain: 'rain', snow: 'snow', fog: 'fog', storm: 'storm' };
    note.textContent = gwx.mode === 'auto' ? 'Following live weather · now ' + names[live] : '';
  }
  function buildWeatherControl(panel) {
    var wrap = document.createElement('div');
    wrap.className = 'cd-sound cd-weather';
    wrap.innerHTML = '<div class="cd-sound-label">Weather</div>' +
      '<div class="cd-wx-seg" role="radiogroup" aria-label="Weather mode">' +
      '<button type="button" role="radio" data-wxmode="auto">Auto</button>' +
      '<button type="button" role="radio" data-wxmode="manual">Manual</button></div>' +
      '<div class="cd-wx-kinds" role="radiogroup" aria-label="Weather" hidden>' +
      [['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow'], ['fog', 'Fog'], ['storm', 'Big storm']].map(function(it) {
        return '<button type="button" role="radio" data-wx="' + it[0] + '">' + it[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="cd-wx-note"></div>';
    wrap.addEventListener('click', function(e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-wxmode')) {
        var m = b.getAttribute('data-wxmode');
        // Switching to Manual starts from whatever the live weather is now.
        setGameWeather(m, m === 'manual' && gwx.mode === 'auto' ? liveGameWeather() : gwx.kind);
      } else if (b.hasAttribute('data-wx')) {
        setGameWeather('manual', b.getAttribute('data-wx'));
      }
    });
    panel.appendChild(wrap);
    refreshWeatherControl();
  }

  var GAME_BUILDINGS = 'castle-drive-buildings';
  function ensureGameBuildings(m, now, force) {
    if (!force && now - st.buildingCheckAt < 700) return;
    st.buildingCheckAt = now;
    try {
      var night = isNightMode();
      if (!st.savedBuildings) {
        st.savedBuildings = {
          originalVisibility: m.getLayer('3d-buildings') ? (m.getLayoutProperty('3d-buildings','visibility') || 'visible') : undefined
        };
      }
      if (!m.getLayer(GAME_BUILDINGS)) {
        var original = m.getLayer('3d-buildings');
        var src = original && original.source;
        if (!src) {
          var full = m.getStyle();
          src = full && full.sources ? Object.keys(full.sources).find(function(k) { return full.sources[k].type === 'vector'; }) : null;
        }
        if (!src) return;
        var layers = (m.style && m.style._order) || [];
        var label = layers.find(function(id) { var l=m.getLayer(id); return l && l.type==='symbol'; });
        m.addLayer({
          id: GAME_BUILDINGS, type:'fill-extrusion', source:src, 'source-layer': original ? (original.sourceLayer || 'building') : 'building',
          minzoom:14,
          paint:{
            'fill-extrusion-color':night?'#51402D':'#D8CEBC',
            'fill-extrusion-height': original ? (m.getPaintProperty('3d-buildings','fill-extrusion-height') || 10) : ['coalesce',['get','render_height'],['get','height'],10],
            'fill-extrusion-opacity':.95
          }
        },label);
      }
      var color=night?'#625039':'#D8CEBC';
      if(m.getPaintProperty(GAME_BUILDINGS,'fill-extrusion-color')!==color)m.setPaintProperty(GAME_BUILDINGS,'fill-extrusion-color',color);
      if(m.getLayoutProperty(GAME_BUILDINGS,'visibility')==='none')m.setLayoutProperty(GAME_BUILDINGS,'visibility','visible');
      if(m.getLayer('3d-buildings') && m.getLayoutProperty('3d-buildings','visibility')!=='none') {
        st.savedBuildings.originalVisibility='visible';
        m.setLayoutProperty('3d-buildings','visibility','none');
      }
    } catch(e) {}
  }
  function restoreGameBuildings(m) {
    var b=st.savedBuildings;
    st.savedBuildings=null;
    if(!b)return;
    try {
      if(m.getLayer(GAME_BUILDINGS))m.removeLayer(GAME_BUILDINGS);
      if(m.getLayer('3d-buildings') && b.originalVisibility!==undefined)
        m.setLayoutProperty('3d-buildings','visibility',b.originalVisibility);
    }catch(e){}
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
    restoreGameRoads(m);
    stopSound();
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
      '    <button type="button" class="cd-btn cd-garage-toggle" id="cdGarageBtn" title="Choose a car" aria-label="Choose a car and paint" aria-expanded="false">•••</button>',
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
    var w = st.viewW || window.innerWidth;
    var h = st.viewH || window.innerHeight;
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
      st.steerSmooth = 0;
      snapCarToRoad(m, true);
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
    var lookup = (typeof window.CastlePlaceLookup === 'function') ? window.CastlePlaceLookup(q, 4) : Promise.resolve([]);
    lookup
      .then(function(list) {
        if (st.phase !== 'pick' || !st.pickResults) return;
        st.pickResults.innerHTML = '';
        (list || []).forEach(function(x) {
          if (!x || !x.label || !isFinite(x.lon) || !isFinite(x.lat)) return;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cd-pick-res-btn';
          btn.textContent = x.label;
          btn.addEventListener('click', function() {
            var m = getMap();
            if (m) m.flyTo({ center: [x.lon, x.lat], zoom: 16, pitch: 0, duration: 600 });
            st.pickResults.innerHTML = '';
          });
          st.pickResults.appendChild(btn);
        });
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

  function resetInputs() {
    st.keys = {};
    st.stick = { active:false, id:null, dx:0, dy:0 };
    st.pedal.gas=false; st.pedal.brake=false;
    st.extInput=null;
    if(st.gasEl)st.gasEl.classList.remove('pressed');
    if(st.brakeEl)st.brakeEl.classList.remove('pressed');
    updateKnobVisual();
  }
  function setGarageOpen(on) {
    if(!st.open || !st.garageEl)return;
    if(on && st.phase!=='drive')return;
    on=!!on;
    if(on===!!st.garageOpen)return;
    st.garageOpen=on;
    st.overlay.classList.toggle('cd-garage-open',on);
    st.garageEl.setAttribute('aria-hidden',on?'false':'true');
    st.overlay.querySelector('#cdGarageBtn').setAttribute('aria-expanded',on?'true':'false');
    resetInputs();
    if(on){ refreshGarage(); loadGameWeather(); refreshWeatherControl(); }
  }
  function refreshGarage() {
    var root=st.garageEl;
    if(!root)return;
    root.querySelectorAll('[data-car]').forEach(function(btn) {
      var kind=btn.getAttribute('data-car');
      btn.setAttribute('aria-checked',String(kind===garage.car));
      var c=btn.querySelector('canvas');
      c.width=180;c.height=132;
      var ctx=c.getContext('2d');
      drawModel(ctx,90,78,kind,paintColor(),57,2.15,0,0,true);
    });
    root.querySelectorAll('[data-paint]').forEach(function(btn) {
      btn.setAttribute('aria-checked',String(btn.getAttribute('data-paint')===garage.paint));
    });
    var p=PAINTS.find(function(item){return item.id===garage.paint;});
    root.querySelector('.cd-garage-note').textContent=vehicle().name+' · '+vehicle().note;
    root.querySelector('.cd-paint-label').textContent='Paint · '+(p?p.name:'Match theme');
  }
  function buildGarage() {
    var root=document.createElement('div');
    root.className='cd-garage-backdrop';
    root.id='cdGarage';
    root.setAttribute('aria-hidden','true');
    var panel=document.createElement('div');
    panel.className='cd-garage';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label','Garage');
    panel.innerHTML='<div class="cd-garage-head"><div class="cd-garage-title">Garage</div><button type="button" class="cd-garage-done" id="cdGarageDone">Done</button></div><div class="cd-garage-grid" role="radiogroup" aria-label="Car type"></div><div class="cd-garage-note"></div><div class="cd-paint-label"></div><div class="cd-paints" role="radiogroup" aria-label="Paint color"></div>';
    var grid=panel.querySelector('.cd-garage-grid');
    Object.keys(CARS).forEach(function(kind) {
      var b=document.createElement('button');
      b.type='button';b.className='cd-car-option';b.setAttribute('data-car',kind);
      b.setAttribute('role','radio');b.setAttribute('aria-label',CARS[kind].name);
      b.appendChild(document.createElement('canvas'));
      var label=document.createElement('span');label.textContent=CARS[kind].name;b.appendChild(label);
      b.addEventListener('click',function(){setGarage(kind,null);});
      grid.appendChild(b);
    });
    var paints=panel.querySelector('.cd-paints');
    PAINTS.forEach(function(p) {
      var b=document.createElement('button');
      b.type='button';b.className='cd-paint';b.setAttribute('data-paint',p.id);
      b.setAttribute('role','radio');b.setAttribute('aria-label',p.name);b.title=p.name;
      var sw=document.createElement('span');
      sw.style.background=p.color||'linear-gradient(135deg,#292520 50%,#C8A45D 50%)';
      b.appendChild(sw);
      b.addEventListener('click',function(){setGarage(null,p.id);});
      paints.appendChild(b);
    });
    buildSoundToggles(panel);
    root.appendChild(panel);
    root.addEventListener('click',function(e){if(e.target===root)setGarageOpen(false);});
    st.overlay.appendChild(root);
    st.garageEl=root;
    st.overlay.querySelector('#cdGarageBtn').addEventListener('click',function(e){e.stopPropagation();setGarageOpen(!st.garageOpen);});
    root.querySelector('#cdGarageDone').addEventListener('click',function(){setGarageOpen(false);});
  }

  function bindDomEvents() {
    buildGarage();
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
    if(st.garageOpen) {
      if(e.key==='Escape'){e.preventDefault();setGarageOpen(false);}
      e.stopPropagation();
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
    // Road state comes from the cached corridor set (no per-frame feature queries).
    if (roads.ready) {
      var rp = toLocal(st.lng, st.lat);
      st.onRoad = onRoadAt(rp[0], rp[1]);
    } else {
      st.onRoad = true;
    }
    if (st.roadEl) {
      var off = !st.onRoad;
      if (st.roadOff !== off) { st.roadOff = off; st.roadEl.classList.toggle('off', off); }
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

    // Sample points on cached road segments (no viewport feature query).
    var candidates = [];
    if (roads.ready && roads.segs.length) {
      for (var ci = 0; ci < 24; ci++) {
        var sg = roads.segs[Math.floor(Math.random() * roads.segs.length)];
        var u = Math.random();
        candidates.push(fromLocal(sg.ax + (sg.bx - sg.ax) * u, sg.ay + (sg.by - sg.ay) * u));
      }
    }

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

  /* ---- Streets only: local road corridors from the vector tiles ---- */
  // Corridor widths (m), a little wider than the pavement so intersections and
  // divided-road gaps stay connected while houses and grass stay out of reach.
  var ROAD_WIDTH = { motorway: 18, trunk: 16, primary: 14, secondary: 12.5, tertiary: 11.5, minor: 10, residential: 10,
    unclassified: 10, living_street: 9, service: 7, road: 10, busway: 9 };
  var roads = { segs: [], refLng: null, refLat: null, kx: 1, at: 0, ready: false, count: 0, curbHits: 0, bumpAt: 0,
    grid: null, cell: 40, pending: false, builds: 0, buildMs: 0 };

  function roadSourceId(m) {
    var l = m.getLayer('3d-buildings') || m.getLayer(GAME_BUILDINGS);
    if (l && l.source) return l.source;
    try {
      var st2 = m.getStyle();
      var k = st2 && st2.sources ? Object.keys(st2.sources).find(function(s) { return st2.sources[s].type === 'vector'; }) : null;
      return k || null;
    } catch (e) { return null; }
  }

  function refreshRoads(m, now, force) {
    if (!force && roads.ready) {
      // Rebuild only when the car nears the edge of the cached area, and do it off the frame.
      var pc = toLocal(st.lng, st.lat);
      if (Math.hypot(pc[0], pc[1]) < 380) return;
      scheduleRoadRebuild(m);
      return;
    }
    if (!force && now - roads.at < 450) return;
    buildRoads(m, now);
  }

  function scheduleRoadRebuild(m) {
    if (roads.pending) return;
    roads.pending = true;
    var run = function() {
      roads.pending = false;
      if (!st.open) return;
      var mm = getMap();
      if (mm) buildRoads(mm, performance.now());
    };
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 300 });
    else setTimeout(run, 0);
  }

  function buildGrid(segs) {
    var grid = new Map(), cell = roads.cell;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i], pad = s.hw / 2 + 1;
      var x0 = Math.floor((Math.min(s.ax, s.bx) - pad) / cell), x1 = Math.floor((Math.max(s.ax, s.bx) + pad) / cell);
      var y0 = Math.floor((Math.min(s.ay, s.by) - pad) / cell), y1 = Math.floor((Math.max(s.ay, s.by) + pad) / cell);
      for (var gx = x0; gx <= x1; gx++) for (var gy = y0; gy <= y1; gy++) {
        var key = gx + ',' + gy;
        var arr = grid.get(key);
        if (arr) arr.push(i); else grid.set(key, [i]);
      }
    }
    roads.grid = grid;
  }

  var gridScratch = [];
  function gridNear(x, y) {
    gridScratch.length = 0;
    if (!roads.grid) return gridScratch;
    var cell = roads.cell, gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (var ix = gx - 1; ix <= gx + 1; ix++) for (var iy = gy - 1; iy <= gy + 1; iy++) {
      var arr = roads.grid.get(ix + ',' + iy);
      if (arr) for (var k = 0; k < arr.length; k++) if (gridScratch.indexOf(arr[k]) < 0) gridScratch.push(arr[k]);
    }
    return gridScratch;
  }

  function buildRoads(m, now) {
    var t0 = performance.now();
    roads.at = now;
    var src = roadSourceId(m);
    if (!src) return;
    var feats;
    try { feats = m.querySourceFeatures(src, { sourceLayer: 'transportation' }); } catch (e) { return; }
    if (!feats || !feats.length) return;
    var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
    var kx = 111320 * cosLat, ky = 111320;
    var segs = [], seen = {};
    for (var i = 0; i < feats.length; i++) {
      var ft = feats[i], g = ft.geometry, pr = ft.properties || {};
      if (!g) continue;
      var cls = pr['class'] || '';
      var hw = ROAD_WIDTH[cls];
      if (!hw) continue;
      var lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      for (var j = 0; j < lines.length; j++) {
        var ln = lines[j];
        for (var k = 0; k < ln.length - 1; k++) {
          var p = ln[k], q = ln[k + 1];
          var ax = (p[0] - st.lng) * kx, ay = (p[1] - st.lat) * ky;
          var bx = (q[0] - st.lng) * kx, by = (q[1] - st.lat) * ky;
          if (Math.min(ax, bx) > 700 || Math.max(ax, bx) < -700 || Math.min(ay, by) > 700 || Math.max(ay, by) < -700) continue;
          var key = Math.round(ax * 2) + ',' + Math.round(ay * 2) + ',' + Math.round(bx * 2) + ',' + Math.round(by * 2);
          if (seen[key]) continue;
          seen[key] = 1;
          segs.push({ ax: ax, ay: ay, bx: bx, by: by, hw: hw, cls: cls });
        }
      }
    }
    if (!segs.length) return;
    roads.segs = segs;
    roads.refLng = st.lng; roads.refLat = st.lat; roads.kx = kx;
    roads.ready = true;
    roads.count = segs.length;
    buildGrid(segs);
    roads.builds++;
    roads.buildMs += performance.now() - t0;
  }

  function roadDebug() {
    var p = toLocal(st.lng, st.lat);
    var n = nearestSeg(p[0], p[1], 3000);
    return n ? { d: +n.d.toFixed(2), hw: n.s.hw, cls: n.s.cls, x: +p[0].toFixed(2), y: +p[1].toFixed(2) } : null;
  }
  function toLocal(lng, lat) {
    return [(lng - roads.refLng) * roads.kx, (lat - roads.refLat) * 111320];
  }
  function fromLocal(x, y) {
    return [wrapLng(roads.refLng + x / roads.kx), clamp(roads.refLat + y / 111320, -82, 82)];
  }

  function nearestSeg(x, y, maxDist) {
    if (roads.grid && !maxDist) {
      var g = nearestSegGrid(x, y);
      if (g) return g;
    }
    return nearestSegScan(x, y, maxDist);
  }
  function nearestSegGrid(x, y) {
    var cell = roads.cell, gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    var best = null, seen = new Set();
    for (var ring = 0; ring <= 4; ring++) {
      for (var ix = gx - ring; ix <= gx + ring; ix++) for (var iy = gy - ring; iy <= gy + ring; iy++) {
        if (Math.max(Math.abs(ix - gx), Math.abs(iy - gy)) !== ring) continue;
        var arr = roads.grid.get(ix + ',' + iy);
        if (!arr) continue;
        for (var k = 0; k < arr.length; k++) {
          var i = arr[k];
          if (seen.has(i)) continue;
          seen.add(i);
          var s = roads.segs[i];
          var dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
          var u = l2 > 0 ? clamp(((x - s.ax) * dx + (y - s.ay) * dy) / l2, 0, 1) : 0;
          var px = s.ax + u * dx, py = s.ay + u * dy;
          var d = Math.hypot(x - px, y - py);
          if (!best || d - s.hw / 2 < best.d - best.s.hw / 2) best = { d: d, px: px, py: py, s: s, u: u };
        }
      }
      if (best && best.d <= ring * cell) return best;
    }
    return best && best.d <= 4 * cell ? best : null;
  }
  function nearestSegScan(x, y, maxDist) {
    var best = null;
    var lim = maxDist || 400;
    for (var i = 0; i < roads.segs.length; i++) {
      var s = roads.segs[i];
      if (x < Math.min(s.ax, s.bx) - lim || x > Math.max(s.ax, s.bx) + lim || y < Math.min(s.ay, s.by) - lim || y > Math.max(s.ay, s.by) + lim) continue;
      var dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
      var u = l2 > 0 ? clamp(((x - s.ax) * dx + (y - s.ay) * dy) / l2, 0, 1) : 0;
      var px = s.ax + u * dx, py = s.ay + u * dy;
      var d = Math.hypot(x - px, y - py);
      if (!best || d - s.hw / 2 < best.d - best.s.hw / 2) best = { d: d, px: px, py: py, s: s, u: u };
    }
    return best;
  }
  function onRoadAt(x, y) {
    var cand = roads.grid ? gridNear(x, y).slice() : null;
    var total = cand ? cand.length : roads.segs.length;
    for (var ci = 0; ci < total; ci++) {
      var i = cand ? cand[ci] : ci;
      var s = roads.segs[i];
      var r = s.hw / 2 + 0.15;
      if (x < Math.min(s.ax, s.bx) - r || x > Math.max(s.ax, s.bx) + r || y < Math.min(s.ay, s.by) - r || y > Math.max(s.ay, s.by) + r) continue;
      var dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
      var u = l2 > 0 ? clamp(((x - s.ax) * dx + (y - s.ay) * dy) / l2, 0, 1) : 0;
      var ddx = x - s.ax - u * dx, ddy = y - s.ay - u * dy;
      if (ddx * ddx + ddy * ddy <= r * r) return true;
    }
    return false;
  }
  function snapLocal(x, y) {
    var n = nearestSeg(x, y, 3000);
    if (!n) return null;
    return { x: n.px, y: n.py, d: n.d, heading: Math.atan2(n.s.bx - n.s.ax, n.s.by - n.s.ay), cls: n.s.cls };
  }
  function snapCarToRoad(m, alignHeading) {
    refreshRoads(m, performance.now(), true);
    if (!roads.ready) { st.pendingSnap = true; st.pendingSnapHeading = alignHeading; return false; }
    var p = toLocal(st.lng, st.lat);
    var s = snapLocal(p[0], p[1]);
    if (!s) return false;
    var ll = fromLocal(s.x, s.y);
    st.lng = ll[0]; st.lat = ll[1];
    if (alignHeading) {
      var h1 = s.heading, h2 = normAngle(s.heading + Math.PI);
      st.heading = Math.abs(normAngle(h1 - st.heading)) <= Math.abs(normAngle(h2 - st.heading)) ? h1 : h2;
      if (st.cameraMode === 'car') st.camBearing = st.heading * 180 / Math.PI;
      st.bearingVelocity = 0;
    }
    st.pendingSnap = false;
    st.speed = 0; st.vx = 0; st.vy = 0;
    return true;
  }

  // Nearest road segment whose direction is close to the heading.
  function alignedRoad(x, y, heading, maxDist) {
    var hx = Math.sin(heading), hy = Math.cos(heading);
    var best = null;
    for (var i = 0; i < roads.segs.length; i++) {
      var s = roads.segs[i];
      var dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
      if (!l2) continue;
      var l = Math.sqrt(l2);
      var align = (dx / l) * hx + (dy / l) * hy;
      if (Math.abs(align) < 0.75) continue;
      var u = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / l2, 0, 1);
      var px = s.ax + u * dx, py = s.ay + u * dy;
      var d = Math.hypot(x - px, y - py);
      if (d > (maxDist || 16)) continue;
      if (!best || d < best.d) best = { d: d, px: px, py: py, s: s, dir: align >= 0 ? Math.atan2(dx, dy) : Math.atan2(-dx, -dy) };
    }
    return best;
  }

  // A short gap between road segments (or a side-street mouth) still counts as road
  // when the road continues a little farther along the direction of travel.
  function alignedRoadAt(x, y, hx, hy) {
    for (var i = 0; i < roads.segs.length; i++) {
      var s = roads.segs[i];
      var r = s.hw / 2 + 0.15;
      if (x < Math.min(s.ax, s.bx) - r || x > Math.max(s.ax, s.bx) + r || y < Math.min(s.ay, s.by) - r || y > Math.max(s.ay, s.by) + r) continue;
      var dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
      if (!l2) continue;
      var l = Math.sqrt(l2);
      if (Math.abs((dx / l) * hx + (dy / l) * hy) < 0.7) continue;
      var u = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / l2, 0, 1);
      var ddx = x - s.ax - u * dx, ddy = y - s.ay - u * dy;
      if (ddx * ddx + ddy * ddy <= r * r) return true;
    }
    return false;
  }

  // A short gap between segments of the road being driven still counts as road
  // when that same road continues a little farther ahead. A cross street ahead
  // does not count, so driving into a T intersection still stops at the curb.
  function nearAlignedCenter(x, y, dx, dy) {
    var len = Math.hypot(dx, dy);
    if (len < 0.0001) return false;
    var hx = dx / len, hy = dy / len;
    for (var i = 0; i < roads.segs.length; i++) {
      var s = roads.segs[i];
      var sx = s.bx - s.ax, sy = s.by - s.ay, l2 = sx * sx + sy * sy;
      if (!l2) continue;
      var l = Math.sqrt(l2);
      if (Math.abs((sx / l) * hx + (sy / l) * hy) < 0.7) continue;
      var u = ((x - s.ax) * sx + (y - s.ay) * sy) / l2;
      if (u < -0.15 || u > 1.15) continue;
      var px = s.ax + clamp(u, 0, 1) * sx, py = s.ay + clamp(u, 0, 1) * sy;
      if (Math.hypot(x - px, y - py) <= s.hw / 2 + 1.2) return true;
    }
    return false;
  }

  function roadContinuesAhead(x, y, dx, dy) {
    var len = Math.hypot(dx, dy);
    if (len < 0.0001) return false;
    var ux = dx / len, uy = dy / len;
    for (var d = 1.5; d <= 12; d += 1.5) {
      if (alignedRoadAt(x + ux * d, y + uy * d, ux, uy)) return true;
    }
    return false;
  }

  function constrainToRoads(x0, y0, x1, y1) {
    if (onRoadAt(x1, y1)) return [x1, y1, false];
    if (roadContinuesAhead(x1, y1, x1 - x0, y1 - y0) && nearAlignedCenter(x1, y1, x1 - x0, y1 - y0)) return [x1, y1, false];
    if (!onRoadAt(x0, y0)) {
      if (roadContinuesAhead(x1, y1, x1 - x0, y1 - y0) && nearAlignedCenter(x1, y1, x1 - x0, y1 - y0)) return [x1, y1, false];
      var n = nearestSeg(x0, y0, 3000);
      if (!n) return [x0, y0, false];
      var r = n.s.hw / 2;
      if (n.d <= r + 0.15) return [x0, y0, false];
      var frac = (n.d - r) / n.d;
      return [x0 + (n.px - x0) * frac, y0 + (n.py - y0) * frac, false];
    }
    var lo = 0, hi = 1;
    for (var i = 0; i < 9; i++) {
      var mid = (lo + hi) / 2;
      if (onRoadAt(x0 + (x1 - x0) * mid, y0 + (y1 - y0) * mid)) lo = mid; else hi = mid;
    }
    var cx = x0 + (x1 - x0) * lo, cy = y0 + (y1 - y0) * lo;
    var rx = (x1 - x0) * (1 - lo), ry = (y1 - y0) * (1 - lo);
    var bestX = cx, bestY = cy, bestLen = 0;
    var tries = [[cx + rx, cy + ry]];
    // Slide along the curb: follow the direction of the nearest road.
    var ns = nearestSeg(cx, cy, 60);
    if (ns) {
      var tx = ns.s.bx - ns.s.ax, ty = ns.s.by - ns.s.ay, tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      var along = rx * tx + ry * ty;
      tries.push([cx + tx * along, cy + ty * along]);
    }
    tries.push([cx + rx, cy], [cx, cy + ry]);
    for (var k = 0; k < tries.length; k++) {
      var tx2 = tries[k][0], ty2 = tries[k][1];
      var l2 = 0, h2 = 1;
      if (onRoadAt(tx2, ty2)) l2 = 1;
      else {
        for (var q = 0; q < 7; q++) {
          var m2 = (l2 + h2) / 2;
          if (onRoadAt(cx + (tx2 - cx) * m2, cy + (ty2 - cy) * m2)) l2 = m2; else h2 = m2;
        }
      }
      var sx = cx + (tx2 - cx) * l2, sy = cy + (ty2 - cy) * l2;
      var sl = Math.hypot(sx - cx, sy - cy);
      if (sl > bestLen + 0.001) { bestLen = sl; bestX = sx; bestY = sy; }
    }
    return [bestX, bestY, true];
  }

  function steerCurve(x) {
    var dz = 0.08;
    var a = Math.abs(x);
    if (a <= dz) return 0;
    var n = (a - dz) / (1 - dz);
    var e = 0.6 * n + 0.4 * n * n * n;
    return (x < 0 ? -1 : 1) * e;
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
      if (st.cameraMode === 'north') {
        if (Math.abs(sdx) > 0.12) steer = clamp(steer + sdx, -1, 1);
        var fwd = sdx * Math.sin(st.heading) + (-sdy) * Math.cos(st.heading);
        if (!st.pedal.brake && smag > 0.18 && fwd > 0.1) gas = Math.max(gas, clamp(fwd, 0, 1));
        else if (smag > 0.3 && fwd < -0.35) brake = Math.max(brake, clamp(-fwd, 0, 1));
      } else {
        steer = clamp(steer + sdx, -1, 1);
        if (sdy < -0.15) gas = Math.max(gas, clamp((-sdy - 0.15) / 0.8, 0, 1));
        else if (sdy > 0.25) brake = Math.max(brake, clamp((sdy - 0.25) / 0.7, 0, 1));
      }
    }

    var steerTarget = steerCurve(steer);
    var steerRate = 14;
    var sStep = steerRate * dt;
    if (steerTarget === 0) sStep *= 1.6;
    st.steerSmooth += clamp(steerTarget - st.steerSmooth, -sStep, sStep);
    if (Math.abs(st.steerSmooth) < 0.002 && steerTarget === 0) st.steerSmooth = 0;
    steer = st.steerSmooth;

    if (st.cameraMode === 'car' && st.pedal.brake) gas = 0;
    st.braking = brake > 0.1 || handbrake;
    st.gasNow = gas;
    st.steerVisual += (steer - st.steerVisual) * Math.min(1, dt * 12);

    var handling = vehicle();
    var maxFwd = 71.53 * handling.speed; // fastest cars ~160 mph
    var maxRev = -6.0;
    var accel = 8.6 * handling.accel; // coupe 0-60 mph in ~3.5 s
    var brakeDecel = 9.5 * (.65 + .35 * handling.grip);
    var drag = 0.025; // light drag so the coupe can still reach ~160 mph

    if (gas > 0) {
      var headroom = clamp(1 - Math.max(0, st.speed) / maxFwd, 0, 1);
      st.speed += gas * accel * (0.35 + 0.65 * Math.sqrt(headroom)) * dt * (st.speed < 0 ? 1.6 : 1);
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

    // Yaw rate: ~95 deg/s at low speed, ~40 deg/s at 60 mph, easing to ~26 deg/s at 160 mph.
    var mphNow = Math.abs(st.speed) * 2.23694;
    var yawDeg = mphNow <= 10 ? 95 :
      mphNow <= 60 ? 95 - ((mphNow - 10) / 50) * 55 :
      Math.max(26, 40 - ((mphNow - 60) / 100) * 14);
    var speedFactor = clamp(Math.abs(st.speed) / 1.6, 0, 1);
    var dirSign = st.speed >= -0.05 ? 1 : -1;
    var turnRate = (yawDeg * Math.PI / 180) * (handbrake ? 1.25 : 1) * handling.turn * speedFactor * dirSign;
    st.yawRate = steer * turnRate;
    st.heading = normAngle(st.heading + st.yawRate * dt);

    // Arcade drift velocity blend
    var targetVx = Math.sin(st.heading) * st.speed;
    var targetVy = Math.cos(st.heading) * st.speed;
    var grip = (handbrake ? 2.4 : 7.5) * handling.grip;
    var blend = 1 - Math.exp(-grip * dt);
    st.vx += (targetVx - st.vx) * blend;
    st.vy += (targetVy - st.vy) * blend;

    // Lateral slip for subtle tire marks
    var slip = Math.abs(st.vx * Math.cos(st.heading) - st.vy * Math.sin(st.heading));
    if (slip > 3.2 && Math.abs(st.speed) > 7) {
      st.skids.push({ lng: st.lng, lat: st.lat, heading: st.heading, alpha: 0.42 });
      if (st.skids.length > 65) st.skids.shift();
    }
    for (var s = st.skids.length - 1; s >= 0; s--) {
      st.skids[s].alpha -= dt * 0.14;
      if (st.skids[s].alpha <= 0) st.skids.splice(s, 1);
    }

    // Gentle lane-keeping: with no steering, follow the road direction and ease toward its center.
    st.lanePull = null;
    if (roads.ready && Math.abs(steer) < 0.04 && Math.abs(st.speed) > 1.5 && !handbrake) {
      var lp = toLocal(st.lng, st.lat);
      var travelHeading = st.speed >= 0 ? st.heading : normAngle(st.heading + Math.PI);
      var ar = alignedRoad(lp[0], lp[1], travelHeading, 14);
      if (ar && ar.d < ar.s.hw / 2 + 1.5) {
        var hdiff = normAngle(ar.dir - travelHeading);
        if (Math.abs(hdiff) < 0.6) {
          var hEase = (1 - Math.exp(-dt * 2.4)) * hdiff;
          st.heading = normAngle(st.heading + hEase);
          st.vx = Math.sin(st.heading) * st.speed;
          st.vy = Math.cos(st.heading) * st.speed;
        }
        var pullAmt = 1 - Math.exp(-dt * 1.8);
        var prx = ar.px - lp[0], pry = ar.py - lp[1];
        var thx = Math.sin(travelHeading), thy = Math.cos(travelHeading);
        var palong = prx * thx + pry * thy;
        // Lateral only: never pull the car backward toward a segment end.
        st.lanePull = [(prx - palong * thx) * pullAmt, (pry - palong * thy) * pullAmt];
      }
    }

    // Move car in world coordinates: 1 deg lat = 111,320 m; 1 deg lng = 111,320 m * cos(lat).
    var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
    var nextLng = wrapLng(st.lng + (st.vx * dt) / (111320 * cosLat));
    var nextLat = clamp(st.lat + (st.vy * dt) / 111320, -82, 82);

    // Streets only.
    refreshRoads(m, now, false);
    st.curbHit = false;
    if (!roads.ready) {
      st.speed = 0; st.vx = 0; st.vy = 0;
    } else {
      if (st.pendingSnap) snapCarToRoad(m, st.pendingSnapHeading);
      var p0 = toLocal(st.lng, st.lat), p1 = toLocal(nextLng, nextLat);
      if (st.lanePull) {
        var lx = p1[0] + st.lanePull[0], ly = p1[1] + st.lanePull[1];
        if (onRoadAt(lx, ly)) p1 = [lx, ly];
      }
      var res = constrainToRoads(p0[0], p0[1], p1[0], p1[1]);
      if (res[2]) {
        st.curbHit = true;
        roads.curbHits++;
        roads.bumpAt = now;
        var movedX = res[0] - p0[0], movedY = res[1] - p0[1];
        var wantLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        var gotLen = Math.hypot(movedX, movedY);
        var keep = wantLen > 0.0001 ? clamp(gotLen / wantLen, 0, 1) : 0;
        // Glancing along the curb barely slows; hitting it head-on stops the car.
        // Only scrub speed when the car is pushing into the curb at an angle.
        var mvx = p1[0] - p0[0], mvy = p1[1] - p0[1];
        var mvl = Math.hypot(mvx, mvy) || 1;
        var into = 1 - keep;
        var factor = 1;
        if (keep < 0.35) factor = 0.12; // head-on into a curb stops the car
        else if (keep < 0.85 && into > 0.15) factor = 0.985; // angled push
        st.speed *= Math.pow(factor, dt / 0.05);
        st.vx = dt > 0 ? movedX / dt : 0;
        st.vy = dt > 0 ? movedY / dt : 0;
        if (Math.abs(st.speed) < 0.3 && keep < 0.2) { st.speed = 0; st.vx = 0; st.vy = 0; }
      }
      // If a glancing curb slide wedges the car at a side-street mouth, rejoin the
      // road that runs in the direction of travel instead of stopping in the gap.
      if (false && res[2] && Math.abs(st.speed) > 1.5) {
        var hx = Math.sin(st.heading) * (st.speed < 0 ? -1 : 1), hy = Math.cos(st.heading) * (st.speed < 0 ? -1 : 1);
        var movedNow = Math.hypot(res[0] - p0[0], res[1] - p0[1]);
        if (movedNow < Math.abs(st.speed) * dt * 0.5) {
          var bestA = null;
          for (var ai = 0; ai < roads.segs.length; ai++) {
            var sg = roads.segs[ai];
            var sdx = sg.bx - sg.ax, sdy = sg.by - sg.ay, sl2 = sdx * sdx + sdy * sdy;
            if (!sl2) continue;
            var su = clamp(((res[0] - sg.ax) * sdx + (res[1] - sg.ay) * sdy) / sl2, 0, 1);
            var spx = sg.ax + su * sdx, spy = sg.ay + su * sdy;
            var sd = Math.hypot(res[0] - spx, res[1] - spy);
            if (sd > 14) continue;
            var sl = Math.sqrt(sl2), align = Math.abs((sdx / sl) * hx + (sdy / sl) * hy);
            if (align < 0.8) continue;
            if (!bestA || sd < bestA.d) bestA = { d: sd, px: spx, py: spy };
          }
          if (bestA && bestA.d > 0.4) {
            var pull = Math.min(bestA.d, 2.5);
            var nx = res[0] + (bestA.px - res[0]) / bestA.d * pull;
            var ny = res[1] + (bestA.py - res[1]) / bestA.d * pull;
            var step = Math.min(Math.abs(st.speed) * dt, 3);
            nx += hx * step; ny += hy * step;
            var aheadOnAligned = false;
            for (var bi = 0; bi < roads.segs.length && !aheadOnAligned; bi++) {
              var bg = roads.segs[bi];
              var bdx = bg.bx - bg.ax, bdy = bg.by - bg.ay, bl2 = bdx * bdx + bdy * bdy;
              if (!bl2) continue;
              var bl = Math.sqrt(bl2);
              if (Math.abs((bdx / bl) * hx + (bdy / bl) * hy) < 0.8) continue;
              var bu = clamp(((nx - bg.ax) * bdx + (ny - bg.ay) * bdy) / bl2, 0, 1);
              var bd = Math.hypot(nx - (bg.ax + bu * bdx), ny - (bg.ay + bu * bdy));
              if (bd <= bg.hw / 2 + 0.15) aheadOnAligned = true;
            }
            if (aheadOnAligned && onRoadAt(nx, ny)) {
              res[0] = nx; res[1] = ny;
            }
          }
        }
      }
      var ll = fromLocal(res[0], res[1]);
      st.lng = ll[0]; st.lat = ll[1];
    }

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

    var accelNow = dt > 0 ? (st.speed - (st.prevSpeed || 0)) / dt : 0;
    st.prevSpeed = st.speed;
    st.accelFeel = (st.accelFeel || 0) + (Math.max(0, accelNow) - (st.accelFeel || 0)) * (1 - Math.exp(-dt * 4));

    updateCamera(dt, m, now);

    if (st.speedEl) {
      var mphText = String(Math.round(Math.abs(st.speed) * 2.23694));
      if (st.speedText !== mphText) { st.speedText = mphText; st.speedEl.textContent = mphText; }
    }

    checkRoadAndTerrain(m, now);
    spawnCoins(m, now);
  }

  function cameraTargets() {
    var chase = st.cameraMode === 'car';
    var speedPart = clamp(Math.abs(st.speed) / 71.53, 0, 1);
    // Zoom-out kick while accelerating hard, like a widening FOV.
    var kick = clamp((st.accelFeel || 0) / 9, 0, 1) * 0.38;
    return {
      bearing: chase ? st.heading * 180 / Math.PI : 0,
      // Lower and closer as speed builds.
      pitch: chase ? 57 - speedPart * 6 + (st.hasTerrain ? clamp(Math.abs(st.grade) * 12, 0, 3) : 0) :
        (st.hasTerrain ? clamp(12 + Math.abs(st.grade) * 38, 10, 26) : 0),
      zoom: chase ? 18.85 + speedPart * 0.3 - kick : 18.6 + speedPart * 0.2 - kick * 0.6,
      offset: chase ? 1 : 0
    };
  }
  function updateCamera(dt, m, now) {
    var target = cameraTargets();
    // Critically damped follow: shortest turn, continuous angular velocity.
    var diff = ((target.bearing - st.camBearing + 540) % 360) - 180;
    var omega = 9.5;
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

  function cacheViewport(m) {
    st.viewW = window.innerWidth;
    st.viewH = window.innerHeight;
    try { st.containerH = m && m.getContainer ? m.getContainer().clientHeight : st.viewH; } catch (e) { st.containerH = st.viewH; }
  }

  // While the game is open, ignore camera jumps from the app's own follow loop,
  // which otherwise fights the chase camera and doubles map work.
  function guardMapJumps(m) {
    if (!m || m.__cdJumpGuard) return;
    var orig = m.jumpTo;
    m.__cdJumpOrig = orig;
    m.jumpTo = function() {
      // Allow only the game's own camera update, and not a nested jump from a move handler.
      if (st.open && st.phase !== 'pick' && (!st.gameJump || st.jumpDepth > 0)) return m;
      st.jumpDepth = (st.jumpDepth || 0) + 1;
      try { return orig.apply(m, arguments); }
      finally { st.jumpDepth--; }
    };
    m.__cdJumpGuard = true;
  }
  function unguardMapJumps(m) {
    if (!m || !m.__cdJumpGuard) return;
    m.jumpTo = m.__cdJumpOrig;
    m.__cdJumpGuard = false;
    m.__cdJumpOrig = null;
  }

  function syncCamera(m) {
    if(st.deferCamera)return;
    try {
      var height = st.containerH || (m.getContainer ? m.getContainer().clientHeight : window.innerHeight);
      st.gameJump = true;
      st.inGameJump = true;
      m.jumpTo({
        center: [st.lng, st.lat],
        zoom: st.camZoom,
        pitch: st.camPitch,
        bearing: st.camBearing,
        padding: { top: height * 0.40 * st.camOffset, bottom: 0, left: 0, right: 0 }
      });
    } catch (e) {}
    st.gameJump = false;
    st.inGameJump = false;
  }

  /* ---- Garage: five lightweight vehicles drawn by the same renderer ---- */
  var CAR_KEY = 'castle_maps_game_car_v1';
  var CARS = {
    coupe:       { len: 4.5, wid: 1.9, name: 'Sports coupe', note: 'Quick and agile', w: 22, h: 44, z: 6, cab: 6, front: -10, back: 12, speed: 1, accel: 1, turn: 1, grip: 1 },
    suv:         { len: 4.9, wid: 2.0, name: 'SUV', note: 'Stable and sure-footed', w: 25, h: 48, z: 10, cab: 10, front: -12, back: 20, speed: .8125, accel: .78, turn: .88, grip: 1.12 },
    pickup:      { len: 5.5, wid: 2.05, name: 'Pickup truck', note: 'Heavy, slower to turn', w: 26, h: 53, z: 10, cab: 10, front: -12, back: 3, speed: .78125, accel: .62, turn: .74, grip: .92 },
    muscle:      { len: 4.8, wid: 1.95, name: 'Muscle car', note: 'Fast and playful in corners', w: 25, h: 49, z: 7, cab: 6, front: -3, back: 15, speed: 1, accel: 1.12, turn: .91, grip: .57 },
    convertible: { len: 4.6, wid: 1.85, name: 'Classic convertible', note: 'Light and nimble', w: 22, h: 46, z: 6, cab: 4, front: -8, back: 13, speed: .9375, accel: .91, turn: 1.10, grip: .88 }
  };
  var PAINTS = [
    { id: 'auto', name: 'Match theme' },
    { id: 'gold', name: 'Gold', color: '#C8A45D' },
    { id: 'black', name: 'Black', color: '#252322' },
    { id: 'ivory', name: 'Ivory', color: '#E8E0CE' },
    { id: 'red', name: 'Burgundy', color: '#9B3E3A' },
    { id: 'blue', name: 'Midnight blue', color: '#365C80' },
    { id: 'green', name: 'Forest green', color: '#466B59' },
    { id: 'silver', name: 'Silver', color: '#A7AAAC' }
  ];
  var garage = { car: 'coupe', paint: 'auto' };
  try {
    var savedGarage = JSON.parse(localStorage.getItem(CAR_KEY) || '{}');
    if (savedGarage && Object.prototype.hasOwnProperty.call(CARS, savedGarage.car)) garage.car = savedGarage.car;
    if (savedGarage && PAINTS.some(function(p) { return p.id === savedGarage.paint; })) garage.paint = savedGarage.paint;
  } catch (e) {}

  function vehicle() { return CARS[garage.car] || CARS.coupe; }
  function paintColor(paint) {
    var p = PAINTS.find(function(item) { return item.id === (paint || garage.paint); });
    if (p && p.color) return p.color;
    return isNightMode() ? '#C8A45D' : '#292520';
  }
  function shade(hex, amount) {
    var n = parseInt(hex.slice(1), 16);
    var out = [n >> 16, (n >> 8) & 255, n & 255].map(function(v) {
      return Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
    });
    return 'rgb(' + out.join(',') + ')';
  }
  function setGarage(car, paint) {
    if (car && Object.prototype.hasOwnProperty.call(CARS, car)) garage.car = car;
    if (paint && PAINTS.some(function(p) { return p.id === paint; })) garage.paint = paint;
    try { localStorage.setItem(CAR_KEY, JSON.stringify(garage)); } catch (e) {}
    refreshGarage();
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

  function groundPoint(forward, right) {
    var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
    var east = Math.sin(st.heading) * forward + Math.cos(st.heading) * right;
    var north = Math.cos(st.heading) * forward - Math.sin(st.heading) * right;
    return [wrapLng(st.lng + east / (111320 * cosLat)), clamp(st.lat + north / 111320, -82, 82)];
  }

  function beamStrength(blinkPower) {
    var night = isNightMode();
    var b = night ? 1 : (blinkPower > 0 ? blinkPower * .75 : .16);
    if (blinkPower > 0 && night) b = .25 + blinkPower * 1.15;
    return b;
  }

  // Beams start at the front lamps of the drawn car and follow its actual heading.
  function drawProjectedHeadlights(ctx, m, blinkPower, cx, cy, angle, scale) {
    var strength = beamStrength(blinkPower);
    var v = vehicle();
    var night = isNightMode();
    var len = night ? 78 : 34;
    var t = clamp(st.camPitch / 57, 0, 1);
    var flat = 1 - .43 * t, lift = .88 * t;
    var c = Math.cos(angle), sn = Math.sin(angle);
    function spritePoint(x, y, z) {
      var perspective = 1 + (y / v.h) * .23 * t;
      var px = x * perspective * scale;
      var py = (y * flat - (z || 0) * lift) * scale;
      return { x: cx + px * c - py * sn, y: cy + px * sn + py * c };
    }
    for (var side = -1; side <= 1; side += 2) {
      // Tuck the narrow base just under the front lamps; the car is drawn on top.
      var lampX = side * (v.w / 2 - 4.5);
      var inner = spritePoint(lampX - side * 2.4, -v.h / 2 + 1.2, v.z + .1);
      var outer = spritePoint(side * (v.w / 2 - 1), -v.h / 2 + 1.2, v.z + .1);
      var a = { x: (inner.x + outer.x) / 2, y: (inner.y + outer.y) / 2 };
      var end = m.project(groundPoint(len, side * 5));
      if ([inner, outer, end].some(function(p) { return !isFinite(p.x) || !isFinite(p.y); })) continue;

      // Three nested beams soften the outer edges without changing the attachment.
      for (var layer = 0; layer < 3; layer++) {
        var spread = layer === 0 ? 1 : (layer === 1 ? .78 : .5);
        var midIn = m.project(groundPoint(v.len * .5 + (len - v.len * .5) * .5, side * 3.2 - side * 4.5 * spread));
        var midOut = m.project(groundPoint(v.len * .5 + (len - v.len * .5) * .5, side * 3.2 + side * 4.5 * spread));
        var farIn = m.project(groundPoint(len, side * 5 - side * 9 * spread));
        var farOut = m.project(groundPoint(len, side * 5 + side * 9 * spread));
        if ([midIn, midOut, farIn, farOut].some(function(p) { return !isFinite(p.x) || !isFinite(p.y); })) continue;
        var alpha = Math.min(1, .30 * strength);
        var g = ctx.createLinearGradient(a.x, a.y, end.x, end.y);
        g.addColorStop(0, 'rgba(255,240,200,' + alpha.toFixed(3) + ')');
        g.addColorStop(.35, 'rgba(255,232,175,' + (alpha * .45).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,232,175,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(inner.x, inner.y);
        ctx.lineTo(midIn.x, midIn.y);
        ctx.lineTo(farIn.x, farIn.y);
        ctx.lineTo(end.x * .5 + farIn.x * .25 + farOut.x * .25, end.y * .5 + farIn.y * .25 + farOut.y * .25);
        ctx.lineTo(farOut.x, farOut.y);
        ctx.lineTo(midOut.x, midOut.y);
        ctx.lineTo(outer.x, outer.y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Shared model: top-down at pitch 0, rear three-quarter view as the camera tilts.
  function drawModel(ctx, cx, cy, kind, color, pitch, scale, doorOpenAmt, blinkPower, preview) {
    var v = CARS[kind];
    var night = isNightMode();
    var t = clamp(pitch / 57, 0, 1);
    var w = v.w, h = v.h;
    var flat = 1 - .43 * t;
    var lift = .88 * t;
    function P(x,y,z) {
      var perspective = 1 + (y / h) * .23 * t;
      return [x * perspective, y * flat - (z || 0) * lift];
    }
    function poly(points, fill, stroke, lineWidth) {
      ctx.beginPath();
      points.forEach(function(p,i) {
        var q = P(p[0],p[1],p[2] || 0);
        if (i) ctx.lineTo(q[0],q[1]); else ctx.moveTo(q[0],q[1]);
      });
      ctx.closePath();
      ctx.lineJoin = 'round';
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || .7; ctx.stroke(); }
    }
    function outline(left,right,front,back,z,cut) {
      var c = cut || 2;
      return [[left+c,front,z],[right-c,front,z],[right,front+c,z],[right,back-c,z],
        [right-c,back,z],[left+c,back,z],[left,back-c,z],[left,front+c,z]];
    }
    function slab(left,right,front,back,z0,z1,top,cut,inset) {
      var b = outline(left,right,front,back,z0,cut);
      var ins = inset || 0;
      var u = outline(left+ins,right-ins,front+ins,back-ins,z1,cut);
      if (t > .01) {
        for (var i=0;i<b.length;i++) {
          var j=(i+1)%b.length;
          // Back face is index 4; left/right sides face outward.
          if (i === 0) continue;
          var fc = (i >= 3 && i <= 5) ? shade(color,-.20) : (i > 5 ? shade(color,-.40) : shade(color,-.30));
          poly([b[i],b[j],u[j],u[i]],fc,fc,.5);
        }
      }
      var qa=P(left,front,z1), qb=P(right,back,z1);
      var g=ctx.createLinearGradient(qa[0],qa[1],qb[0]+.01,qb[1]+.01);
      g.addColorStop(0,shade(color,.23));
      g.addColorStop(.48,top || color);
      g.addColorStop(1,shade(color,-.12));
      poly(u,g,night?'rgba(255,244,214,.28)':'rgba(25,20,15,.38)',.8);
    }
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(scale,scale);

    // Soft elliptical ground shadow.
    ctx.save();
    ctx.translate(2 + 3*t, 2 + 3*t);
    ctx.scale(w*.78, (h*.57)*flat + 3*t);
    var shadow=ctx.createRadialGradient(0,0,.1,0,0,1);
    shadow.addColorStop(0,night?'rgba(0,0,0,.72)':'rgba(20,16,12,.40)');
    shadow.addColorStop(.58,night?'rgba(0,0,0,.42)':'rgba(20,16,12,.22)');
    shadow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=shadow;
    ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
    ctx.restore();

    for (var side=-1;side<=1;side+=2) {
      [-h*.29,h*.29].forEach(function(y) {
        var x=side*(w/2+.2);
        poly(outline(x-2.1,x+2.1,y-4.7,y+4.7,0,1),'#171513');
        poly([[x-2,y+4,0],[x+2,y+4,0],[x+2,y+4,v.z*.65],[x-2,y+4,v.z*.65]],'#171513');
      });
    }

    // Driver door, including the angled chase view.
    if (doorOpenAmt > .01) {
      var hingeY=v.front+1, doorLen=13;
      var dx=-Math.sin(doorOpenAmt*.96)*doorLen;
      var dy=Math.cos(doorOpenAmt*.96)*doorLen;
      poly([[-w/2,hingeY,2],[-w/2+dx,hingeY+dy,2],[-w/2+dx,hingeY+dy,v.z+2],[-w/2,hingeY,v.z+2]],
        shade(color,.10),shade(color,-.35),2.2);
      poly([[-w/2,hingeY,v.z],[-w/2+dx,hingeY+dy,v.z],[-w/2+dx,hingeY+dy+.8,v.z]],shade(color,.2),shade(color,.18),2);
    }

    var cut=kind==='suv'||kind==='pickup'||kind==='muscle'?1.6:4;
    slab(-w/2,w/2,-h/2,h/2,1.5,v.z,color,cut,.5);

    // Hood lines and muscle-car racing stripes.
    if (kind==='muscle') {
      [-3.4,1.3].forEach(function(x) {
        poly([[x,-h/2+1,v.z+.1],[x+2,-h/2+1,v.z+.1],[x+2,v.front,v.z+.1],[x+2,v.front,v.z+.1]],'rgba(244,233,207,.78)');
        poly([[x,-h/2+1,v.z+.1],[x+2,-h/2+1,v.z+.1],[x+2,v.front,v.z+.1],[x,v.front,v.z+.1]],'rgba(244,233,207,.78)');
        poly([[x,v.back,v.z+.1],[x+2,v.back,v.z+.1],[x+2,h/2-1,v.z+.1],[x,h/2-1,v.z+.1]],'rgba(244,233,207,.78)');
      });
    } else {
      poly([[-5,-h/2+4,v.z],[ -5,v.front-2,v.z],[5,v.front-2,v.z],[5,-h/2+4,v.z]],null,'rgba(255,255,255,.12)',.6);
    }

    var cw=w/2-3;
    var roofFront=v.front+5;
    var roofBack=kind==='suv'||kind==='pickup'?v.back-1.5:v.back-4;
    var roof=v.z+v.cab;
    var glass=night?'#171817':'#202528';

    if(kind==='convertible') {
      poly(outline(-cw,cw,v.front,v.back,v.z+.2,2),'#302820','#D8CCB2',.7);
      for(var seat=-1;seat<=1;seat+=2) {
        poly(outline(seat*3.6-2.8,seat*3.6+2.8,-1,8,v.z+.5,1.3),'#B99B73');
        poly([[seat*3.6-2.8,7,v.z],[seat*3.6+2.8,7,v.z],[seat*3.6+2.8,7,v.z+5],[seat*3.6-2.8,7,v.z+5]],'#C9AD87');
      }
      poly([[-cw,v.front,v.z],[cw,v.front,v.z],[cw-1,v.front+3,v.z+6],[-cw+1,v.front+3,v.z+6]],'#354047','rgba(230,220,198,.8)',1);
      // Folded soft top.
      poly(outline(-cw,cw,v.back-2,v.back+1,v.z+1,1),'#211D19');
    } else {
      slab(-cw,cw,v.front,v.back,v.z,roof,color,1.5,0);
      // Rebuild cabin with tapered glass surfaces over the base.
      poly([[-cw,v.front,v.z],[cw,v.front,v.z],[cw-1,roofFront,roof],[-cw+1,roofFront,roof]],glass);
      poly([[-cw,v.front+.6,v.z+.5],[-cw+1,roofFront,roof],[-cw+1,roofBack,roof],[-cw,v.back-.6,v.z+.5]],glass);
      poly([[cw,v.front+.6,v.z+.5],[cw-1,roofFront,roof],[cw-1,roofBack,roof],[cw,v.back-.6,v.z+.5]],glass);
      if(t>.01) {
        // Fill the side and rear cabin faces that taper inward.
        for(var sd=-1;sd<=1;sd+=2) {
          poly([[sd*cw,v.front,v.z],[sd*cw,v.back,v.z],[sd*(cw-1),roofBack,roof],[sd*(cw-1),roofFront,roof]],shade(color,-.25));
          poly([[sd*cw,v.front+1.2,v.z+1],[sd*cw,1,v.z+1],[sd*(cw-1),1,roof-1],[sd*(cw-1),roofFront+.5,roof-1]],glass);
          poly([[sd*cw,2,v.z+1],[sd*cw,v.back-1,v.z+1],[sd*(cw-1),roofBack-1,roof-1],[sd*(cw-1),2,roof-1]],glass);
        }
        poly([[-cw,v.back,v.z],[cw,v.back,v.z],[cw-1,roofBack,roof],[-cw+1,roofBack,roof]],shade(color,-.1));
        poly([[-cw+1.3,v.back-.5,v.z+1.1],[cw-1.3,v.back-.5,v.z+1.1],[cw-2,roofBack,roof-1],[-cw+2,roofBack,roof-1]],glass);
        poly([[-cw+2,v.back-.8,v.z+2],[-cw+3.5,v.back-.8,v.z+2],[0,roofBack,roof-2],[-1.5,roofBack,roof-2]],'rgba(255,255,255,.10)');
      }
      var rg=ctx.createLinearGradient(-cw,0,cw,0);
      rg.addColorStop(0,shade(color,.08));rg.addColorStop(.45,shade(color,.25));rg.addColorStop(1,color);
      poly(outline(-cw+1,cw-1,roofFront,roofBack,roof,1.8),rg,shade(color,-.2),.5);
      if(kind==='suv') {
        [-cw+2.5,cw-2.5].forEach(function(x){
          poly([[x-.55,roofFront+1,roof+.3],[x+.55,roofFront+1,roof+.3],[x+.55,roofBack-1,roof+.3],[x-.55,roofBack-1,roof+.3]],'#302C27');
        });
        poly(outline(-4,4,roofFront+5,roofBack-5,roof+.2,1),'#37332D');
      }
      if(kind==='muscle') {
        [-3.4,1.3].forEach(function(x){poly([[x,roofFront,roof+.1],[x+2,roofFront,roof+.1],[x+2,roofBack,roof+.1],[x,roofBack,roof+.1]],'rgba(244,233,207,.78)');});
      }
    }

    if(kind==='pickup') {
      poly(outline(-w/2+2,w/2-2,v.back+2,h/2-2.5,v.z+.2,1),shade(color,-.5),shade(color,.2),1.3);
      for(var rib=-5;rib<=5;rib+=5) {
        poly([[rib-.3,v.back+3,v.z+.3],[rib+.3,v.back+3,v.z+.3],[rib+.3,h/2-3.5,v.z+.3],[rib-.3,h/2-3.5,v.z+.3]],'rgba(255,255,255,.13)');
      }
    }
    if(kind==='coupe'||kind==='muscle') {
      poly(outline(-w/2+1.5,w/2-1.5,h/2-4,h/2-2,v.z+(kind==='muscle'?2:1),.5),shade(color,-.35));
    }

    // Mirrors.
    for(var ms=-1;ms<=1;ms+=2) {
      var mx=ms*(w/2+1);
      poly(outline(mx-1.6,mx+1.6,v.front,v.front+3,v.z+1,1),shade(color,.08));
    }

    // Front lamps.
    ctx.fillStyle=blinkPower>.2?'#FFF9E0':(night?'#FFF2C6':'#E9DFC5');
    for(var ls=-1;ls<=1;ls+=2) {
      var lx=ls*(w/2-4.5);
      poly(outline(lx-2.6,lx+2.6,-h/2+.6,-h/2+2.7,v.z+.1,.6),ctx.fillStyle);
    }

    var braking=!preview&&st.braking;
    if(t>.01) {
      poly([[-w/2+1,h/2+.1,2],[w/2-1,h/2+.1,2],[w/2-1,h/2+.1,3],[ -w/2+1,h/2+.1,3]],
        kind==='convertible'||kind==='pickup'?'#BDB5A5':shade(color,-.6));
      if(t>.4) poly([[-3,h/2+.2,3.5],[3,h/2+.2,3.5],[3,h/2+.2,5.2],[-3,h/2+.2,5.2]],'#DCD3BE');
    }
    // Rear lamps: dim red at night, brighter red while braking; headlights stay warm white.
    var tail=braking?(night?'#FF2020':'#F02D24'):(night?'#B51616':'#85201C');
    for(var ts=-1;ts<=1;ts+=2) {
      var tx=ts*(w/2-4);
      poly(outline(tx-3,tx+3,h/2-3,h/2,v.z+.15,.5),tail);
      if(t>.01) {
        var tall=kind==='suv'||kind==='pickup';
        var low=v.z-(tall?3.6:2.8);
        poly([[-3+tx,h/2+.3,low],[tx+3,h/2+.3,low],[tx+3,h/2+.3,v.z],[tx-3,h/2+.3,v.z]],tail);
      }
      if(braking||night) {
        var tp=P(tx,h/2,t>.01?v.z-1:v.z);
        var radius=braking?(night?9:5):5.5;
        var glow=ctx.createRadialGradient(tp[0],tp[1],0,tp[0],tp[1],radius);
        glow.addColorStop(0,braking?(night?'rgba(255,25,20,.65)':'rgba(255,30,20,.25)'):'rgba(210,20,15,.28)');
        glow.addColorStop(1,'rgba(255,20,15,0)');
        ctx.fillStyle=glow;ctx.beginPath();ctx.arc(tp[0],tp[1],radius,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
  }

  // Screen pixels per ground meter across the view (not foreshortened by pitch).
  function pxPerMeter(m) {
    try {
      var b = m.getBearing() * Math.PI / 180;
      var east = Math.cos(b), north = -Math.sin(b);
      var dist = 10;
      var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
      var a = m.project([st.lng, st.lat]);
      var c = m.project([st.lng + east * dist / (111320 * cosLat), st.lat + north * dist / 111320]);
      var px = Math.hypot(c.x - a.x, c.y - a.y) / dist;
      if (isFinite(px) && px > 0.01) return px;
    } catch (e) {}
    return 40075016.686 * Math.cos(st.lat * Math.PI / 180) / (512 * Math.pow(2, m.getZoom()));
  }
  function carScale(m) {
    var v = vehicle();
    return (v.len * pxPerMeter(m)) / v.h;
  }

  function drawCar(ctx,cx,cy,angleRad,doorOpenAmt,blinkPower) {
    var m=getMap();
    var chase=st.cameraMode==='car';
    var pitch=st.camPitch;
    var t=clamp(pitch/57,0,1);
    var v=vehicle();
    var night=isNightMode();
    var scale = m ? carScale(m) : 0.6;
    st.carScale = scale;
    st.carLengthPx = v.h * scale;
    st.pxPerM = m ? pxPerMeter(m) : 0;
    // Chase sprite stays aligned with the screen while the camera follows.
    var angle=chase?(1-t)*angleRad:angleRad;

    if(m) drawProjectedHeadlights(ctx,m,blinkPower,cx,cy,angle,scale);
    ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
    drawModel(ctx,0,0,garage.car,paintColor(),pitch,scale,doorOpenAmt,blinkPower,false);
    ctx.restore();
  }


  // Golden hour: a faint warm wash over the scene.
  function drawGoldenWash(ctx, w, h) {
    if (gr.golden <= 0.01 || gr.night) return;
    ctx.save();
    ctx.fillStyle = 'rgba(255,176,92,' + (0.10 * gr.golden).toFixed(3) + ')';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }



  // ---- Game screen weather: rain, snow and fog landing on the phone glass (like the cockpit windshield) ----
  var gw = { canvas: null, ctx: null, kind: 'clear', drops: [], pool: [], mist: [], t: 0, spawn: 0, last: 0, wind: 0,
    night: null, sprites: {}, w: 0, h: 0, dpr: 1, flash: 0, flashAt: 7, drift: 0, seed: 11, drawn: false };
  function gwRnd() { gw.seed = (gw.seed * 16807) % 2147483647; return (gw.seed - 1) / 2147483646; }
  function gwEnabled() {
    try { if (localStorage.getItem('castle_maps_map_weather_v1') === 'false') return false; } catch (e) {}
    return true;
  }
  // Read stored weather at most once a second; menu changes refresh it immediately.
  var gwCache = { at: -1e9, kind: 'clear', dirty: true };
  function gwKind(now) {
    if (gwCache.dirty || now - gwCache.at >= 1000 || now < gwCache.at) {
      gwCache.dirty = false; gwCache.at = now;
      var k = publishGameWeather();
      if (gwx.mode === 'auto' && !gwEnabled()) k = 'clear';
      gwCache.kind = (k === 'rain' || k === 'storm' || k === 'snow' || k === 'fog') ? k : 'clear';
    }
    return gwCache.kind;
  }
  // ---- Soft glass rain -------------------------------------------------------
  // Warm cockpit highlights at night; subtle darker tint during the day.
  var GW_TRAILS = 96;
  gw.clusters = [];
  for (var gwc = 0; gwc < 12; gwc++) gw.clusters.push({ x: 0, y: 0, left: 0 });
  gw.trails = []; gw.trailHead = 0;
  for (var gwt = 0; gwt < GW_TRAILS; gwt++) gw.trails.push({ on: false, x0: 0, y0: 0, x1: 0, y1: 0, age: 0, life: 1, alpha: 0, width: 1 });

  var GW_TAIL_SCALE = [0, 0.35, 0.8, 1.4];
  // Cached radial-gradient beads. Each moving sprite includes its own soft tail,
  // so drawing still takes one image per drop and the bead stays round.
  function gwRainSprite(night, shape) {
    var c = document.createElement('canvas');
    if (shape === 4) {
      c.width = 32; c.height = 128;
      var tx = c.getContext('2d');
      // Soft residual trail; its front is at the top.
      tx.translate(16, 0);
      tx.scale(16 / 128, 1);
      var tg = tx.createRadialGradient(0, 0, 0, 0, 0, 128);
      var tc = night ? '255,239,211' : '92,74,56';
      tg.addColorStop(0, 'rgba(' + tc + ',' + (night ? '.38' : '.40') + ')');
      tg.addColorStop(0.25, 'rgba(' + tc + ',' + (night ? '.24' : '.27') + ')');
      tg.addColorStop(0.6, 'rgba(' + tc + ',' + (night ? '.08' : '.10') + ')');
      tg.addColorStop(1, 'rgba(' + tc + ',0)');
      tx.fillStyle = tg; tx.fillRect(-128, 0, 256, 128);
      return c;
    }
    var tails = GW_TAIL_SCALE;
    var extra = tails[shape] * 40;
    c.width = 48; c.height = Math.ceil(48 + extra);
    var x = c.getContext('2d');
    if (extra > 0) {
      var full = 20 + extra;
      var col = night ? '255,239,211' : '92,74,56';
      x.save();
      x.translate(24, 24);
      x.scale(15 / full, 1);
      var t = x.createRadialGradient(0, 0, 0, 0, 0, full);
      t.addColorStop(0, 'rgba(' + col + ',' + (night ? '.34' : '.30') + ')');
      t.addColorStop(0.25, 'rgba(' + col + ',' + (night ? '.25' : '.23') + ')');
      t.addColorStop(0.55, 'rgba(' + col + ',' + (night ? '.11' : '.12') + ')');
      t.addColorStop(0.82, 'rgba(' + col + ',' + (night ? '.03' : '.04') + ')');
      t.addColorStop(1, 'rgba(' + col + ',0)');
      x.fillStyle = t;
      x.fillRect(-full, 0, full * 2, full);
      x.restore();
    }

    var body = x.createRadialGradient(24, 24, 0, 24, 24, 20);
    if (night) {
      body.addColorStop(0, 'rgba(255,239,211,.10)');
      body.addColorStop(0.40, 'rgba(255,239,211,.15)');
      body.addColorStop(0.66, 'rgba(255,239,211,.36)');
      body.addColorStop(0.82, 'rgba(255,239,211,.25)');
      body.addColorStop(1, 'rgba(255,239,211,0)');
    } else {
      body.addColorStop(0, 'rgba(100,80,60,.20)');
      body.addColorStop(0.40, 'rgba(100,80,60,.25)');
      body.addColorStop(0.68, 'rgba(88,68,49,.37)');
      body.addColorStop(0.84, 'rgba(88,68,49,.23)');
      body.addColorStop(1, 'rgba(88,68,49,0)');
    }
    x.fillStyle = body;
    x.fillRect(0, 0, 48, 48);

    // Faint asymmetric darker rim, below and to the right.
    var rim = x.createRadialGradient(21, 21, 10, 24, 24, 20);
    rim.addColorStop(0, 'rgba(20,15,11,0)');
    rim.addColorStop(0.55, night ? 'rgba(10,8,6,.10)' : 'rgba(70,52,36,.08)');
    rim.addColorStop(0.80, night ? 'rgba(10,8,6,.26)' : 'rgba(70,52,36,.20)');
    rim.addColorStop(1, 'rgba(20,15,11,0)');
    x.fillStyle = rim;
    x.beginPath(); x.arc(24, 24, 20, 0, Math.PI * 2); x.fill();

    // Faint soft highlight on the upper-left side.
    var hi = x.createRadialGradient(17.5, 16.5, 0, 17.5, 16.5, 8.5);
    hi.addColorStop(0, night ? 'rgba(255,244,222,.78)' : 'rgba(255,252,242,.40)');
    hi.addColorStop(0.45, night ? 'rgba(255,244,222,.36)' : 'rgba(255,252,242,.16)');
    hi.addColorStop(1, night ? 'rgba(255,244,222,0)' : 'rgba(255,252,242,0)');
    x.fillStyle = hi;
    x.fillRect(8, 7, 20, 20);
    c.gwHeightScale = c.height / 48;
    return c;
  }

  function gwSprite(kind, night) {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64;
    var x = c.getContext('2d'), TAU = Math.PI * 2;
    if (kind === 'drop') {
      return gwRainSprite(night, 0);
    } else if (kind === 'flake') {
      var rg = x.createRadialGradient(32, 32, 1, 32, 32, 22);
      if (night) { rg.addColorStop(0, 'rgba(250,238,212,.95)'); rg.addColorStop(.45, 'rgba(245,228,196,.55)'); rg.addColorStop(1, 'rgba(245,228,196,0)'); }
      else { rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.5, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(150,130,110,0)'); }
      x.fillStyle = rg; x.fillRect(0, 0, 64, 64);
      if (!night) { x.beginPath(); x.arc(32, 32, 12, 0, TAU); x.lineWidth = 2; x.strokeStyle = 'rgba(120,98,80,.28)'; x.stroke(); }
    } else if (kind === 'mist') {
      var mg = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      var col = night ? '214,196,160' : '236,230,218';
      mg.addColorStop(0, 'rgba(' + col + ',.55)'); mg.addColorStop(.6, 'rgba(' + col + ',.22)'); mg.addColorStop(1, 'rgba(' + col + ',0)');
      x.fillStyle = mg; x.fillRect(0, 0, 64, 64);
    }
    return c;
  }
  function gwBuildSprites() {
    var night = isNightMode();
    if (gw.night === night && gw.sprites.drop) return;
    gw.night = night;
    var drops = [gwSprite('drop', night), gwRainSprite(night, 1), gwRainSprite(night, 2), gwRainSprite(night, 3)];
    gw.sprites = { drop: drops[0], rain: drops, trail: gwRainSprite(night, 4), flake: gwSprite('flake', night), mist: gwSprite('mist', night) };
  }
  function gwEnsureCanvas() {
    if (gw.canvas && gw.canvas.isConnected) return true;
    if (!st.overlay) return false;
    var c = document.createElement('canvas');
    c.id = 'cdWeather'; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
    var base = st.overlay.querySelector('#cdCanvas');
    if (base && base.nextSibling) st.overlay.insertBefore(c, base.nextSibling); else st.overlay.appendChild(c);
    gw.canvas = c; gw.ctx = c.getContext('2d');
    gw.w = 0;
    return !!gw.ctx;
  }
  function gwResize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    if (gw.w !== w || gw.h !== h || gw.dpr !== dpr) {
      gw.w = w; gw.h = h; gw.dpr = dpr;
      gw.canvas.width = Math.round(w * dpr); gw.canvas.height = Math.round(h * dpr);
    }
  }
  var GW_MAX = 160;
  function gwPrealloc() {
    while (gw.pool.length + gw.drops.length < GW_MAX) gw.pool.push({ kind: '', x: 0, y: 0, s: 0, age: 0, life: 0, trail: 0, phase: 0, slide: false, vx: 0, vy: 0,
      alpha: 1, variant: 0, runner: false, dead: false, tx: 0, ty: 0, wait: 0, jitter: 0, streak: 1 });
    for (var i = gw.drops.length; i < GW_MAX; i++) gw.drops[i] = null;
    gw.drops.length = 0;
  }
  function gwTake() { return gw.pool.length ? gw.pool.pop() : null; }
  function gwAddDrop(kind, age) {
    var w = gw.w, h = gw.h;
    var d = gwTake();
    if (!d) return;
    var storm = kind === 'storm';
    d.kind = kind;
    d.age = age || 0;
    d.trail = 0; d.phase = gwRnd() * 6.28;
    d.vx = 0; d.vy = 0; d.dead = false;
    d.alpha = 1; d.variant = 0; d.runner = false; d.wait = 0; d.jitter = 0; d.streak = 1;
    var big = gwRnd();
    if (kind === 'snow') {
      d.x = -10 + gwRnd() * (w + 20);
      d.y = -10 + gwRnd() * (h + 20);
      d.s = 3.4 + big * big * 6;
      d.life = 5 + gwRnd() * 4;
      d.slide = gwRnd() < 0.45;
    } else {
      // Several random clusters remain active at once, with scattered drops between them.
      if (gwRnd() < 0.72) {
        var cl = gw.clusters[Math.floor(gwRnd() * gw.clusters.length)];
        if (cl.left <= 0) {
          cl.x = gwRnd() * w;
          cl.y = gwRnd() * h;
          cl.left = 3 + Math.floor(gwRnd() * 6);
        }
        var gx = gwRnd() + gwRnd() - 1, gy = gwRnd() + gwRnd() - 1;
        d.x = clamp(cl.x + gx * 42, 0, w);
        d.y = clamp(cl.y + gy * 55, 0, h);
        cl.left--;
      } else {
        d.x = gwRnd() * w;
        d.y = gwRnd() * h;
      }
      d.runner = gwRnd() < (storm ? 0.09 : 0.075);
      // Mostly tiny beads with scattered larger drops and few middle sizes.
      var group = gwRnd();
      if (d.runner) d.s = 6.5 + big * 1.3;
      else if (group < 0.60) d.s = 2 + big * 1.8;
      else if (group < 0.71) d.s = 4 + big * 1.2;
      else d.s = 6 + big * 2;
      d.alpha = 0.34 + gwRnd() * 0.66;
      d.variant = 0;
      d.jitter = (gwRnd() * 2 - 1) * 0.38;
      d.streak = 0.35 + gwRnd() * 0.95;
      d.life = d.runner ? 3.5 + gwRnd() * 2.3 : 3.2 + gwRnd() * 3.8;
      d.wait = d.runner ? 0.35 + gwRnd() * 0.8 : gwRnd() * 0.22;
      d.slide = d.runner;
    }
    d.tx = d.x; d.ty = d.y;
    gw.drops.push(d);
  }
  function gwLeaveTrail(d, force) {
    var dx = d.x - d.tx, dy = d.y - d.ty;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 3) return;
    if (!force && len < 16) return;
    var t = gw.trails[gw.trailHead];
    gw.trailHead = (gw.trailHead + 1) % GW_TRAILS;
    t.on = true; t.x0 = d.tx; t.y0 = d.ty; t.x1 = d.x; t.y1 = d.y;
    t.age = 0; t.life = 0.85 + (d.phase / 6.28) * 0.35;
    t.alpha = 0.55 * d.alpha; t.width = Math.max(1.2, d.s * 0.28);
    d.tx = d.x; d.ty = d.y;
  }
  function gwReset() {
    for (var i = 0; i < gw.drops.length; i++) gw.pool.push(gw.drops[i]);
    for (i = 0; i < gw.trails.length; i++) gw.trails[i].on = false;
    for (i = 0; i < gw.clusters.length; i++) gw.clusters[i].left = 0;
    gw.drops.length = 0; gw.spawn = 0; gw.t = 0; gw.drift = 0; gw.flash = 0; gw.flashAt = 6 + gwRnd() * 5;
    gw.mist = [];
    for (var j = 0; j < 7; j++) gw.mist.push({ x: gwRnd(), y: gwRnd(), r: 0.35 + gwRnd() * 0.45, p: gwRnd() * 6.28, v: 0.4 + gwRnd() * 0.6 });
  }
  var gwFwd = { x: 0, y: -1 };
  // Screen direction the car travels: chase view keeps the car pointing up; north-up view follows the heading.
  function gwForward() {
    var a = st.cameraMode === 'north' ? st.heading - st.camBearing * Math.PI / 180 : 0;
    if (st.speed < -0.3) a += Math.PI; // reversing: air flows the other way
    gwFwd.x = Math.sin(a); gwFwd.y = -Math.cos(a);
    return gwFwd;
  }
  function gwStep(dt, kind) {
    var w = gw.w, h = gw.h, i, j;
    var mph = Math.abs(st.speed) * 2.23694;
    var k = clamp(mph / 160, 0, 1);
    var area = (w * h) / (412 * 915);
    var snow = kind === 'snow', fog = kind === 'fog';
    gw.t += dt;
    if (fog) { gw.drift = Math.min(1, gw.drift + dt); return; }
    // Sparse when stopped, more drops as speed drives them onto the glass.
    var rate = snow ? 7 + 16 * k : (kind === 'storm' ? 24 : 15) + (kind === 'storm' ? 80 : 48) * k + (kind === 'rain' ? 30 * k * k : 0);
    var cap = Math.round((snow ? 34 + 40 * k : (kind === 'storm' ? 115 : 85) + (kind === 'storm' ? 45 : 55) * k) * Math.max(0.6, area));
    gw.spawn += rate * Math.max(0.6, area) * dt;
    if (cap > GW_MAX) cap = GW_MAX;
    while (gw.spawn >= 1) { gw.spawn -= 1; if (gw.drops.length < cap) gwAddDrop(kind, 0); }
    var f = gwForward();
    var bx = f.x, by = f.y; // like the cockpit windshield, airflow carries drops forward; reverse flips it
    var steer = clamp(st.steerSmooth || 0, -1, 1);
    for (i = 0; i < gw.trails.length; i++) {
      var tr = gw.trails[i];
      if (tr.on) {
        tr.age += dt;
        if (tr.age >= tr.life || (!snow && k < 0.06)) tr.on = false;
      }
    }
    for (i = 0; i < gw.drops.length; i++) {
      var d = gw.drops[i];
      d.age += dt;
      d.dead = d.age >= d.life;
      if (snow) {
        // Snowflakes fall gently onto and past the screen, swaying; speed brushes them with the wind.
        var sv = 230 * k * k;
        d.vx = bx * sv; d.vy = by * sv + (16 + d.s * 3) * (1 - 0.6 * k);
        d.x += d.vx * dt + Math.sin(d.age * 1.3 + d.phase) * 7 * (1 - k) * dt;
        d.y += d.vy * dt;
        d.trail = Math.min(40, 46 * k);
      } else if (k < 0.06) {
        // Stopped: most beads cling to the glass; only occasional larger drops slide down.
        if (d.runner && d.age > d.wait) {
          d.vx = Math.sin(d.age * 1.4 + d.phase) * 2;
          d.vy = 13 + d.s * 2.2;
          d.x += d.vx * dt; d.y += d.vy * dt;
          d.trail = 0;
          d.tx = d.x; d.ty = d.y;
        } else {
          d.vx = 0; d.vy = 0;
          d.trail = 0;
          d.tx = d.x; d.ty = d.y;
        }
      } else if (d.age > d.wait || k > 0.5) {
        // Airflow fans drops outward as speed rises; turning shifts them to the outside.
        var speedK = Math.sqrt(k);
        var sp = (15 + 310 * Math.pow(k, 1.2)) * (0.65 + 0.35 * d.s / 8) * (d.runner ? 1.25 : 1);
        var side = clamp((d.x / Math.max(1, w) - 0.5) * 2, -1, 1);
        var a = side * (0.10 + 0.55 * speedK) - steer * (0.30 + 0.40 * speedK) + d.jitter;
        if (kind === 'storm') a += gw.wind / 150;
        var cs = Math.cos(a), sn = Math.sin(a);
        var txv = (bx * cs - by * sn) * sp, tyv = (bx * sn + by * cs) * sp;
        if (!d.vx && !d.vy) { d.vx = txv; d.vy = tyv; }
        else {
          var ease = Math.min(1, dt * 10);
          d.vx += (txv - d.vx) * ease; d.vy += (tyv - d.vy) * ease;
        }
        d.x += d.vx * dt; d.y += d.vy * dt;
        d.trail = Math.min(1, d.trail + dt * 4);
      }
      if (d.x < -40 || d.x > w + 40 || d.y < -40 || d.y > h + 40) d.dead = true;
      if (!snow && d.runner && !d.dead && (d.vx || d.vy)) {
        gwLeaveTrail(d, false);
        // A sliding larger drop absorbs nearby small beads.
        for (j = 0; j < gw.drops.length; j++) {
          var o = gw.drops[j];
          if (o === d || o.dead || o.runner) continue;
          var mx = o.x - d.x, my = o.y - d.y, reach = (d.s + o.s) * 0.65 + 1;
          if (mx > reach || mx < -reach || my > reach || my < -reach) continue;
          if (mx * mx + my * my <= reach * reach) {
            o.dead = true;
            d.s = Math.min(8, Math.sqrt(d.s * d.s + o.s * o.s));
            d.alpha = Math.min(1, d.alpha + 0.06);
          }
        }
      }
    }
    var keep = 0;
    for (i = 0; i < gw.drops.length; i++) {
      var q = gw.drops[i];
      if (!q.dead) gw.drops[keep++] = q;
      else {
        if (!snow && q.runner) gwLeaveTrail(q, true);
        gw.pool.push(q);
      }
    }
    gw.drops.length = keep;
    if (kind === 'storm') {
      gw.wind = Math.sin(gw.t * 0.45) * 38 + Math.sin(gw.t * 1.3) * 14; // gusting crosswind
      if (gw.flash <= 0 && gw.t >= gw.flashAt) { gw.flash = 0.0001; thunderRoll(0.6 + gwRnd() * 1.4); }
      if (gw.flash > 0) {
        gw.flash += dt;
        if (gw.flash > 0.7) { gw.flash = 0; gw.flashAt = gw.t + 8 + gwRnd() * 9; }
      }
    }
  }
  function gwDrawTrail(ctx, x0, y0, x1, y1, width, alpha) {
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1 || alpha <= 0.005) return;
    var ux = dx / len, uy = dy / len, dpr = gw.dpr;
    ctx.globalAlpha = alpha;
    ctx.setTransform(-uy * dpr, ux * dpr, -ux * dpr, -uy * dpr, x1 * dpr, y1 * dpr);
    ctx.drawImage(gw.sprites.trail, -width, 0, width * 2, len);
    gw.rotated = true;
  }

  function gwDraw(kind) {
    var ctx = gw.ctx, w = gw.w, h = gw.h, dpr = gw.dpr, i;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var night = gw.night;
    var mph = Math.abs(st.speed) * 2.23694, k = clamp(mph / 160, 0, 1);
    if (kind === 'fog') {
      // Fog on the glass: soft mist, thicker far ahead and toward the edges.
      var a = Math.min(1, gw.drift / 1.5);
      if (!gw.fogDepth || gw.fogW !== w || gw.fogH !== h || gw.fogNight !== night || gw.fogCtx !== ctx) {
        var fc = night ? '200,184,150' : '232,226,214';
        var depth = ctx.createLinearGradient(0, 0, 0, h);
        depth.addColorStop(0, 'rgba(' + fc + ',' + (night ? 0.46 : 0.58) + ')');
        depth.addColorStop(0.45, 'rgba(' + fc + ',' + (night ? 0.22 : 0.30) + ')');
        depth.addColorStop(1, 'rgba(' + fc + ',' + (night ? 0.08 : 0.12) + ')');
        var edge = ctx.createRadialGradient(w / 2, h * 0.62, Math.min(w, h) * 0.35, w / 2, h * 0.62, Math.max(w, h) * 0.75);
        edge.addColorStop(0, 'rgba(' + fc + ',0)');
        edge.addColorStop(1, 'rgba(' + fc + ',' + (night ? 0.16 : 0.22) + ')');
        gw.fogDepth = depth; gw.fogEdge = edge; gw.fogW = w; gw.fogH = h; gw.fogNight = night; gw.fogCtx = ctx;
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = gw.fogDepth; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = gw.fogEdge; ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      for (i = 0; i < gw.mist.length; i++) {
        var m = gw.mist[i];
        var mx = (m.x + Math.sin(gw.t * 0.05 * m.v + m.p) * 0.08) * w;
        var my = (m.y + Math.cos(gw.t * 0.04 * m.v + m.p) * 0.06) * h;
        var mr = m.r * Math.max(w, h) * 0.55;
        ctx.globalAlpha = 0.55 * a;
        ctx.drawImage(gw.sprites.mist, mx - mr, my - mr, mr * 2, mr * 2);
      }
      ctx.globalAlpha = 1;
      return;
    }
    var snow = kind === 'snow';
    // Very light wet-glass tint.
    if (!snow) {
      ctx.fillStyle = night ? 'rgba(8,6,4,.06)' : 'rgba(90,78,66,.045)';
      ctx.fillRect(0, 0, w, h);
    }
    if (!snow && k >= 0.06) {
      for (i = 0; i < gw.trails.length; i++) {
        var tr = gw.trails[i];
        if (tr.on) gwDrawTrail(ctx, tr.x0, tr.y0, tr.x1, tr.y1, tr.width, tr.alpha * (1 - tr.age / tr.life));
      }
    } else if (k > 0.25) {
      ctx.beginPath();
      for (i = 0; i < gw.drops.length; i++) {
        var s = gw.drops[i];
        var sn = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1;
        ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx / sn * s.trail, s.y - s.vy / sn * s.trail);
      }
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = night ? 'rgba(245,230,200,.28)' : 'rgba(255,255,255,.45)';
      ctx.stroke();
    }
    var frameSpeedK = Math.sqrt(k);
    for (i = 0; i < gw.drops.length; i++) {
      var e = gw.drops[i];
      var fadeIn = Math.min(1, e.age / 0.14);
      var fadeOut = Math.min(1, (e.life - e.age) / 0.7);
      var al = Math.max(0, Math.min(fadeIn, fadeOut));
      if (snow) {
        var sz = e.s * 3.4;
        ctx.globalAlpha = al * 0.85;
        ctx.drawImage(gw.sprites.flake, e.x - sz / 2, e.y - sz / 2, sz, sz);
        continue;
      }
      al *= e.alpha;
      var sw = e.s * 48 / 40;
      var level = 0;
      var vn = e.vx * e.vx + e.vy * e.vy;
      if (k >= 0.06 && vn > 0.0001 && e.trail > 0.01) {
        var amount = frameSpeedK * e.trail * e.streak;
        level = amount < 0.30 ? 0 : amount < 0.59 ? 1 : amount < 0.91 ? 2 : 3;
      }
      if (e.runner && k >= 0.06 && (e.tx !== e.x || e.ty !== e.y)) gwDrawTrail(ctx, e.tx, e.ty, e.x, e.y, Math.max(1.2, e.s * 0.28), al * 0.40);
      ctx.globalAlpha = al;
      if (level > 0) {
        // Uniform scaling preserves the round bead; only the cached sprite changes with speed.
        var inv = 1 / Math.sqrt(vn), ux = e.vx * inv, uy = e.vy * inv;
        var spr = gw.sprites.rain[level];
        ctx.setTransform(-uy * dpr, ux * dpr, -ux * dpr, -uy * dpr, e.x * dpr, e.y * dpr);
        ctx.drawImage(spr, -sw / 2, -sw / 2, sw, spr.gwHeightScale * sw);
        gw.rotated = true;
      } else {
        if (gw.rotated) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); gw.rotated = false; }
        ctx.drawImage(gw.sprites.drop, e.x - sw / 2, e.y - sw / 2, sw, sw);
      }
    }
    if (gw.rotated) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); gw.rotated = false; }
    ctx.globalAlpha = 1;
    if (kind === 'storm' && gw.flash > 0) {
      var ft = gw.flash;
      var fl = ft < 0.07 ? ft / 0.07 : ft < 0.18 ? 1 - (ft - 0.07) / 0.11 * 0.6 : ft < 0.26 ? 0.4 + (ft - 0.18) / 0.08 * 0.4 : Math.max(0, 0.8 * (1 - (ft - 0.26) / 0.44));
      ctx.globalAlpha = fl * (night ? 0.24 : 0.30);
      ctx.fillStyle = night ? 'rgb(255,236,200)' : 'rgb(255,250,235)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
  }
  function updateGameWeather(now) {
    var kind = st.phase === 'pick' ? 'clear' : gwKind(now);
    if (kind === 'clear') {
      if (gw.canvas && gw.drawn && gw.ctx) { gw.ctx.setTransform(1, 0, 0, 1, 0, 0); gw.ctx.clearRect(0, 0, gw.canvas.width, gw.canvas.height); gw.drawn = false; }
      if (gw.kind !== 'clear') { gw.kind = 'clear'; gwReset(); }
      gw.last = now;
      return;
    }
    if (!gwEnsureCanvas()) return;
    if (!gw.pool.length && !gw.drops.length) gwPrealloc();
    gwResize();
    gwBuildSprites();
    var dt = gw.last ? Math.min(0.1, Math.max(0, (now - gw.last) / 1000)) : 0.016;
    gw.last = now;
    if (gw.kind !== kind) {
      gw.kind = kind; gwReset();
      // Prime a few settled drops so weather is visible right away.
      var n = kind === 'fog' ? 0 : kind === 'snow' ? 8 : 36;
      for (var i = 0; i < n; i++) gwAddDrop(kind, 0.5 + gwRnd() * 1.5);
    }
    gwStep(dt, kind);
    gwDraw(kind);
    gw.drawn = true;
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
        var introScale = 1.55;
        var figScale = introScale * ((m && st.carScale) ? st.carScale / 1.55 : 1);
        ctx.scale(figScale * vehicle().w / 22, figScale);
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

    drawGoldenWash(ctx, w, h);
    updateGameWeather(now);
    // Suppress unused warning
    void pulse;
    ctx.restore();
  }

  function alignToNearbyRoad(m) {
    if(!st.alignStart)return;
    try {
      var best=null;
      var cosLat=Math.max(.15,Math.cos(st.lat*Math.PI/180));
      var original=m.getLayer('3d-buildings')||m.getLayer(GAME_BUILDINGS);
      var styleSources=[];
      if(original&&original.source)styleSources.push(original.source);
      if(!styleSources.length)return;
      var features=m.querySourceFeatures(styleSources[0],{sourceLayer:'transportation'});
      var allowed=/^(motorway|trunk|primary|secondary|tertiary|minor|residential|unclassified|service)$/;
      for(var i=0;i<features.length;i++){
        var ft=features[i],g=ft.geometry;
        if(!g||!ft.properties||!allowed.test(ft.properties['class']||''))continue;
        var lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
        for(var j=0;j<lines.length;j++)for(var k=0;k<lines[j].length-1;k++){
          var p=lines[j][k],q=lines[j][k+1];
          var ax=(p[0]-st.lng)*111320*cosLat,ay=(p[1]-st.lat)*111320;
          var dx=(q[0]-p[0])*111320*cosLat,dy=(q[1]-p[1])*111320;
          var l2=dx*dx+dy*dy;
          if(l2<1)continue;
          var u=clamp(-(ax*dx+ay*dy)/l2,0,1);
          var x=ax+u*dx,y=ay+u*dy,d=Math.hypot(x,y);
          if(d<100&&(!best||d<best.d))best={d:d,x:x,y:y,h:Math.atan2(dx,dy)};
        }
      }
      if(best){
        st.lng=wrapLng(st.lng+best.x/(111320*cosLat));
        st.lat+=best.y/111320;
        st.heading=best.h;
        st.camBearing=st.cameraMode==='car'?best.h*180/Math.PI:0;
        st.bearingVelocity=0;
        st.alignStart=false;
        syncCamera(m);
      }
    }catch(e){}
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
    updateGameRoads(m, now, false);
    if (snd.ctx) {
      if (snd.ctx.state !== 'running' && !document.hidden && soundAny() && now - (snd.retryAt || 0) > 1000) { snd.retryAt = now; resumeAudio(); }
      updateSound(now);
    }
    if(st.alignStart){
      var input=st.pedal.gas||st.pedal.brake||st.stick.active||Object.keys(st.keys).some(function(k){return st.keys[k];})||st.extInput;
      if(st.phase==='pick'||(st.phase==='drive'&&input)||Math.abs(st.speed)>.1)st.alignStart=false;
      else if(now-st.alignCheckAt>350){st.alignCheckAt=now;alignToNearbyRoad(m);}
    }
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
      if (!st.pausedForSafety && !st.garageOpen) {
        // Preserve driving speed on slow frames without taking unstable physics steps.
        var remaining=Math.min(rawDt,.5);
        if(remaining<=.05)stepPhysics(remaining,m,now);
        else {
          var steps=Math.ceil(remaining/.05);
          try {
            for(var step=0;step<steps;step++){
              st.deferCamera=step<steps-1;
              stepPhysics(remaining/steps,m,now);
            }
          } finally { st.deferCamera=false; }
        }
      }
      else if (!st.pausedForSafety) updateCamera(st.cameraDt || dt, m, now);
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
    loadSoundPrefs();
    loadGameWeather();
    try { if (typeof window.closeRoutePanel === 'function') window.closeRoutePanel(); } catch (e) {}
    try { if (typeof window.dismissSplash === 'function') window.dismissSplash(true); } catch (e) {}

    try { m.stop(); } catch (e) {} 
    saveMapState(m);
    cacheViewport(m);
    guardMapJumps(m);
    if (!st.resizeBound) {
      st.resizeBound = true;
      window.addEventListener('resize', function() { if (st.open) cacheViewport(getMap()); });
    }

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
    st.alignStart = typeof opts.heading !== 'number';
    st.alignCheckAt = 0;
    st.speed = 0; st.vx = 0; st.vy = 0; st.steerVisual = 0; st.braking = false; st.steerSmooth = 0; st.yawRate = 0;
    roads.ready = false; roads.segs = []; roads.at = 0; roads.curbHits = 0; st.pendingSnap = true; st.pendingSnapHeading = typeof opts.heading !== 'number';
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
    st.garageOpen = false;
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
    updateGameRoads(m, performance.now(), true);
    if (soundAny()) { ensureAudio(); updateSound(performance.now()); }
    hookAudioGestures();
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
    gw.canvas = null; gw.ctx = null; gw.kind = 'clear'; gw.drawn = false; gwReset();
    gw.fogDepth = null; gw.fogEdge = null; gw.fogCtx = null; gw.sprites = {}; gw.night = null; gwCache.dirty = true;
    st.overlay = null; st.canvas = null; st.ctx = null; st.garageEl = null; st.garageOpen = false;
    st.keys = {}; st.extInput = null;
    document.body.classList.remove('castle-drive-active');

    var m = getMap();
    unguardMapJumps(m);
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
    setGarage: setGarage,
    setCameraMode: function(mode) {
      chooseCamera(mode);
      
    },
    engineProfiles: ENGINE_PROFILES,
    engineCarMap: ENGINE_CAR_MAP,
    state: function() {
      return {
        open: st.open,
        phase: st.phase,
        lng: st.lng,
        lat: st.lat,
        heading: st.heading,
        speedMph: Math.round(Math.abs(st.speed) * 2.23694),
        onRoad: roads.ready ? (function(){ var p = toLocal(st.lng, st.lat); return onRoadAt(p[0], p[1]); })() : null,
        roadsReady: roads.ready,
        roadSegments: roads.count,
        curbHits: roads.curbHits,
        curbHit: !!st.curbHit,
        near: roads.ready ? roadDebug() : null,
        steerSmooth: st.steerSmooth || 0,
        yawRateDeg: (st.yawRate || 0) * 180 / Math.PI,
        carLengthPx: st.carLengthPx || 0,
        carLengthM: vehicle().len,
        pxPerM: st.pxPerM || 0,
        speedMps: st.speed,
        grade: st.grade,
        hasTerrain: st.hasTerrain,
        score: st.score,
        coinsCount: st.coins.length,
        cameraMode: st.cameraMode,
        car: garage.car,
        paint: garage.paint,
        garageOpen: !!st.garageOpen,
        camera: { pitch: st.camPitch, bearing: st.camBearing, zoom: st.camZoom, offset: st.camOffset },
        pausedForSafety: st.pausedForSafety,
        rafActive: st.raf !== 0,
        fps: st.fps,
        introT: st.introT,
        sound: { state: snd.ctx ? snd.ctx.state : 'none', engine: snd.engine, rain: snd.rain, radio: snd.radio },
        weather: { kind: gw.kind, drops: gw.drops.length }
      };
    }
  };
})();
