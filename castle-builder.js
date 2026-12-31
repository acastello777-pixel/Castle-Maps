/* Castle Maps — Map Builder (lazy-loaded, zero-tile-reload paint engine) */
(function() {
  'use strict';
  if (window.CastleBuilder && window.CastleBuilder._loaded) return;

  var CUSTOM_STYLES_KEY = 'castle_maps_custom_styles_v1';
  var ACTIVE_STYLE_KEY = 'castle_maps_active_style_v1';
  var MAX_SAVED_STYLES = 8;

  // 8 cohesive architectural/editorial presets, each with crafted Day & Night palettes.
  // Keys match Castle Maps theme palettes so UI accents, route line, traffic glow,
  // Home pin and weather FX stay legible in every preset.
  var PRESETS = [
    {
      id: 'classic',
      name: 'Classic',
      sub: 'Warm parchment',
      day: {
        land: '#F4F0E8', water: '#CDD1C6', park: '#E5E3D8', bldg: '#E6E0D5', bldgLine: '#DDD6C9', bldg3d: '#DFD8CC',
        mot: '#A69E92', motCase: '#D9D3C7', major: '#B8B1A5', minor: '#CCC6BA', roadCase: '#E2DDD3',
        label: '#4A433B', halo: '#F4F0E8', waterLabel: '#5B7890',
        accent: '#A62B22', accent2: '#8E352D', surface: '#FBF5E8', ink: '#2E2924', onAccent: '#FBF5E8', routeCase: '#FAF7F0'
      },
      night: {
        land: '#14110E', water: '#0F1418', park: '#171914', bldg: '#1D1814', bldgLine: '#241E18', bldg3d: '#211C18',
        mot: '#5C4A38', motCase: '#0D0A08', major: '#3E3328', minor: '#261F19', roadCase: '#120E0B',
        label: '#F3E8D0', halo: '#0E0C09', waterLabel: '#C8E1EC',
        accent: '#FFC24A', accent2: '#E9A63B', surface: '#16110D', ink: '#EDE4D3', onAccent: '#16110D', routeCase: '#0A0806'
      }
    },
    {
      id: 'paper',
      name: 'Paper',
      sub: 'Cream & ink',
      roadScale: 0.92,
      bldgOpacity: 0.65,
      day: {
        land: '#F6EFE0', water: '#CAD5D8', park: '#E8E0C9', bldg: '#EAE0CC', bldgLine: '#CFC3AB', bldg3d: '#E2D6BE',
        mot: '#3A3128', motCase: '#F6EFE0', major: '#5C5145', minor: '#9B8F7E', roadCase: '#EFE6D2',
        label: '#2A221B', halo: '#F6EFE0', waterLabel: '#4A6873',
        accent: '#8B3A2B', accent2: '#6E2B20', surface: '#FBF6EA', ink: '#261F19', onAccent: '#FBF6EA', routeCase: '#FBF6EA'
      },
      night: {
        land: '#181410', water: '#131A1D', park: '#1E1B14', bldg: '#241E17', bldgLine: '#322A20', bldg3d: '#29221A',
        mot: '#C2B39B', motCase: '#14100C', major: '#8C7E69', minor: '#4D4438', roadCase: '#181410',
        label: '#EFE4CE', halo: '#14100C', waterLabel: '#9CC0CC',
        accent: '#E6B86A', accent2: '#CE9B4B', surface: '#1C1712', ink: '#EFE4CE', onAccent: '#181410', routeCase: '#100D0A'
      }
    },
    {
      id: 'futuristic',
      name: 'Futuristic',
      sub: 'Neon cyber',
      roadScale: 0.85,
      bldgOpacity: 0.78,
      day: {
        land: '#121828', water: '#091828', park: '#10242A', bldg: '#1A243B', bldgLine: '#25395C', bldg3d: '#1E2D4A',
        mot: '#FF3EA5', motCase: '#2B0D26', major: '#00E5FF', minor: '#256B8A', roadCase: '#0C1424',
        label: '#DDF6FF', halo: '#0A101E', waterLabel: '#5CE1FF',
        accent: '#00E5FF', accent2: '#FF3EA5', surface: '#101728', ink: '#E4F4FF', onAccent: '#07121E', routeCase: '#060A14'
      },
      night: {
        land: '#070A14', water: '#040E1C', park: '#08181E', bldg: '#0E1526', bldgLine: '#1A2D4F', bldg3d: '#121E38',
        mot: '#FF2E97', motCase: '#1A0618', major: '#00F0FF', minor: '#1A4E6B', roadCase: '#060A14',
        label: '#E6FAFF', halo: '#050810', waterLabel: '#66E8FF',
        accent: '#00F0FF', accent2: '#FF2E97', surface: '#0B1020', ink: '#E6FAFF', onAccent: '#050A14', routeCase: '#04060D'
      }
    },
    {
      id: 'western',
      name: 'Western',
      sub: 'Sand & rust',
      roadScale: 1.05,
      bldgOpacity: 0.75,
      day: {
        land: '#EFE0C4', water: '#B7B39C', park: '#DDD1AE', bldg: '#DFC7A2', bldgLine: '#C7AC84', bldg3d: '#D6BC93',
        mot: '#B24B2A', motCase: '#E8CFAF', major: '#8C5B32', minor: '#B8936A', roadCase: '#E7D5B6',
        label: '#472B18', halo: '#EFE0C4', waterLabel: '#5E6552',
        accent: '#A84222', accent2: '#8B351A', surface: '#F6EBD6', ink: '#3B2414', onAccent: '#F6EBD6', routeCase: '#F6EBD6'
      },
      night: {
        land: '#1C130C', water: '#171914', park: '#221B11', bldg: '#2B1E14', bldgLine: '#3B2A1C', bldg3d: '#312217',
        mot: '#D46A42', motCase: '#160D08', major: '#9E6B3E', minor: '#593D26', roadCase: '#1A110A',
        label: '#F2DEC0', halo: '#140D08', waterLabel: '#B0B89E',
        accent: '#E8954B', accent2: '#CF7B34', surface: '#22170F', ink: '#F2DEC0', onAccent: '#1C130C', routeCase: '#120B06'
      }
    },
    {
      id: 'blueprint',
      name: 'Blueprint',
      sub: 'Drafting blue',
      roadScale: 0.9,
      bldgOpacity: 0.72,
      day: {
        land: '#163B6E', water: '#0E284D', park: '#1A447D', bldg: '#1F4F8F', bldgLine: '#5A95DB', bldg3d: '#24589E',
        mot: '#FFFFFF', motCase: '#0D264A', major: '#B8DCFF', minor: '#5E92CC', roadCase: '#12315C',
        label: '#F0F7FF', halo: '#102D57', waterLabel: '#8CC4FF',
        accent: '#7AC4FF', accent2: '#4FA8F5', surface: '#12325E', ink: '#EEF6FF', onAccent: '#0B203D', routeCase: '#0B203D'
      },
      night: {
        land: '#0B1E3B', water: '#071429', park: '#0E2547', bldg: '#132E57', bldgLine: '#3D73B5', bldg3d: '#173666',
        mot: '#E8F4FF', motCase: '#061224', major: '#8AC2FA', minor: '#3B6BA3', roadCase: '#091933',
        label: '#EBF5FF', halo: '#07152B', waterLabel: '#7AB8F5',
        accent: '#68BCFF', accent2: '#469FE8', surface: '#0E2447', ink: '#EBF5FF', onAccent: '#07152B', routeCase: '#061124'
      }
    },
    {
      id: 'noir',
      name: 'Noir',
      sub: 'Monochrome',
      roadScale: 0.95,
      bldgOpacity: 0.72,
      day: {
        land: '#F3F3F3', water: '#D4D4D4', park: '#E7E7E7', bldg: '#E2E2E2', bldgLine: '#C9C9C9', bldg3d: '#D9D9D9',
        mot: '#1E1E1E', motCase: '#F3F3F3', major: '#545454', minor: '#A8A8A8', roadCase: '#EAEAEA',
        label: '#141414', halo: '#F3F3F3', waterLabel: '#4A4A4A',
        accent: '#181818', accent2: '#3A3A3A', surface: '#FAFAFA', ink: '#141414', onAccent: '#FAFAFA', routeCase: '#FAFAFA'
      },
      night: {
        land: '#0B0B0B', water: '#050505', park: '#131313', bldg: '#1A1A1A', bldgLine: '#2B2B2B', bldg3d: '#202020',
        mot: '#DCDCDC', motCase: '#060606', major: '#858585', minor: '#3D3D3D', roadCase: '#0E0E0E',
        label: '#F2F2F2', halo: '#060606', waterLabel: '#B8B8B8',
        accent: '#E8E8E8', accent2: '#C4C4C4', surface: '#121212', ink: '#F2F2F2', onAccent: '#0B0B0B', routeCase: '#050505'
      }
    },
    {
      id: 'forest',
      name: 'Forest',
      sub: 'Botanical moss',
      roadScale: 0.96,
      bldgOpacity: 0.68,
      day: {
        land: '#EBF0E5', water: '#A8C7C4', park: '#C8DCBE', bldg: '#DCE4D4', bldgLine: '#C4D0BA', bldg3d: '#D2DCC9',
        mot: '#5B6E4E', motCase: '#E2E9D9', major: '#7F9170', minor: '#B0BEA4', roadCase: '#E1E8D8',
        label: '#2A3A26', halo: '#EBF0E5', waterLabel: '#3E6B6B',
        accent: '#2D6242', accent2: '#234D34', surface: '#F4F7F0', ink: '#22301F', onAccent: '#F4F7F0', routeCase: '#F4F7F0'
      },
      night: {
        land: '#0C1610', water: '#08181A', park: '#112418', bldg: '#16241B', bldgLine: '#213528', bldg3d: '#1A2C20',
        mot: '#6E9B77', motCase: '#08100B', major: '#4A6E52', minor: '#293F2E', roadCase: '#0B140E',
        label: '#DCECE0', halo: '#08100B', waterLabel: '#8CC9C4',
        accent: '#7ED4A2', accent2: '#5EBA85', surface: '#101D15', ink: '#E0F0E4', onAccent: '#0A140E', routeCase: '#060D09'
      }
    },
    {
      id: 'ocean',
      name: 'Ocean',
      sub: 'Coastal chart',
      roadScale: 0.95,
      bldgOpacity: 0.7,
      day: {
        land: '#EEF4F6', water: '#8CC0D8', park: '#DAEBE4', bldg: '#DDE8ED', bldgLine: '#C6D7E0', bldg3d: '#D2E0E7',
        mot: '#356487', motCase: '#E3EEF2', major: '#6590AD', minor: '#A4C0D2', roadCase: '#E2EDF2',
        label: '#1F3B4D', halo: '#EEF4F6', waterLabel: '#1E526E',
        accent: '#1F6A8F', accent2: '#185473', surface: '#F6FAFB', ink: '#1A3140', onAccent: '#F6FAFB', routeCase: '#F6FAFB'
      },
      night: {
        land: '#081420', water: '#040E1A', park: '#0B1E26', bldg: '#102133', bldgLine: '#1B344D', bldg3d: '#14293E',
        mot: '#4CC9F0', motCase: '#050D17', major: '#2D7DA3', minor: '#19435C', roadCase: '#07121E',
        label: '#DFF3FA', halo: '#050D17', waterLabel: '#7AD4F0',
        accent: '#56D0F5', accent2: '#35B3DB', surface: '#0C1B2B', ink: '#E2F5FC', onAccent: '#06111C', routeCase: '#040B14'
      }
    }
  ];

  var PRESET_MAP = Object.create(null);
  PRESETS.forEach(function(p) { PRESET_MAP[p.id] = p; });

  var ELEMENTS = [
    { key: 'major', label: 'Major roads', swatches: ['#A69E92', '#3A3128', '#00E5FF', '#B24B2A', '#B8DCFF', '#545454', '#5B6E4E', '#356487'] },
    { key: 'minor', label: 'Minor streets', swatches: ['#CCC6BA', '#9B8F7E', '#256B8A', '#B8936A', '#5E92CC', '#A8A8A8', '#B0BEA4', '#A4C0D2'] },
    { key: 'bldg',  label: 'Buildings', swatches: ['#E6E0D5', '#D6BC93', '#1E2D4A', '#24589E', '#D9D9D9', '#D2DCC9', '#D2E0E7', '#261F19'] },
    { key: 'water', label: 'Water', swatches: ['#CDD1C6', '#8CC0D8', '#A8C7C4', '#B7B39C', '#0E284D', '#091828', '#D4D4D4', '#0F1418'] },
    { key: 'park',  label: 'Parks', swatches: ['#E5E3D8', '#C8DCBE', '#DDD1AE', '#DAEBE4', '#10242A', '#1A447D', '#E7E7E7', '#171914'] },
    { key: 'land',  label: 'Land', swatches: ['#F4F0E8', '#F6EFE0', '#EFE0C4', '#EEF4F6', '#EBF0E5', '#F3F3F3', '#163B6E', '#121828'] },
    { key: 'label', label: 'Labels', swatches: ['#4A433B', '#141414', '#472B18', '#1F3B4D', '#F3E8D0', '#DDF6FF', '#F0F7FF', '#FFC24A'] }
  ];

  // --- Color helpers (hex <-> HSL, mix, luminance, auto night/day counterpart) ---
  function normHex(h) {
    if (!h || typeof h !== 'string') return '#888888';
    h = h.trim();
    if (h[0] !== '#') h = '#' + h;
    if (h.length === 4) h = '#' + h[1]+h[1] + h[2]+h[2] + h[3]+h[3];
    return /^#[0-9a-fA-F]{6}$/.test(h) ? h.toUpperCase() : '#888888';
  }
  function hexToRgb(h) {
    h = normHex(h).slice(1);
    return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
  }
  function rgbToHex(r, g, b) {
    var f = function(v) { var n = Math.max(0, Math.min(255, Math.round(v))); return (n < 16 ? '0' : '') + n.toString(16); };
    return ('#' + f(r) + f(g) + f(b)).toUpperCase();
  }
  function mixHex(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex(x[0] + (y[0]-x[0])*t, x[1] + (y[1]-x[1])*t, x[2] + (y[2]-x[2])*t);
  }
  function hexToHsl(hex) {
    var rgb = hexToRgb(hex), r = rgb[0]/255, g = rgb[1]/255, b = rgb[2]/255;
    var max = Math.max(r,g,b), min = Math.min(r,g,b), d = max - min;
    var h = 0, s = 0, l = (max + min) / 2;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    var c = (1 - Math.abs(2*l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c/2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return rgbToHex((r+m)*255, (g+m)*255, (b+m)*255);
  }
  function luminance(hex) {
    var rgb = hexToRgb(hex).map(function(v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  // Auto-derive a harmonious opposite-mode color when an override was picked in day or night
  function adaptColorForMode(hex, key, targetNight) {
    var hsl = hexToHsl(hex);
    if (key === 'label') {
      if (targetNight && hsl[2] < 60) return hslToHex(hsl[0], Math.min(hsl[1], 45), 88);
      if (!targetNight && hsl[2] > 55) return hslToHex(hsl[0], Math.min(hsl[1], 45), 22);
      return hex;
    }
    if (targetNight) {
      if (key === 'land' || key === 'water' || key === 'park' || key === 'bldg') {
        return hslToHex(hsl[0], Math.min(hsl[1], 42), Math.max(6, Math.min(20, Math.round(hsl[2] * 0.16))));
      }
      // roads in night: keep hue, moderate-bright for legibility
      return hslToHex(hsl[0], Math.min(100, Math.round(hsl[1] * 1.1)), Math.max(24, Math.min(72, 100 - hsl[2])));
    } else {
      if (key === 'land' || key === 'water' || key === 'park' || key === 'bldg') {
        return hslToHex(hsl[0], Math.min(hsl[1], 40), Math.max(76, Math.min(95, 100 - Math.round(hsl[2] * 0.8))));
      }
      return hslToHex(hsl[0], Math.min(100, hsl[1]), Math.max(22, Math.min(74, 100 - hsl[2])));
    }
  }

  // --- State persistence ---
  var activeState = null; // null = inactive (use built-in CastleTheme)
  var uiEl = null;
  var isOpen = false;
  var isCollapsed = false;
  var activeTab = 'presets';
  var selectedElKey = 'major';
  var pendingRaf = 0;

  // Cached layer buckets & original widths for zero-overhead batched setPaintProperty
  var cachedStyleObj = null;
  var layerCache = null;
  var origWidths = Object.create(null);
  var lastPaint = Object.create(null);

  function loadActiveFromStorage() {
    try {
      var raw = localStorage.getItem(ACTIVE_STYLE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (!PRESET_MAP[parsed.preset]) parsed.preset = 'classic';
      if (!parsed.overrides || typeof parsed.overrides !== 'object') parsed.overrides = {};
      if (typeof parsed.roadScale !== 'number') parsed.roadScale = PRESET_MAP[parsed.preset].roadScale || 1;
      if (typeof parsed.bldgOpacity !== 'number') parsed.bldgOpacity = PRESET_MAP[parsed.preset].bldgOpacity != null ? PRESET_MAP[parsed.preset].bldgOpacity : 0.72;
      if (parsed.labelDensity !== 'fewer' && parsed.labelDensity !== 'more') parsed.labelDensity = 'normal';
      return parsed;
    } catch (e) { return null; }
  }

  function saveActiveToStorage() {
    try {
      if (!activeState) {
        localStorage.removeItem(ACTIVE_STYLE_KEY);
      } else {
        localStorage.setItem(ACTIVE_STYLE_KEY, JSON.stringify(activeState));
      }
    } catch (e) {}
    syncMenuSubtitle();
  }

  function loadSavedStyles() {
    try {
      var raw = localStorage.getItem(CUSTOM_STYLES_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.slice(0, MAX_SAVED_STYLES) : [];
    } catch (e) { return []; }
  }

  function saveSavedStyles(list) {
    try {
      localStorage.setItem(CUSTOM_STYLES_KEY, JSON.stringify((list || []).slice(0, MAX_SAVED_STYLES)));
    } catch (e) {}
  }

  function isDefaultClassic(st) {
    if (!st) return true;
    var hasOv = st.overrides && Object.keys(st.overrides).length > 0;
    return st.preset === 'classic' && !hasOv && Math.abs((st.roadScale || 1) - 1) < 0.01 &&
      Math.abs((st.bldgOpacity == null ? 0.72 : st.bldgOpacity) - 0.72) < 0.01 &&
      (!st.labelDensity || st.labelDensity === 'normal');
  }

  function ensureActiveState() {
    if (!activeState) {
      activeState = {
        preset: 'classic',
        overrides: {},
        overrideMode: document.body.classList.contains('night') ? 'night' : 'day',
        roadScale: 1,
        bldgOpacity: 0.72,
        labelDensity: 'normal'
      };
    }
    return activeState;
  }

  // Compute the resolved palette for the current activeState & day/night mode
  function getResolvedPalette(forNight) {
    if (!activeState) return null;
    var night = typeof forNight === 'boolean' ? forNight : document.body.classList.contains('night');
    var preset = PRESET_MAP[activeState.preset] || PRESET_MAP.classic;
    var base = preset[night ? 'night' : 'day'];
    var p = Object.assign({}, base);
    var ov = activeState.overrides || {};
    var ovNight = activeState.overrideMode === 'night';

    var getOv = function(k) {
      if (!ov[k]) return null;
      var val = normHex(ov[k]);
      // If user picked this override in the opposite mode, adapt it cleanly
      if (activeState.overrideMode && ovNight !== night) {
        return adaptColorForMode(val, k, night);
      }
      return val;
    };

    var landOv = getOv('land');
    if (landOv) {
      p.land = landOv;
      p.halo = landOv;
      var isDarkLand = luminance(landOv) < 0.28;
      p.surface = isDarkLand ? mixHex(landOv, '#FFFFFF', 0.06) : mixHex(landOv, '#FFFFFF', 0.45);
      p.routeCase = isDarkLand ? mixHex(landOv, '#000000', 0.35) : mixHex(landOv, '#FFFFFF', 0.65);
    }
    var waterOv = getOv('water');
    if (waterOv) {
      p.water = waterOv;
      p.waterLabel = luminance(waterOv) < 0.25 ? mixHex(waterOv, '#FFFFFF', 0.65) : mixHex(waterOv, '#102030', 0.55);
    }
    var parkOv = getOv('park');
    if (parkOv) p.park = parkOv;

    var bldgOv = getOv('bldg');
    if (bldgOv) {
      p.bldg = bldgOv;
      p.bldg3d = luminance(bldgOv) < 0.3 ? mixHex(bldgOv, '#FFFFFF', 0.08) : mixHex(bldgOv, '#000000', 0.05);
      p.bldgLine = luminance(bldgOv) < 0.3 ? mixHex(bldgOv, '#FFFFFF', 0.18) : mixHex(bldgOv, '#000000', 0.12);
    }
    var majorOv = getOv('major');
    if (majorOv) {
      p.major = majorOv;
      p.mot = luminance(majorOv) < 0.3 ? mixHex(majorOv, '#FFFFFF', 0.18) : mixHex(majorOv, '#000000', 0.15);
      p.motCase = p.land;
      p.roadCase = mixHex(p.land, majorOv, 0.15);
    }
    var minorOv = getOv('minor');
    if (minorOv) p.minor = minorOv;

    var labelOv = getOv('label');
    if (labelOv) p.label = labelOv;

    return p;
  }

  // --- Layer categorization & width scaling ---
  function scaleWidthExpr(orig, scale) {
    if (orig == null) return orig;
    if (Math.abs(scale - 1) < 0.01) return orig;
    var clamp = function(n) { return Math.max(0.25, Math.round(n * scale * 100) / 100); };
    if (typeof orig === 'number') return clamp(orig);
    if (Array.isArray(orig)) {
      var op = orig[0];
      if (op === 'interpolate' && orig.length >= 5) {
        var out = orig.slice(0, 3);
        for (var i = 3; i < orig.length; i += 2) {
          out.push(orig[i]);
          if (i + 1 < orig.length) {
            out.push(typeof orig[i + 1] === 'number' ? clamp(orig[i + 1]) : scaleWidthExpr(orig[i + 1], scale));
          }
        }
        return out;
      }
      if (op === 'step' && orig.length >= 4) {
        var outS = [orig[0], orig[1], typeof orig[2] === 'number' ? clamp(orig[2]) : scaleWidthExpr(orig[2], scale)];
        for (var j = 3; j < orig.length; j += 2) {
          outS.push(orig[j]);
          if (j + 1 < orig.length) {
            outS.push(typeof orig[j + 1] === 'number' ? clamp(orig[j + 1]) : scaleWidthExpr(orig[j + 1], scale));
          }
        }
        return outS;
      }
      return orig;
    }
    if (typeof orig === 'object' && Array.isArray(orig.stops)) {
      return Object.assign({}, orig, {
        stops: orig.stops.map(function(pair) {
          return [pair[0], typeof pair[1] === 'number' ? clamp(pair[1]) : pair[1]];
        })
      });
    }
    return orig;
  }

  function isStreetNameLayerLocal(layer) {
    if (typeof isStreetNameLayer === 'function') return isStreetNameLayer(layer);
    var id = (layer.id || '').toLowerCase(), src = (layer['source-layer'] || '').toLowerCase();
    return src === 'transportation_name' || id.indexOf('road_name') !== -1 || id.indexOf('street') !== -1;
  }

  function getLayerBuckets(m) {
    var style = m.getStyle();
    if (!style || !style.layers) return null;
    if (cachedStyleObj === style && layerCache && layerCache.count === style.layers.length) {
      return layerCache;
    }
    var b = {
      count: style.layers.length,
      bg: [], water: [], waterway: [], park: [], bldg: [], bldg3d: [],
      mot: [], motCase: [], major: [], minor: [], roadCase: [],
      labels: [], waterLabels: [], streetLabels: [], minorLabels: []
    };
    style.layers.forEach(function(layer) {
      var id = (layer.id || '').toLowerCase();
      var src = (layer['source-layer'] || '').toLowerCase();
      // Never touch traffic glow, route line, ink drawings, boundaries or custom theme overlays
      if (id === 'cm-green' || id === 'cm-pitch' || id === 'cm-classic-arterial') return;
      if (id === 'castle-traffic' || id === 'castle-traffic-glow' || id === 'castle-traffic-inner') return;
      if (id === 'route-line' || id === 'route-line-casing' || id === 'route-line-glow' || id.indexOf('castle-ink-') === 0) return;
      if (id.indexOf('castle-state-') === 0 || id.indexOf('castle-province-') === 0) return;

      if (layer.type === 'background') { b.bg.push(layer.id); return; }
      if (layer.type === 'fill' && (src === 'water' || id.indexOf('water') !== -1)) { b.water.push(layer.id); return; }
      if (layer.type === 'line' && (src === 'waterway' || id.indexOf('waterway') !== -1)) { b.waterway.push(layer.id); return; }
      if (layer.type === 'fill' && (src === 'park' || src === 'landcover' || src === 'landuse')) { b.park.push(layer.id); return; }
      if (layer.type === 'fill' && (src === 'building' || id.indexOf('building') !== -1)) { b.bldg.push(layer.id); return; }
      if (layer.type === 'fill-extrusion') { b.bldg3d.push(layer.id); return; }
      if (layer.type === 'line' && (id.indexOf('motorway') !== -1 || id.indexOf('trunk') !== -1)) {
        if (!(layer.id in origWidths)) origWidths[layer.id] = layer.paint && layer.paint['line-width'] !== undefined ? layer.paint['line-width'] : null;
        if (id.indexOf('casing') !== -1) b.motCase.push(layer.id);
        else b.mot.push(layer.id);
        return;
      }
      if (layer.type === 'line' && (src === 'transportation' || id.indexOf('road') !== -1 || id.indexOf('highway') !== -1 || id.indexOf('street') !== -1)) {
        if (!(layer.id in origWidths)) origWidths[layer.id] = layer.paint && layer.paint['line-width'] !== undefined ? layer.paint['line-width'] : null;
        var isMinor = id.indexOf('minor') !== -1 || id.indexOf('service') !== -1 || id.indexOf('path') !== -1;
        if (id.indexOf('casing') !== -1) b.roadCase.push(layer.id);
        else if (isMinor) b.minor.push(layer.id);
        else b.major.push(layer.id);
        return;
      }
      if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
        var isWaterLbl = src === 'water_name' || src === 'water' || src === 'waterway' || id.indexOf('water') !== -1;
        if (isStreetNameLayerLocal(layer)) {
          b.streetLabels.push(layer.id);
        } else if (isWaterLbl) {
          b.waterLabels.push(layer.id);
        } else {
          b.labels.push(layer.id);
        }
        if (src === 'poi' || id.indexOf('poi') !== -1 || id.indexOf('housenumber') !== -1 || id.indexOf('minor') !== -1 || id.indexOf('path') !== -1) {
          b.minorLabels.push(layer.id);
        }
      }
    });
    cachedStyleObj = style;
    layerCache = b;
    return b;
  }

  function sameVal(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
  }

  function setPaintFast(m, lid, prop, val) {
    var k = lid + '|' + prop;
    if (sameVal(lastPaint[k], val)) return;
    try {
      m.setPaintProperty(lid, prop, val);
      lastPaint[k] = val;
    } catch (e) {}
  }

  function resetPaintCache() {
    lastPaint = Object.create(null);
  }

  // Batched paint-only application (zero tile reload, zero layout thrash)
  function applyMap(m, force) {
    m = m || (typeof map !== 'undefined' ? map : null);
    if (!activeState || !m || !m.getStyle || !m.getStyle()) return;
    if (typeof isDrawMode !== 'undefined' && isDrawMode) return;
    if (force) resetPaintCache();

    var b = getLayerBuckets(m);
    if (!b) return;
    var night = document.body.classList.contains('night');
    var isNav = document.body.classList.contains('navigating');
    var p = getResolvedPalette(night);
    if (!p) return;

    var scale = typeof activeState.roadScale === 'number' ? activeState.roadScale : 1;
    var bldgOp = typeof activeState.bldgOpacity === 'number' ? activeState.bldgOpacity : 0.72;
    var density = activeState.labelDensity || 'normal';

    // Hide classic theme detail overlays when a builder style is active
    if (m.getLayer('cm-classic-arterial')) setPaintFast(m, 'cm-classic-arterial', 'line-opacity', 0);
    if (m.getLayer('cm-green')) setPaintFast(m, 'cm-green', 'fill-opacity', 0);
    if (m.getLayer('cm-pitch')) setPaintFast(m, 'cm-pitch', 'fill-opacity', 0);

    var i, lid;
    for (i = 0; i < b.bg.length; i++) {
      setPaintFast(m, b.bg[i], 'background-color', p.land);
    }
    for (i = 0; i < b.water.length; i++) {
      setPaintFast(m, b.water[i], 'fill-color', p.water);
      setPaintFast(m, b.water[i], 'fill-outline-color', p.water);
    }
    for (i = 0; i < b.waterway.length; i++) {
      setPaintFast(m, b.waterway[i], 'line-color', p.water);
    }
    for (i = 0; i < b.park.length; i++) {
      setPaintFast(m, b.park[i], 'fill-color', p.park);
      setPaintFast(m, b.park[i], 'fill-opacity', night ? 0.68 : 0.85);
    }
    var fillOp = isNav ? Math.min(bldgOp, 0.28) : bldgOp;
    for (i = 0; i < b.bldg.length; i++) {
      setPaintFast(m, b.bldg[i], 'fill-color', p.bldg);
      setPaintFast(m, b.bldg[i], 'fill-opacity', fillOp);
      setPaintFast(m, b.bldg[i], 'fill-outline-color', isNav || bldgOp < 0.05 ? 'rgba(0,0,0,0)' : p.bldgLine);
    }
    var bldg3dCol = window.__castleFxTintBuilding ? window.__castleFxTintBuilding(p.bldg3d) : p.bldg3d;
    var extMax = isNav ? Math.min(bldgOp, 0.30) : bldgOp;
    var extExpr = extMax <= 0.01 ? 0 : ['interpolate', ['linear'], ['zoom'], 14, 0, 15.2, extMax];
    for (i = 0; i < b.bldg3d.length; i++) {
      lid = b.bldg3d[i];
      if (lid === '3d-buildings' && document.body.classList.contains('driver-view')) continue;
      setPaintFast(m, lid, 'fill-extrusion-color', bldg3dCol);
      setPaintFast(m, lid, 'fill-extrusion-opacity', extExpr);
    }
    for (i = 0; i < b.motCase.length; i++) {
      lid = b.motCase[i];
      setPaintFast(m, lid, 'line-color', p.motCase);
      if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale));
    }
    for (i = 0; i < b.mot.length; i++) {
      lid = b.mot[i];
      setPaintFast(m, lid, 'line-color', p.mot);
      if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale));
    }
    for (i = 0; i < b.roadCase.length; i++) {
      lid = b.roadCase[i];
      setPaintFast(m, lid, 'line-color', p.roadCase);
      if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale));
    }
    for (i = 0; i < b.major.length; i++) {
      lid = b.major[i];
      setPaintFast(m, lid, 'line-color', p.major);
      if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale));
    }
    for (i = 0; i < b.minor.length; i++) {
      lid = b.minor[i];
      setPaintFast(m, lid, 'line-color', p.minor);
      if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale));
    }
    for (i = 0; i < b.labels.length; i++) {
      lid = b.labels[i];
      setPaintFast(m, lid, 'text-color', p.label);
      setPaintFast(m, lid, 'text-halo-color', p.halo);
      setPaintFast(m, lid, 'text-halo-width', night ? 1.6 : 1.15);
    }
    for (i = 0; i < b.waterLabels.length; i++) {
      lid = b.waterLabels[i];
      setPaintFast(m, lid, 'text-color', p.waterLabel);
      setPaintFast(m, lid, 'text-halo-color', p.halo);
    }
    // Street labels: use same class-based match expression as applyStreetLabels so no tile reload!
    var majorLbl = mixHex(p.label, p.accent, night ? 0.30 : 0.36);
    var tertLbl = mixHex(p.label, p.accent, night ? 0.16 : 0.20);
    var streetColorExpr = ['match', ['to-string', ['coalesce', ['get', 'class'], '']],
      ['motorway', 'trunk', 'primary', 'secondary'], majorLbl, 'tertiary', tertLbl, p.label];
    for (i = 0; i < b.streetLabels.length; i++) {
      lid = b.streetLabels[i];
      setPaintFast(m, lid, 'text-color', streetColorExpr);
      setPaintFast(m, lid, 'text-halo-color', p.halo);
      setPaintFast(m, lid, 'text-halo-width', night ? 1.6 : 1.15);
    }
    // Label density via text-opacity (paint property -> zero tile reload!)
    var minorOp = density === 'fewer' ? 0 : (density === 'more' ? 1 : 0.85);
    for (i = 0; i < b.minorLabels.length; i++) {
      setPaintFast(m, b.minorLabels[i], 'text-opacity', minorOp);
    }
    var mainOp = density === 'fewer' ? 0.78 : 1;
    for (i = 0; i < b.labels.length; i++) {
      if (b.minorLabels.indexOf(b.labels[i]) === -1) {
        setPaintFast(m, b.labels[i], 'text-opacity', mainOp);
      }
    }
  }

  function restoreOriginalRoadWidths(m) {
    m = m || (typeof map !== 'undefined' ? map : null);
    if (!m || !m.getStyle || !m.getStyle()) return;
    Object.keys(origWidths).forEach(function(lid) {
      if (origWidths[lid] != null && m.getLayer(lid)) {
        try { m.setPaintProperty(lid, 'line-width', origWidths[lid]); } catch (e) {}
      }
    });
    if (layerCache) {
      layerCache.minorLabels.concat(layerCache.labels).forEach(function(lid) {
        if (m.getLayer(lid)) {
          try { m.setPaintProperty(lid, 'text-opacity', 1); } catch (e) {}
        }
      });
    }
    resetPaintCache();
  }

  function applyNow(force) {
    if (typeof applyColorThemeUI === 'function') applyColorThemeUI();
    if (typeof mapReady !== 'undefined' && mapReady && typeof map !== 'undefined' && map) {
      applyMap(map, force);
      if (typeof applyRouteLayerTheme === 'function') applyRouteLayerTheme();
    }
  }

  function scheduleApply() {
    if (pendingRaf) return;
    pendingRaf = requestAnimationFrame(function() {
      pendingRaf = 0;
      applyNow(false);
    });
  }

  // --- Public state mutations ---
  function selectPreset(presetId) {
    var preset = PRESET_MAP[presetId];
    if (!preset) return;
    if (presetId === 'classic') {
      resetToClassic();
      return;
    }
    activeState = {
      preset: presetId,
      overrides: {},
      overrideMode: document.body.classList.contains('night') ? 'night' : 'day',
      roadScale: preset.roadScale != null ? preset.roadScale : 1,
      bldgOpacity: preset.bldgOpacity != null ? preset.bldgOpacity : 0.72,
      labelDensity: 'normal',
      name: preset.name
    };
    saveActiveToStorage();
    applyNow(true);
    renderUI();
  }

  function setElementColor(key, hex) {
    var st = ensureActiveState();
    st.overrides = st.overrides || {};
    st.overrides[key] = normHex(hex);
    st.overrideMode = document.body.classList.contains('night') ? 'night' : 'day';
    delete st.savedId;
    saveActiveToStorage();
    scheduleApply();
    updatePickerVisuals();
  }

  function clearElementColor(key) {
    if (!activeState || !activeState.overrides) return;
    delete activeState.overrides[key];
    if (isDefaultClassic(activeState)) {
      resetToClassic();
      return;
    }
    saveActiveToStorage();
    applyNow(true);
    renderUI();
  }

  function setRoadScale(val) {
    var st = ensureActiveState();
    st.roadScale = Math.max(0.55, Math.min(1.85, Math.round(Number(val) * 100) / 100));
    saveActiveToStorage();
    scheduleApply();
  }

  function setBldgOpacity(val) {
    var st = ensureActiveState();
    st.bldgOpacity = Math.max(0, Math.min(1, Math.round(Number(val) * 100) / 100));
    saveActiveToStorage();
    scheduleApply();
  }

  function setLabelDensity(mode) {
    if (mode !== 'fewer' && mode !== 'normal' && mode !== 'more') return;
    var st = ensureActiveState();
    st.labelDensity = mode;
    saveActiveToStorage();
    applyNow(false);
    renderUI();
  }

  function resetToClassic(skipMapReapply) {
    var m = typeof map !== 'undefined' ? map : null;
    activeState = null;
    saveActiveToStorage();
    restoreOriginalRoadWidths(m);
    if (!skipMapReapply) {
      if (typeof setColorTheme === 'function') setColorTheme('castle');
      if (typeof applyColorThemeUI === 'function') applyColorThemeUI();
      if (typeof mapReady !== 'undefined' && mapReady) {
        if (typeof applyMapTheme === 'function') applyMapTheme();
        if (typeof applyRouteLayerTheme === 'function') applyRouteLayerTheme();
        if (typeof applyBaseFeatureTheme === 'function') applyBaseFeatureTheme();
      }
    }
    if (isOpen) renderUI();
  }

  function clearActive() {
    if (!activeState) return;
    var m = typeof map !== 'undefined' ? map : null;
    activeState = null;
    saveActiveToStorage();
    restoreOriginalRoadWidths(m);
    if (isOpen) renderUI();
  }

  // --- My Styles CRUD ---
  function saveCurrentStyle(rawName) {
    var name = String(rawName || '').trim().slice(0, 32);
    if (!name) return { ok: false, reason: 'empty' };
    var list = loadSavedStyles();
    if (list.length >= MAX_SAVED_STYLES) return { ok: false, reason: 'limit' };
    var st = ensureActiveState();
    var p = getResolvedPalette(false) || PRESET_MAP.classic.day;
    var item = {
      id: 'cs_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: name,
      preset: st.preset || 'classic',
      overrides: Object.assign({}, st.overrides || {}),
      overrideMode: st.overrideMode || (document.body.classList.contains('night') ? 'night' : 'day'),
      roadScale: st.roadScale != null ? st.roadScale : 1,
      bldgOpacity: st.bldgOpacity != null ? st.bldgOpacity : 0.72,
      labelDensity: st.labelDensity || 'normal',
      swatches: [p.land, p.water, p.park, p.major],
      createdAt: Date.now()
    };
    list.unshift(item);
    saveSavedStyles(list);
    st.savedId = item.id;
    st.name = item.name;
    saveActiveToStorage();
    renderUI();
    return { ok: true, item: item };
  }

  function applySavedStyle(id) {
    var list = loadSavedStyles();
    var found = null;
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { found = list[i]; break; } }
    if (!found) return false;
    activeState = {
      preset: PRESET_MAP[found.preset] ? found.preset : 'classic',
      overrides: Object.assign({}, found.overrides || {}),
      overrideMode: found.overrideMode || 'day',
      roadScale: found.roadScale != null ? found.roadScale : 1,
      bldgOpacity: found.bldgOpacity != null ? found.bldgOpacity : 0.72,
      labelDensity: found.labelDensity || 'normal',
      savedId: found.id,
      name: found.name
    };
    saveActiveToStorage();
    applyNow(true);
    renderUI();
    return true;
  }

  function renameSavedStyle(id, newName) {
    var name = String(newName || '').trim().slice(0, 32);
    if (!name) return false;
    var list = loadSavedStyles();
    var updated = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { list[i].name = name; updated = true; break; }
    }
    if (!updated) return false;
    saveSavedStyles(list);
    if (activeState && activeState.savedId === id) {
      activeState.name = name;
      saveActiveToStorage();
    }
    renderUI();
    return true;
  }

  function deleteSavedStyle(id) {
    var list = loadSavedStyles().filter(function(item) { return item.id !== id; });
    saveSavedStyles(list);
    if (activeState && activeState.savedId === id) {
      delete activeState.savedId;
      saveActiveToStorage();
    }
    renderUI();
    return true;
  }

  function syncMenuSubtitle() {
    var sub = document.getElementById('mapBuilderMenuSub');
    if (!sub) return;
    if (!activeState) {
      sub.textContent = 'Presets, street & building colors';
    } else {
      var label = activeState.name || (PRESET_MAP[activeState.preset] ? PRESET_MAP[activeState.preset].name : 'Custom');
      var hasOv = activeState.overrides && Object.keys(activeState.overrides).length > 0;
      sub.textContent = 'Active: ' + label + (hasOv && !activeState.savedId ? ' (edited)' : '');
    }
  }

  // --- UI Styles (injected once, minimal luxury day/night) ---
  function injectStyles() {
    if (document.getElementById('castleBuilderCss')) return;
    var style = document.createElement('style');
    style.id = 'castleBuilderCss';
    style.textContent = [
      '#castleBuilderSheet {',
      '  position: fixed; left: 0; right: 0; bottom: 0; z-index: 2600;',
      '  max-height: 54vh; display: flex; flex-direction: column;',
      '  background: rgba(251, 248, 242, 0.93); color: #241F1A;',
      '  backdrop-filter: blur(20px) saturate(1.25); -webkit-backdrop-filter: blur(20px) saturate(1.25);',
      '  border-top: 1px solid rgba(46, 41, 36, 0.12);',
      '  border-radius: 20px 20px 0 0;',
      '  box-shadow: 0 -10px 36px rgba(0, 0, 0, 0.14);',
      '  font-family: var(--font-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);',
      '  transform: translateY(104%); opacity: 0; pointer-events: none;',
      '  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;',
      '  padding-bottom: env(safe-area-inset-bottom, 0px);',
      '  box-sizing: border-box;',
      '}',
      '#castleBuilderSheet.open { transform: translateY(0); opacity: 1; pointer-events: auto; }',
      '#castleBuilderSheet.collapsed { max-height: 58px; }',
      '#castleBuilderSheet.collapsed .cb-tabs, #castleBuilderSheet.collapsed .cb-body { display: none; }',
      'body.night #castleBuilderSheet {',
      '  background: rgba(18, 15, 12, 0.93); color: #EFE6D5;',
      '  border-top-color: rgba(255, 200, 96, 0.18);',
      '  box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.55);',
      '}',
      '.cb-grab { width: 36px; height: 3.5px; border-radius: 2px; background: currentColor; opacity: 0.18; margin: 7px auto 2px; flex-shrink: 0; }',
      '.cb-head { display: flex; align-items: center; justify-content: space-between; padding: 4px 14px 8px; gap: 8px; flex-shrink: 0; }',
      '.cb-title-wrap { display: flex; align-items: baseline; gap: 8px; min-width: 0; }',
      '.cb-title { font-size: 15px; font-weight: 400; letter-spacing: 0.02em; margin: 0; }',
      '.cb-badge { font-size: 11px; font-weight: 300; opacity: 0.62; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px; }',
      '.cb-head-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }',
      '.cb-icon-btn { border: 1px solid rgba(128,128,128,0.22); background: transparent; color: inherit; border-radius: 999px; height: 30px; padding: 0 10px; font-size: 12px; font-weight: 300; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; -webkit-tap-highlight-color: transparent; }',
      '.cb-done-btn { border: 0; background: var(--cm-accent, #A62B22); color: var(--cm-on-accent, #FBF5E8); border-radius: 999px; height: 30px; padding: 0 14px; font-size: 12.5px; font-weight: 400; letter-spacing: 0.02em; cursor: pointer; -webkit-tap-highlight-color: transparent; }',
      'body.night .cb-done-btn { background: var(--cm-accent, #E8B858); color: var(--cm-on-accent, #16110D); }',
      '.cb-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin: 0 14px 10px; padding: 3px; border-radius: 11px; background: rgba(128,128,128,0.10); flex-shrink: 0; }',
      '.cb-tab { border: 0; background: transparent; color: inherit; opacity: 0.68; font-size: 12.5px; font-weight: 300; letter-spacing: 0.02em; padding: 7px 6px; border-radius: 8px; cursor: pointer; transition: background 0.15s, opacity 0.15s; -webkit-tap-highlight-color: transparent; }',
      '.cb-tab.active { background: rgba(255,255,255,0.88); opacity: 1; font-weight: 400; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }',
      'body.night .cb-tab.active { background: rgba(255,210,120,0.14); color: #F5DFB0; box-shadow: none; }',
      '.cb-body { overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 14px 16px; flex: 1; min-height: 0; }',
      /* Presets grid */
      '.cb-preset-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }',
      '.cb-preset-card { border: 1px solid rgba(128,128,128,0.18); background: rgba(255,255,255,0.45); color: inherit; border-radius: 13px; padding: 9px 10px; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 6px; transition: border-color 0.15s, transform 0.12s; -webkit-tap-highlight-color: transparent; }',
      'body.night .cb-preset-card { background: rgba(255,255,255,0.035); border-color: rgba(255,255,255,0.10); }',
      '.cb-preset-card:active { transform: scale(0.98); }',
      '.cb-preset-card.active { border-color: var(--cm-accent, #A62B22); box-shadow: 0 0 0 1px var(--cm-accent, #A62B22); }',
      'body.night .cb-preset-card.active { border-color: var(--cm-accent, #E8B858); box-shadow: 0 0 0 1px var(--cm-accent, #E8B858); }',
      '.cb-swatch-bar { display: flex; height: 14px; border-radius: 6px; overflow: hidden; border: 1px solid rgba(128,128,128,0.16); }',
      '.cb-swatch-bar span { flex: 1; }',
      '.cb-preset-meta { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; }',
      '.cb-preset-name { font-size: 13px; font-weight: 400; letter-spacing: 0.01em; }',
      '.cb-preset-sub { font-size: 10.5px; font-weight: 300; opacity: 0.58; }',
      /* Customize tab */
      '.cb-el-strip { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 8px; scrollbar-width: none; }',
      '.cb-el-strip::-webkit-scrollbar { display: none; }',
      '.cb-el-pill { flex-shrink: 0; border: 1px solid rgba(128,128,128,0.20); background: transparent; color: inherit; border-radius: 999px; padding: 6px 11px; font-size: 12px; font-weight: 300; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; -webkit-tap-highlight-color: transparent; }',
      '.cb-el-pill.active { border-color: var(--cm-accent, #A62B22); background: rgba(166,43,34,0.08); font-weight: 400; }',
      'body.night .cb-el-pill.active { border-color: var(--cm-accent, #E8B858); background: rgba(232,184,88,0.12); }',
      '.cb-dot { width: 11px; height: 11px; border-radius: 50%; border: 1px solid rgba(128,128,128,0.35); flex-shrink: 0; }',
      '.cb-picker-card { border: 1px solid rgba(128,128,128,0.14); border-radius: 13px; padding: 10px 12px; margin-bottom: 10px; background: rgba(255,255,255,0.40); }',
      'body.night .cb-picker-card { background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.08); }',
      '.cb-swatch-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 10px; }',
      '.cb-swatch-btn { width: 26px; height: 26px; border-radius: 50%; border: 1.5px solid rgba(128,128,128,0.28); cursor: pointer; padding: 0; transition: transform 0.12s; -webkit-tap-highlight-color: transparent; }',
      '.cb-swatch-btn.active { transform: scale(1.14); box-shadow: 0 0 0 2px var(--cm-accent, #A62B22); }',
      'body.night .cb-swatch-btn.active { box-shadow: 0 0 0 2px var(--cm-accent, #E8B858); }',
      '.cb-slider-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }',
      '.cb-slider-row:last-child { margin-bottom: 0; }',
      '.cb-slider-lbl { font-size: 11.5px; font-weight: 300; opacity: 0.72; width: 68px; flex-shrink: 0; }',
      '.cb-slider-val { font-size: 11px; font-weight: 400; opacity: 0.78; width: 54px; text-align: right; font-variant-numeric: tabular-nums; flex-shrink: 0; }',
      '.cb-range { -webkit-appearance: none; appearance: none; flex: 1; height: 8px; border-radius: 999px; outline: none; background: rgba(128,128,128,0.22); cursor: pointer; }',
      '.cb-range.hue { background: linear-gradient(90deg, #E84A4A 0%, #E8C04A 17%, #4AE86B 33%, #4AE8E8 50%, #4A6BE8 67%, #C04AE8 83%, #E84A4A 100%); }',
      '.cb-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #FFFFFF; border: 1.5px solid rgba(0,0,0,0.28); box-shadow: 0 1px 4px rgba(0,0,0,0.28); cursor: pointer; }',
      '.cb-range::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: #FFFFFF; border: 1.5px solid rgba(0,0,0,0.28); box-shadow: 0 1px 4px rgba(0,0,0,0.28); cursor: pointer; }',
      '.cb-tune-card { border: 1px solid rgba(128,128,128,0.14); border-radius: 13px; padding: 10px 12px; background: rgba(255,255,255,0.40); }',
      'body.night .cb-tune-card { background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.08); }',
      '.cb-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; flex: 1; padding: 2px; border-radius: 8px; background: rgba(128,128,128,0.12); }',
      '.cb-seg button { border: 0; background: transparent; color: inherit; font-size: 11.5px; font-weight: 300; padding: 5px 4px; border-radius: 6px; cursor: pointer; opacity: 0.72; }',
      '.cb-seg button.active { background: rgba(255,255,255,0.9); opacity: 1; font-weight: 400; color: #1E1A16; }',
      'body.night .cb-seg button.active { background: rgba(255,210,120,0.18); color: #F5DFB0; }',
      /* My styles tab */
      '.cb-save-bar { display: flex; gap: 8px; margin-bottom: 10px; }',
      '.cb-input { flex: 1; min-width: 0; height: 36px; border-radius: 10px; border: 1px solid rgba(128,128,128,0.24); background: rgba(255,255,255,0.7); color: inherit; padding: 0 11px; font-size: 13px; font-weight: 300; font-family: inherit; outline: none; }',
      'body.night .cb-input { background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.14); }',
      '.cb-save-btn { height: 36px; padding: 0 14px; border-radius: 10px; border: 0; background: var(--cm-accent, #A62B22); color: var(--cm-on-accent, #FBF5E8); font-size: 12.5px; font-weight: 400; cursor: pointer; flex-shrink: 0; }',
      'body.night .cb-save-btn { background: var(--cm-accent, #E8B858); color: var(--cm-on-accent, #16110D); }',
      '.cb-saved-list { display: flex; flex-direction: column; gap: 7px; margin-bottom: 10px; }',
      '.cb-saved-row { display: flex; align-items: center; gap: 9px; padding: 8px 10px; border-radius: 11px; border: 1px solid rgba(128,128,128,0.16); background: rgba(255,255,255,0.45); }',
      'body.night .cb-saved-row { background: rgba(255,255,255,0.035); border-color: rgba(255,255,255,0.10); }',
      '.cb-saved-row.active { border-color: var(--cm-accent, #A62B22); }',
      'body.night .cb-saved-row.active { border-color: var(--cm-accent, #E8B858); }',
      '.cb-saved-apply { flex: 1; min-width: 0; border: 0; background: transparent; color: inherit; display: flex; align-items: center; gap: 9px; text-align: left; cursor: pointer; padding: 0; }',
      '.cb-mini-dots { display: flex; gap: 3px; flex-shrink: 0; }',
      '.cb-mini-dots span { width: 10px; height: 10px; border-radius: 50%; border: 1px solid rgba(128,128,128,0.25); }',
      '.cb-saved-name { font-size: 13px; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.cb-saved-sub { font-size: 10.5px; opacity: 0.56; font-weight: 300; }',
      '.cb-row-act { border: 1px solid rgba(128,128,128,0.20); background: transparent; color: inherit; border-radius: 8px; height: 28px; padding: 0 8px; font-size: 11.5px; font-weight: 300; cursor: pointer; flex-shrink: 0; }',
      '.cb-empty { text-align: center; padding: 18px 8px; font-size: 12.5px; font-weight: 300; opacity: 0.6; }',
      '.cb-footer-row { display: flex; align-items: center; justify-content: space-between; padding-top: 6px; border-top: 1px solid rgba(128,128,128,0.12); }',
      '.cb-count { font-size: 11px; font-weight: 300; opacity: 0.58; }',
      '.cb-reset-btn { border: 1px solid rgba(128,128,128,0.26); background: transparent; color: inherit; border-radius: 999px; height: 30px; padding: 0 12px; font-size: 12px; font-weight: 300; cursor: pointer; }',
      '.cb-inline-rename { flex: 1; min-width: 0; height: 28px; border-radius: 7px; border: 1px solid var(--cm-accent, #A62B22); background: rgba(255,255,255,0.85); color: #1E1A16; padding: 0 8px; font-size: 12.5px; font-family: inherit; }',
      'body.night .cb-inline-rename { background: rgba(0,0,0,0.45); color: #F2E8D5; border-color: var(--cm-accent, #E8B858); }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function buildSheet() {
    if (uiEl) return uiEl;
    injectStyles();
    uiEl = document.createElement('section');
    uiEl.id = 'castleBuilderSheet';
    uiEl.setAttribute('aria-label', 'Map builder');
    uiEl.innerHTML = [
      '<div class="cb-grab" aria-hidden="true"></div>',
      '<div class="cb-head">',
      '  <div class="cb-title-wrap"><h2 class="cb-title">Map builder</h2><span class="cb-badge" id="cbActiveBadge"></span></div>',
      '  <div class="cb-head-actions">',
      '    <button type="button" class="cb-icon-btn" id="cbModeToggle" aria-label="Toggle day or night preview"></button>',
      '    <button type="button" class="cb-icon-btn" id="cbCollapseBtn" aria-label="Preview full map">Preview</button>',
      '    <button type="button" class="cb-done-btn" id="cbDoneBtn">Done</button>',
      '  </div>',
      '</div>',
      '<div class="cb-tabs" role="tablist">',
      '  <button type="button" class="cb-tab active" role="tab" data-cb-tab="presets">Presets</button>',
      '  <button type="button" class="cb-tab" role="tab" data-cb-tab="customize">Customize</button>',
      '  <button type="button" class="cb-tab" role="tab" data-cb-tab="saved">My styles</button>',
      '</div>',
      '<div class="cb-body" id="cbBody"></div>'
    ].join('');
    document.body.appendChild(uiEl);

    uiEl.querySelector('#cbDoneBtn').addEventListener('click', close);
    uiEl.querySelector('#cbCollapseBtn').addEventListener('click', function() {
      isCollapsed = !isCollapsed;
      uiEl.classList.toggle('collapsed', isCollapsed);
      uiEl.querySelector('#cbCollapseBtn').textContent = isCollapsed ? 'Edit' : 'Preview';
    });
    uiEl.querySelector('#cbModeToggle').addEventListener('click', function() {
      var isNight = document.body.classList.contains('night');
      if (typeof chooseThemeMode === 'function') chooseThemeMode(isNight ? 'day' : 'night');
      renderUI();
    });
    uiEl.querySelectorAll('[data-cb-tab]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        activeTab = btn.getAttribute('data-cb-tab');
        if (isCollapsed) {
          isCollapsed = false;
          uiEl.classList.remove('collapsed');
          uiEl.querySelector('#cbCollapseBtn').textContent = 'Preview';
        }
        renderUI();
      });
    });
    return uiEl;
  }

  function getCurrentElementHex(key) {
    var night = document.body.classList.contains('night');
    var p = getResolvedPalette(night) || PRESET_MAP.classic[night ? 'night' : 'day'];
    return normHex(p[key] || '#888888');
  }

  function updatePickerVisuals() {
    if (!uiEl || activeTab !== 'customize') return;
    var hex = getCurrentElementHex(selectedElKey);
    var hsl = hexToHsl(hex);
    var hexEl = uiEl.querySelector('#cbHexVal');
    if (hexEl) hexEl.textContent = hex;
    var lSlider = uiEl.querySelector('#cbLightRange');
    if (lSlider) {
      lSlider.style.background = 'linear-gradient(90deg, ' + hslToHex(hsl[0], Math.max(hsl[1], 18), 8) + ' 0%, ' +
        hslToHex(hsl[0], Math.max(hsl[1], 18), 50) + ' 50%, ' + hslToHex(hsl[0], Math.max(hsl[1], 18), 96) + ' 100%)';
    }
    var dot = uiEl.querySelector('.cb-el-pill[data-cb-el="' + selectedElKey + '"] .cb-dot');
    if (dot) dot.style.background = hex;
    var badge = uiEl.querySelector('#cbActiveBadge');
    if (badge) badge.textContent = activeState ? (activeState.name || (PRESET_MAP[activeState.preset] ? PRESET_MAP[activeState.preset].name : 'Custom')) : 'Classic';
  }

  var renamingId = null;

  function renderUI() {
    if (!uiEl) return;
    var night = document.body.classList.contains('night');
    var badge = uiEl.querySelector('#cbActiveBadge');
    var activePresetId = activeState ? activeState.preset : 'classic';
    if (badge) {
      var lbl = activeState ? (activeState.name || (PRESET_MAP[activePresetId] ? PRESET_MAP[activePresetId].name : 'Custom')) : 'Classic';
      badge.textContent = lbl;
    }
    var modeBtn = uiEl.querySelector('#cbModeToggle');
    if (modeBtn) modeBtn.textContent = night ? 'Night' : 'Day';

    uiEl.querySelectorAll('[data-cb-tab]').forEach(function(btn) {
      var on = btn.getAttribute('data-cb-tab') === activeTab;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    var body = uiEl.querySelector('#cbBody');
    if (activeTab === 'presets') {
      var html = '<div class="cb-preset-grid">';
      PRESETS.forEach(function(pr) {
        var pal = pr[night ? 'night' : 'day'];
        var isAct = (!activeState && pr.id === 'classic') || (activeState && activeState.preset === pr.id && (!activeState.overrides || Object.keys(activeState.overrides).length === 0));
        html += '<button type="button" class="cb-preset-card' + (isAct ? ' active' : '') + '" data-cb-preset="' + pr.id + '">' +
          '<div class="cb-swatch-bar">' +
            '<span style="background:' + pal.land + '"></span>' +
            '<span style="background:' + pal.water + '"></span>' +
            '<span style="background:' + pal.park + '"></span>' +
            '<span style="background:' + pal.major + '"></span>' +
            '<span style="background:' + pal.mot + '"></span>' +
          '</div>' +
          '<div class="cb-preset-meta"><span class="cb-preset-name">' + escHtml(pr.name) + '</span><span class="cb-preset-sub">' + escHtml(pr.sub) + '</span></div>' +
        '</button>';
      });
      html += '</div>';
      body.innerHTML = html;
      body.querySelectorAll('[data-cb-preset]').forEach(function(btn) {
        btn.addEventListener('click', function() { selectPreset(btn.getAttribute('data-cb-preset')); });
      });
      return;
    }

    if (activeTab === 'customize') {
      var curHex = getCurrentElementHex(selectedElKey);
      var hsl = hexToHsl(curHex);
      var curElObj = ELEMENTS[0];
      for (var i = 0; i < ELEMENTS.length; i++) { if (ELEMENTS[i].key === selectedElKey) { curElObj = ELEMENTS[i]; break; } }
      var roadScale = activeState && typeof activeState.roadScale === 'number' ? activeState.roadScale : 1;
      var bldgOp = activeState && typeof activeState.bldgOpacity === 'number' ? activeState.bldgOpacity : 0.72;
      var density = activeState && activeState.labelDensity ? activeState.labelDensity : 'normal';
      var hasOv = activeState && activeState.overrides && activeState.overrides[selectedElKey];

      var pills = ELEMENTS.map(function(el) {
        var c = getCurrentElementHex(el.key);
        return '<button type="button" class="cb-el-pill' + (el.key === selectedElKey ? ' active' : '') + '" data-cb-el="' + el.key + '">' +
          '<span class="cb-dot" style="background:' + c + '"></span>' + escHtml(el.label) + '</button>';
      }).join('');

      var swatches = curElObj.swatches.map(function(sw) {
        var act = normHex(sw) === curHex;
        return '<button type="button" class="cb-swatch-btn' + (act ? ' active' : '') + '" data-cb-swatch="' + sw + '" style="background:' + sw + '" aria-label="Color ' + sw + '"></button>';
      }).join('');

      var lGrad = 'linear-gradient(90deg, ' + hslToHex(hsl[0], Math.max(hsl[1], 18), 8) + ' 0%, ' +
        hslToHex(hsl[0], Math.max(hsl[1], 18), 50) + ' 50%, ' + hslToHex(hsl[0], Math.max(hsl[1], 18), 96) + ' 100%)';

      body.innerHTML = [
        '<div class="cb-el-strip">' + pills + '</div>',
        '<div class="cb-picker-card">',
        '  <div class="cb-swatch-row">' + swatches + '</div>',
        '  <div class="cb-slider-row"><span class="cb-slider-lbl">Hue</span><input type="range" class="cb-range hue" id="cbHueRange" min="0" max="359" value="' + hsl[0] + '"><span class="cb-slider-val" id="cbHexVal">' + curHex + '</span></div>',
        '  <div class="cb-slider-row"><span class="cb-slider-lbl">Lightness</span><input type="range" class="cb-range" id="cbLightRange" min="5" max="96" value="' + hsl[2] + '" style="background:' + lGrad + '">' +
             (hasOv ? '<button type="button" class="cb-row-act" id="cbClearOvBtn" style="width:54px;height:24px;font-size:10.5px;">Reset</button>' : '<span class="cb-slider-val">' + hsl[2] + '%</span>') + '</div>',
        '</div>',
        '<div class="cb-tune-card">',
        '  <div class="cb-slider-row"><span class="cb-slider-lbl">Road width</span><input type="range" class="cb-range" id="cbRoadScale" min="0.6" max="1.8" step="0.05" value="' + roadScale + '"><span class="cb-slider-val" id="cbRoadScaleVal">' + roadScale.toFixed(2) + 'x</span></div>',
        '  <div class="cb-slider-row"><span class="cb-slider-lbl">Buildings</span><input type="range" class="cb-range" id="cbBldgOp" min="0" max="1" step="0.05" value="' + bldgOp + '"><span class="cb-slider-val" id="cbBldgOpVal">' + Math.round(bldgOp * 100) + '%</span></div>',
        '  <div class="cb-slider-row"><span class="cb-slider-lbl">Labels</span><div class="cb-seg" role="radiogroup" aria-label="Label density">' +
             '<button type="button" data-cb-density="fewer" class="' + (density === 'fewer' ? 'active' : '') + '">Fewer</button>' +
             '<button type="button" data-cb-density="normal" class="' + (density === 'normal' ? 'active' : '') + '">Normal</button>' +
             '<button type="button" data-cb-density="more" class="' + (density === 'more' ? 'active' : '') + '">More</button>' +
           '</div></div>',
        '</div>'
      ].join('');

      body.querySelectorAll('[data-cb-el]').forEach(function(btn) {
        btn.addEventListener('click', function() { selectedElKey = btn.getAttribute('data-cb-el'); renderUI(); });
      });
      body.querySelectorAll('[data-cb-swatch]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          var sw = btn.getAttribute('data-cb-swatch');
          setElementColor(selectedElKey, sw);
          renderUI();
        });
      });
      var hueInp = body.querySelector('#cbHueRange');
      var lightInp = body.querySelector('#cbLightRange');
      var curSat = Math.max(hsl[1], 36);
      var onColorSlide = function() {
        var h = Number(hueInp.value), l = Number(lightInp.value);
        setElementColor(selectedElKey, hslToHex(h, curSat, l));
      };
      hueInp.addEventListener('input', onColorSlide);
      lightInp.addEventListener('input', onColorSlide);

      var clrBtn = body.querySelector('#cbClearOvBtn');
      if (clrBtn) clrBtn.addEventListener('click', function() { clearElementColor(selectedElKey); });

      var roadInp = body.querySelector('#cbRoadScale');
      var roadVal = body.querySelector('#cbRoadScaleVal');
      roadInp.addEventListener('input', function() {
        var v = Number(roadInp.value);
        roadVal.textContent = v.toFixed(2) + 'x';
        setRoadScale(v);
      });
      var bldgInp = body.querySelector('#cbBldgOp');
      var bldgVal = body.querySelector('#cbBldgOpVal');
      bldgInp.addEventListener('input', function() {
        var v = Number(bldgInp.value);
        bldgVal.textContent = Math.round(v * 100) + '%';
        setBldgOpacity(v);
      });
      body.querySelectorAll('[data-cb-density]').forEach(function(btn) {
        btn.addEventListener('click', function() { setLabelDensity(btn.getAttribute('data-cb-density')); });
      });
      return;
    }

    if (activeTab === 'saved') {
      var list = loadSavedStyles();
      var rowsHtml = '';
      if (!list.length) {
        rowsHtml = '<div class="cb-empty">No saved styles yet. Customize a look and save it here.</div>';
      } else {
        rowsHtml = '<div class="cb-saved-list">' + list.map(function(item) {
          var isAct = activeState && activeState.savedId === item.id;
          var dots = (item.swatches || ['#F4F0E8','#CDD1C6','#E5E3D8','#B8B1A5']).slice(0, 4).map(function(c) {
            return '<span style="background:' + escHtml(c) + '"></span>';
          }).join('');
          if (renamingId === item.id) {
            return '<div class="cb-saved-row' + (isAct ? ' active' : '') + '" data-cb-saved-id="' + escHtml(item.id) + '">' +
              '<input type="text" class="cb-inline-rename" id="cbRenameInput" value="' + escHtml(item.name) + '" maxlength="32">' +
              '<button type="button" class="cb-row-act" data-cb-rename-ok="' + escHtml(item.id) + '">Save</button>' +
              '<button type="button" class="cb-row-act" data-cb-rename-cancel="1">Cancel</button>' +
            '</div>';
          }
          var pName = PRESET_MAP[item.preset] ? PRESET_MAP[item.preset].name : 'Custom';
          return '<div class="cb-saved-row' + (isAct ? ' active' : '') + '" data-cb-saved-id="' + escHtml(item.id) + '">' +
            '<button type="button" class="cb-saved-apply" data-cb-apply="' + escHtml(item.id) + '">' +
              '<div class="cb-mini-dots">' + dots + '</div>' +
              '<div style="min-width:0"><div class="cb-saved-name">' + escHtml(item.name) + '</div><div class="cb-saved-sub">' + escHtml(pName) + '</div></div>' +
            '</button>' +
            '<button type="button" class="cb-row-act" data-cb-rename="' + escHtml(item.id) + '">Rename</button>' +
            '<button type="button" class="cb-row-act" data-cb-delete="' + escHtml(item.id) + '" aria-label="Delete ' + escHtml(item.name) + '">Delete</button>' +
          '</div>';
        }).join('') + '</div>';
      }

      body.innerHTML = [
        '<div class="cb-save-bar">',
        '  <input type="text" class="cb-input" id="cbStyleNameInput" placeholder="Name this style..." maxlength="32">',
        '  <button type="button" class="cb-save-btn" id="cbSaveStyleBtn"' + (list.length >= MAX_SAVED_STYLES ? ' disabled' : '') + '>Save</button>',
        '</div>',
        rowsHtml,
        '<div class="cb-footer-row">',
        '  <span class="cb-count">' + list.length + ' / ' + MAX_SAVED_STYLES + ' saved</span>',
        '  <button type="button" class="cb-reset-btn" id="cbResetClassicBtn">Reset to Classic</button>',
        '</div>'
      ].join('');

      var nameInp = body.querySelector('#cbStyleNameInput');
      var doSave = function() {
        var res = saveCurrentStyle(nameInp.value);
        if (res.ok) nameInp.value = '';
      };
      body.querySelector('#cbSaveStyleBtn').addEventListener('click', doSave);
      nameInp.addEventListener('keydown', function(e) { if (e.key === 'Enter') doSave(); });
      body.querySelector('#cbResetClassicBtn').addEventListener('click', function() { resetToClassic(); });

      body.querySelectorAll('[data-cb-apply]').forEach(function(btn) {
        btn.addEventListener('click', function() { applySavedStyle(btn.getAttribute('data-cb-apply')); });
      });
      body.querySelectorAll('[data-cb-rename]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          renamingId = btn.getAttribute('data-cb-rename');
          renderUI();
          var rInp = uiEl.querySelector('#cbRenameInput');
          if (rInp) { rInp.focus(); rInp.select(); }
        });
      });
      body.querySelectorAll('[data-cb-rename-ok]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          var rInp = uiEl.querySelector('#cbRenameInput');
          var id = btn.getAttribute('data-cb-rename-ok');
          renamingId = null;
          if (rInp) renameSavedStyle(id, rInp.value);
          else renderUI();
        });
      });
      body.querySelectorAll('[data-cb-rename-cancel]').forEach(function(btn) {
        btn.addEventListener('click', function() { renamingId = null; renderUI(); });
      });
      body.querySelectorAll('[data-cb-delete]').forEach(function(btn) {
        btn.addEventListener('click', function() { deleteSavedStyle(btn.getAttribute('data-cb-delete')); });
      });
    }
  }

  function open(tab) {
    if (typeof closeRoutePanel === 'function') {
      try { closeRoutePanel(); } catch (e) {}
    }
    buildSheet();
    if (tab && (tab === 'presets' || tab === 'customize' || tab === 'saved')) activeTab = tab;
    isOpen = true;
    isCollapsed = false;
    uiEl.classList.remove('collapsed');
    uiEl.querySelector('#cbCollapseBtn').textContent = 'Preview';
    renderUI();
    requestAnimationFrame(function() { if (uiEl) uiEl.classList.add('open'); });
  }

  function close() {
    isOpen = false;
    renamingId = null;
    if (uiEl) uiEl.classList.remove('open');
  }

  // Initialize from localStorage on script load
  activeState = loadActiveFromStorage();
  syncMenuSubtitle();
  if (activeState && typeof mapReady !== 'undefined' && mapReady) {
    applyNow(true);
  }

  window.CastleBuilder = {
    _loaded: true,
    PRESETS: PRESETS,
    ELEMENTS: ELEMENTS,
    open: open,
    close: close,
    isOpen: function() { return isOpen; },
    isActive: function() { return !!activeState; },
    getActiveState: function() { return activeState ? JSON.parse(JSON.stringify(activeState)) : null; },
    getActivePalette: getResolvedPalette,
    applyMap: applyMap,
    selectPreset: selectPreset,
    setElementColor: setElementColor,
    clearElementColor: clearElementColor,
    setRoadScale: setRoadScale,
    setBldgOpacity: setBldgOpacity,
    setLabelDensity: setLabelDensity,
    resetToClassic: resetToClassic,
    clearActive: clearActive,
    saveCurrentStyle: saveCurrentStyle,
    applySavedStyle: applySavedStyle,
    renameSavedStyle: renameSavedStyle,
    deleteSavedStyle: deleteSavedStyle,
    getSavedStyles: loadSavedStyles,
    setTab: function(t) { activeTab = t; if (isOpen) renderUI(); },
    renderUI: renderUI
  };
})();
