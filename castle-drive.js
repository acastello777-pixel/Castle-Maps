/* Castle Maps — Secret Bird's-Eye Driving Game (lazy-loaded) */
(function() {
  'use strict';
  if (window.CastleDrive) return;

  // Free roam is paused: the game opens straight into rally. Set to true to restore free roam.
  var FREE_ROAM_ENABLED = false;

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
       'body.castle-drive-active #bsSideBtn,',
      'body.castle-drive-active #bsSidePanel,',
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
      'body.night #castleDriveOverlay:not(.cd-force-day), #castleDriveOverlay.cd-force-night {',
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
    s.textContent += "\n#castleDriveOverlay .cd-garage-toggle { opacity:.72; font-size:16px; letter-spacing:1px; }\n#castleDriveOverlay .cd-garage-backdrop { position:absolute; inset:0; z-index:30; pointer-events:auto; background:rgba(12,10,8,.34); display:none; align-items:flex-end; justify-content:center; padding:max(58px,calc(env(safe-area-inset-top,14px) + 46px)) 14px max(18px,env(safe-area-inset-bottom,18px)); }\n#castleDriveOverlay.cd-garage-open .cd-garage-backdrop { display:flex; }\n#castleDriveOverlay.cd-garage-open .cr-hud-lap, #castleDriveOverlay.cd-garage-open .cr-mini-map, #castleDriveOverlay.cd-garage-open .cr-drift-hud, #castleDriveOverlay.cd-garage-open .cr-reset-btn { opacity:0 !important; visibility:hidden !important; pointer-events:none !important; }\n#castleDriveOverlay .cd-garage { width:100%; max-width:420px; max-height:100%; overflow-y:auto; -webkit-overflow-scrolling:touch; scroll-behavior:smooth; overscroll-behavior:contain; touch-action:pan-y; padding:18px 18px 24px; border-radius:22px; background:var(--cd-bg-strong); color:var(--cd-ink); border:1px solid var(--cd-border); box-shadow:var(--cd-shadow); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); font-weight:300; }\n#castleDriveOverlay .cd-garage-grid-rally { display:none; grid-template-columns:repeat(3,minmax(0,1fr)); gap:9px; }\n#castleDriveOverlay.cd-rally-menu .cd-garage-grid-rally { display:grid; }\n#castleDriveOverlay.cd-rally-menu .cd-garage-grid-city, #castleDriveOverlay.cd-rally-menu .cd-paint-label, #castleDriveOverlay.cd-rally-menu .cd-paints, #castleDriveOverlay.cd-rally-menu .cd-camchoice { display:none; }\n#castleDriveOverlay .cd-car-option { position:relative; }\n#castleDriveOverlay .cd-car-option.cd-car-locked { opacity:.62; cursor:default; }\n#castleDriveOverlay .cd-car-lock { position:absolute; top:7px; right:7px; font-size:9px; letter-spacing:0.05em; text-transform:uppercase; padding:2px 6px; border-radius:999px; background:var(--cd-bg); color:var(--cd-muted); border:1px solid var(--cd-border); }\n#castleDriveOverlay .cd-garage-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }\n#castleDriveOverlay .cd-garage-title { font-size:19px; font-weight:300; }\n#castleDriveOverlay .cd-garage-done { border:0; background:transparent; color:var(--cd-ink); font:300 13px Inter,sans-serif; cursor:pointer; padding:8px 2px; }\n#castleDriveOverlay .cd-garage-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }\n#castleDriveOverlay .cd-car-option { min-width:0; display:flex; flex-direction:column; align-items:center; gap:3px; padding:9px 4px 10px; border-radius:13px; border:1px solid var(--cd-border); background:transparent; color:var(--cd-ink); cursor:pointer; font:300 11px/1.25 Inter,sans-serif; }\n#castleDriveOverlay .cd-car-option[aria-checked=true] { border-color:var(--cd-gold); background:var(--cd-gold-soft); }\n#castleDriveOverlay .cd-car-option canvas { width:100%; height:84px; display:block; border-radius:9px; }\n#castleDriveOverlay .cd-garage-note { min-height:16px; margin:10px 0 14px; color:var(--cd-muted); font-size:11px; text-align:center; }\n#castleDriveOverlay .cd-paints { display:flex; justify-content:space-between; gap:4px; }\n#castleDriveOverlay .cd-paint { flex:0 1 36px; min-width:0; aspect-ratio:1; padding:3px; border-radius:50%; border:1px solid transparent; background:transparent; cursor:pointer; }\n#castleDriveOverlay .cd-paint span { display:block; width:100%; height:100%; border-radius:50%; border:1px solid var(--cd-border); }\n#castleDriveOverlay .cd-paint[aria-checked=true] { border-color:var(--cd-gold); box-shadow:0 0 0 1px var(--cd-gold); }\n#castleDriveOverlay .cd-paint-label { margin-bottom:10px; font-size:12px; color:var(--cd-muted); }\n#castleDriveOverlay .cd-sound { margin-top:16px; border-top:1px solid var(--cd-border); padding-top:10px; }\n#castleDriveOverlay .cd-camchoice { margin-top:12px; }\n#castleDriveOverlay .cd-cam-opts { display:flex; gap:8px; }\n#castleDriveOverlay .cd-cam-opt { flex:1; padding:8px 6px; border-radius:12px; border:1px solid var(--cd-border); background:transparent; color:var(--cd-ink); font:300 13px Inter,sans-serif; cursor:pointer; }\n#castleDriveOverlay .cd-cam-opt[aria-checked=true] { border-color:var(--cd-gold); background:var(--cd-gold-soft); }\n#castleDriveOverlay .cd-cam-note { margin-top:6px; font-size:11px; color:var(--cd-muted); }\n#castleDriveOverlay .cd-sound-label { font-size:12px; color:var(--cd-muted); margin-bottom:2px; }\n#castleDriveOverlay .cd-sound-row { width:100%; display:flex; justify-content:space-between; align-items:center; padding:9px 2px; border:0; background:transparent; color:var(--cd-ink); font:300 14px Inter,sans-serif; cursor:pointer; }\n#castleDriveOverlay .cd-switch { width:34px; height:20px; border-radius:10px; border:1px solid var(--cd-border); position:relative; transition:background-color .35s cubic-bezier(.22,.61,.36,1), border-color .35s cubic-bezier(.22,.61,.36,1); }\n#castleDriveOverlay .cd-switch::after { content:''; position:absolute; top:2px; left:2px; width:14px; height:14px; border-radius:50%; background:var(--cd-muted); transition:transform .4s cubic-bezier(.22,.61,.36,1), background-color .35s ease; }\n#castleDriveOverlay .cd-sound-row[aria-checked=true] .cd-switch { background:var(--cd-gold-soft); border-color:var(--cd-gold); }\n#castleDriveOverlay .cd-sound-row[aria-checked=true] .cd-switch::after { transform:translateX(14px); background:var(--cd-gold); }\n";
    s.textContent += '\n#castleDriveOverlay .cd-help-backdrop { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; padding:22px; pointer-events:none; opacity:0; visibility:hidden; background:rgba(12,10,8,.22); transition:opacity .55s cubic-bezier(.22,.61,.36,1), visibility 0s linear .55s; }\n#castleDriveOverlay .cd-help-backdrop.on { opacity:1; visibility:visible; pointer-events:auto; transition:opacity .55s cubic-bezier(.22,.61,.36,1), visibility 0s; }\n#castleDriveOverlay .cd-help { width:100%; max-width:340px; padding:24px 22px 20px; border-radius:24px; background:var(--cd-bg-strong); color:var(--cd-ink); border:1px solid var(--cd-border); box-shadow:var(--cd-shadow); backdrop-filter:blur(18px); -webkit-backdrop-filter:blur(18px); font-weight:300; transform:translateY(10px) scale(.985); transition:transform .6s cubic-bezier(.22,.61,.36,1); }\n#castleDriveOverlay .cd-help-backdrop.on .cd-help { transform:none; }\n#castleDriveOverlay .cd-help-title { font-size:20px; font-weight:300; letter-spacing:.01em; text-align:center; margin-bottom:16px; }\n#castleDriveOverlay .cd-help-rows { display:flex; flex-direction:column; gap:12px; }\n#castleDriveOverlay .cd-help-row { display:flex; align-items:center; gap:13px; font-size:13.5px; font-weight:300; line-height:1.35; }\n#castleDriveOverlay .cd-help-row svg { flex:0 0 24px; width:24px; height:24px; color:var(--cd-gold); }\n#castleDriveOverlay .cd-help-go { display:block; width:100%; margin-top:20px; padding:12px 16px; border-radius:999px; border:1px solid var(--cd-gold); background:var(--cd-gold-soft); color:var(--cd-ink); font:300 15px Inter,sans-serif; letter-spacing:.02em; cursor:pointer; }\n#castleDriveOverlay .cd-howto { width:100%; display:flex; justify-content:space-between; align-items:center; margin-top:8px; padding:11px 2px 3px; border:0; border-top:1px solid var(--cd-border); background:transparent; color:var(--cd-ink); font:300 14px Inter,sans-serif; cursor:pointer; }\n#castleDriveOverlay .cd-howto span:last-child { color:var(--cd-muted); }\n@media (prefers-reduced-motion: reduce) { #castleDriveOverlay .cd-help-backdrop, #castleDriveOverlay .cd-help { transition:none; } }\n';
    s.textContent += "\n#castleDriveOverlay .cd-wx-seg { display:flex; gap:4px; margin:8px 0 6px; padding:3px; border-radius:12px; border:1px solid var(--cd-border); }\n#castleDriveOverlay .cd-wx-seg button, #castleDriveOverlay .cd-wx-kinds button { border:0; background:transparent; color:var(--cd-muted); font:300 13px Inter,sans-serif; cursor:pointer; border-radius:9px; padding:7px 4px; transition:background-color .3s ease, color .3s ease; }\n#castleDriveOverlay .cd-wx-seg button { flex:1; }\n#castleDriveOverlay .cd-wx-kinds { display:flex; flex-wrap:wrap; gap:6px; margin:4px 0 2px; }\n#castleDriveOverlay .cd-wx-kinds[hidden] { display:none; }\n#castleDriveOverlay .cd-wx-kinds button { flex:1 1 28%; border:1px solid var(--cd-border); }\n#castleDriveOverlay .cd-wx-seg button[aria-checked=true], #castleDriveOverlay .cd-wx-kinds button[aria-checked=true] { background:var(--cd-gold-soft); color:var(--cd-ink); box-shadow:inset 0 0 0 1px var(--cd-gold); }\n#castleDriveOverlay .cd-wx-note { min-height:14px; margin-top:6px; font-size:11px; color:var(--cd-muted); }\n";
    s.textContent += "\n#castleDriveOverlay .cd-rally-wrap { margin-top:14px; border-top:1px solid var(--cd-border); padding-top:12px; }\n#castleDriveOverlay .cd-rally-btn { width:100%; display:flex; justify-content:space-between; align-items:center; padding:11px 13px; border-radius:13px; border:1px solid var(--cd-border); background:var(--cd-gold-soft); color:var(--cd-ink); font:400 13px/1.2 Inter,sans-serif; cursor:pointer; }\n#castleDriveOverlay .cd-rally-btn:active { transform:scale(0.985); }\n#castleDriveOverlay .cd-rally-sub { font-size:11px; color:var(--cd-muted); font-weight:300; }\n#castleDriveOverlay .cd-time-wrap { margin-top:14px; border-top:1px solid var(--cd-border); padding-top:10px; }\n#castleDriveOverlay .cd-time-label { font-size:12px; color:var(--cd-muted); margin-bottom:8px; }\n#castleDriveOverlay .cd-time-seg { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; }\n#castleDriveOverlay .cd-time-opt { padding:8px 6px; border-radius:10px; border:1px solid var(--cd-border); background:transparent; color:var(--cd-ink); font:300 12px/1 Inter,sans-serif; cursor:pointer; }\n#castleDriveOverlay .cd-time-opt[aria-checked=true] { border-color:var(--cd-gold); background:var(--cd-gold-soft); font-weight:400; }\n";
        s.textContent += "\n/* v68: Rally button directly under the mph pill in free roam */\n#castleDriveOverlay .cd-rally-hud { position:absolute; top:calc(max(14px, env(safe-area-inset-top, 14px)) + 50px); left:14px; height:44px; min-width:76px; padding:0 18px; border-radius:999px; display:inline-flex; align-items:center; justify-content:center; background:var(--cd-bg); color:var(--cd-ink); border:1px solid var(--cd-border); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); box-shadow:var(--cd-shadow); font:400 13px/1 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; letter-spacing:0.04em; cursor:pointer; pointer-events:none; -webkit-tap-highlight-color:transparent; opacity:0; transform:translateY(-6px); transition:opacity 0.28s ease, transform 0.28s ease; z-index:3; }\n#castleDriveOverlay .cd-rally-hud:active { transform:scale(0.96); }\n#castleDriveOverlay.cd-controls-on:not(.cd-picking) .cd-rally-hud { opacity:1; transform:translateY(0); pointer-events:auto; }\nbody.castle-rally-active #castleDriveOverlay .cd-rally-hud, #castleDriveOverlay.cd-garage-open .cd-rally-hud { opacity:0 !important; pointer-events:none !important; }\nbody:not(.castle-rally-active) #castleDriveOverlay #cdRadioPill { top:calc(max(14px, env(safe-area-inset-top, 14px)) + 102px); }\n/* Handbrake button: sits left of the GAS/BRK stack, bottom-aligned with BRK */\n#castleDriveOverlay .cd-pedals { flex-direction:row; align-items:flex-end; gap:12px; }\n#castleDriveOverlay .cd-pedal-col { display:flex; flex-direction:column; gap:10px; }\n#castleDriveOverlay .cd-hb { width:60px; height:60px; border-radius:50%; font-weight:400; letter-spacing:0.1em; -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; }\n#castleDriveOverlay .cd-hb-icon { display:block; width:18px; height:18px; line-height:0; }\n#castleDriveOverlay .cd-hb-icon svg { width:18px; height:18px; stroke:currentColor; fill:none; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }\n#castleDriveOverlay .cd-hb-icon svg circle { fill:currentColor; stroke:none; }\n#castleDriveOverlay .cd-hb.pressed { background:var(--cd-bg-strong); border-color:var(--cd-gold); color:var(--cd-gold); box-shadow:var(--cd-shadow), inset 0 0 0 1.5px var(--cd-gold); }\n";
    if (!FREE_ROAM_ENABLED) {
      s.textContent += '\n' + [
        '#castleDriveOverlay.cd-rally-only #cdRallyHudBtn, #castleDriveOverlay.cd-rally-only #crCityBtn, #castleDriveOverlay.cd-rally-only .cd-rally-wrap, #castleDriveOverlay.cd-rally-only #cdTeleBtn, #castleDriveOverlay.cd-rally-only .cd-intro-skip { display:none !important; }',
        '#castleDriveOverlay.cd-rally-loading { background:#F8F4EC; pointer-events:auto; }',
        'body.night #castleDriveOverlay.cd-rally-loading:not(.cd-force-day), #castleDriveOverlay.cd-rally-loading.cd-force-night { background:#14110E; }',
        '#castleDriveOverlay.cd-rally-loading > :not(#cdRallyLoading), #castleDriveOverlay.cd-rally-loading > :not(#cdRallyLoading) * { visibility:hidden !important; pointer-events:none !important; }',
        'body.cd-rally-only-active #map { visibility:hidden !important; }',
        '#cdRallyLoading { position:absolute; inset:0; z-index:40; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; color:var(--cd-ink); background:#F8F4EC; font-weight:300; font-size:15px; letter-spacing:.02em; pointer-events:auto; }',
        'body.night #castleDriveOverlay:not(.cd-force-day) #cdRallyLoading, #castleDriveOverlay.cd-force-night #cdRallyLoading { background:#14110E; }',
        '#cdRallyLoading .cd-rally-loading-actions { display:flex; gap:10px; }',
        '#cdRallyLoading .cd-rally-loading-close { position:absolute; top:max(14px, env(safe-area-inset-top, 14px)); right:14px; }',
        '#cdRallyLoading button { width:44px; height:44px; padding:0; border:1px solid var(--cd-border); border-radius:999px; background:transparent; color:var(--cd-ink); font:300 14px "Inter",-apple-system,sans-serif; cursor:pointer; }',
        '#cdRallyLoading .cd-rally-loading-close { font-size:20px; }',
        '#cdRallyLoading[hidden] { display:none !important; }',
        '#cdRallyLoading .cd-rally-retry { width:auto; padding:0 20px; }'
      ].join('\n');
    }
    document.head.appendChild(s);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function wrapLng(lng) { return ((lng + 180) % 360 + 360) % 360 - 180; }
  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  var TIME_KEY = 'castle_maps_game_time_v1';
  var gameTimeMode = 'auto';
  try {
    var savedTime = localStorage.getItem(TIME_KEY);
    if (savedTime === 'day' || savedTime === 'night' || savedTime === 'auto') gameTimeMode = savedTime;
  } catch (e) {}
  function isNightMode() {
    if (window.CastleGameTheme && typeof window.CastleGameTheme.isEffectiveNight === 'function') return window.CastleGameTheme.isEffectiveNight();
    if (gameTimeMode === 'night') return true;
    if (gameTimeMode === 'day') return false;
    return document.body.classList.contains('night');
  }
  function applyTimeClass() {
    if (!st.overlay) return;
    var tm = (window.CastleGameTheme && typeof window.CastleGameTheme.getTimeMode === 'function') ? window.CastleGameTheme.getTimeMode() : gameTimeMode;
    st.overlay.classList.toggle('cd-force-night', tm === 'night');
    st.overlay.classList.toggle('cd-force-day', tm === 'day');
  }
  function setTimeOfDay(mode) {
    if (mode !== 'auto' && mode !== 'day' && mode !== 'night') return;
    gameTimeMode = mode;
    try { localStorage.setItem(TIME_KEY, mode); } catch (e) {}
    if (window.CastleGameTheme && typeof window.CastleGameTheme.setTimeMode === 'function') window.CastleGameTheme.setTimeMode(mode);
    applyTimeClass();
    refreshTimeControl();
    var m = getMap();
    if (FREE_ROAM_ENABLED && m && st.open && !st.rallyActive) {
      ensureGameBuildings(m, performance.now(), true);
      updateGameRoads(m, performance.now(), true);
    }
  }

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
    rallyActive: false,
    rallyLoading: false,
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
    smoke: [],
    driftAmt: 0,
    helpOpen: false,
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

  function copyPadding(p) {
    p = p || {};
    return { top: p.top || 0, bottom: p.bottom || 0, left: p.left || 0, right: p.right || 0 };
  }

  function saveMapState(m) {
    var c = m.getCenter();
    st.savedCamera = {
      center: [c.lng, c.lat],
      zoom: m.getZoom(),
      pitch: m.getPitch(),
      bearing: m.getBearing(),
      padding: copyPadding(m.getPadding ? m.getPadding() : null)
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
      var raw = localStorage.getItem(GAME_WX_KEY);
      if (!raw) return;
      if (GAME_WX_KINDS.indexOf(raw) !== -1) { gwx.mode = 'manual'; gwx.kind = raw; return; }
      var v = JSON.parse(raw);
      if (typeof v === 'string' && GAME_WX_KINDS.indexOf(v) !== -1) { gwx.mode = 'manual'; gwx.kind = v; return; }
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
    if (window.CastleGameTheme && window.CastleGameTheme.isActive()) { if (force || now - gr.checkAt >= 900) { gr.checkAt = now; var k = grReadWeather(); soundWeather(k === 'rain' || k === 'storm'); } return; }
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

  // Radio stations live in castle-radio.js (loaded on demand the first time the game opens).
  var radioScriptRequested = false;
  function loadRadioScript() {
    if (radioScriptRequested || window.CastleRadio) return;
    radioScriptRequested = true;
    var s = document.createElement('script');
    s.src = './castle-radio.js'; s.async = true;
    s.onload = function() { try { if (window.CastleRadio) window.CastleRadio.sync(); } catch (e) {} };
    s.onerror = function() { radioScriptRequested = false; };
    document.head.appendChild(s);
  }
  window.CastleDriveRadioHost = {
    context: function() { return snd.ctx || (soundAny() ? ensureAudio() : null); },
    destination: function() { return snd.master; },
    radioOn: function() { return !!snd.radio; },
    setRadio: function(on) { setSound('radio', !!on); },
    isOpen: function() { return !!st.open; }
  };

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
      var rState = (st.rallyActive && window.CastleRally && window.CastleRally.state) ? window.CastleRally.state() : null;
      var mph = rState ? Math.abs(rState.speedMph) : Math.abs(st.speed) * 2.23694;
      var on = active && snd.engine && st.phase !== 'pick';
      var P = engineProfile();
      if (!eng.ready && !eng.failed) setupEngineNode(ctx);
      if (eng.ready) {
        var thr = rState ? clamp(rState.throttle != null ? rState.throttle : (st.pedal && st.pedal.gas ? 1 : 0), 0, 1) : clamp(st.gasNow || 0, 0, 1);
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
    if (window.CastleRadio) {
      if (snd.radioN && snd.radioN.gain.gain.value !== 0) ramp(snd.radioN.gain.gain, 0, 0.1);
      try { window.CastleRadio.sync(); } catch (e) {}
    } else if (snd.radioN) {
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
  // Game weather chosen elsewhere (castle_maps_game_weather_v1). Missing or unknown = clear.
  function normalizeWeatherKind(k) {
    k = String(k || '').toLowerCase().replace(/^"|"$/g, '');
    if (k === 'thunder' || k === 'thunderstorm') k = 'storm';
    return (k === 'rain' || k === 'snow' || k === 'fog' || k === 'storm') ? k : 'clear';
  }
  function readGameWeatherSetting() {
    // Prefer the weather branch's live resolver when it is present.
    try {
      if (window.CastleGameWeather && typeof window.CastleGameWeather.current === 'function') {
        return normalizeWeatherKind(window.CastleGameWeather.current());
      }
    } catch (e) {}
    var raw = null;
    try { raw = localStorage.getItem('castle_maps_game_weather_v1'); } catch (e) { raw = null; }
    if (!raw) return 'clear';
    var k = raw;
    if (raw.charAt(0) === '{') {
      try { var o = JSON.parse(raw); k = (o && (o.kind || o.weather || o.mode)) || ''; } catch (e) { return 'clear'; }
    }
    // Auto mode follows live weather only through CastleGameWeather; without it, stay clear.
    if (raw.charAt(0) === '{') {
      try { var om = JSON.parse(raw); if (om && om.mode === 'auto') return 'clear'; } catch (e) { return 'clear'; }
    }
    return normalizeWeatherKind(k);
  }
  function updateGameWeatherKind(now) {
    if (st.wxCheckAt && now - st.wxCheckAt < 1000) return;
    st.wxCheckAt = now || 1;
    st.wxKind = readGameWeatherSetting();
  }
  // Soft two-note chime when a drift begins; only if game sound is on.
  function driftChime() {
    if (!snd.ctx || !soundAny() || !st.open) return;
    try {
      var ctx = snd.ctx, t = ctx.currentTime;
      [1318.5, 1760].forEach(function(f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        var t0 = t + i * 0.09;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.035, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
        o.connect(g); g.connect(snd.master || ctx.destination);
        o.start(t0); o.stop(t0 + 0.6);
      });
    } catch (e) {}
  }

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
    if (window.CastleRadio) { try { window.CastleRadio.sync(); } catch (e) {} }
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
    [['engine', 'Engine'], ['rain', 'Rain'], ['radio', 'Radio']].forEach(function(item) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cd-sound-row'; b.setAttribute('role', 'switch');
      b.setAttribute('data-sound', item[0]); b.setAttribute('aria-checked', 'false');
      b.innerHTML = '<span>' + item[1] + '</span><span class="cd-switch" aria-hidden="true"></span>';
      b.addEventListener('click', function() { setSound(item[0], !snd[item[0]]); });
      wrap.appendChild(b);
    });
    panel.appendChild(wrap);
    var how = document.createElement('button');
    how.type = 'button'; how.className = 'cd-howto'; how.id = 'cdHowTo';
    how.innerHTML = '<span>How to play</span><span aria-hidden="true">›</span>';
    how.addEventListener('click', function() { setGarageOpen(false); setHelpOpen(true); });
    panel.appendChild(how);
    refreshSoundToggles();
    if (window.CastleGameTheme && typeof window.CastleGameTheme.mountTimeControl === 'function') window.CastleGameTheme.mountTimeControl(panel);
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
    if (window.CastleGameTheme && window.CastleGameTheme.isActive()) return;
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
    if (window.CastleGameTheme) try { window.CastleGameTheme.exit(m); } catch (e) {}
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
          padding: copyPadding(st.savedCamera.padding)
        });
      } catch (e) {}
    }
  }


  /* ---- First-run "How to play" card ---- */
  var HELP_KEY = 'castle_maps_game_intro_seen_v1';
  function helpSeen() { try { return localStorage.getItem(HELP_KEY) === '1'; } catch (e) { return false; } }
  function helpIcon(paths) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  function buildHelp() {
    if (st.helpEl || !st.overlay) return;
    var root = document.createElement('div');
    root.className = 'cd-help-backdrop';
    root.id = 'cdHelp';
    root.setAttribute('aria-hidden', 'true');
    var rows = [
      [helpIcon('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M3.5 12h2m13 0h2"/>'), 'Drag the joystick to steer'],
      [helpIcon('<rect x="4" y="3.5" width="6.5" height="17" rx="3"/><rect x="13.5" y="3.5" width="6.5" height="17" rx="3"/><path d="m7.25 13.5-2-3 2-3m9.5 3 2 3-2 3"/>'), 'Hold GAS to go, BRK to slow or reverse'],
      [helpIcon('<path d="M4 18c3-1 4-6 8-7s5-4 8-6"/><path d="M4 21c4-1 5-4 8-5" stroke-dasharray="1.5 2.2"/>'), 'At speed, steer hard to drift, then steer back to catch it'],
      [helpIcon('<circle cx="12" cy="12" r="7.5"/><path d="M9.5 13.5V10h5v3.5zm0-3.5V8.6h1.4V10m2.2 0V8.6h1.4V10"/>'), 'Collect the gold coins'],
      [helpIcon('<path d="M4 20V9l5-4 5 4v11z"/><path d="M17 20v-6m0 0c-2-1-2-4 0-5 2 1 2 4 0 5z"/><path d="M3 20h18"/>'), 'Drive anywhere outside, but buildings and parks are walls'],
      [helpIcon('<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>'), 'Sound and cars are in the ••• menu']
    ];
    if (!FREE_ROAM_ENABLED) {
      rows[3][1] = 'Tap HB while steering to start a drift';
      rows[4][1] = 'Choose your rally stage from the top menu';
      rows[2][1] = 'Steer to start a drift, then steer back to catch it';
      rows.splice(2, 1);
    }
    var html = '<div class="cd-help" role="dialog" aria-modal="true" aria-label="How to play"><div class="cd-help-title">How to play</div><div class="cd-help-rows">';
    rows.forEach(function(r) { html += '<div class="cd-help-row">' + r[0] + '<span>' + r[1] + '</span></div>'; });
    html += '</div><button type="button" class="cd-help-go" id="cdHelpGo">Let\'s drive</button></div>';
    root.innerHTML = html;
    st.overlay.appendChild(root);
    st.helpEl = root;
    root.querySelector('#cdHelpGo').addEventListener('click', function(e) { e.stopPropagation(); setHelpOpen(false); });
  }
  function setHelpOpen(on) {
    if (!st.overlay) return;
    buildHelp();
    on = !!on;
    if (on && st.garageOpen) setGarageOpen(false);
    st.helpOpen = on;
    st.helpEl.classList.toggle('on', on);
    st.helpEl.setAttribute('aria-hidden', on ? 'false' : 'true');
    st.overlay.classList.toggle('cd-help-open', on);
    resetInputs();
    if (!on) { try { localStorage.setItem(HELP_KEY, '1'); } catch (e) {} }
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
      '  <button type="button" class="cd-rally-hud" id="cdRallyHudBtn" aria-label="Open rally track" title="Rally track">Rally</button>',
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
      '    <button type="button" class="cd-pedal cd-hb" id="cdHandbrakeBtn" aria-label="Handbrake (drift)"><span class="cd-hb-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21V9"/><path d="M12 9c0-3 1.6-5 4.5-5.5"/><circle cx="12" cy="9" r="1.6"/></svg></span><span>HB</span></button>',
      '    <div class="cd-pedal-col">',
      '    <button type="button" class="cd-pedal" id="cdGasBtn" aria-label="Gas"><span class="cd-pedal-icon">&#9650;</span><span>GAS</span></button>',
      '    <button type="button" class="cd-pedal" id="cdBrakeBtn" aria-label="Brake or reverse"><span class="cd-pedal-icon">&#9660;</span><span>BRK</span></button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');
    if (!FREE_ROAM_ENABLED) {
      el.classList.add('cd-rally-only', 'cd-rally-loading');
      var loadingEl = document.createElement('div');
      loadingEl.id = 'cdRallyLoading';
      loadingEl.setAttribute('role', 'status');
      loadingEl.innerHTML = '<div class="cd-rally-loading-text">Loading rally…</div>' +
        '<button type="button" class="cd-rally-retry" hidden>Try again</button>' +
        '<button type="button" class="cd-rally-loading-close" aria-label="Exit driving game" title="Exit game">&times;</button>';
      loadingEl.querySelector('.cd-rally-loading-close').addEventListener('click', function(e) { e.stopPropagation(); close(false); });
      loadingEl.querySelector('.cd-rally-retry').addEventListener('click', function(e) {
        e.stopPropagation();
        showRallyLoading('Loading rally…', false);
        enterRally();
      });
      el.appendChild(loadingEl);
    }
    document.body.appendChild(el);

    st.overlay = el;
    applyTimeClass();
    st.canvas = el.querySelector('#cdCanvas');
    st.ctx = st.canvas.getContext('2d');
    st.speedEl = el.querySelector('#cdSpeed');
    st.scoreEl = el.querySelector('#cdScore');
    st.roadEl = el.querySelector('#cdRoadTag');
    st.camBtn = el.querySelector('#cdCamBtn');
    st.teleBtn = el.querySelector('#cdTeleBtn');
    var rallyHudBtn = el.querySelector('#cdRallyHudBtn');
    if (rallyHudBtn) {
      ['pointerdown', 'pointerup', 'touchstart', 'touchend'].forEach(function(t) { rallyHudBtn.addEventListener(t, function(e) { e.stopPropagation(); }); });
      rallyHudBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (st.rallyActive) return;
        enterRally();
      });
    }
    st.knobEl = el.querySelector('#cdStickKnob');
    st.gasEl = el.querySelector('#cdGasBtn');
    st.brakeEl = el.querySelector('#cdBrakeBtn');
    st.handbrakeEl = el.querySelector('#cdHandbrakeBtn');
    st.pickInput = el.querySelector('#cdPickInput');
    st.pickResults = el.querySelector('#cdPickResults');

    bindDomEvents();
    resizeCanvas();
  }

  function resizeCanvas() {
    if (!st.canvas) return;
    var baseDpr = Math.min(window.devicePixelRatio || 1, 2);
    var dpr = window.CastleGameTheme && window.CastleGameTheme.pixelRatio ? window.CastleGameTheme.pixelRatio(baseDpr) : baseDpr;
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
    if (!m || !st.open || !FREE_ROAM_ENABLED) return;
    st.phase = 'pick';
    st.speed = 0; st.vx = 0; st.vy = 0;
    st.stick.active = false; st.stick.dx = 0; st.stick.dy = 0;
    st.pedal.gas = false; st.pedal.brake = false; st.pedal.handbrake = false;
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
      if (window.CastleGameTheme && window.CastleGameTheme.resetEffects) window.CastleGameTheme.resetEffects();
      st.coins = [];
      st.coinSpawnAt = 0;
      st.headlightBlink = 0.6;
      st.steerSmooth = 0;
      st.elevInit = true;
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
    st.pedal.gas=false; st.pedal.brake=false; st.pedal.handbrake=false;
    st.extInput=null;
    if(st.gasEl)st.gasEl.classList.remove('pressed');
    if(st.brakeEl)st.brakeEl.classList.remove('pressed');
    if(st.handbrakeEl)st.handbrakeEl.classList.remove('pressed');
    updateKnobVisual();
  }
  var RALLY_CARS = [
    { id: 'rally_wrc', name: 'Rally Hatch', note: '4WD gravel spec · Balanced', body: '#F4F1EA', accent: '#C99A3B', stripe: '#C93B2B', locked: false },
    { id: 'rally_groupb', name: 'Group B', note: 'Unlockable rally coupe · Coming soon', body: '#D94B38', accent: '#F2E7D3', stripe: '#22201E', locked: true },
    { id: 'rally_raid', name: 'Dakar Raid', note: 'Unlockable desert runner · Coming soon', body: '#3B6E8C', accent: '#E5B95C', stripe: '#F4F1EA', locked: true }
  ];
  var selectedRallyCar = 'rally_wrc';

  function drawRallyThumb(canvas, rc, night) {
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(200 * dpr);
    canvas.height = Math.round(168 * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 200, 168);
    // Soft studio lighting backdrop so thumbnails read cleanly in both day and night themes
    var bg = ctx.createRadialGradient(100, 82, 12, 100, 86, 92);
    if (night) {
      bg.addColorStop(0, 'rgba(255,246,225,0.22)');
      bg.addColorStop(1, 'rgba(255,246,225,0.04)');
    } else {
      bg.addColorStop(0, 'rgba(255,252,245,0.88)');
      bg.addColorStop(1, 'rgba(218,210,196,0.26)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 200, 168);

    ctx.save();
    ctx.translate(100, 86);
    // Ground contact shadow
    ctx.fillStyle = night ? 'rgba(0,0,0,0.45)' : 'rgba(28,24,18,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 44, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tires (4 wide rally tires)
    ctx.fillStyle = '#242220';
    [[-34, -34], [24, -34], [-34, 24], [24, 24]].forEach(function(pt) {
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(pt[0], pt[1], 11, 22, 4) : ctx.fillRect(pt[0], pt[1], 11, 22);
      ctx.fill();
    });

    // Main rally chassis
    ctx.fillStyle = rc.body;
    ctx.strokeStyle = 'rgba(20,18,16,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-30, -56, 60, 112, 14) : ctx.rect(-30, -56, 60, 112);
    ctx.fill();
    ctx.stroke();

    // Center racing stripe & gold accent
    ctx.fillStyle = rc.stripe;
    ctx.fillRect(-7, -55, 14, 110);
    ctx.fillStyle = rc.accent;
    ctx.fillRect(-11, -55, 3, 110);
    ctx.fillRect(8, -55, 3, 110);

    // Windshield & rear glass
    ctx.fillStyle = '#333B46';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-22, -26, 44, 20, 5) : ctx.rect(-22, -26, 44, 20);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-17, -23, 14, 13);

    // Roof + roof scoop
    ctx.fillStyle = rc.body;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-20, -4, 40, 30, 5) : ctx.rect(-20, -4, 40, 30);
    ctx.fill();
    ctx.fillStyle = rc.accent;
    ctx.fillRect(-5, -2, 10, 11);

    // Rear rally wing
    ctx.fillStyle = '#252321';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-31, 44, 62, 11, 3) : ctx.rect(-31, 44, 62, 11);
    ctx.fill();

    // 4 signature yellow rally fog lamps on nose
    ctx.fillStyle = '#22201E';
    ctx.fillRect(-18, -60, 36, 6);
    [-12, -4, 4, 12].forEach(function(lx) {
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(lx, -57, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Taillights
    ctx.fillStyle = '#E03B2E';
    ctx.fillRect(-25, 53, 12, 3.5);
    ctx.fillRect(13, 53, 12, 3.5);
    ctx.restore();
  }

  function setGarageOpen(on) {
    if(!st.open || !st.garageEl)return;
    if(on && st.phase!=='drive')return;
    on=!!on;
    if(on===!!st.garageOpen)return;
    st.garageOpen=on;
    st.overlay.classList.toggle('cd-rally-menu', !!(on && st.rallyActive));
    st.overlay.classList.toggle('cd-garage-open',on);
    st.garageEl.setAttribute('aria-hidden',on?'false':'true');
    st.overlay.querySelector('#cdGarageBtn').setAttribute('aria-expanded',on?'true':'false');
    resetInputs();
    if(on){ refreshGarage(); loadGameWeather(); refreshWeatherControl(); }
  }
  function refreshGarage() {
    var root=st.garageEl;
    if(!root)return;
    st.overlay.classList.toggle('cd-rally-menu', !!st.rallyActive);
    var isNight = isNightMode();
    if (st.rallyActive) {
      root.querySelectorAll('[data-rally-car]').forEach(function(btn) {
        var id = btn.getAttribute('data-rally-car');
        var rc = RALLY_CARS.find(function(x) { return x.id === id; });
        if (!rc) return;
        btn.setAttribute('aria-checked', String(!rc.locked && id === selectedRallyCar));
        var c = btn.querySelector('canvas');
        if (c) drawRallyThumb(c, rc, isNight);
      });
      var selRc = RALLY_CARS.find(function(x) { return x.id === selectedRallyCar; }) || RALLY_CARS[0];
      root.querySelector('.cd-garage-note').textContent = selRc.name + ' · ' + selRc.note;
    } else {
      root.querySelectorAll('[data-car]').forEach(function(btn) {
        var kind=btn.getAttribute('data-car');
        btn.setAttribute('aria-checked',String(kind===garage.car));
        var c=btn.querySelector('canvas');
        var dpr=Math.min(window.devicePixelRatio||1,3);
        c.width=Math.round(200*dpr);c.height=Math.round(168*dpr);
        var ctx=c.getContext('2d');
        ctx.setTransform(dpr,0,0,dpr,0,0);
        // Well-lit studio stage backdrop so dark cars pop in both day and night themes
        var bg=ctx.createRadialGradient(100,84,12,100,86,92);
        if(isNight){bg.addColorStop(0,'rgba(255,246,225,0.26)');bg.addColorStop(1,'rgba(255,246,225,0.05)');}
        else{bg.addColorStop(0,'rgba(255,252,245,0.92)');bg.addColorStop(1,'rgba(218,210,196,0.28)');}
        ctx.fillStyle=bg;ctx.fillRect(0,0,200,168);
        var cv=CARS[kind], fit=NEW_CARS?Math.min(2.75,134/(cv.h+8),176/(cv.w+8)):2.65;
        var thumbColor=paintColor();
        if(thumbColor==='#1B1A18'||thumbColor==='#292520')thumbColor=isNight?'#B89C68':'#3F3A34';
        drawModel(ctx,100,NEW_CARS?88:96,kind,thumbColor,57,fit,0,0,true);
      });
      root.querySelectorAll('[data-paint]').forEach(function(btn) {
        btn.setAttribute('aria-checked',String(btn.getAttribute('data-paint')===garage.paint));
      });
      var p=PAINTS.find(function(item){return item.id===garage.paint;});
      root.querySelector('.cd-garage-note').textContent=vehicle().name+' · '+vehicle().note;
    }
    root.querySelector('.cd-paint-label').textContent='Paint · '+(p?p.name:'Match theme');
    refreshTimeControl();
    refreshRallyRow();
  }
  function buildTimeControl(panel) {
    var wrap = document.createElement('div');
    wrap.className = 'cd-time-wrap';
    wrap.innerHTML = '<div class="cd-time-label">Time of day</div><div class="cd-time-seg" role="radiogroup" aria-label="Time of day"></div>';
    var seg = wrap.querySelector('.cd-time-seg');
    [['day', 'Day'], ['night', 'Night'], ['auto', 'Auto']].forEach(function(item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd-time-opt';
      b.setAttribute('role', 'radio');
      b.setAttribute('data-time', item[0]);
      b.setAttribute('data-game-time', item[0]);
      b.setAttribute('aria-pressed', String(gameTimeMode === item[0]));
      b.setAttribute('aria-checked', String(gameTimeMode === item[0]));
      b.textContent = item[1];
      b.addEventListener('click', function() { setTimeOfDay(item[0]); });
      seg.appendChild(b);
    });
    panel.appendChild(wrap);
  }
  function refreshTimeControl() {
    if (!st.garageEl) return;
    st.garageEl.querySelectorAll('[data-time]').forEach(function(b) {
      var on = b.getAttribute('data-time') === gameTimeMode; b.setAttribute('aria-checked', String(on)); b.setAttribute('aria-pressed', String(on));
    });
  }
  function buildRallyRow(panel) {
    var wrap = document.createElement('div');
    wrap.className = 'cd-rally-wrap';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'cdRallyBtn';
    btn.className = 'cd-rally-btn';
    btn.innerHTML = '<span id="cdRallyBtnTitle">Rally track</span><span class="cd-rally-sub" id="cdRallyBtnSub">Dirt stage · jumps</span>';
    btn.addEventListener('click', function() {
      setGarageOpen(false);
      if (st.rallyActive) exitRally();
      else enterRally();
    });
    wrap.appendChild(btn);
    panel.appendChild(wrap);
  }
  function refreshRallyRow() {
    if (!st.garageEl) return;
    var t = st.garageEl.querySelector('#cdRallyBtnTitle');
    var sub = st.garageEl.querySelector('#cdRallyBtnSub');
    if (t) t.textContent = st.rallyActive ? 'Return to city' : 'Rally track';
    if (sub) sub.textContent = st.rallyActive ? 'Back to map streets' : 'Dirt stage · jumps';
  }
  var rallyInput = { steer: 0, gas: 0, brake: 0, handbrake: false };
  function setRallyInput(steer, gas, brake, handbrake) {
    rallyInput.steer = steer; rallyInput.gas = gas; rallyInput.brake = brake; rallyInput.handbrake = handbrake;
    return rallyInput;
  }
  function readRallyInput() {
    var steer = 0, gas = 0, brake = 0, handbrake = false;
    if (st.extInput) {
      steer = clamp(st.extInput.steer || 0, -1, 1);
      gas = st.extInput.gas ? Number(st.extInput.gas) : 0;
      brake = st.extInput.brake ? Number(st.extInput.brake) : 0;
      handbrake = !!st.extInput.handbrake;
      return setRallyInput(steer, gas, brake, handbrake);
    }
    if (st.stick.active) {
      var dx = st.stick.dx;
      steer = Math.abs(dx) < 0.08 ? 0 : clamp((dx - Math.sign(dx) * 0.08) / 0.92, -1, 1);
      if (st.stick.dy < -0.25) gas = Math.max(gas, clamp((-st.stick.dy - 0.25) / 0.75, 0, 1));
      if (st.stick.dy > 0.35) brake = Math.max(brake, clamp((st.stick.dy - 0.35) / 0.65, 0, 1));
    }
    if (st.pedal.gas) gas = 1;
    if (st.pedal.brake) brake = 1;
    if (st.keys['arrowleft'] || st.keys['a']) steer = -1;
    if (st.keys['arrowright'] || st.keys['d']) steer = 1;
    if (st.keys['arrowup'] || st.keys['w']) gas = 1;
    if (st.keys['arrowdown'] || st.keys['s']) brake = 1;
    if (st.keys[' ']) handbrake = true;
    if (st.pedal.handbrake) handbrake = true;
    return setRallyInput(steer, gas, brake, handbrake);
  }
  function loadRally(cb) {
    if (st.rallyLoading) return;
    st.rallyLoading = true;
    function failed() {
      st.rallyLoading = false;
      var sub = document.getElementById('cdRallyBtnSub');
      if (sub) sub.textContent = 'Could not load · try again';
      if (!FREE_ROAM_ENABLED && st.open) showRallyLoading('Could not load rally', true);
    }
    function ready() {
      if (!window.CastleRally) { failed(); return; }
      window.CastleRally.prepare().then(function() {
        st.rallyLoading = false;
        cb();
      }, failed);
    }
    if (window.CastleRally && typeof window.CastleRally.enter === 'function') { ready(); return; }
    function loadRallyScript() {
      var s = document.createElement('script');
      s.src = './castle-rally.js';
      s.async = true;
      s.onload = ready;
      s.onerror = failed;
      document.head.appendChild(s);
    }
    if (window.CastleCarPhysics) { loadRallyScript(); return; }
    var p = document.createElement('script');
    p.src = './castle-carphysics.js';
    p.async = true;
    p.onload = loadRallyScript;
    p.onerror = loadRallyScript;
    document.head.appendChild(p);
  }
  function showRallyLoading(text, retry) {
    var loadingEl = st.overlay && st.overlay.querySelector('#cdRallyLoading');
    if (!loadingEl) return;
    loadingEl.hidden = false;
    loadingEl.querySelector('.cd-rally-loading-text').textContent = text;
    loadingEl.querySelector('.cd-rally-retry').hidden = !retry;
    st.overlay.classList.add('cd-rally-loading');
  }
  function revealRally() {
    if (!st.overlay || !st.overlay.classList.contains('cd-rally-loading')) return;
    st.overlay.classList.remove('cd-rally-loading');
    var loadingEl = st.overlay.querySelector('#cdRallyLoading');
    if (loadingEl) loadingEl.hidden = true;
  }
  function enterRally(opts) {
    if (!st.open) return false;
    if (!FREE_ROAM_ENABLED && st.rallyActive) return true;
    if (st.phase === 'intro') finishIntro();
    if (st.phase === 'pick') exitPickMode(false);
    setGarageOpen(false);
    resetInputs();
    loadRally(function() {
      if (!st.open || !window.CastleRally) return;
      st.rallyActive = true;
      st.rallySpeedText = null;
      try {
      window.CastleRally.enter({
        overlay: st.overlay,
        canvas: st.canvas,
        ctx: st.ctx,
        isNightMode: isNightMode,
        isSoundOn: function() { return !!(snd && snd.engine); },
        getWeather: grReadWeather,
        getCameraMode: function() { return st.cameraMode; },
        readInput: readRallyInput,
        setHudSpeed: function(mph) { if (st.speedEl && st.rallySpeedText !== mph) { st.rallySpeedText = mph; st.speedEl.textContent = String(mph); st.speedText = String(mph); } },
        onExit: function() {
          st.rallyActive = false;
          resetInputs();
          refreshRallyRow();
          if (!FREE_ROAM_ENABLED && st.open && !st.directClosing) close(false);
        }
      }, opts || {});
      } catch (err) {
        window.CastleRally.forceExit();
        st.rallyActive = false;
        var sub = document.getElementById('cdRallyBtnSub');
        if (sub) sub.textContent = '3D unavailable on this device';
        if (!FREE_ROAM_ENABLED && st.open) showRallyLoading('3D unavailable on this device', true);
      }
      refreshRallyRow();
    });
    return true;
  }
  function exitRally(opts) {
    if (!st.rallyActive || !window.CastleRally) return false;
    window.CastleRally.exit(opts || {});
    return true;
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
    panel.innerHTML='<div class="cd-garage-head"><div class="cd-garage-title">Garage</div><button type="button" class="cd-garage-done" id="cdGarageDone">Done</button></div><div class="cd-garage-grid cd-garage-grid-city" role="radiogroup" aria-label="Car type"></div><div class="cd-garage-grid-rally" role="radiogroup" aria-label="Rally cars"></div><div class="cd-garage-note"></div><div class="cd-paint-label"></div><div class="cd-paints" role="radiogroup" aria-label="Paint color"></div>';
    var grid=panel.querySelector('.cd-garage-grid-city');
    var rGrid=panel.querySelector('.cd-garage-grid-rally');
    RALLY_CARS.forEach(function(rc) {
      var rb=document.createElement('button');
      rb.type='button';
      rb.className='cd-car-option'+(rc.locked?' cd-car-locked':'');
      rb.setAttribute('data-rally-car',rc.id);
      rb.setAttribute('role','radio');
      rb.setAttribute('aria-label',rc.name+(rc.locked?' (Locked)':''));
      rb.setAttribute('aria-disabled',rc.locked?'true':'false');
      rb.appendChild(document.createElement('canvas'));
      var rLab=document.createElement('span');rLab.textContent=rc.name;rb.appendChild(rLab);
      if(rc.locked){var lk=document.createElement('span');lk.className='cd-car-lock';lk.textContent='Locked';rb.appendChild(lk);}
      rb.addEventListener('click',function(){
        if(rc.locked){panel.querySelector('.cd-garage-note').textContent=rc.name+' · '+rc.note;return;}
        selectedRallyCar=rc.id;
        refreshGarage();
      });
      rGrid.appendChild(rb);
    });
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
    buildTimeControl(panel);
    buildSoundToggles(panel);
    (function() {
      var wrap = document.createElement('div');
      wrap.className = 'cd-camchoice';
      wrap.innerHTML = '<div class="cd-sound-label">Camera</div><div class="cd-cam-opts" role="radiogroup" aria-label="Camera">' +
        '<button type="button" class="cd-cam-opt" data-camfollow="follow" role="radio">Follow</button>' +
        '<button type="button" class="cd-cam-opt" data-camfollow="fixed" role="radio">Fixed</button></div>' +
        '<div class="cd-cam-note">Follow turns with the car. Fixed keeps north up.</div>';
      wrap.querySelectorAll('[data-camfollow]').forEach(function(b) {
        b.addEventListener('click', function() { setCamFollow(b.getAttribute('data-camfollow')); });
      });
      panel.appendChild(wrap);
      wrap.querySelectorAll('[data-camfollow]').forEach(function(b) {
        b.setAttribute('aria-checked', String(b.getAttribute('data-camfollow') === (st.camFollow || 'follow')));
      });
    })();
    buildRallyRow(panel);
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
    if (st.handbrakeEl) {
      bindPedal(st.handbrakeEl, 'handbrake');
      st.handbrakeEl.addEventListener('lostpointercapture', function() { st.pedal.handbrake = false; st.handbrakeEl.classList.remove('pressed'); });
      st.handbrakeEl.addEventListener('contextmenu', function(e) { e.preventDefault(); });
    }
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
      if (st.rallyActive) exitRally();
      else if (st.phase === 'pick') exitPickMode(false);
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

  var historyBackPending = false;
  // history.back() is asynchronous. If the game is reopened before it finishes,
  // give the reopened game its own history entry instead of closing it.
  function onDeferredHistoryBack(e) {
    if (!historyBackPending) return;
    historyBackPending = false;
    window.removeEventListener('popstate', onDeferredHistoryBack, true);
    e.stopImmediatePropagation();
    if (st.open) {
      try {
        history.pushState({ castleDriveGame: true }, '');
        st.historyPushed = true;
      } catch (err) { st.historyPushed = false; }
    }
  }
  function onPopState() {
    if (historyBackPending) return;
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
  var ROAD_WIDTH = { motorway: 18, trunk: 16, motorway_link: 9, trunk_link: 9, primary_link: 9, primary: 14, secondary: 12.5, tertiary: 11.5, minor: 10, residential: 10,
    unclassified: 10, living_street: 9, service: 7, road: 10, busway: 9 };
  var DRIFT_MIN_MPH = 45;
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
      var cacheDist = Math.hypot(pc[0], pc[1]);
      if (cacheDist < 380) return;
      // Never drive past the cached roads while waiting for an idle callback.
      // Manual stepped runs rebuild at once so repeated runs are deterministic.
      if (st.manual || cacheDist >= 500) {
        if (now - roads.at >= 200 || (st.manual && cacheDist >= 380 && roads.at !== now)) buildRoads(m, now);
        return;
      }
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
  var nearCopy = [];
  function copyNear(src) {
    nearCopy.length = src.length;
    for (var i = 0; i < src.length; i++) nearCopy[i] = src[i];
    return nearCopy;
  }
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
          var lvl = ((cls === 'motorway' || cls === 'trunk') && pr.ramp !== 1 && pr.ramp !== '1') ? 1 : 0;
          var isRamp = cls === 'motorway_link' || cls === 'trunk_link' || ((pr.ramp === 1 || pr.ramp === '1') && (cls === 'motorway' || cls === 'trunk'));
          segs.push({ ax: ax, ay: ay, bx: bx, by: by, hw: hw, cls: cls, lvl: lvl, ramp: isRamp ? 1 : 0, ea: 0, eb: 0 });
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
    buildWalls(m);
    buildRamps();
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
    var cand = roads.grid ? copyNear(gridNear(x, y)) : null;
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

  // Nearby road lookup for lane assistance; reuses one result object.
  var laneRoad = { d: 0, px: 0, py: 0, s: null, dir: 0 };
  function alignedRoadNear(x, y, heading, maxDist, out) {
    var hx = Math.sin(heading), hy = Math.cos(heading);
    var cand = roads.grid ? gridNear(x, y) : null;
    var n = cand ? cand.length : roads.segs.length;
    var found = false, bestScore = 1e9;
    for (var c = 0; c < n; c++) {
      var sg = roads.segs[cand ? cand[c] : c];
      if ((st.elev || 0) > 0.55) { if (!(sg.lvl === 1 || sg.ramp)) continue; }
      else if ((st.elev || 0) < 0.4 && sg.lvl === 1) continue;
      var dx = sg.bx - sg.ax, dy = sg.by - sg.ay, l2 = dx * dx + dy * dy;
      if (!l2) continue;
      var l = Math.sqrt(l2);
      var align = (dx / l) * hx + (dy / l) * hy;
      if (Math.abs(align) < 0.8) continue;
      var u = clamp(((x - sg.ax) * dx + (y - sg.ay) * dy) / l2, 0, 1);
      var px = sg.ax + u * dx, py = sg.ay + u * dy;
      var d = Math.hypot(x - px, y - py);
      if (d > maxDist) continue;
      var score = d + (1 - Math.abs(align)) * 30;
      if (score < bestScore) {
        bestScore = score; found = true;
        out.d = d; out.px = px; out.py = py; out.s = sg;
        out.dir = align >= 0 ? Math.atan2(dx, dy) : Math.atan2(-dx, -dy);
      }
    }
    return found ? out : null;
  }
  var laneScratch = { d: 0, px: 0, py: 0, s: null, dir: 0 };
  var lanePullOut = [0, 0];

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


  /* ---- Walls: building footprints and park areas (game only) ---- */
  // Open ground between roads (lots, grass, medians) is drivable; buildings and parks are solid.
  var walls = { polys: [], grid: null, cell: 30, refLng: null, refLat: null, kx: 1, builds: 0, buildMs: 0, hits: 0 };
  var WALL_R = 1.05; // car half-width + a little
  function isParkProps(sl, pr) {
    var cls = String(pr['class'] || ''), sub = String(pr['subclass'] || '');
    if (sl === 'park') return cls !== 'pitch';
    if (sub === 'park' || cls === 'park' || cls === 'nature_reserve') return true;
    return false;
  }
  function buildWalls(m) {
    if (!roads.ready) return;
    var t0 = performance.now();
    var src = roadSourceId(m) || 'openmaptiles';
    var polys = [];
    var refLng = roads.refLng, refLat = roads.refLat, kx = roads.kx;
    function addGeom(g, kind) {
      if (!g) return;
      var polysIn = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      for (var pi = 0; pi < polysIn.length; pi++) {
        var rings = polysIn[pi], out = [], minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
        for (var ri = 0; ri < rings.length; ri++) {
          var ring = rings[ri], lr = [];
          for (var k = 0; k < ring.length; k++) {
            var x = (ring[k][0] - refLng) * kx, y = (ring[k][1] - refLat) * 111320;
            lr.push(x, y);
            if (ri === 0) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
          }
          out.push(lr);
        }
        if (!out.length || out[0].length < 6) continue;
        if (maxx < -750 || minx > 750 || maxy < -750 || miny > 750) continue;
        polys.push({ rings: out, minx: minx, miny: miny, maxx: maxx, maxy: maxy, kind: kind });
      }
    }
    try {
      var bf = m.querySourceFeatures(src, { sourceLayer: 'building' }) || [];
      for (var i = 0; i < bf.length; i++) {
        var bp = bf[i].properties || {};
        if (bp.hide_3d === true || bp.underground === true) continue;
        addGeom(bf[i].geometry, 'building');
      }
    } catch (e) {}
    try {
      var pf = m.querySourceFeatures(src, { sourceLayer: 'park' }) || [];
      for (var j = 0; j < pf.length; j++) if (isParkProps('park', pf[j].properties || {})) addGeom(pf[j].geometry, 'park');
    } catch (e) {}
    try {
      var lf = m.querySourceFeatures(src, { sourceLayer: 'landcover' }) || [];
      for (var q = 0; q < lf.length; q++) if (isParkProps('landcover', lf[q].properties || {})) addGeom(lf[q].geometry, 'park');
    } catch (e) {}
    try {
      var uf = m.querySourceFeatures(src, { sourceLayer: 'landuse' }) || [];
      for (var w = 0; w < uf.length; w++) if (isParkProps('landuse', uf[w].properties || {})) addGeom(uf[w].geometry, 'park');
    } catch (e) {}
    walls.polys = polys;
    walls.refLng = refLng; walls.refLat = refLat; walls.kx = kx;
    var grid = new Map(), cell = walls.cell, pad = WALL_R + 0.5;
    for (var p = 0; p < polys.length; p++) {
      var po = polys[p];
      var x0 = Math.floor((po.minx - pad) / cell), x1 = Math.floor((po.maxx + pad) / cell);
      var y0 = Math.floor((po.miny - pad) / cell), y1 = Math.floor((po.maxy + pad) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 4000) { x0 = Math.max(x0, -40); x1 = Math.min(x1, 40); y0 = Math.max(y0, -40); y1 = Math.min(y1, 40); }
      for (var gx = x0; gx <= x1; gx++) for (var gy = y0; gy <= y1; gy++) {
        var key = gx + ',' + gy, arr = grid.get(key);
        if (arr) arr.push(p); else grid.set(key, [p]);
      }
    }
    walls.grid = grid;
    walls.builds++;
    walls.buildMs += performance.now() - t0;
  }
  function wallLocal(lng, lat) {
    return [(lng - walls.refLng) * walls.kx, (lat - walls.refLat) * 111320];
  }
  function wallsNear(x, y) {
    if (!walls.grid) return null;
    return walls.grid.get(Math.floor(x / walls.cell) + ',' + Math.floor(y / walls.cell)) || null;
  }
  function ringContains(r, x, y) {
    var inside = false, n = r.length / 2;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var xi = r[i * 2], yi = r[i * 2 + 1], xj = r[j * 2], yj = r[j * 2 + 1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function polyContains(po, x, y) {
    if (x < po.minx || x > po.maxx || y < po.miny || y > po.maxy) return false;
    if (!ringContains(po.rings[0], x, y)) return false;
    for (var h = 1; h < po.rings.length; h++) if (ringContains(po.rings[h], x, y)) return false;
    return true;
  }
  // Nearest boundary point of polygon to (x,y) within maxD. Returns [d, px, py] or null.
  function polyNearestEdge(po, x, y, maxD) {
    var best = null;
    for (var ri = 0; ri < po.rings.length; ri++) {
      var r = po.rings[ri], n = r.length / 2;
      for (var i = 0, j = n - 1; i < n; j = i++) {
        var ax = r[j * 2], ay = r[j * 2 + 1], bx = r[i * 2], by = r[i * 2 + 1];
        if (x < Math.min(ax, bx) - maxD || x > Math.max(ax, bx) + maxD || y < Math.min(ay, by) - maxD || y > Math.max(ay, by) + maxD) continue;
        var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        var u = l2 > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0;
        var px = ax + u * dx, py = ay + u * dy;
        var d = Math.hypot(x - px, y - py);
        if (d <= maxD && (!best || d < best[0])) best = [d, px, py];
      }
    }
    return best;
  }
  // Blocked if the car body overlaps a wall. A road surface always wins (roads through parks stay open).
  function wallBlockedAt(x, y) {
    var arr = wallsNear(x, y);
    if (!arr) return false;
    if (roads.ready && onRoadAt(x, y)) return false;
    for (var k = 0; k < arr.length; k++) {
      var po = walls.polys[arr[k]];
      if (x < po.minx - WALL_R || x > po.maxx + WALL_R || y < po.miny - WALL_R || y > po.maxy + WALL_R) continue;
      if (polyContains(po, x, y)) return true;
      if (polyNearestEdge(po, x, y, WALL_R)) return true;
    }
    return false;
  }
  function wallBlockedLL(lng, lat) {
    if (!walls.grid) return false;
    var p = wallLocal(lng, lat);
    return wallBlockedAt(p[0], p[1]);
  }
  // Push a blocked point out to just outside the nearest wall edge.
  function wallPushOut(x, y) {
    var arr = wallsNear(x, y);
    if (!arr) return [x, y];
    for (var iter = 0; iter < 3; iter++) {
      if (!wallBlockedAt(x, y)) break;
      var best = null, bestPo = null;
      for (var k = 0; k < arr.length; k++) {
        var po = walls.polys[arr[k]];
        var e = polyNearestEdge(po, x, y, 60);
        if (e && (!best || e[0] < best[0])) { best = e; bestPo = po; }
      }
      if (!best) break;
      var inside = polyContains(bestPo, x, y);
      var dx = x - best[1], dy = y - best[2], d = Math.hypot(dx, dy);
      if (d < 1e-4) { dx = 1; dy = 0; d = 1; }
      var sgn = inside ? -1 : 1;
      var nx = best[1] + sgn * dx / d * (WALL_R + 0.05), ny = best[2] + sgn * dy / d * (WALL_R + 0.05);
      if (wallBlockedAt(nx, ny)) { nx = best[1] - sgn * dx / d * (WALL_R + 0.05); ny = best[2] - sgn * dy / d * (WALL_R + 0.05); }
      x = nx; y = ny;
    }
    return [x, y];
  }
  // Move from p0 to p1; stop at walls and slide along them. Returns [x, y, hit, keep].
  function constrainToWalls(x0, y0, x1, y1) {
    if (!walls.grid) return [x1, y1, false, 1];
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (!wallsNear(x0, y0) && !wallsNear(x1, y1) && !wallsNear(mx, my)) return [x1, y1, false, 1];
    var startBlocked = wallBlockedAt(x0, y0);
    if (startBlocked) {
      // Started overlapping (e.g. dropped beside a wall): let the car move out, never deeper in.
      if (!wallBlockedAt(x1, y1)) return [x1, y1, false, 1];
      var out = wallPushOut(x0, y0);
      return [out[0], out[1], false, 1];
    }
    if (!wallBlockedAt(x1, y1)) {
      // Fast moves: sample along the path so thin walls are not skipped.
      var len = Math.hypot(x1 - x0, y1 - y0);
      var n = Math.ceil(len / 0.6);
      for (var s = 1; s < n; s++) if (wallBlockedAt(x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n)) { /* fall through */ break; }
      if (s >= n || n <= 1) return [x1, y1, false, 1];
    }
    var lo = 0, hi = 1;
    for (var i = 0; i < 10; i++) {
      var mid = (lo + hi) / 2;
      if (wallBlockedAt(x0 + (x1 - x0) * mid, y0 + (y1 - y0) * mid)) hi = mid; else lo = mid;
    }
    var cx = x0 + (x1 - x0) * lo, cy = y0 + (y1 - y0) * lo;
    var rx = x1 - cx, ry = y1 - cy;
    // Wall normal from nearest edge.
    var arr = wallsNear(x1, y1) || wallsNear(cx, cy) || [];
    var best = null;
    for (var k = 0; k < arr.length; k++) {
      var e = polyNearestEdge(walls.polys[arr[k]], cx, cy, WALL_R + 1.5);
      if (e && (!best || e[0] < best[0])) best = e;
    }
    var tries = [];
    if (best) {
      var nx = cx - best[1], ny = cy - best[2], nl = Math.hypot(nx, ny) || 1;
      nx /= nl; ny /= nl;
      var into = rx * nx + ry * ny;
      var tx = rx - into * nx, ty = ry - into * ny;
      tries.push([cx + tx * 0.92, cy + ty * 0.92]);
    }
    tries.push([cx + rx, cy], [cx, cy + ry]);
    var bestX = cx, bestY = cy, bestLen = 0;
    for (var t = 0; t < tries.length; t++) {
      var tx2 = tries[t][0], ty2 = tries[t][1];
      var l2 = 0;
      if (!wallBlockedAt(tx2, ty2)) l2 = 1;
      else {
        var h2 = 1;
        for (var q = 0; q < 7; q++) {
          var m2 = (l2 + h2) / 2;
          if (wallBlockedAt(cx + (tx2 - cx) * m2, cy + (ty2 - cy) * m2)) h2 = m2; else l2 = m2;
        }
      }
      var sx = cx + (tx2 - cx) * l2, sy = cy + (ty2 - cy) * l2;
      var sl = Math.hypot(sx - cx, sy - cy);
      if (sl > bestLen + 0.001) { bestLen = sl; bestX = sx; bestY = sy; }
    }
    var want = Math.hypot(x1 - x0, y1 - y0);
    var got = Math.hypot(bestX - x0, bestY - y0);
    return [bestX, bestY, true, want > 0.0001 ? clamp(got / want, 0, 1) : 0];
  }

  /* ---- Traffic: other cars driving on the real roads ---- */
  var traffic = { cars: [], nodes: null, edges: null, refLng: null, refLat: null, kx: 1, spawnAt: 0, seed: 12345, bumps: 0, lastBumpAt: -1e9, max: 9, ms: 0 };
  var TRAFFIC_COLORS = ['#E9E2D2', '#8E949B', '#3B4A5E', '#6E2F2C', '#3F5A4B', '#2B2926', '#B9A27A', '#5E6B78', '#C9C2B4'];
  var TRAFFIC_KINDS = ['coupe', 'suv', 'pickup', 'convertible', 'coupe', 'suv'];
  function trRand() { traffic.seed = (traffic.seed * 1664525 + 1013904223) >>> 0; return traffic.seed / 4294967296; }
  var TRAFFIC_SKIP = { path: 1, track: 1, footway: 1, pedestrian: 1 };
  function buildTrafficGraph() {
    if (!roads.ready) return;
    var nodes = new Map(), edges = [];
    var refLng = roads.refLng, refLat = roads.refLat, kx = roads.kx;
    function nodeKey(x, y) { return Math.round(x / 2.5) + ',' + Math.round(y / 2.5); }
    function node(x, y) {
      var k = nodeKey(x, y), n = nodes.get(k);
      if (!n) { n = { x: x, y: y, out: [] }; nodes.set(k, n); }
      return n;
    }
    for (var i = 0; i < roads.segs.length; i++) {
      var s = roads.segs[i];
      if (TRAFFIC_SKIP[s.cls]) continue;
      var len = Math.hypot(s.bx - s.ax, s.by - s.ay);
      if (len < 0.8) continue;
      var a = node(s.ax, s.ay), b = node(s.bx, s.by);
      if (a === b) continue;
      var e = { a: a, b: b, len: len, hw: s.hw, cls: s.cls, i: edges.length, src: s };
      edges.push(e);
      a.out.push({ e: e, fwd: true });
      b.out.push({ e: e, fwd: false });
    }
    // Join nodes that sit on the middle of another road (T junctions drawn without a shared vertex).
    nodes.forEach(function(n) {
      if (n.out.length !== 1) return;
      var own = n.out[0].e;
      var cand = roads.grid ? gridNear(n.x, n.y) : [];
      for (var c = 0; c < cand.length; c++) {
        var sg = roads.segs[cand[c]];
        var dx = sg.bx - sg.ax, dy = sg.by - sg.ay, l2 = dx * dx + dy * dy;
        if (!l2) continue;
        var u = ((n.x - sg.ax) * dx + (n.y - sg.ay) * dy) / l2;
        if (u <= 0.02 || u >= 0.98) continue;
        var px = sg.ax + u * dx, py = sg.ay + u * dy;
        if (Math.hypot(n.x - px, n.y - py) > 1.5) continue;
        // split? simpler: connect to both ends of that segment via virtual edges
        var ea = node(sg.ax, sg.ay), eb = node(sg.bx, sg.by);
        if (ea === n || eb === n) continue;
        var e1 = { a: n, b: ea, len: Math.hypot(ea.x - n.x, ea.y - n.y), hw: sg.hw, cls: sg.cls, i: edges.length, src: sg };
        edges.push(e1); n.out.push({ e: e1, fwd: true }); ea.out.push({ e: e1, fwd: false });
        var e2 = { a: n, b: eb, len: Math.hypot(eb.x - n.x, eb.y - n.y), hw: sg.hw, cls: sg.cls, i: edges.length, src: sg };
        edges.push(e2); n.out.push({ e: e2, fwd: true }); eb.out.push({ e: e2, fwd: false });
        break;
      }
      void own;
    });
    traffic.nodes = nodes; traffic.edges = edges;
    traffic.refLng = refLng; traffic.refLat = refLat; traffic.kx = kx;
    // Road cache moved: re-place cars on the new graph from their lng/lat.
    for (var c2 = traffic.cars.length - 1; c2 >= 0; c2--) {
      if (!trafficPlace(traffic.cars[c2])) trafficDrop(c2);
    }
  }
  function trToLL(x, y) { return [wrapLng(traffic.refLng + x / traffic.kx), clamp(traffic.refLat + y / 111320, -82, 82)]; }
  function trFromLL(lng, lat) { return [(lng - traffic.refLng) * traffic.kx, (lat - traffic.refLat) * 111320]; }
  function trCruise(cls) {
    if (cls === 'motorway' || cls === 'trunk') return 27;
    if (cls === 'primary') return 16;
    if (cls === 'secondary') return 14;
    if (cls === 'tertiary') return 13;
    if (cls === 'service') return 6;
    return 10.5;
  }
  function trLaneOffset(e) { return clamp(e.hw * 0.24, 1.5, 3.6); }
  // Car position in traffic-local meters, offset to the right of travel.
  function trCarPos(c) {
    var e = c.e;
    var ax = c.fwd ? e.a.x : e.b.x, ay = c.fwd ? e.a.y : e.b.y;
    var bx = c.fwd ? e.b.x : e.a.x, by = c.fwd ? e.b.y : e.a.y;
    var dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    var off = c.lane + (c.yieldOff || 0);
    var x = ax + dx * c.s + dy * off, y = ay + dy * c.s - dx * off;
    return [x, y, Math.atan2(dx, dy)];
  }
  function trafficPlace(c) {
    if (!traffic.edges || !traffic.edges.length) return false;
    var p = trFromLL(c.lng, c.lat);
    var best = null;
    for (var i = 0; i < traffic.edges.length; i++) {
      var e = traffic.edges[i];
      var dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, l2 = dx * dx + dy * dy;
      var u = clamp(((p[0] - e.a.x) * dx + (p[1] - e.a.y) * dy) / l2, 0, 1);
      var d = Math.hypot(p[0] - (e.a.x + u * dx), p[1] - (e.a.y + u * dy));
      if (!best || d < best.d) best = { d: d, e: e, u: u };
    }
    if (!best || best.d > 12) return false;
    var e2 = best.e;
    var h1 = Math.atan2(e2.b.x - e2.a.x, e2.b.y - e2.a.y);
    var fwd = Math.abs(normAngle(h1 - c.heading)) <= Math.PI / 2;
    c.e = e2; c.fwd = fwd;
    c.s = fwd ? best.u * e2.len : (1 - best.u) * e2.len;
    c.prev = null;
    return true;
  }
  function trSyncLL(c) {
    var p = trCarPos(c);
    c.x = p[0]; c.y = p[1]; c.heading = p[2];
    var ll = trToLL(p[0], p[1]);
    c.lng = ll[0]; c.lat = ll[1];
  }
  function trNextEdge(c) {
    var e = c.e;
    var end = c.fwd ? e.b : e.a;
    var hx = Math.sin(c.heading), hy = Math.cos(c.heading);
    var opts = [], straight = null;
    for (var k = 0; k < end.out.length; k++) {
      var o = end.out[k];
      if (o.e === e) continue;
      var ox = o.fwd ? o.e.b.x - o.e.a.x : o.e.a.x - o.e.b.x;
      var oy = o.fwd ? o.e.b.y - o.e.a.y : o.e.a.y - o.e.b.y;
      var ol = Math.hypot(ox, oy) || 1;
      var dot = (ox / ol) * hx + (oy / ol) * hy;
      if (dot < -0.85 && end.out.length > 2) continue; // no U-turns at junctions
      var item = { e: o.e, fwd: o.fwd, dot: dot };
      opts.push(item);
      if (!straight || dot > straight.dot) straight = item;
    }
    if (!opts.length) {
      // Dead end: turn around.
      return { e: e, fwd: !c.fwd, dot: -1, uturn: true };
    }
    if (straight && straight.dot > 0.8 && trRand() < 0.72) return straight;
    return opts[Math.floor(trRand() * opts.length)];
  }
  function trDistToPlayer(c) {
    var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
    return Math.hypot((c.lng - st.lng) * 111320 * cosLat, (c.lat - st.lat) * 111320);
  }
  function trafficTake() {
    if (!traffic.pool) traffic.pool = [];
    if (traffic.pool.length) { var reused = traffic.pool.pop(); reused.yieldOff = 0; return reused; }
    return { e: null, fwd: true, s: 0, v: 0, prev: null, next: null, color: '#aaa', kind: 'coupe', cruiseMul: 1, braking: false, spin: 0, bumpT: 0, id: 0 };
  }
  function trafficDrop(i) {
    var cars = traffic.cars;
    var c = cars[i];
    cars[i] = cars[cars.length - 1];
    cars.pop();
    if (!traffic.pool) traffic.pool = [];
    if (traffic.pool.length < traffic.max) traffic.pool.push(c);
  }
  function trafficSpawn(m) {
    if (!traffic.edges || !traffic.edges.length || traffic.cars.length >= traffic.max) return;
    var pp = trFromLL(st.lng, st.lat);
    var W = st.viewW || window.innerWidth, H = st.viewH || window.innerHeight;
    var candidate = null;
    for (var tries = 0; tries < 14; tries++) {
      var e = traffic.edges[Math.floor(trRand() * traffic.edges.length)];
      var d = Math.hypot((e.a.x + e.b.x) / 2 - pp[0], (e.a.y + e.b.y) / 2 - pp[1]);
      if (d < 55 || d > 330) continue;
      var c = candidate || (candidate = trafficTake());
      c.e = e; c.fwd = trRand() < 0.5; c.s = trRand() * e.len; c.v = 0; c.prev = null; c.next = null;
      c.color = TRAFFIC_COLORS[Math.floor(trRand() * TRAFFIC_COLORS.length)];
      c.kind = TRAFFIC_KINDS[Math.floor(trRand() * TRAFFIC_KINDS.length)];
      c.cruiseMul = 0.85 + trRand() * 0.3; c.braking = false; c.spin = 0; c.bumpT = 0; c.id = Math.floor(trRand() * 1e9);
      c.lane = trLaneOffset(e);
      trSyncLL(c);
      var sp = null;
      try { sp = m.project([c.lng, c.lat]); } catch (er) {}
      var margin = 40;
      var onScreen = sp && sp.x > -margin && sp.x < W + margin && sp.y > -margin && sp.y < H + margin;
      if (onScreen && d < 140) continue;
      var close = false;
      for (var j = 0; j < traffic.cars.length; j++) {
        var o = traffic.cars[j];
        if (Math.hypot(o.x - c.x, o.y - c.y) < 16) { close = true; break; }
      }
      if (close) continue;
      c.v = trCruise(e.cls) * 0.6;
      traffic.cars.push(c);
      return;
    }
    if (candidate) trafficRelease(candidate);
  }
  function trafficRelease(c) {
    if (!traffic.pool) traffic.pool = [];
    if (traffic.pool.length < traffic.max) traffic.pool.push(c);
  }
  function trafficElevation(c) {
    var sg = c.e && c.e.src;
    if (!sg) return 0;
    if (sg.lvl === 1) return 1;
    if (!sg.ramp) return 0;
    var dx = sg.bx - sg.ax, dy = sg.by - sg.ay, l2 = dx * dx + dy * dy;
    var x = (c.lng - roads.refLng) * roads.kx, y = (c.lat - roads.refLat) * 111320;
    var u = l2 > 0 ? clamp(((x - sg.ax) * dx + (y - sg.ay) * dy) / l2, 0, 1) : 0;
    return sg.ea + (sg.eb - sg.ea) * u;
  }
  function trafficSameLevel(c) {
    return Math.abs(trafficElevation(c) - (st.elev || 0)) < 0.45;
  }

  var trLL = [0, 0];
  function trafficAheadMatch(c, m, pp, W, H) {
    var dx = c.x - pp[0], dy = c.y - pp[1];
    var ahead = dx * Math.sin(st.heading) + dy * Math.cos(st.heading);
    if (ahead < 12 || ahead > 400 || !trafficSameLevel(c)) return false;
    trLL[0] = c.lng; trLL[1] = c.lat;
    var q = m.project(trLL);
    return q.x >= 12 && q.x <= W - 12 && q.y >= 45 && q.y <= H - 30;
  }
  // Keep two cars just inside the far visible edge, ahead in the driving direction.
  function trafficSpawnAhead(m) {
    if (!traffic.edges || !traffic.edges.length) return;
    var W = st.viewW || window.innerWidth, H = st.viewH || window.innerHeight;
    var pp = trFromLL(st.lng, st.lat);
    var count = 0;
    for (var i = 0; i < traffic.cars.length; i++) if (trafficAheadMatch(traffic.cars[i], m, pp, W, H)) count++;
    if (count >= 2) return;
    var hx = Math.sin(st.heading), hy = Math.cos(st.heading);
    trLL[0] = st.lng; trLL[1] = st.lat;
    var origin = m.project(trLL), ox = origin.x, oy = origin.y;
    trLL[0] = traffic.refLng + (pp[0] + hx * 12) / traffic.kx;
    trLL[1] = traffic.refLat + (pp[1] + hy * 12) / 111320;
    var next = m.project(trLL), sx = next.x - ox, sy = next.y - oy, sl = Math.hypot(sx, sy);
    if (sl < 0.001) return;
    sx /= sl; sy /= sl;
    // Distance in screen pixels from the player to the visible edge ahead.
    var edge = 1e9, left = 18, right = W - 18, top = Math.max(72, H * 0.10), bottom = H - 100;
    if (sx > 0.001) edge = Math.min(edge, (right - ox) / sx);
    else if (sx < -0.001) edge = Math.min(edge, (left - ox) / sx);
    if (sy > 0.001) edge = Math.min(edge, (bottom - oy) / sy);
    else if (sy < -0.001) edge = Math.min(edge, (top - oy) / sy);
    if (!(edge > 0) || edge > 1e8) return;

    for (var n = count; n < 2; n++) {
      var foundEdge = null, foundU = 0;
      var fractions = n === 0 ? AHEAD_FIRST : AHEAD_SECOND;
      for (var f = 0; f < fractions.length && !foundEdge; f++) {
        var fr = fractions[f];
        trLL[0] = ox + sx * edge * fr; trLL[1] = oy + sy * edge * fr;
        var geo = m.unproject(trLL);
        var tx = (geo.lng - traffic.refLng) * traffic.kx, ty = (geo.lat - traffic.refLat) * 111320;
        var best = 1e9;
        // Consider a point on every edge; this runs only when an ahead car is needed.
        for (var k = 0; k < traffic.edges.length; k++) {
          var e = traffic.edges[k];
          if (e.cls === 'service' || e.len < 2) continue;
          var dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, l2 = dx * dx + dy * dy;
          if (!l2) continue;
          var align = (dx * hx + dy * hy) / e.len;
          if (Math.abs(align) < 0.65) continue;
          var u = clamp(((tx - e.a.x) * dx + (ty - e.a.y) * dy) / l2, 0.05, 0.95);
          var x = e.a.x + dx * u, y = e.a.y + dy * u;
          var ax = x - pp[0], ay = y - pp[1];
          var forward = ax * hx + ay * hy, lateral = Math.abs(ax * hy - ay * hx);
          if (forward < 35 || forward > 380 || lateral > 18 + forward * 0.18) continue;
          var src = e.src;
          var high = src ? (src.lvl === 1 ? 1 : src.ramp ? src.ea + (src.eb - src.ea) * 0.5 : 0) : 0;
          if (Math.abs(high - (st.elev || 0)) >= 0.45) continue;
          var score = Math.hypot(x - tx, y - ty) + lateral * 0.6 + (1 - Math.abs(align)) * 30;
          if (score >= best) continue;
          var close = false;
          for (var j = 0; j < traffic.cars.length; j++) {
            var o = traffic.cars[j];
            if (Math.hypot(o.x - x, o.y - y) < 15) { close = true; break; }
          }
          if (close) continue;
          best = score; foundEdge = e; foundU = u;
        }
      }
      if (!foundEdge) continue;
      if (traffic.cars.length >= traffic.max) {
        // Reuse the least useful car behind or outside the view.
        var victim = -1, worst = -1e9;
        for (var v = 0; v < traffic.cars.length; v++) {
          var old = traffic.cars[v];
          if (trafficAheadMatch(old, m, pp, W, H)) continue;
          var odx = old.x - pp[0], ody = old.y - pp[1];
          var oldAhead = odx * hx + ody * hy;
          var rank = Math.hypot(odx, ody) + (oldAhead < 0 ? 300 : 0);
          if (rank > worst) { worst = rank; victim = v; }
        }
        if (victim < 0) return;
        trafficDrop(victim);
      }
      var c = trafficTake();
      c.e = foundEdge;
      var same = ((foundEdge.b.x - foundEdge.a.x) * hx + (foundEdge.b.y - foundEdge.a.y) * hy) >= 0;
      // Mostly cars going the same way; occasionally one oncoming in the other lane.
      var oncoming = n === 1 && trRand() < 0.3;
      c.fwd = oncoming ? !same : same;
      c.s = (c.fwd ? foundU : 1 - foundU) * foundEdge.len;
      c.prev = null; c.next = null;
      c.color = TRAFFIC_COLORS[Math.floor(trRand() * TRAFFIC_COLORS.length)];
      c.kind = TRAFFIC_KINDS[Math.floor(trRand() * TRAFFIC_KINDS.length)];
      c.cruiseMul = 0.85 + trRand() * 0.3; c.braking = false; c.spin = 0; c.bumpT = 0;
      c.id = Math.floor(trRand() * 1e9);
      c.lane = trLaneOffset(foundEdge);
      c.v = Math.max(trCruise(foundEdge.cls), oncoming ? 0 : Math.min(Math.abs(st.speed) * 0.75, trCruise(foundEdge.cls) * 1.6));
      trSyncLL(c);
      if (wallBlockedLL(c.lng, c.lat)) { trafficRelease(c); continue; }
      traffic.cars.push(c);
    }
  }
  var AHEAD_FIRST = [0.90, 0.78, 0.64, 0.48];
  var AHEAD_SECOND = [0.60, 0.76, 0.88, 0.45, 0.32];

  // Distance along the car's path to another car ahead (same direction), or Infinity.
  function trGapAhead(c, o) {
    if (o === c) return Infinity;
    // Same edge, same direction
    if (o.e === c.e && o.fwd === c.fwd && o.s > c.s) return o.s - c.s;
    // On the next edge
    if (c.next && o.e === c.next.e) {
      var os = o.fwd === c.next.fwd ? o.s : o.e.len - o.s;
      if (o.fwd === c.next.fwd) return (c.e.len - c.s) + os;
    }
    return Infinity;
  }
  function updateTraffic(dt, m, now) {
    if (!roads.ready) return;
    if (traffic.refLng !== roads.refLng || traffic.refLat !== roads.refLat || !traffic.edges) buildTrafficGraph();
    if (!traffic.edges) return;
    var t0 = performance.now();
    traffic.spawnClock = (traffic.spawnClock || 0) + dt;
    if (!traffic.spawnAt || traffic.spawnClock >= 0.45) { traffic.spawnClock = 0; traffic.spawnAt = now || 1; trafficSpawnAhead(m); trafficSpawn(m); if (traffic.cars.length < 4) trafficSpawn(m); }
    var pp = trFromLL(st.lng, st.lat);
    var cars = traffic.cars;
    for (var i = cars.length - 1; i >= 0; i--) {
      var c = cars[i];
      var dp = Math.hypot(c.x - pp[0], c.y - pp[1]);
      if (dp > 420) { trafficDrop(i); continue; }
      if (c.bumpT > 0) { c.bumpT -= dt; c.spin *= Math.exp(-dt * 3); }
      var cruise = trCruise(c.e.cls) * c.cruiseMul;
      var target = cruise;
      // Slow for turns at the end of this road.
      var toEnd = c.e.len - c.s;
      if (!c.next && toEnd < 45) c.next = trNextEdge(c);
      if (c.next) {
        var turnDot = c.next.dot;
        if (turnDot < 0.75) {
          var corner = turnDot < 0.2 ? 4.2 : 6.5;
          var allow = Math.sqrt(corner * corner + 2 * 3.2 * Math.max(0, toEnd - 3));
          target = Math.min(target, allow);
        }
        if (c.next.uturn) target = Math.min(target, Math.sqrt(9 + 2 * 3 * Math.max(0, toEnd - 2)));
      }
      // Follow the car ahead / the player.
      var gap = Infinity, lead = cruise;
      for (var j = 0; j < cars.length; j++) {
        var g = trGapAhead(c, cars[j]);
        if (g < gap) { gap = g; lead = cars[j].v; }
      }
      // Player ahead: project player into this car's frame.
      var fx = Math.sin(c.heading), fy = Math.cos(c.heading);
      var relx = pp[0] - c.x, rely = pp[1] - c.y;
      var ahead = relx * fx + rely * fy, side = Math.abs(relx * fy - rely * fx);
      if (ahead > 0 && ahead < 40 && side < 2.6) {
        var pg = ahead;
        if (pg < gap) { gap = pg; lead = Math.max(0, st.vx * fx + st.vy * fy); }
      }
      if (gap < Infinity) {
        var safe = 7.5 + c.v * 0.7;
        if (gap < safe) target = Math.min(target, Math.max(0, lead * clamp((gap - 6) / (safe - 6), 0, 1)));
        if (gap < 6.2) target = 0;
      }
      if (c.bumpT > 0.6) target = 0;
      var acc = target > c.v ? 2.6 : -5.5;
      if (target > c.v) c.v = Math.min(target, c.v + acc * dt);
      else c.v = Math.max(target, c.v + acc * dt);
      c.braking = target < c.v - 0.3 || (target < 0.5 && c.v > 0.5);
      // Advance along edges.
      var move = c.v * dt;
      var guard = 0;
      while (move > 0 && guard++ < 4) {
        var left = c.e.len - c.s;
        if (move < left) { c.s += move; move = 0; }
        else {
          move -= left;
          var nx = c.next || trNextEdge(c);
          c.prev = { e: c.e, fwd: c.fwd };
          if (nx.uturn) { c.fwd = !c.fwd; c.s = 0; }
          else {
            // Enter next edge from the shared node.
            var endNode = c.fwd ? c.e.b : c.e.a;
            c.e = nx.e;
            c.fwd = nx.e.a === endNode ? true : (nx.e.b === endNode ? false : nx.fwd);
            c.s = 0;
          }
          c.next = null;
          c.lane = trLaneOffset(c.e);
        }
      }
      // Make room for a fast player: ease toward the outer side of this lane.
      var yx = Math.sin(c.heading), yy = Math.cos(c.heading);
      var pdx = pp[0] - c.x, pdy = pp[1] - c.y;
      var along = pdx * yx + pdy * yy, lateral = Math.abs(pdx * yy - pdy * yx);
      var yieldTarget = 0;
      if (dp < 110 && lateral < 3.5 && st.speed > 18 && trafficSameLevel(c)) {
        var closing = -(pdx * (c.v * yx - st.vx) + pdy * (c.v * yy - st.vy));
        if (dp < 8 || closing > 0) {
          var maxOff = Math.max(c.lane, c.e.hw / 2 - 1.15);
          yieldTarget = Math.min(1.6, maxOff - c.lane);
        }
      }
      c.yieldOff = (c.yieldOff || 0) + (yieldTarget - (c.yieldOff || 0)) * (1 - Math.exp(-dt * 4));
      trSyncLL(c);
    }
    trafficCollide(dt, now, pp);
    traffic.ms = traffic.ms * 0.95 + (performance.now() - t0) * 0.05;
  }
  var contact = { hit: false, depth: 0, nx: 0, ny: 0 };
  function testCarAxis(ax, ay, dx, dy, px, py, pLen, pWid, cx, cy) {
    var proj = dx * ax + dy * ay;
    var rp = pLen * Math.abs(px * ax + py * ay) + pWid * Math.abs(py * ax - px * ay);
    var rc = 2.2 * Math.abs(cx * ax + cy * ay) + 0.95 * Math.abs(cy * ax - cx * ay);
    var depth = rp + rc - Math.abs(proj);
    if (depth <= 0) { contact.hit = false; return; }
    if (depth < contact.depth) {
      var sign = proj < 0 ? -1 : 1;
      contact.depth = depth; contact.nx = ax * sign; contact.ny = ay * sign;
    }
  }
  function trafficCollide(dt, now, pp) {
    var cars = traffic.cars;
    var fx = Math.sin(st.heading), fy = Math.cos(st.heading);
    var v = vehicle();
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      var dx = pp[0] - c.x, dy = pp[1] - c.y;
      var d = Math.hypot(dx, dy);
      if (d > 8 || d < 1e-4 || !trafficSameLevel(c)) continue;
      var cx = Math.sin(c.heading), cy = Math.cos(c.heading);
      contact.hit = true; contact.depth = 1e9;
      testCarAxis(fx, fy, dx, dy, fx, fy, v.len / 2, v.wid / 2, cx, cy);
      if (contact.hit) testCarAxis(fy, -fx, dx, dy, fx, fy, v.len / 2, v.wid / 2, cx, cy);
      if (contact.hit) testCarAxis(cx, cy, dx, dy, fx, fy, v.len / 2, v.wid / 2, cx, cy);
      if (contact.hit) testCarAxis(cy, -cx, dx, dy, fx, fy, v.len / 2, v.wid / 2, cx, cy);
      if (!contact.hit) continue;
      // Push the player out along the smallest overlap.
      var nx = contact.nx, ny = contact.ny, overlap = contact.depth;
      var npx = pp[0] + nx * overlap, npy = pp[1] + ny * overlap;
      if (!wallBlockedAt(npx, npy) || !walls.grid) {
        var ll = trToLL(npx, npy);
        st.lng = ll[0]; st.lat = ll[1];
        pp = [npx, npy];
      }
      var rel = Math.hypot(st.vx - Math.sin(c.heading) * c.v, st.vy - Math.cos(c.heading) * c.v);
      if (now - traffic.lastBumpAt > 700) {
        traffic.lastBumpAt = now;
        traffic.bumps++;
        if (st.score > 0) { st.score = Math.max(0, st.score - 1); if (st.scoreEl) st.scoreEl.textContent = String(st.score); }
        st.bumpFlash = 1;
      }
      // Apply the bump once, not on every physics step while the cars still overlap.
      if (c.bumpT <= 0) {
      // Gentle bump: lose some speed, share a little momentum, small spin.
      var keep = rel > 12 ? 0.55 : 0.72;
      st.vx = st.vx * keep + nx * Math.min(rel, 8) * 0.25;
      st.vy = st.vy * keep + ny * Math.min(rel, 8) * 0.25;
      st.speed *= keep;
      var cross = fx * ny - fy * nx;
      st.heading = normAngle(st.heading + clamp(cross, -1, 1) * 0.18);
      st.spinT = 0.5;
      c.v *= 0.5; c.bumpT = 1.0; c.spin = clamp(-cross, -1, 1) * 0.25;
      }
    }
  }
  function drawTraffic(ctx, m, camRad, night) {
    if (!traffic.cars.length) return;
    var W = st.viewW || window.innerWidth, H = st.viewH || window.innerHeight;
    var chase = st.cameraMode === 'car' && st.camFollow !== 'fixed';
    var t = clamp(st.camPitch / 57, 0, 1);
    var ppm = st.pxPerM || pxPerMeter(m);
    for (var i = 0; i < traffic.cars.length; i++) {
      var c = traffic.cars[i];
      var p;
      try { p = m.project([c.lng, c.lat]); } catch (e) { continue; }
      if (p.x < -80 || p.x > W + 80 || p.y < -80 || p.y > H + 80) continue;
      // Boxy, muted traffic: a simple rounded body, no detailed model.
      var len = 4.4 * ppm, wid = 1.9 * ppm;
      var ang = c.heading + (c.spin || 0) - camRad;
      if (chase) ang = (1 - t) * ang;
      var trElev = trafficElevation(c);
      ctx.save(); ctx.translate(p.x, p.y - trElev * clamp(ppm * 3.2, 12, 25)); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(30,26,22,.18)';
      roundRect(ctx, -wid * 0.5 + 1.2, -len * 0.5 + 1.6, wid, len, wid * 0.28); ctx.fill();
      ctx.fillStyle = c.color;
      roundRect(ctx, -wid * 0.5, -len * 0.5, wid, len, wid * 0.28); ctx.fill();
      ctx.fillStyle = night ? 'rgba(20,24,30,.55)' : 'rgba(60,66,72,.38)';
      roundRect(ctx, -wid * 0.36, -len * 0.22, wid * 0.72, len * 0.30, wid * 0.12); ctx.fill();
      ctx.fillStyle = night ? 'rgba(255,244,214,.95)' : 'rgba(255,250,235,.7)';
      ctx.fillRect(-wid * 0.40, -len * 0.5, wid * 0.22, Math.max(1.2, len * 0.06));
      ctx.fillRect(wid * 0.18, -len * 0.5, wid * 0.22, Math.max(1.2, len * 0.06));
      ctx.fillStyle = c.braking ? 'rgba(255,60,48,.98)' : 'rgba(190,48,42,.85)';
      ctx.fillRect(-wid * 0.40, len * 0.5 - Math.max(1.2, len * 0.06), wid * 0.22, Math.max(1.2, len * 0.06));
      ctx.fillRect(wid * 0.18, len * 0.5 - Math.max(1.2, len * 0.06), wid * 0.22, Math.max(1.2, len * 0.06));
      if (night) {
        ctx.fillStyle = 'rgba(255,240,200,.10)';
        ctx.beginPath(); ctx.moveTo(-wid * 0.4, -len * 0.5); ctx.lineTo(-wid * 0.9, -len * 1.5); ctx.lineTo(wid * 0.9, -len * 1.5); ctx.lineTo(wid * 0.4, -len * 0.5); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  var smokeSprites = { day: null, night: null };
  function smokeSprite(night) {
    var key = night ? 'night' : 'day';
    if (smokeSprites[key]) return smokeSprites[key];
    try {
      var c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      var g = c.getContext('2d');
      var tone = night ? '220,214,200' : '245,242,236';
      var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(' + tone + ',0.26)');
      grd.addColorStop(1, 'rgba(' + tone + ',0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 64, 64);
      smokeSprites[key] = c;
    } catch (e) { return null; }
    return smokeSprites[key];
  }
  var fogSprite = { c: null, w: 0, h: 0 };
  function drawGameFog(ctx, w, h) {
    if (st.wxKind !== 'fog') return;
    // Visibility only: a soft haze that thickens toward the edges. No physics change.
    if (!fogSprite.c || fogSprite.w !== w || fogSprite.h !== h) {
      try {
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
        var g = c.getContext('2d');
        var grd = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.18, w / 2, h * 0.55, Math.max(w, h) * 0.62);
        grd.addColorStop(0, 'rgba(214,216,214,0)');
        grd.addColorStop(1, 'rgba(206,208,206,.62)');
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
        fogSprite.c = c; fogSprite.w = w; fogSprite.h = h;
      } catch (e) { return; }
    }
    ctx.drawImage(fogSprite.c, 0, 0, w, h);
  }
  function trafficDebug() {
    return traffic.cars.map(function(c) {
      var p = roads.ready ? toLocal(c.lng, c.lat) : [0, 0];
      return { lng: c.lng, lat: c.lat, heading: c.heading, v: +c.v.toFixed(2), cls: c.e.cls, onRoad: roads.ready ? onRoadAt(p[0], p[1]) : null,
        inWall: wallBlockedLL(c.lng, c.lat), lane: +c.lane.toFixed(2), color: c.color };
    });
  }


  /* ---- Expressway levels and ramps (game only) ---- */
  // Motorways and trunks are the elevated level in the game. Ramps (motorway_link /
  // trunk_link, or ramp=1) climb from the surface up to it. Where a ramp is missing,
  // a short generated ramp connects a nearby surface road to the expressway.
  var rampInfo = { ramps: 0, generated: 0, elevated: 0 };
  function segDistToPoint(sg, x, y) {
    var dx = sg.bx - sg.ax, dy = sg.by - sg.ay, l2 = dx * dx + dy * dy;
    var u = l2 > 0 ? clamp(((x - sg.ax) * dx + (y - sg.ay) * dy) / l2, 0, 1) : 0;
    return Math.hypot(x - (sg.ax + u * dx), y - (sg.ay + u * dy));
  }
  function nearLevel(x, y, lvl, maxD) {
    var best = maxD;
    var cand = roads.grid ? gridNear(x, y) : null;
    var n = cand ? cand.length : roads.segs.length;
    for (var c = 0; c < n; c++) {
      var sg = roads.segs[cand ? cand[c] : c];
      if (lvl === 1 ? sg.lvl !== 1 : (sg.lvl === 1 || sg.ramp)) continue;
      var d = segDistToPoint(sg, x, y);
      if (d < best) best = d;
    }
    return best < maxD ? best : -1;
  }
  function buildRamps() {
    var segs = roads.segs;
    var elevated = 0, ramps = 0;
    for (var i = 0; i < segs.length; i++) { if (segs[i].lvl === 1) elevated++; if (segs[i].ramp) ramps++; }
    rampInfo.elevated = elevated; rampInfo.generated = 0;
    if (elevated) {
      // Generate ramps where an expressway stretch has no ramp nearby.
      var gen = [];
      for (var e = 0; e < segs.length && gen.length < 6; e++) {
        var sg = segs[e];
        if (sg.lvl !== 1) continue;
        var mx = (sg.ax + sg.bx) / 2, my = (sg.ay + sg.by) / 2;
        var hasRamp = false;
        for (var r = 0; r < segs.length && !hasRamp; r++) {
          var rs = segs[r];
          if (!rs.ramp) continue;
          if (Math.hypot(rs.ax - mx, rs.ay - my) < 160 || Math.hypot(rs.bx - mx, rs.by - my) < 160) hasRamp = true;
        }
        for (var g = 0; g < gen.length && !hasRamp; g++) if (Math.hypot(gen[g].bx - mx, gen[g].by - my) < 200) hasRamp = true;
        if (hasRamp) continue;
        // Nearest surface road point.
        var best = null;
        for (var q = 0; q < segs.length; q++) {
          var o = segs[q];
          if (o.lvl === 1 || o.ramp) continue;
          var dx = o.bx - o.ax, dy = o.by - o.ay, l2 = dx * dx + dy * dy;
          var u = l2 > 0 ? clamp(((mx - o.ax) * dx + (my - o.ay) * dy) / l2, 0, 1) : 0;
          var px = o.ax + u * dx, py = o.ay + u * dy;
          var d = Math.hypot(mx - px, my - py);
          if (d > 25 && d < 170 && (!best || d < best.d)) best = { d: d, x: px, y: py };
        }
        if (!best) continue;
        gen.push({ ax: best.x, ay: best.y, bx: mx, by: my, hw: 8, cls: 'motorway_link', lvl: 0, ramp: 1, ea: 0, eb: 1, generated: 1 });
      }
      for (var gi = 0; gi < gen.length; gi++) segs.push(gen[gi]);
      rampInfo.generated = gen.length;
      if (gen.length) buildGrid(segs);
    }
    // Elevation along ramps: 1 where a ramp meets the expressway, 0 at the surface end.
    // Walk the connected ramp pieces and spread the height by distance along the ramp.
    var rampSegs = [];
    for (var k = 0; k < segs.length; k++) if (segs[k].ramp) rampSegs.push(segs[k]);
    var nodesR = [];
    function rampNode(x, y) {
      for (var i = 0; i < nodesR.length; i++) if (Math.hypot(nodesR[i].x - x, nodesR[i].y - y) < 3.5) return i;
      nodesR.push({ x: x, y: y, links: [], high: false, low: false, dHigh: Infinity, dLow: Infinity });
      return nodesR.length - 1;
    }
    for (var a = 0; a < rampSegs.length; a++) {
      var rp = rampSegs[a];
      rp.na = rampNode(rp.ax, rp.ay);
      rp.nb = rampNode(rp.bx, rp.by);
      var len = Math.hypot(rp.bx - rp.ax, rp.by - rp.ay) || 0.1;
      nodesR[rp.na].links.push([rp.nb, len]);
      nodesR[rp.nb].links.push([rp.na, len]);
    }
    for (var n = 0; n < nodesR.length; n++) {
      var nd = nodesR[n];
      nd.high = nearLevel(nd.x, nd.y, 1, 18) >= 0;
      nd.low = !nd.high && nearLevel(nd.x, nd.y, 0, 14) >= 0;
    }
    function spread(key, flag) {
      var q = [];
      for (var i = 0; i < nodesR.length; i++) if (nodesR[i][flag]) { nodesR[i][key] = 0; q.push(i); }
      while (q.length) {
        var bi = 0;
        for (var j = 1; j < q.length; j++) if (nodesR[q[j]][key] < nodesR[q[bi]][key]) bi = j;
        var cur = q.splice(bi, 1)[0];
        var links = nodesR[cur].links;
        for (var l = 0; l < links.length; l++) {
          var to = links[l][0], nd2 = nodesR[to][key], cand = nodesR[cur][key] + links[l][1];
          if (cand < nd2) { nodesR[to][key] = cand; q.push(to); }
        }
      }
    }
    spread('dHigh', 'high');
    spread('dLow', 'low');
    function nodeElev(i) {
      var nd = nodesR[i];
      if (nd.high) return 1;
      if (nd.low) return 0;
      var h = nd.dHigh, lo = nd.dLow;
      if (h < Infinity && lo < Infinity) return lo / (h + lo);
      if (h < Infinity) return clamp(1 - h / 180, 0, 1);
      if (lo < Infinity) return clamp(lo / 180, 0, 1);
      return 0;
    }
    for (var z = 0; z < rampSegs.length; z++) {
      var rr = rampSegs[z];
      if (rr.generated) { rr.ea = 0; rr.eb = 1; }
      else { rr.ea = nodeElev(rr.na); rr.eb = nodeElev(rr.nb); }
    }
    // If mapped ramps never reach the expressway deck, add a generated on-ramp that does.
    var reachesTop = false;
    for (var rt = 0; rt < rampSegs.length; rt++) if (Math.max(rampSegs[rt].ea, rampSegs[rt].eb) >= 0.95 && Math.min(rampSegs[rt].ea, rampSegs[rt].eb) <= 0.2) reachesTop = true;
    if (!reachesTop && elevated && !rampInfo.generated) {
      var extra = null;
      for (var e2 = 0; e2 < segs.length && !extra; e2++) {
        var sg2 = segs[e2];
        if (sg2.lvl !== 1) continue;
        var mx2 = (sg2.ax + sg2.bx) / 2, my2 = (sg2.ay + sg2.by) / 2;
        var best2 = null;
        for (var q2 = 0; q2 < segs.length; q2++) {
          var o2 = segs[q2];
          if (o2.lvl === 1 || o2.ramp) continue;
          var dx2 = o2.bx - o2.ax, dy2 = o2.by - o2.ay, l22 = dx2 * dx2 + dy2 * dy2;
          var u2 = l22 > 0 ? clamp(((mx2 - o2.ax) * dx2 + (my2 - o2.ay) * dy2) / l22, 0, 1) : 0;
          var px2 = o2.ax + u2 * dx2, py2 = o2.ay + u2 * dy2;
          var d2 = Math.hypot(mx2 - px2, my2 - py2);
          if (d2 > 25 && d2 < 180 && (!best2 || d2 < best2.d)) best2 = { d: d2, x: px2, y: py2 };
        }
        if (best2) extra = { ax: best2.x, ay: best2.y, bx: mx2, by: my2, hw: 8, cls: 'motorway_link', lvl: 0, ramp: 1, ea: 0, eb: 1, generated: 1 };
      }
      if (extra) {
        segs.push(extra);
        rampSegs.push(extra);
        rampInfo.generated = 1;
        buildGrid(segs);
      }
    }
    rampInfo.ramps = rampSegs.length;
    rampInfo.highNodes = nodesR.filter(function(n) { return n.high; }).length;
    rampInfo.lowNodes = nodesR.filter(function(n) { return n.low; }).length;
    rampInfo.reachHigh = nodesR.filter(function(n) { return n.dHigh < Infinity; }).length;
    rampInfo.nodes = nodesR.length;
    roads.count = segs.length;
  }
  // Elevation of the road under the car for its current level. Returns target elevation.
  function roadElevationAt(x, y) {
    var best = null, bestD = 1e9;
    var cand = roads.grid ? gridNear(x, y) : null;
    var n = cand ? cand.length : roads.segs.length;
    for (var c = 0; c < n; c++) {
      var sg = roads.segs[cand ? cand[c] : c];
      var d = segDistToPoint(sg, x, y);
      if (d > sg.hw / 2 + 1.5) continue;
      var relevant;
      if (sg.ramp) relevant = true;
      else if (st.level === 1) relevant = sg.lvl === 1;
      else relevant = sg.lvl !== 1;
      if (!relevant) continue;
      // Prefer ramps when on one, otherwise closest.
      var score = d - (sg.ramp ? 2 : 0);
      if (score < bestD) { bestD = score; best = sg; }
    }
    if (!best) return st.level === 1 ? 1 : 0;
    if (best.ramp) {
      var dx = best.bx - best.ax, dy = best.by - best.ay, l2 = dx * dx + dy * dy;
      var u = l2 > 0 ? clamp(((x - best.ax) * dx + (y - best.ay) * dy) / l2, 0, 1) : 0;
      st.onRamp = true;
      return best.ea + (best.eb - best.ea) * u;
    }
    st.onRamp = false;
    return best.lvl === 1 ? 1 : 0;
  }
  function updateElevation(dt) {
    if (!roads.ready) return;
    var p = toLocal(st.lng, st.lat);
    st.onRamp = false;
    if (st.elevInit) {
      st.elevInit = false;
      var ns = nearestSeg(p[0], p[1], 30);
      if (ns && ns.d <= ns.s.hw / 2 + 1) {
        var initial = ns.s.lvl === 1 ? 1 : 0;
        if (ns.s.ramp) initial = ns.s.ea + (ns.s.eb - ns.s.ea) * ns.u;
        st.elev = initial; st.level = initial >= 0.5 ? 1 : 0;
      }
    }
    var target = roadElevationAt(p[0], p[1]);
    var prev = st.elev || 0;
    st.elev = prev + (target - prev) * (1 - Math.exp(-dt * 6));
    if (Math.abs(target - st.elev) < 0.005) st.elev = target;
    if (st.elev > 0.6) st.level = 1;
    else if (st.elev < 0.4) st.level = 0;
  }
  // Keep an elevated car on the expressway deck: slide along its edge instead of dropping off.
  function constrainElevated(x0, y0, x1, y1) {
    if (onElevatedAt(x1, y1)) return [x1, y1, false, 1];
    if (!onElevatedAt(x0, y0)) return [x1, y1, false, 1];
    var lo = 0, hi = 1;
    for (var i = 0; i < 8; i++) {
      var mid = (lo + hi) / 2;
      if (onElevatedAt(x0 + (x1 - x0) * mid, y0 + (y1 - y0) * mid)) lo = mid; else hi = mid;
    }
    var cx = x0 + (x1 - x0) * lo, cy = y0 + (y1 - y0) * lo;
    var want = Math.hypot(x1 - x0, y1 - y0), got = Math.hypot(cx - x0, cy - y0);
    return [cx, cy, true, want > 0.0001 ? clamp(got / want, 0, 1) : 0];
  }
  function onElevatedAt(x, y) {
    var cand = roads.grid ? gridNear(x, y) : null;
    var n = cand ? cand.length : roads.segs.length;
    for (var c = 0; c < n; c++) {
      var sg = roads.segs[cand ? cand[c] : c];
      if (!(sg.lvl === 1 || sg.ramp)) continue;
      var r = sg.hw / 2 + 0.6;
      if (segDistToPoint(sg, x, y) <= r) return true;
    }
    return false;
  }
  var deckLL = [0, 0];
  function drawElevatedDecks(ctx, m, night) {
    if (!roads.ready || !rampInfo.elevated) return;
    var W = st.viewW || window.innerWidth, H = st.viewH || window.innerHeight;
    var ppm = st.pxPerM || pxPerMeter(m);
    var segs = roads.elevatedSegs;
    if (!segs || roads.elevatedFor !== roads.segs || roads.elevatedCount !== roads.segs.length) {
      segs = [];
      for (var q = 0; q < roads.segs.length; q++) if (roads.segs[q].lvl === 1 || roads.segs[q].ramp) segs.push(roads.segs[q]);
      roads.elevatedSegs = segs; roads.elevatedFor = roads.segs; roads.elevatedCount = roads.segs.length;
    }
    // Project each deck once per frame into cached fields on the segment.
    for (var i = 0; i < segs.length; i++) {
      var sg = segs[i];
      sg.dvis = false;
      if (sg.dRefLng !== roads.refLng || sg.dRefLat !== roads.refLat) {
        sg.dALng = wrapLng(roads.refLng + sg.ax / roads.kx); sg.dALat = roads.refLat + sg.ay / 111320;
        sg.dBLng = wrapLng(roads.refLng + sg.bx / roads.kx); sg.dBLat = roads.refLat + sg.by / 111320;
        sg.dRefLng = roads.refLng; sg.dRefLat = roads.refLat;
      }
      try {
        deckLL[0] = sg.dALng; deckLL[1] = sg.dALat;
        var pa = m.project(deckLL);
        sg.dax = pa.x; sg.day = pa.y;
        deckLL[0] = sg.dBLng; deckLL[1] = sg.dBLat;
        var pb = m.project(deckLL);
        sg.dbx = pb.x; sg.dby = pb.y;
      } catch (e) { continue; }
      if ((sg.dax < -120 && sg.dbx < -120) || (sg.dax > W + 120 && sg.dbx > W + 120) ||
          (sg.day < -120 && sg.dby < -120) || (sg.day > H + 120 && sg.dby > H + 120)) continue;
      sg.dvis = true;
    }
    var height = clamp(ppm * 3.2, 12, 25);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Passes: ground shadow, thick side wall, light parapet, dark asphalt, lane dashes.
    for (var pass = 0; pass < 5; pass++) {
      if (pass === 0) ctx.strokeStyle = night ? 'rgba(0,0,0,.62)' : 'rgba(35,29,22,.46)';
      else if (pass === 1) ctx.strokeStyle = night ? '#756b5c' : '#756b5d';
      else if (pass === 2) ctx.strokeStyle = night ? '#b8ad99' : '#f4efe5';
      else if (pass === 3) ctx.strokeStyle = night ? '#38342e' : '#777064';
      else { ctx.strokeStyle = night ? 'rgba(226,211,177,.65)' : 'rgba(244,237,218,.82)'; ctx.setLineDash(DASH_DECK); ctx.lineCap = 'butt'; }
      for (var k = 0; k < segs.length; k++) {
        var d = segs[k];
        if (!d.dvis) continue;
        var ea = d.ramp ? d.ea : 1, eb = d.ramp ? d.eb : 1;
        var em = (ea + eb) * 0.5;
        var wpx = Math.max(3, d.hw * ppm);
        var x0 = d.dax, y0 = d.day, x1 = d.dbx, y1 = d.dby;
        if (pass === 0) {
          // The shadow falls increasingly far from a ramp as it climbs.
          x0 += height * 0.65 * ea; y0 += height * 0.85 * ea;
          x1 += height * 0.65 * eb; y1 += height * 0.85 * eb;
          ctx.lineWidth = wpx + 3 + 3 * em;
        } else if (pass === 1) {
          // Concrete side face below the raised deck.
          ctx.lineWidth = wpx + 5;
          var steps = 3;
          for (var z = steps; z >= 1; z--) {
            var f = z / steps * 0.48;
            ctx.beginPath();
            ctx.moveTo(x0, y0 - height * ea * (1 - f));
            ctx.lineTo(x1, y1 - height * eb * (1 - f));
            ctx.stroke();
          }
          continue;
        } else {
          y0 -= height * ea; y1 -= height * eb;
          ctx.lineWidth = pass === 2 ? wpx + 5 : pass === 3 ? Math.max(1, wpx - 1) : Math.max(1, 0.24 * ppm);
        }
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }
    ctx.restore();
  }
  var DASH_DECK = [10, 13];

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
    if (st.pedal.handbrake) handbrake = true;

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
    var steerLambda = steerTarget === 0 ? 24 : 17;
    st.steerSmooth += (steerTarget - st.steerSmooth) * (1 - Math.exp(-steerLambda * dt));
    if (Math.abs(st.steerSmooth) < 0.002 && steerTarget === 0) st.steerSmooth = 0;
    steer = st.steerSmooth;
    st.steerInputRaw = steerTarget;
    // Brake tap at speed: a quick press of BRK while steering kicks the back end out.
    var brakeNow = brake > 0.2;
    if (brakeNow && !st.brakeWas) st.brakeTapAt = now;
    st.brakeWas = brakeNow;

    if (st.cameraMode === 'car' && st.pedal.brake) gas = 0;
    st.braking = brake > 0.1 || handbrake;
    st.gasNow = gas;
    st.steerVisual += (steer - st.steerVisual) * (1 - Math.exp(-dt * 12));

    var handling = vehicle();
    updateGameWeatherKind(now);
    var wk = st.wxKind || 'clear';
    var wxBrake = wk === 'snow' ? 0.42 : (wk === 'rain' || wk === 'storm') ? 0.82 : 1;
    var maxFwd = 71.53 * handling.speed; // fastest cars ~160 mph
    var maxRev = -6.0;
    var accel = 8.6 * handling.accel; // coupe 0-60 mph in ~3.5 s
    var brakeDecel = 9.5 * (.65 + .35 * handling.grip);
    var drag = 0.025; // light drag so the coupe can still reach ~160 mph

    if (gas > 0) {
      var headroom = clamp(1 - Math.max(0, st.speed) / maxFwd, 0, 1);
      st.speed += gas * accel * (0.35 + 0.65 * Math.sqrt(headroom)) * dt * (st.speed < 0 ? 1.6 : 1);
    }
    // BRK: responds immediately, bites progressively while held, and only reverses
    // after the car has come to a full stop and the button is still held.
    if (brake > 0) {
      st.brakeHeldT = (st.brakeHeldT || 0) + dt;
      var brakeProg = 0.62 + 0.38 * clamp(st.brakeHeldT / 0.5, 0, 1);
      var bDecel = brakeDecel * brakeProg * wxBrake;
      if (st.speed > 0.05) {
        st.speed = Math.max(0, st.speed - brake * bDecel * dt);
        st.stoppedT = 0;
      } else if (st.speed < -0.05 || st.reversing) {
        // Already reversing: keep backing up while BRK is held.
        st.reversing = true;
        st.speed -= brake * 5.0 * dt;
        st.stoppedT = 0;
      } else {
        st.speed = 0;
        st.stoppedT = (st.stoppedT || 0) + dt;
        if (st.stoppedT > 0.22 && gas === 0) { st.speed -= brake * 5.0 * dt; st.reversing = true; }
      }
      if (st.speed < -0.05) st.reversing = true;
    } else {
      st.brakeHeldT = 0;
      st.stoppedT = 0;
      if (st.speed >= -0.05) st.reversing = false;
    }
    if (handbrake) {
      // HB button / Space: mild speed scrub that never brings the car to a stop (floor ~15 mph).
      var hbFloor = 6.7;
      if (st.speed > hbFloor) st.speed = Math.max(hbFloor, st.speed - 6.0 * dt);
    }

    // Terrain grade gravity (0 when terrain is absent)
    if (st.hasTerrain && Math.abs(st.grade) > 0.005) {
      st.speed -= st.grade * 14.0 * dt;
    }

    // Off the pavement (lots, grass, medians): a little slower and looser.
    var offRoad = false;
    if (roads.ready) {
      var orp = toLocal(st.lng, st.lat);
      offRoad = !onRoadAt(orp[0], orp[1]);
    }
    st.offRoad = offRoad;
    if (offRoad) {
      st.speed *= Math.exp(-dt * 0.28);
      var offCap = 24.6; // ~55 mph on open ground
      if (st.speed > offCap) st.speed += (offCap - st.speed) * (1 - Math.exp(-dt * 0.9));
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

    // ---- Drift: lateral grip drops at speed with hard steering or a brake tap ----
    var fx = Math.sin(st.heading), fy = Math.cos(st.heading);
    var rx = Math.cos(st.heading), ry = -Math.sin(st.heading);
    var vLong = st.vx * fx + st.vy * fy;
    var vLat = st.vx * rx + st.vy * ry;
    var slipAngle = Math.atan2(vLat, Math.max(2, Math.abs(vLong))); // + = sliding toward the car's right
    var drifting = (st.driftAmt || 0) > 0.25;
    // Countersteer: steering against the slide catches it.
    var counter = drifting && Math.abs(steer) > 0.12 && steer * vLat > 0;
    var brakeTap = st.brakeTapAt && (now - st.brakeTapAt) < 420;
    var hardSteer = Math.abs(steer) > 0.55;
    var canDrift = st.speed > 0 && mphNow >= DRIFT_MIN_MPH;
    if (canDrift && (hardSteer || ((brakeTap || handbrake) && Math.abs(steer) > 0.3))) st.driftHold = 1;
    if (!canDrift || mphNow < DRIFT_MIN_MPH - 8) st.driftHold = 0;
    if (st.driftHold && Math.abs(steer) < 0.12 && Math.abs(slipAngle) < 0.06) st.driftHold = 0;
    var driftTarget = st.driftHold ? clamp((mphNow - (DRIFT_MIN_MPH - 6)) / 18, 0, 1) : 0;
    if (counter) driftTarget *= 0.35;
    var dRate = driftTarget > (st.driftAmt || 0) ? 5.0 : (counter ? 6.0 : 2.6);
    st.driftAmt = (st.driftAmt || 0) + (driftTarget - (st.driftAmt || 0)) * (1 - Math.exp(-dRate * dt));
    if (st.driftAmt < 0.01) st.driftAmt = 0;
    var dAmt = st.driftAmt;

    var turnRate = (yawDeg * Math.PI / 180) * (handbrake ? 1.25 : 1) * handling.turn * speedFactor * dirSign;
    // While sliding, the nose can rotate a little further, and countersteer brings it back in line.
    var yawMul = 1; // keep the tested high-speed turn rate; the slide comes from lost grip
    st.yawRate = steer * turnRate * yawMul;
    if (dAmt > 0.05 && !counter) {
      // The back end steps out: a small extra rotation in the steering direction.
      st.yawRate += Math.sign(st.steerInputRaw || steer) * 0.35 * dAmt * Math.abs(slipAngle) * 0;
    }
    if (dAmt > 0.05) {
      // Keep the slide from spinning the car all the way around: limit slip to ~38 degrees.
      var maxSlip = 0.66;
      if (Math.abs(slipAngle) > maxSlip && Math.sign(slipAngle) === -Math.sign(st.yawRate || slipAngle)) {
        // rotating deeper into the slide past the limit
      }
    }
    st.heading = normAngle(st.heading + st.yawRate * dt);

    // Recompute axes after rotation.
    fx = Math.sin(st.heading); fy = Math.cos(st.heading);
    rx = Math.cos(st.heading); ry = -Math.sin(st.heading);
    vLong = st.vx * fx + st.vy * fy;
    vLat = st.vx * rx + st.vy * ry;
    // Longitudinal velocity follows the driven speed.
    vLong += (st.speed - vLong) * (1 - Math.exp(-7.0 * dt));
    var latGrip = (handbrake ? 2.4 : 7.5) * handling.grip;
    // Normal (non-drift) steering stays planted as speed rises.
    if (!handbrake && st.speed > 0) latGrip *= 1 + (1.5 * (1 - Math.min(1, dAmt / 0.25))) * clamp((mphNow - 50) / 60, 0, 1);
    if (st.offRoad) latGrip *= 0.72;
    if (wk === 'rain') latGrip *= 0.74;
    else if (wk === 'storm') latGrip *= 0.66;
    else if (wk === 'snow') latGrip *= 0.40;
    // Rain at high speed: occasional hydroplane, a sudden loss of grip that comes back.
    if ((wk === 'rain' || wk === 'storm') && mphNow > 70 && !(st.hydroT > 0) && now > (st.hydroReadyAt || 0) && Math.abs(steer) > 0.25) {
      st.hydroT = 0.9;
      st.hydroReadyAt = now + 5000;
    }
    if (st.hydroT > 0) {
      st.hydroT -= dt;
      latGrip *= 0.22;
    }
    if (wk === 'storm') {
      // Wind gusts push the car sideways.
      var gust = Math.sin(now * 0.0013) * 1.6 + Math.sin(now * 0.0031 + 1.7) * 0.8;
      st.vx += gust * dt * 1.4;
    }
    latGrip *= (1 - 0.80 * dAmt);
    if (counter) latGrip += 4.0 * dAmt;
    if (st.spinT > 0) { st.spinT -= dt; latGrip *= 0.6; }
    vLat *= Math.exp(-latGrip * dt);
    // Limit the slip angle so a drift stays catchable.
    var slipNow = Math.atan2(vLat, Math.max(2, Math.abs(vLong)));
    var lim = 0.66;
    if (Math.abs(slipNow) > lim) {
      vLat = Math.tan(Math.sign(slipNow) * lim) * Math.max(2, Math.abs(vLong)) * Math.sign(vLong || 1);
    }
    st.vx = fx * vLong + rx * vLat;
    st.vy = fy * vLong + ry * vLat;
    // Drifting scrubs a little speed.
    if (dAmt > 0.2) {
      var scrub = Math.exp(-dt * 0.22 * dAmt * clamp(Math.abs(slipNow) / 0.4, 0, 1));
      st.speed *= scrub;
    }
    st.slipAngle = Math.atan2(vLat, Math.max(2, Math.abs(vLong)));

    // Drift cues: pass gamedrift detection to CastleGameTheme when active; only one smoke renderer runs.
    var slip = Math.abs(vLat);
    var sliding = (slip > 3.0 && Math.abs(st.speed) > 7) || (dAmt > 0.3 && slip > 1.8);
    var themedFx = window.CastleGameTheme && window.CastleGameTheme.isActive();
    var themeOwnsSmoke = themedFx && window.CastleGameTheme.ownsSmoke && window.CastleGameTheme.ownsSmoke();
    if (themedFx) window.CastleGameTheme.drift(st, dt, sliding || (Math.abs(steer) > .45 && Math.abs(st.speed) > 5), now);
    if (!themeOwnsSmoke && sliding) {
      var sk;
      if (st.skids.length < 90) {
        sk = st.skidPool && st.skidPool.length ? st.skidPool.pop() : { lng: 0, lat: 0, heading: 0, alpha: 0 };
        st.skids.push(sk);
      } else {
        sk = st.skids.shift();
        st.skids.push(sk);
      }
      sk.lng = st.lng; sk.lat = st.lat; sk.heading = st.heading; sk.alpha = dAmt > 0.3 ? 0.26 : 0.34;
      st.smokeAt = (st.smokeAt || 0) + dt;
      if (st.smokeAt > 0.05 && st.smoke.length < 40) {
        st.smokeAt = 0;
        var back = 1.6;
        var cosL = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
        for (var ws = -1; ws <= 1; ws += 2) {
          var ex = -fx * back + rx * ws * 0.8, ey = -fy * back + ry * ws * 0.8;
          var pf = st.smokePool && st.smokePool.length ? st.smokePool.pop() : { lng: 0, lat: 0, t: 0, life: 0.9, r: 0.6 };
          pf.lng = wrapLng(st.lng + ex / (111320 * cosL)); pf.lat = st.lat + ey / 111320; pf.t = 0; pf.life = 0.9; pf.r = 0.6 + Math.random() * 0.3;
          st.smoke.push(pf);
        }
      }
    }
    for (var s = st.skids.length - 1; s >= 0; s--) {
      st.skids[s].alpha -= dt * 0.09;
      if (st.skids[s].alpha <= 0) {
        var dead = st.skids[s];
        st.skids[s] = st.skids[st.skids.length - 1];
        st.skids.pop();
        (st.skidPool || (st.skidPool = [])).push(dead);
      }
    }
    for (var sm = st.smoke.length - 1; sm >= 0; sm--) {
      st.smoke[sm].t += dt;
      if (st.smoke[sm].t >= st.smoke[sm].life) {
        var gone = st.smoke[sm];
        st.smoke[sm] = st.smoke[st.smoke.length - 1];
        st.smoke.pop();
        (st.smokePool || (st.smokePool = [])).push(gone);
      }
    }
    if (dAmt > 0.45 && !st.driftChiming) { st.driftChiming = true; driftChime(); }
    if (dAmt < 0.15) st.driftChiming = false;

    // Gentle lane-keeping: with no steering or only a light correction, follow the road
    // direction and ease toward its center. A deliberate turn, a drift, or driving off
    // the road is never pulled back.
    st.lanePull = null;
    var highAssist = mphNow >= 55 && st.speed > 0;
    var assistLimit = highAssist ? 0.2 : 0.04;
    if (roads.ready && Math.abs(steer) < assistLimit && Math.abs(st.speed) > 1.5 && !handbrake && dAmt < 0.1) {
      var lkx = (st.lng - roads.refLng) * roads.kx, lky = (st.lat - roads.refLat) * 111320;
      var travelHeading = st.speed >= 0 ? st.heading : normAngle(st.heading + Math.PI);
      var ar = alignedRoadNear(lkx, lky, travelHeading, 14, laneRoad);
      if (ar && ar.d < ar.s.hw / 2 + 1.5 && onRoadAt(lkx, lky)) {
        var assistW = 1 - clamp(Math.abs(steer) / assistLimit, 0, 1);
        if (highAssist) assistW = 0.35 + 0.65 * assistW;
        var roadDir = ar.dir;
        if (highAssist) {
          // Look slightly ahead so the car eases into a bend before reaching it.
          var aheadDist = Math.min(22, Math.abs(st.speed) * 0.3);
          var ax2 = ar.px + Math.sin(roadDir) * aheadDist, ay2 = ar.py + Math.cos(roadDir) * aheadDist;
          var ar2 = alignedRoadNear(ax2, ay2, roadDir, 10, laneScratch);
          if (ar2) roadDir = normAngle(roadDir + normAngle(ar2.dir - roadDir) * 0.65);
        }
        var hdiff = normAngle(roadDir - travelHeading);
        var angleLimit = highAssist ? 0.32 : 0.16;
        if (Math.abs(hdiff) < angleLimit) {
          var hEase = (1 - Math.exp(-dt * (highAssist ? 4.2 : 2.4) * assistW)) * hdiff;
          st.heading = normAngle(st.heading + hEase);
          if (Math.abs(steer) < 0.04) {
            st.vx = Math.sin(st.heading) * st.speed;
            st.vy = Math.cos(st.heading) * st.speed;
          } else {
            st.vx += (Math.sin(st.heading) * st.speed - st.vx) * (1 - Math.exp(-dt * 10));
            st.vy += (Math.cos(st.heading) * st.speed - st.vy) * (1 - Math.exp(-dt * 10));
          }
        }
        if (Math.abs(hdiff) < (highAssist ? 0.4 : 0.3)) {
          var pullAmt = (1 - Math.exp(-dt * (highAssist ? 3.0 : 1.8) * assistW));
          var prx = ar.px - lkx, pry = ar.py - lky;
          var thx = Math.sin(ar.dir), thy = Math.cos(ar.dir);
          var palong = prx * thx + pry * thy;
          // Lateral only: never pull the car backward toward a segment end.
          lanePullOut[0] = (prx - palong * thx) * pullAmt;
          lanePullOut[1] = (pry - palong * thy) * pullAmt;
          st.lanePull = lanePullOut;
        }
      }
    }

    // Move car in world coordinates: 1 deg lat = 111,320 m; 1 deg lng = 111,320 m * cos(lat).
    var cosLat = Math.max(0.15, Math.cos(st.lat * Math.PI / 180));
    var nextLng = wrapLng(st.lng + (st.vx * dt) / (111320 * cosLat));
    var nextLat = clamp(st.lat + (st.vy * dt) / 111320, -82, 82);

    // Open ground is drivable; buildings and parks are walls.
    refreshRoads(m, now, false);
    st.curbHit = false;
    if (!roads.ready) {
      st.speed = 0; st.vx = 0; st.vy = 0;
    } else {
      if (st.pendingSnap) snapCarToRoad(m, st.pendingSnapHeading);
      var p0 = toLocal(st.lng, st.lat), p1 = toLocal(nextLng, nextLat);
      if (st.lanePull) {
        var lx = p1[0] + st.lanePull[0], ly = p1[1] + st.lanePull[1];
        if (onRoadAt(lx, ly) || !wallBlockedAt(lx, ly)) p1 = [lx, ly];
      }
      // Walls live in the same local frame as the roads (same reference point).
      // Up on the expressway the car only meets its own level (the deck edge), not buildings below.
      var res = (st.elev || 0) > 0.55 ? constrainElevated(p0[0], p0[1], p1[0], p1[1]) : constrainToWalls(p0[0], p0[1], p1[0], p1[1]);
      if (res[2]) {
        st.curbHit = true;
        walls.hits++;
        roads.curbHits++;
        roads.bumpAt = now;
        var movedX = res[0] - p0[0], movedY = res[1] - p0[1];
        var keep = res[3];
        var into = 1 - keep;
        if (window.CastleGameTheme && window.CastleGameTheme.collision) window.CastleGameTheme.collision(st.speed, into, now);
        var factor = 1;
        if (keep < 0.35) factor = 0.55; // head-on into a wall: soft bump, lose speed
        else if (keep < 0.85) factor = 0.985; // sliding along it barely slows
        st.speed *= Math.pow(factor, dt / 0.05);
        st.vx = dt > 0 ? movedX / dt : 0;
        st.vy = dt > 0 ? movedY / dt : 0;
        if (Math.abs(st.speed) < 0.3 && keep < 0.2) { st.speed = 0; st.vx = 0; st.vy = 0; }
      }
      var ll = fromLocal(res[0], res[1]);
      st.lng = ll[0]; st.lat = ll[1];
      updateElevation(dt);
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
        st.coins[i] = st.coins[st.coins.length - 1];
        st.coins.pop();
      }
    }
    for (var b = st.bursts.length - 1; b >= 0; b--) {
      st.bursts[b].t += dt;
      if (st.bursts[b].t >= 0.55) { st.bursts[b] = st.bursts[st.bursts.length - 1]; st.bursts.pop(); }
    }

    if (st.headlightBlink > 0) st.headlightBlink = Math.max(0, st.headlightBlink - dt);

    var accelNow = dt > 0 ? (st.speed - (st.prevSpeed || 0)) / dt : 0;
    st.prevSpeed = st.speed;
    st.accelFeel = (st.accelFeel || 0) + (Math.max(0, accelNow) - (st.accelFeel || 0)) * (1 - Math.exp(-dt * 4));

    updateTraffic(dt, m, now);

    if (st.speedEl) {
      var mphText = String(Math.round(Math.abs(st.speed) * 2.23694));
      if (st.speedText !== mphText) { st.speedText = mphText; st.speedEl.textContent = mphText; }
    }

    checkRoadAndTerrain(m, now);
    spawnCoins(m, now);
  }

  var CAM_KEY = 'castle_maps_game_camera_v1';
  function loadCamFollow() {
    try { return localStorage.getItem(CAM_KEY) === 'fixed' ? 'fixed' : 'follow'; } catch (e) { return 'follow'; }
  }
  function setCamFollow(mode) {
    st.camFollow = mode === 'fixed' ? 'fixed' : 'follow';
    try { localStorage.setItem(CAM_KEY, st.camFollow); } catch (e) {}
    refreshCamChoice();
  }
  function refreshCamChoice() {
    if (!st.garageEl) return;
    st.garageEl.querySelectorAll('[data-camfollow]').forEach(function(b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-camfollow') === (st.camFollow || 'follow')));
    });
  }
  function camFollowHeading() {
    var d = st.driftAmt || 0;
    if (d < 0.05 || Math.hypot(st.vx, st.vy) < 3 || st.speed < 0) return st.heading;
    var vh = Math.atan2(st.vx, st.vy);
    return normAngle(st.heading + normAngle(vh - st.heading) * 0.35 * d);
  }
  function cameraTargets() {
    var base = baseCameraTargets();
    return window.CastleGameTheme && window.CastleGameTheme.cameraTargets ? window.CastleGameTheme.cameraTargets(base) : base;
  }
  function baseCameraTargets() {
    var chase = st.cameraMode === 'car';
    var rotate = chase && st.camFollow !== 'fixed';
    var speedPart = clamp(Math.abs(st.speed) / 71.53, 0, 1);
    var elev = st.elev || 0;
    // Zoom-out kick while accelerating hard, like a widening FOV.
    var kick = clamp((st.accelFeel || 0) / 9, 0, 1) * 0.24;
    return {
      bearing: rotate ? camFollowHeading() * 180 / Math.PI : 0,
      // Lower and closer as speed builds.
      // Camera rises (more top-down) on the elevated level.
      pitch: chase ? 57 - speedPart * 6 - elev * 15 + (st.hasTerrain ? clamp(Math.abs(st.grade) * 12, 0, 3) : 0) :
        (st.hasTerrain ? clamp(12 + Math.abs(st.grade) * 38, 10, 26) : 0),
      // Zoom out smoothly as speed rises, and a little more up on the expressway.
      zoom: (chase ? 18.95 - speedPart * 1.35 - kick * 0.25 : 18.7 - speedPart * 1.15 - kick * 0.2) - elev * 0.65,
      offset: chase ? 1 : 0
    };
  }
  function updateCamera(dt, m, now) {
    var target = cameraTargets();
    // Critically damped follow: shortest turn, continuous angular velocity.
    var diff = ((target.bearing - st.camBearing + 540) % 360) - 180;
    var omega = window.CastleGameTheme && window.CastleGameTheme.isActive() ? 7.5 : 12.5;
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
      var cameraOptions = {
        center: [st.lng, st.lat],
        zoom: st.camZoom,
        pitch: st.camPitch,
        bearing: st.camBearing,
        padding: { top: height * 0.40 * st.camOffset, bottom: 0, left: 0, right: 0 }
      };
      m.jumpTo(window.CastleGameTheme && window.CastleGameTheme.collisionCamera ? window.CastleGameTheme.collisionCamera(cameraOptions) : cameraOptions);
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
  var NEW_CARS = window.CastleCars && window.CastleCars.cars;
  if (NEW_CARS) CARS = NEW_CARS;
  var DEFAULT_CAR = NEW_CARS ? 'sports' : 'coupe';
  function resolveCar(id) {
    if (id && Object.prototype.hasOwnProperty.call(CARS, id)) return id;
    if (NEW_CARS && window.CastleCars.legacy[id]) return window.CastleCars.legacy[id];
    return null;
  }
  var garage = { car: DEFAULT_CAR, paint: 'auto' };
  try {
    var savedGarage = JSON.parse(localStorage.getItem(CAR_KEY) || '{}');
    if (savedGarage && resolveCar(savedGarage.car)) garage.car = resolveCar(savedGarage.car);
    if (savedGarage && PAINTS.some(function(p) { return p.id === savedGarage.paint; })) garage.paint = savedGarage.paint;
  } catch (e) {}

  function vehicle() { return CARS[garage.car] || CARS[DEFAULT_CAR]; }
  function paintColor(paint) {
    var p = PAINTS.find(function(item) { return item.id === (paint || garage.paint); });
    if (p && p.color) return p.color;
    if (window.CastleGameTheme && window.CastleGameTheme.isActive()) return '#292520';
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
    if (car && resolveCar(car)) garage.car = resolveCar(car);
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
    if (st.camPitch > 57 && window.CastleGameTheme && window.CastleGameTheme.isActive()) { flat = .57 - .29 * clamp((st.camPitch - 57) / 24, 0, 1); lift += .16 * clamp((st.camPitch - 57) / 24, 0, 1); }
    var c = Math.cos(angle), sn = Math.sin(angle);
    function spritePoint(x, y, z) {
      var perspective = 1 + (y / v.h) * .23 * t;
      var px = x * perspective * scale;
      var py = (y * flat - (z || 0) * lift) * scale;
      return { x: cx + px * c - py * sn, y: cy + px * sn + py * c };
    }
    for (var side = -1; side <= 1; side += 2) {
      // Tuck the narrow base just under the front lamps; the car is drawn on top.
      var lamp = v.lamps && v.lamps[side < 0 ? 0 : 1];
      var lampX = lamp ? lamp[0] : side * (v.w / 2 - 4.5);
      var lampY = lamp ? lamp[1] : -v.h / 2 + 1.2;
      var inner = spritePoint(lampX - side * 2.4, lampY, v.z + .1);
      var outer = spritePoint(lamp ? lampX + side * 2.2 : side * (v.w / 2 - 1), lampY, v.z + .1);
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
    if (NEW_CARS) {
      window.CastleCars.draw(ctx, cx, cy, kind, color, pitch, scale, doorOpenAmt, blinkPower, preview,
        { night: isNightMode(), braking: !!st.braking });
      return;
    }
    var v = CARS[kind];
    var night = isNightMode();
    var t = clamp(pitch / 57, 0, 1);
    var w = v.w, h = v.h;
    var flat = 1 - .43 * t;
    if (!preview && pitch > 57) flat = .57 - .29 * clamp((pitch - 57) / 24, 0, 1);
    var lift = .88 * t;
    if (!preview && pitch > 57) lift += .16 * clamp((pitch - 57) / 24, 0, 1);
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
    if (!preview && window.CastleGameTheme && window.CastleGameTheme.isActive()) {
      window.CastleGameTheme.drawContactShadow(ctx, w, h, t);
    } else {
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
    }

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
    var chase=st.cameraMode==='car' && st.camFollow!=='fixed';
    var pitch=st.camPitch;
    var t=clamp(pitch/57,0,1);
    var v=vehicle();
    var night=isNightMode();
    var baseScale = m ? carScale(m) : 0.6;
    var renderScale = baseScale;
    if (chase && window.CastleGameTheme && window.CastleGameTheme.isActive()) {
      var vw = st.viewW || window.innerWidth || 412;
      var targetW = clamp(vw * 0.26, 80, 180);
      var speedShrink = 1 - 0.08 * clamp(Math.abs(st.speed) / 71.53, 0, 1);
      var chaseScale = Math.max(baseScale, (targetW / v.w) * speedShrink);
      renderScale = baseScale + (chaseScale - baseScale) * t;
    }
    var elevNow = st.elev || 0;
    if (elevNow > 0.01) renderScale *= 1 + 0.28 * elevNow;
    st.carScale = baseScale;
    st.carLengthPx = v.h * baseScale;
    st.carVisualWidthPx = v.w * renderScale;
    st.pxPerM = m ? pxPerMeter(m) : 0;
    // Chase sprite stays aligned with the screen while the camera follows.
    var angle=chase?(1-t)*angleRad:angleRad;

    if(m) drawProjectedHeadlights(ctx,m,blinkPower,cx,cy,angle,renderScale);
    var carLift = elevNow * clamp(st.pxPerM * 3.2, 12, 25);
    if (elevNow > 0.02) {
      // The shadow separates clearly from the car as it climbs.
      ctx.save(); ctx.translate(cx + 13 * elevNow + 3, cy - carLift + 15 * elevNow + 3);
      ctx.fillStyle = '#17130f';
      ctx.globalAlpha *= 0.58 * Math.min(1, elevNow * 3);
      ctx.beginPath(); ctx.ellipse(0, 0, Math.max(5, v.wid * st.pxPerM * 0.85), Math.max(8, v.len * st.pxPerM * 0.53), 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.save();ctx.translate(cx,cy - carLift);ctx.rotate(angle);
    drawModel(ctx,0,0,garage.car,paintColor(),pitch,renderScale,doorOpenAmt,blinkPower,false);
    ctx.restore();
  }


  // MERGE NOTE (gamedrift): keep one smoke renderer. While CastleGameTheme.ownsSmoke() is true,
  // retain the game theme's low-poly smoke and pass gamedrift's drift detection to CastleGameTheme.drift().
  // Disable gamedrift's st.smoke emission and drawing in that case; use its soft sprites only as the unthemed fallback.
  // Golden hour: a faint warm wash over the scene.
  function drawGoldenWash(ctx, w, h) {
    if (gr.golden <= 0.01 || gr.night) return;
    // The game theme supplies its own dusk colors without washing over the car.
    if (window.CastleGameTheme && window.CastleGameTheme.isActive()) return;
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
    if (!FREE_ROAM_ENABLED) return;
    var ctx = st.ctx;
    if (!ctx || !st.canvas) return;
    resizeCanvas();
    var baseDpr = Math.min(window.devicePixelRatio || 1, 2);
    var dpr = window.CastleGameTheme && window.CastleGameTheme.pixelRatio ? window.CastleGameTheme.pixelRatio(baseDpr) : baseDpr;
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


    // Drift smoke (soft puffs that fade)
    if (st.smoke && st.smoke.length) {
      for (var smi = 0; smi < st.smoke.length; smi++) {
        var smk = st.smoke[smi];
        var smp = m.project([smk.lng, smk.lat]);
        var prog = smk.t / smk.life;
        var ppmS = st.pxPerM || 6;
        var rad = (smk.r + prog * 1.6) * ppmS;
        var alpha = (1 - prog) * (night ? 0.20 : 0.26);
        var spr = smokeSprite(night);
        if (spr) {
          ctx.globalAlpha = alpha / 0.26;
          ctx.drawImage(spr, smp.x - rad, smp.y - rad, rad * 2, rad * 2);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Tire drift marks
    var themeOverlay = !!(window.CastleGameTheme && window.CastleGameTheme.drawBehind && window.CastleGameTheme.drawBehind(ctx, m, st, now));
    if (!themeOverlay && st.skids.length > 0) {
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
      if (themeOverlay && window.CastleGameTheme.groundObjectVisible && !window.CastleGameTheme.groundObjectVisible(m, c.lng, c.lat, cp)) continue;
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
      drawElevatedDecks(ctx, m, night);
      drawTraffic(ctx, m, camRad, night);
      drawCar(ctx, cx, cy, carScreenAngle, 0, blinkPower);
      drawGameFog(ctx, w, h);
    }

    if (themeOverlay) window.CastleGameTheme.drawFront(ctx, m, st, now);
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
    if (st.manual) return;
    var m = getMap();
    if (!m) { close(false); return; }

    var rawDt = st.lastTs ? Math.max(0.001, (now - st.lastTs) / 1000) : 0.016;
    var dt = Math.min(rawDt, 0.1);
    st.cameraDt = Math.min(rawDt, 0.25);
    if (!FREE_ROAM_ENABLED) {
      // Rally renders its own world; leave the free-roam map unbuilt.
      if (!st.directWeatherAt || now - st.directWeatherAt >= 900) {
        st.directWeatherAt = now;
        var directWeather = grReadWeather();
        soundWeather(directWeather === 'rain' || directWeather === 'storm');
      }
    } else if (window.CastleGameTheme) {
      window.CastleGameTheme.tick(m, now, false);
      if (window.CastleGameTheme.qualityFrame) window.CastleGameTheme.qualityFrame(now, st.phase !== 'drive' || !!st.pausedForSafety || !!st.garageOpen);
    }
    if (FREE_ROAM_ENABLED) {
      ensureGameBuildings(m, now, false);
      updateGameRoads(m, now, false);
    }
    if (snd.ctx) {
      if (snd.ctx.state !== 'running' && !document.hidden && soundAny() && now - (snd.retryAt || 0) > 1000) { snd.retryAt = now; resumeAudio(); }
      updateSound(now);
    }
    if(FREE_ROAM_ENABLED && st.alignStart){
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

    if (st.rallyActive && window.CastleRally && window.CastleRally.isActive()) {
      window.CastleRally.frame(rawDt, now, st.garageOpen || st.pausedForSafety);
      if (!FREE_ROAM_ENABLED && st.open && st.rallyActive) revealRally();
      if (st.open) st.raf = requestAnimationFrame(loop);
      return;
    }
    if (!FREE_ROAM_ENABLED) {
      if (st.open) st.raf = requestAnimationFrame(loop);
      return;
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
        if (st.helpOpen) {
          refreshRoads(m, now, false);
          updateCamera(st.cameraDt || dt, m, now);
        } else {
        // Fixed 120 Hz physics steps: identical handling at 60, 90 or 120 Hz.
        var STEP = 1 / 120;
        st.physAcc = (st.physAcc || 0) + Math.min(rawDt, 0.5);
        var nSteps = Math.floor(st.physAcc / STEP + 1e-9);
        if (nSteps > 60) { nSteps = 60; st.physAcc = 0; }
        else st.physAcc -= nSteps * STEP;
        try {
          for (var step = 0; step < nSteps; step++) {
            st.deferCamera = true;
            stepPhysics(STEP, m, now);
          }
        } finally { st.deferCamera = false; }
        updateCamera(st.cameraDt || dt, m, now);
        }
      } else if (!st.pausedForSafety) updateCamera(st.cameraDt || dt, m, now);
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
    loadRadioScript();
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
    st.directWeatherAt = 0;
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
    st.camPitch = st.camOffset ? (window.CastleGameTheme && window.CastleGameTheme.isActive() ? window.CastleGameTheme.chasePitch : 57) : 0;
    if (st.camOffset && window.CastleGameTheme && window.CastleGameTheme.isActive()) { st.camZoom = 20.15; st.camOffset = .90; }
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
    st.smoke = [];
    st.driftAmt = 0; st.driftHold = 0; st.physAcc = 0; st.spinT = 0;
    st.helpOpen = false; st.helpEl = null;
    st.manual = false;
    st.camFollow = loadCamFollow();
    st.elevInit = true;
    st.elev = 0; st.level = 0; st.wxCheckAt = 0; st.wxKind = readGameWeatherSetting();
    st.brakeHeldT = 0; st.stoppedT = 0; st.hydroT = 0;
    traffic.cars = []; traffic.edges = null; traffic.spawnAt = 0; traffic.spawnClock = 0; traffic.seed = 12345; traffic.lastBumpAt = -1e9; traffic.bumps = 0;
    st.keys = {};
    st.stick = { active: false, id: null, dx: 0, dy: 0 };
    st.pedal = { gas: false, brake: false, handbrake: false };
    st.extInput = null;
    st.lastTs = 0;
    st.fps = 0; st.fpsFrames = 0; st.fpsAccum = 0;

    document.body.classList.add('castle-drive-active');
    st.savedBuildings = null;
    if (!FREE_ROAM_ENABLED) {
      document.body.classList.add('cd-rally-only-active');
    } else {
      if (window.CastleGameTheme) try { window.CastleGameTheme.enter(m); } catch (e) {}
      ensureGameBuildings(m, performance.now(), true);
      updateGameRoads(m, performance.now(), true);
    }
    if (soundAny()) { ensureAudio(); updateSound(performance.now()); }
    hookAudioGestures();
    buildDom();
    chooseCamera(st.cameraMode);


    setMapInteraction(m, false);
    if (FREE_ROAM_ENABLED) syncCamera(m);

    if (opts.skipIntro || !FREE_ROAM_ENABLED) {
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
      if (!helpSeen() || opts.howToPlay) setHelpOpen(true);
      if (!historyBackPending) history.pushState({ castleDriveGame: true }, '');
      st.historyPushed = true;
    } catch (e) {
      st.historyPushed = false;
    }

    if (!FREE_ROAM_ENABLED) enterRally(opts.rallyInstant ? { instant: true } : {});
    st.raf = requestAnimationFrame(loop);
    return true;
  }

  function close(fromPopstate) {
    if (!st.open) return;
    st.directClosing = true;
    if (st.rallyActive && window.CastleRally && typeof window.CastleRally.forceExit === 'function') {
      window.CastleRally.forceExit();
    }
    st.directClosing = false;
    st.rallyActive = false;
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
    document.body.classList.remove('castle-drive-active', 'cd-rally-only-active');

    var m = getMap();
    unguardMapJumps(m);
    if (m) restoreMapState(m);

    if (!fromPopstate && st.historyPushed) {
      st.historyPushed = false;
      if (!FREE_ROAM_ENABLED && historyBackPending) return;
      if (!FREE_ROAM_ENABLED) {
        historyBackPending = true;
        window.addEventListener('popstate', onDeferredHistoryBack, true);
        try { history.back(); }
        catch (e) {
          historyBackPending = false;
          window.removeEventListener('popstate', onDeferredHistoryBack, true);
        }
      } else {
        try { history.back(); } catch (e) {}
      }
    }
  }

  // Test-only helpers: called on demand, never during the game loop.
  function wallTestScenarios(kind) {
    var out = [], me = wallLocal(st.lng, st.lat);
    var list = walls.polys.map(function(po, i) {
      return { i: i, d: Math.hypot(Math.max(po.minx - me[0], 0, me[0] - po.maxx), Math.max(po.miny - me[1], 0, me[1] - po.maxy)) + 0.001 * Math.hypot((po.minx + po.maxx) / 2 - me[0], (po.miny + po.maxy) / 2 - me[1]) };
    }).filter(function(o) { return walls.polys[o.i].kind === kind && o.d < 450; });
    list.sort(function(a, b) { return a.d - b.d; });
    function ll(x, y) { return [wrapLng(walls.refLng + x / walls.kx), walls.refLat + y / 111320]; }
    for (var n = 0; n < list.length && out.length < 4; n++) {
      var po = walls.polys[list[n].i], ring = po.rings[0];
      var found = false;
      for (var j = 0; j < ring.length / 2 && !found; j++) {
        var k2 = ((j + 1) % (ring.length / 2)) * 2;
        var a = [ring[j * 2], ring[j * 2 + 1]], b = [ring[k2], ring[k2 + 1]];
        var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        if (l < (kind === 'park' ? 3 : 12)) continue;
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        var nx = -dy / l, ny = dx / l;
        if (!polyContains(po, mx + nx * 2, my + ny * 2)) { nx = -nx; ny = -ny; }
        if (!polyContains(po, mx + nx * 2, my + ny * 2)) continue;
        var ok = true;
        for (var t = -14; t <= -2; t += 1) {
          var q = ll(mx + nx * t, my + ny * t);
          if (wallBlockedLL(q[0], q[1])) { ok = false; break; }
        }
        var inside = ll(mx + nx * 3, my + ny * 3);
        if (!ok || !wallBlockedLL(inside[0], inside[1])) continue;
        var start = ll(mx - nx * 14, my - ny * 14);
        out.push({ lng: start[0], lat: start[1], heading: Math.atan2(nx, ny), edge: ll(mx, my), inside: inside });
        found = true;
      }
    }
    return out;
  }
  window.CastleDrive = {
    wallScenarios: wallTestScenarios,
    placeForTest: function(lng, lat, heading) {
      st.lng = lng; st.lat = lat; st.heading = heading;
      st.speed = 0; st.vx = 0; st.vy = 0; st.steerSmooth = 0; st.yawRate = 0;
      st.elev = 0; st.level = 0; st.elevInit = false; st.pendingSnap = false; st.reversing = false; st.onRamp = false;
      st.driftAmt = 0; st.driftHold = 0;
      st.camBearing = st.camFollow === 'fixed' ? 0 : heading * 180 / Math.PI;
    },
    roster: function() {
      return Object.keys(CARS).map(function(k) { return { id: k, len: CARS[k].len, wid: CARS[k].wid, topMph: Math.round(160 * CARS[k].speed) }; });
    },
    traffic: trafficDebug,
    walls: function() { return { count: walls.polys.length, hits: walls.hits, buildings: walls.polys.filter(function(p) { return p.kind === 'building'; }).length, parks: walls.polys.filter(function(p) { return p.kind === 'park'; }).length }; },
    wallAt: function(lng, lat) { return wallBlockedLL(lng, lat); },
    wallDebug: function(lng, lat) {
      var p = wallLocal(lng, lat), rp = toLocal(lng, lat);
      var near = [];
      walls.polys.forEach(function(po) { var dx = Math.max(po.minx - p[0], 0, p[0] - po.maxx), dy = Math.max(po.miny - p[1], 0, p[1] - po.maxy); near.push([Math.hypot(dx, dy), po]); });
      near.sort(function(a, b) { return a[0] - b[0]; });
      return { p: p, rp: rp, onRoad: onRoadAt(rp[0], rp[1]), cell: wallsNear(p[0], p[1]), refs: [walls.refLng, walls.refLat, roads.refLng, roads.refLat],
        near: near.slice(0, 3).map(function(n) { var po = n[1]; return { d: +n[0].toFixed(1), kind: po.kind, box: [po.minx, po.miny, po.maxx, po.maxy].map(function(v) { return +v.toFixed(1); }), inside: polyContains(po, p[0], p[1]), edge: polyNearestEdge(po, p[0], p[1], 5) }; }) };
    },
    helpOpen: function() { return !!st.helpOpen; },
    showHelp: function() { setHelpOpen(true); },
    dismissHelp: function() { setHelpOpen(false); },
    setManual: function(on) {
      st.manual = !!on;
      if (st.manual && st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
      if (!st.manual && st.open && !st.raf) { st.lastTs = 0; st.raf = requestAnimationFrame(loop); }
    },
    stepManual: function(dt, skipRender) {
      var m = getMap();
      if (!m || !st.open) return;
      if (!FREE_ROAM_ENABLED) {
        if (st.rallyActive && window.CastleRally && window.CastleRally.isActive() && !skipRender) {
          window.CastleRally.frame(dt, performance.now(), st.garageOpen || st.pausedForSafety);
          if (st.open && st.rallyActive) revealRally();
        }
        return;
      }
      var now = performance.now();
      if (st.phase === 'drive' && !st.helpOpen && !st.garageOpen) {
        var n = Math.max(1, Math.round(dt * 120));
        try { for (var i = 0; i < n; i++) { st.deferCamera = true; stepPhysics(1 / 120, m, now); } } finally { st.deferCamera = false; }
      }
      if (!skipRender) {
        updateCamera(dt, m, now);
        render(m, now);
      }
    },
    ramps: function() {
      var list = [];
      if (roads.ready) for (var i = 0; i < roads.segs.length; i++) {
        var sg = roads.segs[i];
        if (!sg.ramp) continue;
        var a = fromLocal(sg.ax, sg.ay), b = fromLocal(sg.bx, sg.by);
        list.push({ a: a, b: b, ea: sg.ea, eb: sg.eb, generated: !!sg.generated });
      }
      return { info: rampInfo, ramps: list };
    },
    decks: function() {
      var list = [];
      if (roads.ready) for (var i = 0; i < roads.segs.length; i++) {
        var sg = roads.segs[i];
        if (sg.lvl !== 1) continue;
        list.push({ a: fromLocal(sg.ax, sg.ay), b: fromLocal(sg.bx, sg.by), cls: sg.cls });
      }
      return list;
    },
    elevation: function() { return { elev: +(st.elev || 0).toFixed(3), level: st.level || 0, onRamp: !!st.onRamp }; },
    weather: function() { return st.wxKind || 'clear'; },
    camera: function() { var m = getMap(); return { follow: st.camFollow || 'follow', bearing: m ? m.getBearing() : null, zoom: m ? m.getZoom() : null, pitch: m ? m.getPitch() : null }; },
    setCamera: function(mode) { setCamFollow(mode); },
    drive: function() {
      var p = roads.ready ? toLocal(st.lng, st.lat) : null;
      return { driftAmt: +(st.driftAmt || 0).toFixed(3), slipDeg: +(((st.slipAngle || 0) * 180 / Math.PI)).toFixed(1), offRoad: !!st.offRoad, inWall: p ? wallBlockedAt(p[0], p[1]) : null, vx: st.vx, vy: st.vy, speed: +st.speed.toFixed(3), hydro: +(st.hydroT||0).toFixed(2), skids: st.skids.length, smoke: st.smoke.length, bumps: traffic.bumps, trafficMs: +traffic.ms.toFixed(2) };
    },
    open: open,
    close: function() { close(false); },
    isOpen: function() { return st.open; },
    skipIntro: finishIntro,
    enterPickMode: enterPickMode,
    confirmPick: function() { exitPickMode(true); },
    cancelPick: function() { exitPickMode(false); },
    setInput: function(inp) { st.extInput = inp || null; },
    setGarage: setGarage,
    setTimeOfDay: setTimeOfDay,
    getTimeOfDay: function() { return gameTimeMode; },
    enterRally: enterRally,
    exitRally: exitRally,
    isRally: function() { return !!st.rallyActive; },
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
        carVisualWidthPx: st.carVisualWidthPx || 0,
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
        rallyActive: !!st.rallyActive,
        timeOfDay: gameTimeMode,
        nightMode: isNightMode(),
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
