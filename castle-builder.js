/* Castle Maps — Full-Screen Map Builder (lazy-loaded, zero-tile-reload paint engine) */
(function() {
  'use strict';
  if (window.CastleBuilder && window.CastleBuilder._loaded) return;

  var CUSTOM_STYLES_KEY = 'castle_maps_custom_styles_v1';
  var ACTIVE_STYLE_KEY = 'castle_maps_active_style_v1';
  var MAX_SAVED_STYLES = 8;
  var MAX_UNDO = 30;

  var PRESETS = [
    {
      id: 'classic', name: 'Classic', sub: 'Warm parchment',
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
      id: 'paper', name: 'Paper', sub: 'Cream & ink', roadScale: 0.92, bldgOpacity: 0.65,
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
      id: 'futuristic', name: 'Futuristic', sub: 'Neon cyber', roadScale: 0.88, bldgOpacity: 0.78,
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
      id: 'western', name: 'Western', sub: 'Sand & rust', roadScale: 1.05, bldgOpacity: 0.75,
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
      id: 'blueprint', name: 'Blueprint', sub: 'Drafting blue', roadScale: 0.9, bldgOpacity: 0.72,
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
      id: 'noir', name: 'Noir', sub: 'Monochrome', roadScale: 0.95, bldgOpacity: 0.72,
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
      id: 'forest', name: 'Forest', sub: 'Botanical moss', roadScale: 0.96, bldgOpacity: 0.68,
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
      id: 'ocean', name: 'Ocean', sub: 'Coastal chart', roadScale: 0.95, bldgOpacity: 0.7,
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

  var SWATCHES = {
    major: ['#A69E92', '#3A3128', '#00E5FF', '#B24B2A', '#B8DCFF', '#545454', '#5B6E4E', '#356487'],
    minor: ['#CCC6BA', '#9B8F7E', '#256B8A', '#B8936A', '#5E92CC', '#A8A8A8', '#B0BEA4', '#A4C0D2'],
    bldg:  ['#E6E0D5', '#D6BC93', '#1E2D4A', '#24589E', '#D9D9D9', '#D2DCC9', '#D2E0E7', '#261F19'],
    park:  ['#E5E3D8', '#C8DCBE', '#DDD1AE', '#DAEBE4', '#10242A', '#1A447D', '#E7E7E7', '#171914'],
    land:  ['#F4F0E8', '#F6EFE0', '#EFE0C4', '#EEF4F6', '#EBF0E5', '#F3F3F3', '#163B6E', '#121828'],
    water: ['#CDD1C6', '#8CC0D8', '#A8C7C4', '#B7B39C', '#0E284D', '#091828', '#D4D4D4', '#0F1418'],
    label: ['#4A433B', '#141414', '#472B18', '#1F3B4D', '#F3E8D0', '#DDF6FF', '#F0F7FF', '#FFC24A']
  };

  // --- Color helpers ---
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
  var _lumCache = Object.create(null), _lumCount = 0;
  function luminance(hex) {
    var key = String(hex);
    if (_lumCache[key] !== undefined) return _lumCache[key];
    if (_lumCount > 6000) { _lumCache = Object.create(null); _lumCount = 0; }
    _lumCount++;
    return (_lumCache[key] = _luminance(hex));
  }
  function _luminance(hex) {
    var rgb = hexToRgb(hex).map(function(v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  // --- mbcolors: perceptual color (OKLCH) + guaranteed-contrast detail colors ---
  function _lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function _gam(c) { return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055); }
  var _okCache = Object.create(null), _okCount = 0;
  function hexToOklch(hex) {
    var key = String(hex);
    if (_okCache[key]) return _okCache[key];
    if (_okCount > 4000) { _okCache = Object.create(null); _okCount = 0; }
    _okCount++;
    return (_okCache[key] = _hexToOklch(hex));
  }
  function _hexToOklch(hex) {
    var rgb = hexToRgb(hex), r = _lin(rgb[0]), g = _lin(rgb[1]), b = _lin(rgb[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    var A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    var B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return [L, Math.sqrt(A * A + B * B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
  }
  function _oklchRaw(L, C, h) {
    var a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
    var l_ = L + 0.3963377774 * a + 0.2158037573 * b, m_ = L - 0.1055613458 * a - 0.0638541728 * b, s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function oklchToHex(L, C, h) {
    L = Math.max(0, Math.min(1, L));
    var c = Math.max(0, C), rgb = _oklchRaw(L, c, h), i = 0;
    while (i < 28 && (rgb[0] < -0.0005 || rgb[1] < -0.0005 || rgb[2] < -0.0005 || rgb[0] > 1.0005 || rgb[1] > 1.0005 || rgb[2] > 1.0005)) { c *= 0.92; rgb = _oklchRaw(L, c, h); i++; }
    return rgbToHex(_gam(Math.max(0, Math.min(1, rgb[0]))), _gam(Math.max(0, Math.min(1, rgb[1]))), _gam(Math.max(0, Math.min(1, rgb[2]))));
  }
  function contrastRatio(a, b) {
    var x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  // Shift a color's perceptual lightness by dL, keeping hue.
  function shiftL(hex, dL, chromaScale) {
    var o = hexToOklch(hex);
    return oklchToHex(o[0] + dL, o[1] * (chromaScale == null ? 1 : chromaScale), o[2]);
  }
  // Find a hue-preserving color at a given relative luminance.
  function colorAtLuminance(o, y, dir) {
    y = Math.max(0, Math.min(1, y));
    var L = Math.cbrt(y), hex = oklchToHex(L, o[1], o[2]);
    for (var i = 0; i < 6; i++) {
      var got = luminance(hex);
      if (dir > 0 ? got >= y : got <= y) return hex;
      if ((dir > 0 && L >= 1) || (dir < 0 && L <= 0)) break;
      var delta = Math.cbrt(y) - Math.cbrt(Math.max(0, got));
      L = Math.max(0, Math.min(1, L + (dir > 0 ? Math.max(delta, 0.0025) : Math.min(delta, -0.0025))));
      hex = oklchToHex(L, o[1], o[2]);
    }
    return hex;
  }

  // Detail color derived from base, visible against the base and every surrounding color.
  // Try the preferred direction first and flip at the extremes.
  var _detailCache = Object.create(null), _detailCount = 0;
  function detailColor(base, against, minCr, preferLighter, opacity) {
    var op = opacity == null ? 1 : opacity;
    against = against || [];
    var cacheKey = base + '|' + against.join(',') + '|' + minCr + '|' + (preferLighter ? 1 : 0) + '|' + op;
    if (_detailCache[cacheKey]) return _detailCache[cacheKey];
    var refs = [base].concat(against);
    function score(cand) {
      var shown = op < 1 ? mixHex(base, cand, op) : cand;
      var y = luminance(shown) + 0.05, sc = 99;
      for (var k = 0; k < refs.length; k++) {
        var z = luminance(refs[k]) + 0.05;
        sc = Math.min(sc, y > z ? y / z : z / y);
      }
      return sc;
    }
    var o = hexToOklch(base), baseL = o[0];
    var found = { 1: null, '-1': null };
    var best = base, bestScore = score(base);
    function consider(cand) {
      var sc = score(cand);
      if (sc > bestScore + 1e-6) { bestScore = sc; best = cand; }
      return sc >= minCr;
    }
    if (op === 1) {
      // Every usable interval begins just beyond one of the background colors.
      var levels = [0, 1];
      refs.forEach(function(ref) {
        var y = luminance(ref) + 0.05;
        var hi = y * (minCr + 0.012) - 0.05;
        var lo = y / (minCr + 0.012) - 0.05;
        if (hi <= 1) levels.push(hi);
        if (lo >= 0) levels.push(lo);
      });
      var baseY = luminance(base);
      [1, -1].forEach(function(dir) {
        var side = levels.filter(function(y) { return dir > 0 ? y > baseY : y < baseY; });
        side.sort(function(x, y) { return dir * (x - y); });
        for (var j = 0; j < side.length; j++) {
          // Reject impossible levels before generating a color.
          var yy = side[j] + 0.05, possible = true;
          for (var k = 0; k < refs.length; k++) {
            var z = luminance(refs[k]) + 0.05;
            if ((yy > z ? yy / z : z / yy) < minCr - 0.002) { possible = false; break; }
          }
          var cand = null;
          if (!possible && levels.indexOf(side[j]) > 1) continue;
          cand = colorAtLuminance(o, side[j], dir);
          if (consider(cand)) { found[dir] = cand; break; }
          // Rounding to 8-bit RGB can land just under the threshold.
          for (var nudge = 1; nudge <= 3; nudge++) {
            cand = shiftL(cand, dir * 0.006);
            if (consider(cand)) { found[dir] = cand; break; }
          }
          if (found[dir]) break;
        }
      });
    } else {
      var dirs = preferLighter ? [1, -1] : [-1, 1];
      for (var d = 0; d < 2; d++) {
        for (var step = 1; step <= 84; step++) {
          var target = Math.max(0, Math.min(1, baseL + dirs[d] * step * 0.012));
          var c = oklchToHex(target, o[1], o[2]);
          if (consider(c)) { found[dirs[d]] = c; break; }
          if (target >= 1 || target <= 0) break;
        }
        if (found[dirs[d]]) break;
      }
    }
    var first = found[preferLighter ? 1 : -1], second = found[preferLighter ? -1 : 1];
    var result = first || second || best;
    if (first && second && minCr < 3) {
      var d1 = Math.abs(hexToOklch(first)[0] - baseL), d2 = Math.abs(hexToOklch(second)[0] - baseL);
      // Avoid a harsh outline when a much subtler one is available in the other direction.
      if (d1 > d2 * 1.8 + 0.10) result = second;
    }
    if (!first && !second) {
      // Legacy colors can differ greatly; choose the best intermediate separation.
      var ys = refs.map(luminance).sort(function(x, y) { return x - y; });
      for (var q = 0; q < ys.length - 1; q++) {
        var mid = Math.sqrt((ys[q] + 0.05) * (ys[q + 1] + 0.05)) - 0.05;
        consider(colorAtLuminance(o, mid, mid >= luminance(base) ? 1 : -1));
      }
      consider('#000000'); consider('#FFFFFF');
      result = best;
    }
    if (_detailCount > 3000) { _detailCache = Object.create(null); _detailCount = 0; }
    _detailCount++;
    _detailCache[cacheKey] = result;
    return result;
  }
  // Keep an existing detail color when it already has enough contrast; otherwise strengthen it.
  function ensureDetail(existing, base, against, minCr, preferLighter, opacity) {
    var op = opacity == null ? 1 : opacity;
    var shown = op < 1 ? mixHex(base, existing, op) : existing;
    var sc = contrastRatio(shown, base);
    for (var k = 0; k < (against || []).length; k++) sc = Math.min(sc, contrastRatio(shown, against[k]));
    if (sc >= minCr) return existing;
    return detailColor(base, against, minCr, preferLighter, op);
  }

  // Usable lightness ranges (OKLCH L) per element and map character.
  // dark = night mode, or a dark day preset (Blueprint / Futuristic).
  var LIGHT_RANGES = {
    dark:  { fill: [0.18, 0.47], road: [0.28, 0.82], label: [0.66, 0.97] },
    light: { fill: [0.62, 0.95], road: [0.28, 0.80], label: [0.16, 0.52] }
  };
  function rangeGroup(key) {
    if (key === 'label') return 'label';
    if (key === 'major' || key === 'minor') return 'road';
    return 'fill';
  }
  function darkCharacter(night) {
    if (night) return true;
    var preset = PRESET_MAP[activeState ? activeState.preset : 'classic'] || PRESET_MAP.classic;
    return hexToOklch(preset.day.land)[0] < 0.52;
  }
  function lightnessRange(key, night) {
    var rg = LIGHT_RANGES[darkCharacter(night) ? 'dark' : 'light'][rangeGroup(key)].slice();
    var preset = PRESET_MAP[activeState ? activeState.preset : 'classic'] || PRESET_MAP.classic;
    var initial = preset[night ? 'night' : 'day'][key];
    if (initial) {
      // Keep every preset's own color reachable, so the first touch never jumps.
      var L = hexToOklch(initial)[0];
      if (L < rg[0]) rg[0] = Math.floor(L * 1000) / 1000;
      if (L > rg[1]) rg[1] = Math.ceil(L * 1000) / 1000;
    }
    return rg;
  }
  function sliderFromColor(hex, key, night) {
    var rg = lightnessRange(key, night), L = hexToOklch(hex)[0];
    var t = (L - rg[0]) / (rg[1] - rg[0]);
    return Math.round(Math.max(0, Math.min(1, t)) * 100);
  }
  // Chroma follows lightness the way the old HSL slider did (saturation held),
  // so a tinted near-black park turns into a soft green, not gray, as it lightens.
  // True grays (chroma ~0) stay gray.
  function chromaAtLightness(C0, L0, L) {
    if (C0 < 0.003) return C0;
    var f = function(L) { return Math.max(0.06, 1 - Math.abs(2 * L - 1)); };
    var c = C0 * f(L) / f(L0);
    return Math.max(C0 * 0.6, Math.min(c, Math.max(C0, 0.11)));
  }
  function colorFromSlider(pct, key, night, baseHex) {
    var rg = lightnessRange(key, night);
    var L = rg[0] + (rg[1] - rg[0]) * Math.max(0, Math.min(100, pct)) / 100;
    var o = hexToOklch(baseHex);
    return oklchToHex(L, chromaAtLightness(o[1], o[0], L), o[2]);
  }
  // Swatches: keep hue, move lightness into the usable range so every swatch looks right in this mode.
  function swatchForMode(sw, key, night) {
    var rg = lightnessRange(key, night), o = hexToOklch(sw);
    if (o[0] >= rg[0] - 0.005 && o[0] <= rg[1] + 0.005) return normHex(sw);
    var L = rg[0] + Math.max(0, Math.min(1, o[0])) * (rg[1] - rg[0]);
    return oklchToHex(L, chromaAtLightness(o[1], o[0], L), o[2]);
  }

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
      return hslToHex(hsl[0], Math.min(100, Math.round(hsl[1] * 1.1)), Math.max(24, Math.min(72, 100 - hsl[2])));
    } else {
      if (key === 'land' || key === 'water' || key === 'park' || key === 'bldg') {
        return hslToHex(hsl[0], Math.min(hsl[1], 40), Math.max(76, Math.min(95, 100 - Math.round(hsl[2] * 0.8))));
      }
      return hslToHex(hsl[0], Math.min(100, hsl[1]), Math.max(22, Math.min(74, 100 - hsl[2])));
    }
  }

  // --- State & Undo ---
  var activeState = null; // null = Classic default
  var undoStack = [];
  var uiEl = null;
  var isOpen = false;
  var sheetCollapsed = false;
  function setSheetCollapsed(value) {
    sheetCollapsed=!!value;
    if(!uiEl) return;
    uiEl.querySelector('#cbControls').classList.toggle('collapsed',sheetCollapsed);
    var ex=uiEl.querySelector('#cbExpanded'), mi=uiEl.querySelector('#cbMini');
    ex.inert=sheetCollapsed; mi.inert=!sheetCollapsed;
    ex.setAttribute('aria-hidden',sheetCollapsed?'true':'false');
    mi.setAttribute('aria-hidden',sheetCollapsed?'false':'true');
  }
  var previewNight = false;
  var comparingOriginal = false;
  var activeTab = 'roads'; // roads | buildings | nature | water | labels | saved
  var subKey = { roads: 'major', nature: 'park' };
  var renamingId = null;
  var pendingRaf = 0;

  var cachedStyleObj = null;
  var layerCache = null;
  var origWidths = Object.create(null);
  var lastPaint = Object.create(null);

  function cloneState(s) { return s ? JSON.parse(JSON.stringify(s)) : null; }

  function pushUndo() {
    undoStack.push(cloneState(activeState));
    if (undoStack.length > MAX_UNDO) undoStack.shift();
  }

  function undo() {
    flushColorSlider();
    if (!undoStack.length) return false;
    activeState = undoStack.pop();
    saveActiveToStorage();
    if (!activeState) {
      resetToClassic(false, true);
    } else {
      applyNow(true);
    }
    if (isOpen) { updatePreviewSvg(); renderUI(); }
    return true;
  }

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
    if (window.CastleLabelDensity) {
      window.CastleLabelDensity.set(!!(activeState && activeState.labelDensity === 'fewer'));
    }
    try {
      if (!activeState) localStorage.removeItem(ACTIVE_STYLE_KEY);
      else localStorage.setItem(ACTIVE_STYLE_KEY, JSON.stringify(activeState));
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
    try { localStorage.setItem(CUSTOM_STYLES_KEY, JSON.stringify((list || []).slice(0, MAX_SAVED_STYLES))); } catch (e) {}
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
        overrideMode: (isOpen ? previewNight : document.body.classList.contains('night')) ? 'night' : 'day',
        roadScale: 1,
        bldgOpacity: 0.72,
        labelDensity: 'normal'
      };
    }
    return activeState;
  }


  // --- mbcolors: derive detail colors with guaranteed contrast ---
  var TREE_OPACITY = 0.85;
  var MIN_TREE = 2.0, MIN_WALK = 1.48, MIN_EDGE = 1.40, MIN_BLDG_LINE = 1.40, MIN_CASE = 1.45, MIN_LABEL = 4.5;

  function readableLabel(text, halo) {
    text = text || '#888888';
    if (contrastRatio(text, halo) >= MIN_LABEL) return text;
    var towardLight = luminance(halo) < 0.18;
    // Keep as much of the original label tint as possible.
    var end = towardLight ? '#FFFFFF' : '#000000';
    var other = towardLight ? '#000000' : '#FFFFFF';
    if (contrastRatio(end, halo) < MIN_LABEL) end = other;
    var lo = 0, hi = 1;
    for (var i = 0; i < 10; i++) {
      var mid = (lo + hi) / 2;
      if (contrastRatio(mixHex(text, end, mid), halo) >= MIN_LABEL) hi = mid;
      else lo = mid;
    }
    return mixHex(text, end, hi);
  }

  function deriveDetails(p, night, edited) {
    edited = edited || {};
    var dark = hexToOklch(p.land)[0] < 0.6;
    var parkL = hexToOklch(p.park)[0];
    var treePref = parkL < 0.62;
    p.tree = detailColor(p.park, [], MIN_TREE, treePref, TREE_OPACITY);
    p.park2 = detailColor(p.park, [], MIN_WALK, treePref, 1);

    // The live map previously blended parks into the land. Preserve that fill
    // appearance for untouched presets, while showing a chosen park color exactly.
    p.parkMap = edited.park ? p.park : mixHex(p.land, p.park, night ? 0.68 : 0.85);
    p.treeMap = p.parkMap === p.park ? p.tree : detailColor(p.parkMap, [], MIN_TREE, hexToOklch(p.parkMap)[0] < 0.62, TREE_OPACITY);
    var parkAgainst = [p.land];
    if (p.parkMap !== p.park) parkAgainst.push(p.parkMap);
    p.parkEdge = detailColor(p.park, parkAgainst, MIN_EDGE, dark, 1);
    p.waterEdge = detailColor(p.water, [p.land], MIN_EDGE, dark, 1);
    p.waterway = contrastRatio(p.water, p.land) >= 1.3 ? p.water : p.waterEdge;

    // Buildings: retain subtle preset shading, but derive custom outlines from the chosen color.
    if (!edited.bldg && contrastRatio(p.bldg3d || p.bldg, p.bldg) < 1.04) {
      p.bldg3d = shiftL(p.bldg, dark ? 0.025 : -0.025);
    }
    p.bldgRoof = edited.bldg ? p.bldg : (p.bldg3d || p.bldg);
    var bldgAgainst = [p.land];
    if (p.bldgRoof !== p.bldg) bldgAgainst.push(p.bldgRoof);
    if (edited.bldg) p.bldgLine = detailColor(p.bldg, bldgAgainst, MIN_BLDG_LINE, dark, 1);
    else p.bldgLine = ensureDetail(p.bldgLine || p.bldg, p.bldg, bldgAgainst, MIN_BLDG_LINE, dark, 1);

    // Roads: only the casing changes; the user's road color is preserved.
    function casing(existing, roadColor, fresh) {
      var against = [p.land];
      if (!fresh && existing && contrastRatio(existing, roadColor) >= MIN_CASE && contrastRatio(existing, p.land) >= 1.3) return existing;
      return detailColor(roadColor, against, 1.4, dark, 1);
    }
    p.roadCase = casing(p.roadCase, p.major, edited.major);
    p.motCase = casing(p.motCase, p.mot, edited.major);
    p.minorCase = detailColor(p.minor, [p.land], 1.38, dark, 1);

    // Labels keep their chosen text color; adjust the halo around it.
    var halo = p.halo || p.land;
    if (contrastRatio(p.label, halo) < MIN_LABEL) {
      var lightHalo = contrastRatio(p.label, '#FFFFFF') >= contrastRatio(p.label, '#000000');
      // Prefer the mode's usual halo when it is readable.
      if (dark && contrastRatio(p.label, '#000000') >= MIN_LABEL + 0.3) lightHalo = false;
      else if (!dark && contrastRatio(p.label, '#FFFFFF') >= MIN_LABEL + 0.3) lightHalo = true;
      halo = detailColor(p.label, [], MIN_LABEL + 0.05, lightHalo, 1);
    }
    p.halo = halo;
    p.waterLabel = readableLabel(p.waterLabel || p.label, halo);
    p.labelMajor = readableLabel(mixHex(p.label, p.accent, night ? 0.32 : 0.42), halo);
    p.labelTertiary = readableLabel(mixHex(p.label, p.accent, night ? 0.18 : 0.22), halo);
    return p;
  }

  var paletteCache = Object.create(null), paletteCacheCount = 0;
  function resolvePaletteForState(st, night) {
    var key = JSON.stringify([!!night, st ? [st.preset, st.overrideMode || '', st.overrides || {}] : null]);
    if (paletteCache[key]) return Object.assign({}, paletteCache[key]);
    var result = resolvePaletteUncached(st, night);
    if (paletteCacheCount > 24) { paletteCache = Object.create(null); paletteCacheCount = 0; }
    paletteCacheCount++;
    paletteCache[key] = Object.assign({}, result);
    return result;
  }
  function resolvePaletteUncached(st, night) {
    if (!st) return deriveDetails(Object.assign({}, PRESET_MAP.classic[night ? 'night' : 'day']), night, {});
    var preset = PRESET_MAP[st.preset] || PRESET_MAP.classic;
    var p = Object.assign({}, preset[night ? 'night' : 'day']);
    var ov = st.overrides || {};
    var ovNight = st.overrideMode === 'night';
    var getOv = function(k) {
      if (!ov[k]) return null;
      var val = normHex(ov[k]);
      if (st.overrideMode && ovNight !== night) return adaptColorForMode(val, k, night);
      return val;
    };
    var landOv = getOv('land');
    if (landOv) {
      p.land = landOv; p.halo = landOv;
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
      p.bldg3d = luminance(bldgOv) < 0.3 ? mixHex(bldgOv, '#FFFFFF', 0.08) : mixHex(bldgOv, '#000000', 0.06);
      p.bldgLine = luminance(bldgOv) < 0.3 ? mixHex(bldgOv, '#FFFFFF', 0.18) : mixHex(bldgOv, '#000000', 0.14);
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
    return deriveDetails(p, night, { park: !!parkOv, water: !!waterOv, bldg: !!bldgOv, major: !!majorOv, minor: !!minorOv, land: !!landOv, label: !!labelOv });
  }

  function getResolvedPalette(forNight) {
    if (!activeState) return null;
    var night = typeof forNight === 'boolean' ? forNight : document.body.classList.contains('night');
    return resolvePaletteForState(activeState, night);
  }

  // --- MapLibre batched paint-only engine (zero tile reload, zero pan overhead) ---
  function scaleWidthExpr(orig, scale) {
    if (orig == null || Math.abs(scale - 1) < 0.01) return orig;
    var clamp = function(n) { return Math.max(0.25, Math.round(n * scale * 100) / 100); };
    if (typeof orig === 'number') return clamp(orig);
    if (Array.isArray(orig)) {
      var op = orig[0];
      if (op === 'interpolate' && orig.length >= 5) {
        var out = orig.slice(0, 3);
        for (var i = 3; i < orig.length; i += 2) {
          out.push(orig[i]);
          if (i + 1 < orig.length) out.push(typeof orig[i + 1] === 'number' ? clamp(orig[i + 1]) : scaleWidthExpr(orig[i + 1], scale));
        }
        return out;
      }
      if (op === 'step' && orig.length >= 4) {
        var outS = [orig[0], orig[1], typeof orig[2] === 'number' ? clamp(orig[2]) : scaleWidthExpr(orig[2], scale)];
        for (var j = 3; j < orig.length; j += 2) {
          outS.push(orig[j]);
          if (j + 1 < orig.length) outS.push(typeof orig[j + 1] === 'number' ? clamp(orig[j + 1]) : scaleWidthExpr(orig[j + 1], scale));
        }
        return outS;
      }
      return orig;
    }
    if (typeof orig === 'object' && Array.isArray(orig.stops)) {
      return Object.assign({}, orig, {
        stops: orig.stops.map(function(pair) { return [pair[0], typeof pair[1] === 'number' ? clamp(pair[1]) : pair[1]]; })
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
    if (cachedStyleObj === style && layerCache && layerCache.count === style.layers.length) return layerCache;
    var b = {
      count: style.layers.length,
      bg: [], water: [], waterway: [], park: [], bldg: [], bldg3d: [],
      mot: [], motCase: [], major: [], minor: [], roadCase: [],
      labels: [], waterLabels: [], streetLabels: [], minorLabels: []
    };
    style.layers.forEach(function(layer) {
      var id = (layer.id || '').toLowerCase(), src = (layer['source-layer'] || '').toLowerCase();
      if (id === 'cm-green' || id === 'cm-pitch' || id === 'cm-classic-arterial') return;
      if (id.indexOf('cb-detail-') === 0) return;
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
        if (id.indexOf('casing') !== -1) b.motCase.push(layer.id); else b.mot.push(layer.id);
        return;
      }
      if (layer.type === 'line' && (src === 'transportation' || id.indexOf('road') !== -1 || id.indexOf('highway') !== -1 || id.indexOf('street') !== -1)) {
        if (!(layer.id in origWidths)) origWidths[layer.id] = layer.paint && layer.paint['line-width'] !== undefined ? layer.paint['line-width'] : null;
        var isMinor = id.indexOf('minor') !== -1 || id.indexOf('service') !== -1 || id.indexOf('path') !== -1;
        if (id.indexOf('casing') !== -1) b.roadCase.push(layer.id);
        else if (isMinor) b.minor.push(layer.id); else b.major.push(layer.id);
        return;
      }
      if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
        var isWaterLbl = src === 'water_name' || src === 'water' || src === 'waterway' || id.indexOf('water') !== -1;
        if (isStreetNameLayerLocal(layer)) b.streetLabels.push(layer.id);
        else if (isWaterLbl) b.waterLabels.push(layer.id);
        else b.labels.push(layer.id);
        if (src === 'poi' || id.indexOf('poi') !== -1 || id.indexOf('housenumber') !== -1 || id.indexOf('minor') !== -1 || id.indexOf('path') !== -1) {
          b.minorLabels.push(layer.id);
        }
      }
    });
    cachedStyleObj = style; layerCache = b;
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
    try { m.setPaintProperty(lid, prop, val); lastPaint[k] = val; } catch (e) {}
  }
  function resetPaintCache() { lastPaint = Object.create(null); }

  function syncLabelDensity(m) {
    if ((!m || (typeof map !== 'undefined' && m === map)) && window.CastleLabelDensity) {
      window.CastleLabelDensity.set(!!(activeState && activeState.labelDensity === 'fewer'));
    }
  }

  function applyMap(m, force) {
    m = m || (typeof map !== 'undefined' ? map : null);
    syncLabelDensity(m);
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

    if (m.getLayer('cm-classic-arterial')) setPaintFast(m, 'cm-classic-arterial', 'line-opacity', 0);
    if (m.getLayer('cm-green')) setPaintFast(m, 'cm-green', 'fill-opacity', 0);
    if (m.getLayer('cm-pitch')) setPaintFast(m, 'cm-pitch', 'fill-opacity', 0);

    var i, lid;
    for (i = 0; i < b.bg.length; i++) setPaintFast(m, b.bg[i], 'background-color', p.land);
    for (i = 0; i < b.water.length; i++) { setPaintFast(m, b.water[i], 'fill-color', p.water); setPaintFast(m, b.water[i], 'fill-outline-color', p.waterEdge || p.water); }
    for (i = 0; i < b.waterway.length; i++) setPaintFast(m, b.waterway[i], 'line-color', p.waterway || p.water);
    for (i = 0; i < b.park.length; i++) {
      lid = b.park[i];
      if (!(lid in origParkOutlines)) {
        var oldOutline = m.getPaintProperty ? m.getPaintProperty(lid, 'fill-outline-color') : null;
        origParkOutlines[lid] = oldOutline === undefined ? null : oldOutline;
      }
      // Preserve the fill while drawing a fully opaque outline.
      setPaintFast(m, lid, 'fill-color', p.parkMap || p.park);
      setPaintFast(m, lid, 'fill-opacity', 1);
      var landUse = lid === 'landuse_residential';
      setPaintFast(m, lid, 'fill-outline-color', landUse ? (p.parkMap || p.park) : (p.parkEdge || p.park));
    }
    applyLiveDetailLayers(m, p, scale);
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
    for (i = 0; i < b.motCase.length; i++) { lid = b.motCase[i]; setPaintFast(m, lid, 'line-color', p.motCase); if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale)); }
    for (i = 0; i < b.mot.length; i++) { lid = b.mot[i]; setPaintFast(m, lid, 'line-color', p.mot); if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale)); }
    for (i = 0; i < b.roadCase.length; i++) { lid = b.roadCase[i]; setPaintFast(m, lid, 'line-color', p.roadCase); if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale)); }
    for (i = 0; i < b.major.length; i++) { lid = b.major[i]; setPaintFast(m, lid, 'line-color', p.major); if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale)); }
    for (i = 0; i < b.minor.length; i++) { lid = b.minor[i]; setPaintFast(m, lid, 'line-color', p.minor); if (origWidths[lid] != null) setPaintFast(m, lid, 'line-width', scaleWidthExpr(origWidths[lid], scale)); }
    for (i = 0; i < b.labels.length; i++) { lid = b.labels[i]; setPaintFast(m, lid, 'text-color', p.label); setPaintFast(m, lid, 'text-halo-color', p.halo); setPaintFast(m, lid, 'text-halo-width', night ? 1.6 : 1.15); }
    for (i = 0; i < b.waterLabels.length; i++) { lid = b.waterLabels[i]; setPaintFast(m, lid, 'text-color', p.waterLabel); setPaintFast(m, lid, 'text-halo-color', p.halo); setPaintFast(m, lid, 'text-halo-width', night ? 1.6 : 1.5); }
    var majorLbl = p.labelMajor || mixHex(p.label, p.accent, night ? 0.30 : 0.36);
    var tertLbl = p.labelTertiary || mixHex(p.label, p.accent, night ? 0.16 : 0.20);
    var streetColorExpr = ['match', ['to-string', ['coalesce', ['get', 'class'], '']],
      ['motorway', 'trunk', 'primary', 'secondary'], majorLbl, 'tertiary', tertLbl, p.label];
    for (i = 0; i < b.streetLabels.length; i++) { lid = b.streetLabels[i]; setPaintFast(m, lid, 'text-color', streetColorExpr); setPaintFast(m, lid, 'text-halo-color', p.halo); setPaintFast(m, lid, 'text-halo-width', night ? 1.6 : 1.15); }
    var minorOp = density === 'fewer' ? 0 : (density === 'more' ? 1 : 0.85);
    for (i = 0; i < b.minorLabels.length; i++) {
      var minorLayer = m.getLayer(b.minorLabels[i]);
      var opacity = minorOp;
      if (density === 'fewer' && minorLayer && minorLayer.sourceLayer === 'poi') {
        opacity = ['case',['all',
          ['in',['to-string',['coalesce',['get','class'],'']],['literal',['airport','aerodrome']]],
          ['has','iata'],
          ['any',['in','international',['downcase',['to-string',['coalesce',['get','name_en'],['get','name'],'']]]],
                 ['in','intl',['downcase',['to-string',['coalesce',['get','name_en'],['get','name'],'']]]]]],1,0];
      }
      setPaintFast(m,b.minorLabels[i],'text-opacity',opacity);
    }
    // Keep the remaining important names fully readable in Fewer mode.
    var mainOp = 1;
    for (i = 0; i < b.labels.length; i++) {
      if (b.minorLabels.indexOf(b.labels[i]) === -1) setPaintFast(m, b.labels[i], 'text-opacity', mainOp);
    }
  }

  var origParkOutlines = Object.create(null);
  function applyLiveDetailLayers(m, p, scale) {
    if (!m.addLayer) return;
    try {
      if (!m.getSource || !m.getSource('openmaptiles')) return;
      // Casing underneath minor streets keeps the selected street color intact.
      if (!m.getLayer('cb-detail-minor-case') && m.getLayer('highway_minor')) {
        var minor = m.getLayer('highway_minor');
        var layer = {
          id: 'cb-detail-minor-case', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
          minzoom: minor.minzoom || 13,
          filter: ['all', ['match', ['get', 'class'], ['minor'], true, false]],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': p.minorCase, 'line-width': 3, 'line-opacity': 0 }
        };
        m.addLayer(layer, 'highway_minor');
      }
      if (m.getLayer('cb-detail-minor-case')) {
        var need = contrastRatio(p.minor, p.land) < 1.3;
        setPaintFast(m, 'cb-detail-minor-case', 'line-color', p.minorCase);
        setPaintFast(m, 'cb-detail-minor-case', 'line-width', ['interpolate', ['linear'], ['zoom'], 13, 2.2 * scale, 16, 5 * scale, 20, 12 * scale]);
        setPaintFast(m, 'cb-detail-minor-case', 'line-opacity', need ? 1 : 0);
      }

      // Woodland texture on the live map, derived from the visible park color.
      if (m.addImage && m.hasImage && typeof document.createElement === 'function' && m.getLayer('landcover_wood')) {
        var canopy = p.treeMap || p.tree;
        var canopyBase = p.parkMap || p.park;
        var img = canopy + '-' + canopyBase;
        var exists = m.hasImage('cb-detail-canopy');
        if (!exists || (lastCanopy !== img && m.updateImage)) {
          var canvas = document.createElement('canvas');
          canvas.width = canvas.height = 64;
          var g = canvas.getContext('2d');
          if (g) {
            [[12,13,8],[43,9,7],[30,34,10],[8,49,7],[54,43,8],[62,8,5]].forEach(function(c) {
              g.beginPath(); g.arc(c[0],c[1],c[2],0,Math.PI*2);
              g.fillStyle = mixHex(canopyBase, canopy, TREE_OPACITY); g.fill();
            });
            var data = g.getImageData(0,0,64,64);
            if (exists) m.updateImage('cb-detail-canopy', data);
            else m.addImage('cb-detail-canopy', data, { pixelRatio: 1.5 });
          }
        }
        lastCanopy = img;
        if (!m.getLayer('cb-detail-trees') && m.hasImage('cb-detail-canopy')) {
          var layers = m.getStyle().layers || [], idx = -1;
          for (var k = 0; k < layers.length; k++) if (layers[k].id === 'landcover_wood') idx = k;
          var before = idx >= 0 && layers[idx+1] ? layers[idx+1].id : undefined;
          m.addLayer({
            id: 'cb-detail-trees', type: 'fill', source: 'openmaptiles', 'source-layer': 'landcover', minzoom: 13,
            filter: ['match', ['get','class'], ['wood'], true, false],
            paint: { 'fill-pattern': 'cb-detail-canopy', 'fill-opacity': 1 }
          }, before);
        }
        if (m.getLayer('cb-detail-trees')) {
          var details = typeof getMapDetails === 'function' ? getMapDetails() : 'both';
          setPaintFast(m, 'cb-detail-trees', 'fill-opacity', details === 'city' ? 0 : 1);
        }
      }
    } catch (e) {}
  }
  var lastCanopy = '';

  function restoreOriginalRoadWidths(m) {
    m = m || (typeof map !== 'undefined' ? map : null);
    if (!m || !m.getStyle || !m.getStyle()) return;
    Object.keys(origWidths).forEach(function(lid) {
      if (origWidths[lid] != null && m.getLayer(lid)) { try { m.setPaintProperty(lid, 'line-width', origWidths[lid]); } catch (e) {} }
    });
    if (m) {
      Object.keys(origParkOutlines).forEach(function(lid) {
        if (m.getLayer(lid)) {
          try { m.setPaintProperty(lid, 'fill-outline-color', origParkOutlines[lid] == null ? undefined : origParkOutlines[lid]); } catch (e) {}
        }
      });
      origParkOutlines = Object.create(null);
      ['cb-detail-minor-case','cb-detail-trees'].forEach(function(lid) {
        if (m.getLayer(lid)) {
          try { m.setPaintProperty(lid, lid === 'cb-detail-trees' ? 'fill-opacity' : 'line-opacity', 0); } catch (e) {}
        }
      });
    }
    if (layerCache) {
      layerCache.minorLabels.concat(layerCache.labels).forEach(function(lid) {
        if (m.getLayer(lid)) { try { m.setPaintProperty(lid, 'text-opacity', 1); } catch (e) {} }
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
      if (isOpen) updatePreviewSvg();
      applyNow(false);
    });
  }

  // --- Mutations ---
  function selectPreset(presetId, skipUndo) {
    flushColorSlider();
    var preset = PRESET_MAP[presetId];
    if (!preset) return;
    if (!skipUndo) pushUndo();
    if (presetId === 'classic') {
      resetToClassic(false, true);
      return;
    }
    activeState = {
      preset: presetId,
      overrides: {},
      overrideMode: (isOpen ? previewNight : document.body.classList.contains('night')) ? 'night' : 'day',
      roadScale: preset.roadScale != null ? preset.roadScale : 1,
      bldgOpacity: preset.bldgOpacity != null ? preset.bldgOpacity : 0.72,
      labelDensity: 'normal',
      name: preset.name
    };
    saveActiveToStorage();
    applyNow(true);
    if (isOpen) { updatePreviewSvg(); renderUI(); }
  }

  function setElementColor(key, hex, recordUndo) {
    if (!applyingColorSlider) flushColorSlider();
    if (recordUndo) pushUndo();
    var st = ensureActiveState();
    st.overrides = st.overrides || {};
    st.overrides[key] = normHex(hex);
    st.overrideMode = (isOpen ? previewNight : document.body.classList.contains('night')) ? 'night' : 'day';
    delete st.savedId;
    saveActiveToStorage();
    scheduleApply();
    updatePickerVisuals();
  }

  function clearElementColor(key) {
    flushColorSlider();
    if (!activeState || !activeState.overrides) return;
    pushUndo();
    delete activeState.overrides[key];
    if (isDefaultClassic(activeState)) { resetToClassic(false, true); return; }
    saveActiveToStorage();
    applyNow(true);
    if (isOpen) { updatePreviewSvg(); renderUI(); }
  }

  function setRoadScale(val, recordUndo) {
    flushColorSlider();
    if (recordUndo) pushUndo();
    var st = ensureActiveState();
    st.roadScale = Math.max(0.55, Math.min(1.85, Math.round(Number(val) * 100) / 100));
    saveActiveToStorage();
    scheduleApply();
  }

  function setBldgOpacity(val, recordUndo) {
    flushColorSlider();
    if (recordUndo) pushUndo();
    var st = ensureActiveState();
    st.bldgOpacity = Math.max(0, Math.min(1, Math.round(Number(val) * 100) / 100));
    saveActiveToStorage();
    scheduleApply();
  }

  function setLabelDensity(mode) {
    flushColorSlider();
    if (mode !== 'fewer' && mode !== 'normal' && mode !== 'more') return;
    pushUndo();
    var st = ensureActiveState();
    st.labelDensity = mode;
    saveActiveToStorage();
    applyNow(false);
    if (isOpen) { updatePreviewSvg(); renderUI(); }
  }

  function resetToClassic(skipMapReapply, skipUndo) {
    flushColorSlider();
    if (!skipUndo && activeState) pushUndo();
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
    if (isOpen) { updatePreviewSvg(); renderUI(); }
  }

  function clearActive() {
    flushColorSlider();
    if (!activeState) return;
    var m = typeof map !== 'undefined' ? map : null;
    activeState = null;
    saveActiveToStorage();
    restoreOriginalRoadWidths(m);
    if (isOpen) { updatePreviewSvg(); renderUI(); }
  }

  // --- My Styles CRUD ---
  function saveCurrentStyle(rawName) {
    flushColorSlider();
    var name = String(rawName || '').trim().slice(0, 32);
    if (!name) return { ok: false, reason: 'empty' };
    var list = loadSavedStyles();
    if (list.length >= MAX_SAVED_STYLES) return { ok: false, reason: 'limit' };
    var st = ensureActiveState();
    var p = resolvePaletteForState(st, false);
    var item = {
      id: 'cs_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: name,
      preset: st.preset || 'classic',
      overrides: Object.assign({}, st.overrides || {}),
      overrideMode: st.overrideMode || 'day',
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
    if (isOpen) renderUI();
    return { ok: true, item: item };
  }

  function applySavedStyle(id) {
    flushColorSlider();
    var list = loadSavedStyles(), found = null;
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { found = list[i]; break; } }
    if (!found) return false;
    pushUndo();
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
    if (isOpen) { updatePreviewSvg(); renderUI(); }
    return true;
  }

  function renameSavedStyle(id, newName) {
    var name = String(newName || '').trim().slice(0, 32);
    if (!name) return false;
    var list = loadSavedStyles(), updated = false;
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { list[i].name = name; updated = true; break; } }
    if (!updated) return false;
    saveSavedStyles(list);
    if (activeState && activeState.savedId === id) { activeState.name = name; saveActiveToStorage(); }
    if (isOpen) renderUI();
    return true;
  }

  function deleteSavedStyle(id) {
    var list = loadSavedStyles().filter(function(item) { return item.id !== id; });
    saveSavedStyles(list);
    if (activeState && activeState.savedId === id) { delete activeState.savedId; saveActiveToStorage(); }
    if (isOpen) renderUI();
    return true;
  }

  function syncMenuSubtitle() {
    var sub = document.getElementById('mapBuilderMenuSub');
    if (!sub) return;
    if (!activeState) sub.textContent = 'Presets, street & building colors';
    else {
      var label = activeState.name || (PRESET_MAP[activeState.preset] ? PRESET_MAP[activeState.preset].name : 'Custom');
      var hasOv = activeState.overrides && Object.keys(activeState.overrides).length > 0;
      sub.textContent = 'Active: ' + label + (hasOv && !activeState.savedId ? ' (edited)' : '');
    }
  }

  // --- Pre-built, full-height sample town. Geometry is generated once; colors use shared paint groups. ---
  var townGeometry = null;
  var townPaintNodes = null;
  function buildTownGeometry() {
    if (townGeometry) return townGeometry;
    var xs = [], ys = [], i, j, seed = 19;
    for (i = -5; i <= 10; i++) xs.push(-30 + i * 100);
    for (j = -3; j <= 14; j++) ys.push(24 + j * 92);
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function n(v) { return Math.round(v * 10) / 10; }
    function river(y) { return 374 + 35 * Math.sin(y / 150 - 0.5); }
    function riverWidth(y) { return 44 + (y > 760 ? Math.min(260, (y - 760) * 0.85) : 0); }
    function highway(y) { return 118 + 0.115 * y + 16 * Math.sin(y / 170); }
    var parks = [
      {x: 70, y: 155, rx: 105, ry: 100},
      {x: 232, y: 568, rx: 108, ry: 88},
      {x: 83, y: 858, rx: 115, ry: 110},
      {x: 468, y: 410, rx: 72, ry: 100},
      {x: -180, y: 510, rx: 100, ry: 110},
      {x: 640, y: 190, rx: 110, ry: 130}
    ];
    function inPark(x, y, pad) {
      for (var k = 0; k < parks.length; k++) {
        var a = parks[k], dx = (x-a.x)/(a.rx+pad), dy=(y-a.y)/(a.ry+pad);
        if (dx*dx + dy*dy < 1) return true;
      }
      return false;
    }
    function rect(x,y,w,h) { return 'M'+n(x)+' '+n(y)+'h'+n(w)+'v'+n(h)+'h'+n(-w)+'Z'; }
    function circle(x,y,r) { return 'M'+n(x-r)+' '+n(y)+'a'+n(r)+' '+n(r)+' 0 1 0 '+n(r*2)+' 0a'+n(r)+' '+n(r)+' 0 1 0 '+n(-r*2)+' 0'; }
    function curve(fn, offset) {
      var d = [];
      for (var y = -300; y <= 1400; y += 20) d.push((y === -300 ? 'M' : 'L') + n(fn(y) + (offset ? offset(y) : 0)) + ' ' + y);
      return d.join('');
    }
    var parkPath = '', trees = '', parkWalks = '';
    parks.forEach(function(a) {
      parkPath += 'M'+n(a.x-a.rx)+' '+n(a.y)+
        'C'+n(a.x-a.rx)+' '+n(a.y-a.ry*.72)+' '+n(a.x-a.rx*.55)+' '+n(a.y-a.ry)+' '+n(a.x)+' '+n(a.y-a.ry)+
        'C'+n(a.x+a.rx*.65)+' '+n(a.y-a.ry)+' '+n(a.x+a.rx)+' '+n(a.y-a.ry*.55)+' '+n(a.x+a.rx)+' '+n(a.y)+
        'C'+n(a.x+a.rx)+' '+n(a.y+a.ry*.66)+' '+n(a.x+a.rx*.48)+' '+n(a.y+a.ry)+' '+n(a.x)+' '+n(a.y+a.ry)+
        'C'+n(a.x-a.rx*.6)+' '+n(a.y+a.ry)+' '+n(a.x-a.rx)+' '+n(a.y+a.ry*.6)+' '+n(a.x-a.rx)+' '+n(a.y)+'Z';
      parkWalks += 'M'+n(a.x-a.rx*.72)+' '+n(a.y+a.ry*.25)+'Q'+n(a.x)+' '+n(a.y-a.ry*.7)+' '+n(a.x+a.rx*.72)+' '+n(a.y-a.ry*.15)+
        'M'+n(a.x-a.rx*.1)+' '+n(a.y-a.ry*.85)+'Q'+n(a.x-a.rx*.35)+' '+n(a.y+a.ry*.2)+' '+n(a.x+a.rx*.25)+' '+n(a.y+a.ry*.85);
      for (var k=0;k<23;k++) {
        var ang=rnd()*Math.PI*2, rad=Math.sqrt(rnd())*.87;
        var tx=a.x+Math.cos(ang)*a.rx*rad, ty=a.y+Math.sin(ang)*a.ry*rad;
        trees += circle(tx,ty,3.5+rnd()*4.5);
      }
    });
    var minor = '', major = '';
    xs.forEach(function(x) {
      var d='M'+x+' -300V1400';
      if (x===270 || x===470 || x===-130) major+=d; else minor+=d;
    });
    ys.forEach(function(y) {
      var d='M-550 '+y+'H1100';
      if (y===300 || y===668 || y===116) major+=d; else minor+=d;
    });
    // Park paths: keep only a soft walking path inside parks by clipping the road network around each park.
    var sides='', roofs='';
    for (i=0;i<xs.length-1;i++) for(j=0;j<ys.length-1;j++) {
      var cols=2, rows=2;
      var bw=(xs[i+1]-xs[i]-22)/cols, bh=(ys[j+1]-ys[j]-22)/rows;
      for(var c=0;c<cols;c++) for(var r=0;r<rows;r++) {
        var skip=rnd(), w=bw-5-rnd()*9, h=bh-5-rnd()*8;
        var x=xs[i]+13+c*bw, y=ys[j]+13+r*bh;
        var cx=x+w/2, cy=y+h/2;
        if(skip<.10) continue;
        if(inPark(cx,cy,24)) continue;
        var hw=highway(cy);
        if(Math.abs(cx-hw)<w/2+15) continue;
        var left=river(cy)-riverWidth(cy)/2, right=river(cy)+riverWidth(cy)/2;
        if(x+w>left-12 && x<right+12) continue;
        var rise=3+Math.round(rnd()*8);
        sides += 'M'+n(x)+' '+n(y)+'L'+n(x+w)+' '+n(y)+'L'+n(x+w)+' '+n(y+h+rise)+'L'+n(x+2)+' '+n(y+h+rise)+'L'+n(x)+' '+n(y+h)+'Z';
        roofs += rect(x,y,w,h);
      }
    }
    var leftBank=[], rightBank=[], y0;
    for(y0=-300;y0<=1400;y0+=20) {
      leftBank.push(n(river(y0)-riverWidth(y0)/2)+','+y0);
      rightBank.unshift(n(river(y0)+riverWidth(y0)/2)+','+y0);
    }
    var hwPath=curve(highway);
    var clip=parks.map(function(a){return '<ellipse cx="'+a.x+'" cy="'+a.y+'" rx="'+a.rx+'" ry="'+a.ry+'" fill="#000"/>';}).join('');
    function road(d, role, width) {
      return '<path d="'+d+'" fill="none" class="cbp-s-'+role+'" data-rw="'+width+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    function label(x,y,txt,kind,rot) {
      var k=kind||'main';
      return '<text x="'+x+'" y="'+y+'" text-anchor="middle" class="cbp-label cbp-s-halo cbp-f-'+(k==='water'?'waterLabel':'label')+'" data-density="'+(k==='minor'?'minor':'main')+'" font-size="'+(k==='park'?11:k==='minor'?9:10)+'" letter-spacing="'+(k==='park'?'1.8':'.3')+'"'+(k==='water'?' font-style="italic"':'')+(rot?' transform="rotate('+rot+' '+x+' '+y+')"':'')+'>'+txt+'</text>';
    }
    var route='M70 484L270 484L270 392L322 392L322 378';
    var homeX=322, homeY=370;
    townGeometry=[
      '<svg id="cbTownSvg" viewBox="0 0 473 1000" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sample town map preview">',
      '<defs><filter id="cbPinShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#000" flood-opacity=".3"/></filter>',
      '<mask id="cbMinorMask" maskUnits="userSpaceOnUse" x="-550" y="-300" width="1650" height="1700"><rect x="-550" y="-300" width="1650" height="1700" fill="#fff"/>'+clip+'</mask></defs>',
      '<rect id="cbTownLand" x="-2000" y="-2000" width="5000" height="5000" class="cbp-f-land" fill="'+PRESET_MAP.classic.day.land+'"/>',
      '<path d="'+parkPath+'" class="cbp-f-park cbp-s-parkEdge" stroke-width="1.3" stroke-linejoin="round"/>',
      '<path d="'+parkWalks+'" fill="none" class="cbp-s-park2" stroke-width="3.2" stroke-linecap="round"/>',
      '<path d="'+trees+'" class="cbp-f-tree" opacity="' + TREE_OPACITY + '"/>',
      '<ellipse cx="58" cy="142" rx="37" ry="23" transform="rotate(-18 58 142)" class="cbp-f-water cbp-s-waterEdge" stroke-width="1.3"/>',
      '<polygon points="'+leftBank.concat(rightBank).join(' ')+'" class="cbp-f-water cbp-s-waterEdge" stroke-width="1.3" stroke-linejoin="round"/>',
      '<g mask="url(#cbMinorMask)">'+road(minor,'minorCase',5.4)+road(minor,'minor',3.2)+'</g>',
      road(major,'roadCase',10)+road(major,'major',6.8),
      road(hwPath,'motCase',16)+road(hwPath,'mot',11.5),
      '<path d="'+hwPath+'" fill="none" class="cbp-s-land" stroke-width="1.1" stroke-dasharray="7 8" opacity=".72"/>',
      '<g id="cbTownBuildings"><path d="'+sides+'" class="cbp-f-bldgLine cbp-s-bldgLine" stroke-width=".6"/>',
      '<path d="'+roofs+'" class="cbp-f-bldgRoof cbp-s-bldgLine" stroke-width=".7"/></g>',
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">',
      '<path d="'+route+'" class="cbp-s-routeCase" stroke-width="10"/>',
      '<path d="'+route+'" class="cbp-s-accent" stroke-width="5"/></g>',
      '<circle cx="70" cy="484" r="6.5" class="cbp-f-surface cbp-s-accent" stroke-width="3.5"/>',
      '<g transform="translate('+homeX+','+homeY+')" filter="url(#cbPinShadow)">',
      '<circle r="15" class="cbp-f-surface cbp-s-accent" stroke-width="2.2"/>',
      '<path d="M-7 6V-4h2.5v2h2.2V-5h4.6v3h2.2v-2H7V6H2.3V2.2a2.3 2.3 0 0 0-4.6 0V6Z" class="cbp-f-accent"/></g>',
      '<g font-family="var(--font-ui, sans-serif)" paint-order="stroke" stroke-linejoin="round" stroke-width="3.2">',
      label(65,207,'PALMS PARK','park'),
      label(438,282,'Riverwalk','minor'),
      label(400,342,'Biscayne River','water',-83),
      label(320,295,'Kendall Drive','main'),
      label(218,111,'Pinecrest','minor'),
      label(320,479,'SW 88th Street','main'),
      label(266,218,'Castle Avenue','minor',-90),
      label(224,540,'GARDEN DISTRICT','park'),
      label(82,635,'Coral Way','minor'),
      label(320,663,'Old Cutler Road','main'),
      label(65,872,'OAK GROVE','park'),
      label(425,855,'Biscayne Bay','water'),
      label(323,755,'Sunset Drive','minor'),
      label(62,388,'Elm Street','minor'),
      label(143,246,'EXPRESSWAY','main',-83),
      '</g></svg>'
    ].join('');
    return townGeometry;
  }

  function fitTownPreview() {
    if (!uiEl) return;
    var svg=uiEl.querySelector('#cbTownSvg');
    if(!svg) return;
    var w=uiEl.clientWidth || window.innerWidth, h=uiEl.clientHeight || window.innerHeight;
    var aspect=w/h, vw=473, vh=473/aspect;
    if(aspect>.65) {
      vh=Math.max(620, Math.min(1000, 900/Math.max(1, aspect*.9)));
      vw=vh*aspect;
    }
    svg.setAttribute('viewBox',[(473-vw)/2,0,vw,vh].join(' '));
  }

  function updatePreviewSvg() {
    if (!uiEl) return;
    var wrap = uiEl.querySelector('#cbPreviewCanvas');
    if (!wrap) return;
    var st = comparingOriginal ? null : activeState;
    var p = resolvePaletteForState(st, previewNight);
    var roadScale = st && typeof st.roadScale === 'number' ? st.roadScale : 1;
    var bldgOp = st && typeof st.bldgOpacity === 'number' ? st.bldgOpacity : 0.72;
    var density = st && st.labelDensity ? st.labelDensity : 'normal';
    if (!wrap.firstChild) {
      wrap.innerHTML=buildTownGeometry();
      townPaintNodes={
        svg:wrap.querySelector('#cbTownSvg'),
        roads:Array.prototype.slice.call(wrap.querySelectorAll('[data-rw]')),
        labels:Array.prototype.slice.call(wrap.querySelectorAll('[data-density]')),
        buildings:wrap.querySelector('#cbTownBuildings'),
        land:wrap.querySelector('#cbTownLand')
      };
      fitTownPreview();
    }
    var colors=Object.assign({},p,{
      bldg3d:p.bldg3d||p.bldg,
      bldgRoof:p.bldgRoof||p.bldg3d||p.bldg,
      minorCase:p.minorCase||p.roadCase,
      bldgLine:p.bldgLine||p.bldg,
      park2:p.park2 || mixHex(p.park,p.land,.48),
      tree:p.tree || mixHex(p.park,p.label,.15),
      parkEdge:p.parkEdge || p.park,
      waterEdge:p.waterEdge || p.water
    });
    var css=[];
    ['land','water','park','park2','tree','parkEdge','waterEdge','bldgLine','bldg3d','bldgRoof','minorCase','mot','motCase','major','minor','roadCase','label','halo','waterLabel','accent','surface','routeCase'].forEach(function(k){
      css.push('--p-'+k+':'+colors[k]);
    });
    townPaintNodes.svg.setAttribute('style',css.join(';'));
    townPaintNodes.land.setAttribute('fill',p.land);
    uiEl.querySelector('#cbPreviewWrap').style.backgroundColor=p.land;
    townPaintNodes.roads.forEach(function(el){el.setAttribute('stroke-width',(Number(el.getAttribute('data-rw'))*roadScale).toFixed(2));});
    townPaintNodes.buildings.setAttribute('opacity',String(bldgOp));
    townPaintNodes.labels.forEach(function(el){
      var minor=el.getAttribute('data-density')==='minor';
      el.setAttribute('opacity',String(minor?(density==='fewer'?0:density==='more'?1:.85):(density==='fewer'?.85:1)));
    });
    var cmpBadge = uiEl.querySelector('#cbCompareBadge');
    if (cmpBadge) cmpBadge.classList.toggle('show', comparingOriginal);
  }

  // --- Full-screen Crew-style Editor CSS (opacity/transform transitions only) ---
  function injectStyles() {
    if (document.getElementById('castleBuilderCss')) return;
    var style = document.createElement('style');
    style.id = 'castleBuilderCss';
    style.textContent = [
      'body.cb-editor-open #map, body.cb-editor-open #topHud, body.cb-editor-open #bottomHud, body.cb-editor-open #layersBtn, body.cb-editor-open #followBtn {',
      '  transition: opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1), transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);',
      '  opacity: 0.08 !important; transform: scale(0.985); pointer-events: none;',
      '}',
      '#castleBuilderSheet {',
      '  position: fixed; inset: 0; z-index: 100001; display: flex; flex-direction: column; align-items: center; justify-content: flex-end;',
      '  --cb-bg: #F7F3EB; --cb-ink: #2E2924; --cb-muted: rgba(46,41,36,.58); --cb-line: rgba(46,41,36,.12); --cb-accent: #A62B22; --cb-on-accent: #FFF8EC; --cb-card: rgba(46,41,36,.035);',
      '  background: var(--cb-bg); color: var(--cb-ink);',
      '  font-family: var(--font-ui, "Inter", system-ui, -apple-system, sans-serif); font-weight: 300;',
      '  opacity: 0; transform: translateY(14px) scale(0.992); pointer-events: none;',
      '  transition: opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1), transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);',
      '  will-change: opacity, transform;',
      '}',
      '#castleBuilderSheet.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }',
      'body.night #castleBuilderSheet, #castleBuilderSheet.cb-night-ui {',
      '  --cb-bg: #161310; --cb-ink: #ECE2CE; --cb-muted: rgba(236,226,206,.56); --cb-line: rgba(233,166,59,.18); --cb-accent: #E9A63B; --cb-on-accent: #161310; --cb-card: rgba(233,166,59,.055);',
      '}',
      '.cb-panel { width: 100%; max-width: 520px; height: 100%; display: flex; flex-direction: column; overflow: hidden; padding-top: env(safe-area-inset-top, 0px); box-sizing: border-box; }',
      '.cb-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px 8px; flex-shrink: 0; }',
      '.cb-head-left { display: flex; align-items: baseline; gap: 9px; min-width: 0; }',
      '.cb-title { margin: 0; font-size: 17px; font-weight: 300; letter-spacing: 0.08em; }',
      '.cb-badge { font-size: 11.5px; color: var(--cb-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; }',
      '.cb-x { border: 0; background: none; color: var(--cb-muted); font-size: 24px; line-height: 1; padding: 4px 6px; cursor: pointer; -webkit-tap-highlight-color: transparent; }',
      /* Sample Town Preview Frame */
      '.cb-preview-wrap { position: relative; flex: 0 0 auto; margin: 0 16px 10px; border: 1px solid var(--cb-line); border-radius: 18px; overflow: hidden; box-shadow: 0 6px 24px rgba(0,0,0,0.08); user-select: none; -webkit-user-select: none; touch-action: manipulation; }',
      '#cbPreviewCanvas { display: block; width: 100%; aspect-ratio: 420 / 248; }',
      '#cbPreviewCanvas svg { display: block; width: 100%; height: 100%; }',
      '.cb-prev-top-right { position: absolute; top: 9px; right: 9px; display: flex; border-radius: 999px; overflow: hidden; border: 1px solid rgba(255,255,255,0.22); background: rgba(20,17,14,0.58); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }',
      '.cb-prev-top-right button { border: 0; background: transparent; color: rgba(255,255,255,0.75); font: inherit; font-size: 11px; letter-spacing: 0.04em; padding: 4px 10px; cursor: pointer; }',
      '.cb-prev-top-right button.on { background: rgba(255,255,255,0.92); color: #1C1713; font-weight: 400; }',
      '.cb-compare-pill { position: absolute; bottom: 9px; right: 9px; border: 1px solid rgba(255,255,255,0.22); background: rgba(20,17,14,0.56); color: rgba(255,255,255,0.88); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border-radius: 999px; font: inherit; font-size: 11px; letter-spacing: 0.03em; padding: 4px 10px; cursor: pointer; user-select: none; -webkit-user-select: none; }',
      '.cb-compare-badge { position: absolute; top: 9px; left: 9px; background: rgba(20,17,14,0.72); color: #FFF8EC; border-radius: 999px; font-size: 11px; letter-spacing: 0.04em; padding: 4px 10px; opacity: 0; transform: translateY(-4px); transition: opacity 0.16s ease, transform 0.16s ease; pointer-events: none; }',
      '.cb-compare-badge.show { opacity: 1; transform: translateY(0); }',
      /* Preset strip */
      '.cb-sec { margin: 2px 16px 6px; font-size: 10.5px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--cb-muted); flex-shrink: 0; }',
      '.cb-preset-strip { display: flex; gap: 7px; overflow-x: auto; padding: 0 16px 10px; scrollbar-width: none; flex-shrink: 0; }',
      '.cb-preset-strip::-webkit-scrollbar { display: none; }',
      '.cb-preset-chip { flex-shrink: 0; border: 1px solid var(--cb-line); background: var(--cb-card); color: var(--cb-ink); border-radius: 12px; padding: 6px 9px; display: flex; flex-direction: column; gap: 4px; min-width: 76px; cursor: pointer; text-align: left; transition: border-color 0.15s, transform 0.12s; -webkit-tap-highlight-color: transparent; }',
      '.cb-preset-chip:active { transform: scale(0.97); }',
      '.cb-preset-chip.on { border-color: var(--cb-accent); box-shadow: 0 0 0 1px var(--cb-accent); }',
      '.cb-swatch-bar { display: flex; height: 9px; border-radius: 4px; overflow: hidden; border: 1px solid rgba(128,128,128,0.16); }',
      '.cb-swatch-bar span { flex: 1; }',
      '.cb-preset-name { font-size: 11.5px; font-weight: 400; letter-spacing: 0.02em; }',
      /* Category tabs */
      '.cb-tabs { display: flex; gap: 6px; overflow-x: auto; padding: 2px 16px 10px; scrollbar-width: none; flex-shrink: 0; }',
      '.cb-tabs::-webkit-scrollbar { display: none; }',
      '.cb-tab { flex-shrink: 0; border: 1px solid var(--cb-line); background: transparent; color: var(--cb-ink); font: inherit; font-size: 12.5px; letter-spacing: 0.02em; border-radius: 999px; padding: 5px 13px; cursor: pointer; transition: border-color 0.15s, color 0.15s, background 0.15s; -webkit-tap-highlight-color: transparent; }',
      '.cb-tab.on { border-color: var(--cb-accent); color: var(--cb-accent); background: var(--cb-card); font-weight: 400; }',
      /* Scrollable body */
      '.cb-body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 2px 16px 14px; }',
      '.cb-card { border: 1px solid var(--cb-line); border-radius: 15px; padding: 12px 13px; background: var(--cb-card); margin-bottom: 10px; }',
      '.cb-sub-seg { display: inline-flex; border: 1px solid var(--cb-line); border-radius: 999px; overflow: hidden; margin-bottom: 11px; }',
      '.cb-sub-seg button { border: 0; background: transparent; color: var(--cb-ink); font: inherit; font-size: 12px; padding: 4px 13px; cursor: pointer; }',
      '.cb-sub-seg button.on { background: var(--cb-accent); color: var(--cb-on-accent); font-weight: 400; }',
      '.cb-swatch-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 12px; }',
      '.cb-sw { width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid var(--cb-line); padding: 0; cursor: pointer; transition: transform 0.12s; -webkit-tap-highlight-color: transparent; }',
      '.cb-sw.on { transform: scale(1.12); outline: 2px solid var(--cb-accent); outline-offset: 2px; }',
      '.cb-slider-row { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }',
      '.cb-slider-row:last-child { margin-bottom: 0; }',
      '.cb-slider-lbl { font-size: 12px; color: var(--cb-muted); width: 68px; flex-shrink: 0; }',
      '.cb-slider-val { font-size: 11.5px; color: var(--cb-ink); opacity: 0.78; width: 54px; text-align: right; font-variant-numeric: tabular-nums; flex-shrink: 0; }',
      '.cb-range { -webkit-appearance: none; appearance: none; flex: 1; height: 7px; border-radius: 999px; outline: none; background: var(--cb-line); cursor: pointer; }',
      '.cb-range.hue { background: linear-gradient(90deg, #E84A4A 0%, #E8C04A 17%, #4AE86B 33%, #4AE8E8 50%, #4A6BE8 67%, #C04AE8 83%, #E84A4A 100%); }',
      '.cb-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #FFF; border: 1.5px solid rgba(0,0,0,0.28); box-shadow: 0 1px 4px rgba(0,0,0,0.26); cursor: pointer; }',
      '.cb-range::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: #FFF; border: 1.5px solid rgba(0,0,0,0.28); box-shadow: 0 1px 4px rgba(0,0,0,0.26); cursor: pointer; }',
      '.cb-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; flex: 1; padding: 2px; border-radius: 999px; border: 1px solid var(--cb-line); }',
      '.cb-seg button { border: 0; background: transparent; color: var(--cb-ink); font: inherit; font-size: 12px; padding: 5px 4px; border-radius: 999px; cursor: pointer; opacity: 0.72; }',
      '.cb-seg button.on { background: var(--cb-accent); color: var(--cb-on-accent); opacity: 1; font-weight: 400; }',
      /* My styles */
      '.cb-save-bar { display: flex; gap: 8px; margin-bottom: 10px; }',
      '.cb-input { flex: 1; min-width: 0; height: 36px; border-radius: 999px; border: 1px solid var(--cb-line); background: transparent; color: var(--cb-ink); padding: 0 14px; font: inherit; font-size: 13px; outline: none; }',
      '.cb-save-btn { height: 36px; padding: 0 16px; border-radius: 999px; border: 0; background: var(--cb-accent); color: var(--cb-on-accent); font: inherit; font-size: 12.5px; font-weight: 400; cursor: pointer; flex-shrink: 0; }',
      '.cb-saved-list { display: flex; flex-direction: column; gap: 7px; }',
      '.cb-saved-row { display: flex; align-items: center; gap: 9px; padding: 8px 11px; border-radius: 13px; border: 1px solid var(--cb-line); background: var(--cb-card); }',
      '.cb-saved-row.on { border-color: var(--cb-accent); }',
      '.cb-saved-apply { flex: 1; min-width: 0; border: 0; background: transparent; color: inherit; display: flex; align-items: center; gap: 9px; text-align: left; cursor: pointer; padding: 0; }',
      '.cb-mini-dots { display: flex; gap: 3px; flex-shrink: 0; }',
      '.cb-mini-dots span { width: 10px; height: 10px; border-radius: 50%; border: 1px solid rgba(128,128,128,0.25); }',
      '.cb-saved-name { font-size: 13px; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.cb-saved-sub { font-size: 10.5px; color: var(--cb-muted); }',
      '.cb-row-act { border: 1px solid var(--cb-line); background: transparent; color: var(--cb-ink); border-radius: 999px; height: 27px; padding: 0 10px; font: inherit; font-size: 11.5px; cursor: pointer; flex-shrink: 0; }',
      '.cb-inline-rename { flex: 1; min-width: 0; height: 28px; border-radius: 999px; border: 1px solid var(--cb-accent); background: transparent; color: var(--cb-ink); padding: 0 10px; font: inherit; font-size: 12.5px; }',
      '.cb-empty { text-align: center; padding: 20px 8px; font-size: 12.5px; color: var(--cb-muted); }',
      /* Footer (Crew-builder style) */
      '.cb-foot { display: flex; gap: 8px; padding: 10px 16px calc(12px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--cb-line); flex-shrink: 0; }',
      '.cb-foot button { border-radius: 999px; padding: 10px 14px; font: inherit; font-size: 13.5px; letter-spacing: 0.04em; cursor: pointer; border: 1px solid var(--cb-line); background: transparent; color: var(--cb-ink); -webkit-tap-highlight-color: transparent; }',
      '.cb-foot button:disabled { opacity: 0.35; cursor: default; }',
      '.cb-foot .cb-apply { flex: 1; background: var(--cb-accent); border-color: var(--cb-accent); color: var(--cb-on-accent); font-weight: 400; }',
'#castleBuilderSheet { overflow:hidden; align-items:stretch; }',
      '#castleBuilderSheet * { box-sizing:border-box; }',
      '#castleBuilderSheet, #castleBuilderSheet.cb-day-ui { --cb-glass:rgba(247,243,235,.68); }',
      '#castleBuilderSheet.cb-day-ui { --cb-bg:#F7F3EB; --cb-ink:#2E2924; --cb-muted:rgba(46,41,36,.62); --cb-line:rgba(46,41,36,.13); --cb-accent:#A62B22; --cb-on-accent:#FFF8EC; --cb-card:rgba(255,255,255,.30); }',
      'body.night #castleBuilderSheet { --cb-glass:rgba(22,19,16,.68); }',
      '#castleBuilderSheet.cb-night-ui { --cb-glass:rgba(22,19,16,.68); }',
      '#castleBuilderSheet.cb-day-ui, body.night #castleBuilderSheet.cb-day-ui { --cb-glass:rgba(247,243,235,.68); --cb-bg:#F7F3EB; --cb-ink:#2E2924; --cb-muted:rgba(46,41,36,.62); --cb-line:rgba(46,41,36,.13); --cb-accent:#A62B22; --cb-on-accent:#FFF8EC; --cb-card:rgba(255,255,255,.30); }',
      '#castleBuilderSheet .cb-panel { position:absolute; inset:0; max-width:none; width:100%; height:100%; padding:0; overflow:hidden; display:block; }',
      '#castleBuilderSheet .cb-preview-wrap { position:absolute; inset:0; margin:0; border:0; border-radius:0; box-shadow:none; overflow:hidden; }',
      '#castleBuilderSheet #cbPreviewCanvas { position:absolute; inset:0; width:100%; height:100%; aspect-ratio:auto; }',
      '#castleBuilderSheet #cbPreviewCanvas svg { position:absolute; inset:0; display:block; width:100%; height:100%; max-width:none; max-height:none; margin:0; }',
      '#castleBuilderSheet .cb-floating { position:absolute; z-index:3; top:calc(12px + env(safe-area-inset-top,0px)); right:12px; display:flex; align-items:center; gap:7px; }',
      '#castleBuilderSheet .cb-floating .cb-prev-top-right, #castleBuilderSheet .cb-floating .cb-compare-pill { position:relative; inset:auto; height:34px; background:var(--cb-glass); color:var(--cb-ink); border:1px solid var(--cb-line); box-shadow:0 4px 18px rgba(0,0,0,.08); display:flex; align-items:center; }',
      '#castleBuilderSheet .cb-floating .cb-prev-top-right { padding:2px; }',
      '#castleBuilderSheet .cb-floating .cb-prev-top-right button { height:28px; border-radius:999px; color:var(--cb-ink); padding:0 12px; font-size:12px; }',
      '#castleBuilderSheet .cb-floating .cb-prev-top-right button.on { background:var(--cb-accent); color:var(--cb-on-accent); }',
      '#castleBuilderSheet .cb-floating .cb-compare-pill { padding:0 12px; font-size:12px; touch-action:none; }',
      '#castleBuilderSheet .cb-compare-badge { top:calc(12px + env(safe-area-inset-top,0px)); left:12px; }',
      '#castleBuilderSheet .cb-controls { --cb-collapsed:calc(108px + env(safe-area-inset-bottom,0px)); position:absolute; z-index:2; left:0; right:0; bottom:0; margin:0 auto; width:100%; max-width:560px; height:min(455px,62vh); height:min(455px,62dvh); border-radius:26px 26px 0 0; background:var(--cb-glass); -webkit-backdrop-filter:blur(28px) saturate(160%); backdrop-filter:blur(28px) saturate(160%); border:1px solid var(--cb-line); border-bottom:0; box-shadow:0 -12px 44px rgba(20,16,12,.14), inset 0 1px 0 rgba(255,255,255,.20); transform:translate3d(0,0,0); transition:transform .46s cubic-bezier(.16,1,.3,1); overflow:hidden; will-change:transform; }',
      '#castleBuilderSheet .cb-controls.collapsed { transform:translate3d(0,calc(100% - var(--cb-collapsed)),0); }',
      '#castleBuilderSheet .cb-controls.dragging { transition:none; }',
      '#castleBuilderSheet .cb-expanded { display:flex; flex-direction:column; height:100%; opacity:1; transition:opacity .22s ease .06s; }',
      '#castleBuilderSheet .cb-controls.collapsed .cb-expanded { opacity:0; pointer-events:none; transition:opacity .16s ease; }',
      '#castleBuilderSheet .cb-mini { position:absolute; top:0; left:0; right:0; height:var(--cb-collapsed); padding:0 12px calc(10px + env(safe-area-inset-bottom,0px)); opacity:0; pointer-events:none; transition:opacity .16s ease; touch-action:none; }',
      '#castleBuilderSheet .cb-controls.collapsed .cb-mini { opacity:1; pointer-events:auto; transition:opacity .24s ease .10s; }',
      '#castleBuilderSheet .cb-drag { display:flex; align-items:center; justify-content:center; width:100%; height:20px; padding:0; border:0; background:transparent; flex-shrink:0; cursor:grab; touch-action:none; -webkit-tap-highlight-color:transparent; }',
      '#castleBuilderSheet .cb-drag::before { content:""; display:block; width:38px; height:4px; border-radius:99px; background:var(--cb-ink); opacity:.22; }',
      '#castleBuilderSheet .cb-mini .cb-drag { height:17px; }',
      '#castleBuilderSheet .cb-head { padding:0 16px 6px 20px; touch-action:none; }',
      '#castleBuilderSheet .cb-x { width:34px; height:32px; padding:0; }',
      '#castleBuilderSheet .cb-sec { display:none; }',
      '#castleBuilderSheet .cb-preset-strip { padding:2px 16px 9px; touch-action:pan-x; }',
      '#castleBuilderSheet .cb-preset-chip { flex-direction:column; min-width:69px; border-radius:11px; padding:5px 8px; gap:3px; }',
      '#castleBuilderSheet .cb-tabs { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:3px; padding:1px 12px 9px; overflow:visible; touch-action:none; }',
      '#castleBuilderSheet .cb-tabs .cb-tab { padding:6px 0; font-size:11.5px; letter-spacing:0; text-align:center; white-space:nowrap; }',
      '#castleBuilderSheet .cb-body { padding:0 16px 4px; touch-action:pan-y; overscroll-behavior:contain; }',
      '#castleBuilderSheet .cb-card { padding:10px 12px; margin-bottom:8px; }',
      '#castleBuilderSheet .cb-sub-seg { margin-bottom:9px; }',
      '#castleBuilderSheet .cb-swatch-row { margin-bottom:9px; }',
      '#castleBuilderSheet .cb-slider-row { margin-bottom:6px; }',
      '#castleBuilderSheet .cb-color-row { gap:8px; }',
      '#castleBuilderSheet .cb-color-row .cb-range { min-width:40px; margin:0; }',
      '#castleBuilderSheet .cb-color-readout { width:32px; flex-shrink:0; text-align:right; font-size:11.5px; color:var(--cb-ink); opacity:.8; font-variant-numeric:tabular-nums; }',
      '#castleBuilderSheet .cb-color-side { width:50px; flex-shrink:0; display:flex; justify-content:flex-end; font-size:11px; color:var(--cb-ink); font-variant-numeric:tabular-nums; }',
      '#castleBuilderSheet .cb-foot { padding:9px 16px calc(10px + env(safe-area-inset-bottom,0px)); }',
      '#castleBuilderSheet .cb-foot button { padding:9px 14px; }',
      '#castleBuilderSheet .cb-mini-tabs { grid-template-columns:repeat(6,minmax(0,1fr)); padding:0 0 7px; }',
      '#castleBuilderSheet .cb-mini-apply { display:block; width:100%; height:34px; border:1px solid var(--cb-accent); border-radius:999px; background:var(--cb-accent); color:var(--cb-on-accent); font:inherit; font-size:13px; letter-spacing:.04em; cursor:pointer; }',
      '#castleBuilderSheet button:focus-visible { outline:2px solid var(--cb-accent); outline-offset:2px; }',
      '@media (max-width:380px) { #castleBuilderSheet .cb-tabs { display:flex; overflow-x:auto; touch-action:pan-x; } #castleBuilderSheet .cb-tabs .cb-tab { padding:6px 10px; } }',
      '@media (prefers-reduced-motion:reduce) { #castleBuilderSheet, #castleBuilderSheet * { transition:none !important; } }',
      '#castleBuilderSheet .cbp-f-land{fill:var(--p-land)} #castleBuilderSheet .cbp-s-land{stroke:var(--p-land)}',
      '#castleBuilderSheet .cbp-f-water{fill:var(--p-water)} #castleBuilderSheet .cbp-s-water{stroke:var(--p-water)}',
      '#castleBuilderSheet .cbp-f-park{fill:var(--p-park)} #castleBuilderSheet .cbp-s-park{stroke:var(--p-park)}',
      '#castleBuilderSheet .cbp-f-park2{fill:var(--p-park2)} #castleBuilderSheet .cbp-s-park2{stroke:var(--p-park2)}',
      '#castleBuilderSheet .cbp-s-parkEdge{stroke:var(--p-parkEdge)} #castleBuilderSheet .cbp-s-waterEdge{stroke:var(--p-waterEdge)} #castleBuilderSheet .cbp-f-tree{fill:var(--p-tree)} #castleBuilderSheet .cbp-s-tree{stroke:var(--p-tree)}',
      '#castleBuilderSheet .cbp-f-bldgLine{fill:var(--p-bldgLine)} #castleBuilderSheet .cbp-s-bldgLine{stroke:var(--p-bldgLine)}',
      '#castleBuilderSheet .cbp-f-bldgRoof{fill:var(--p-bldgRoof)} #castleBuilderSheet .cbp-s-minorCase{stroke:var(--p-minorCase)}',
      '#castleBuilderSheet .cbp-f-bldg3d{fill:var(--p-bldg3d)} #castleBuilderSheet .cbp-s-bldg3d{stroke:var(--p-bldg3d)}',
      '#castleBuilderSheet .cbp-f-mot{fill:var(--p-mot)} #castleBuilderSheet .cbp-s-mot{stroke:var(--p-mot)}',
      '#castleBuilderSheet .cbp-f-motCase{fill:var(--p-motCase)} #castleBuilderSheet .cbp-s-motCase{stroke:var(--p-motCase)}',
      '#castleBuilderSheet .cbp-f-major{fill:var(--p-major)} #castleBuilderSheet .cbp-s-major{stroke:var(--p-major)}',
      '#castleBuilderSheet .cbp-f-minor{fill:var(--p-minor)} #castleBuilderSheet .cbp-s-minor{stroke:var(--p-minor)}',
      '#castleBuilderSheet .cbp-f-roadCase{fill:var(--p-roadCase)} #castleBuilderSheet .cbp-s-roadCase{stroke:var(--p-roadCase)}',
      '#castleBuilderSheet .cbp-f-label{fill:var(--p-label)} #castleBuilderSheet .cbp-s-label{stroke:var(--p-label)}',
      '#castleBuilderSheet .cbp-f-halo{fill:var(--p-halo)} #castleBuilderSheet .cbp-s-halo{stroke:var(--p-halo)}',
      '#castleBuilderSheet .cbp-f-waterLabel{fill:var(--p-waterLabel)} #castleBuilderSheet .cbp-s-waterLabel{stroke:var(--p-waterLabel)}',
      '#castleBuilderSheet .cbp-f-accent{fill:var(--p-accent)} #castleBuilderSheet .cbp-s-accent{stroke:var(--p-accent)}',
      '#castleBuilderSheet .cbp-f-surface{fill:var(--p-surface)} #castleBuilderSheet .cbp-s-surface{stroke:var(--p-surface)}',
      '#castleBuilderSheet .cbp-f-routeCase{fill:var(--p-routeCase)} #castleBuilderSheet .cbp-s-routeCase{stroke:var(--p-routeCase)}',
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
    uiEl.innerHTML = "<div class=\"cb-panel\">\n<div class=\"cb-preview-wrap\" id=\"cbPreviewWrap\">\n <div id=\"cbPreviewCanvas\"></div>\n <div class=\"cb-compare-badge\" id=\"cbCompareBadge\">Original Classic</div>\n <div class=\"cb-floating\">\n  <div class=\"cb-prev-top-right\" role=\"group\" aria-label=\"Preview day or night\">\n   <button type=\"button\" id=\"cbPrevDayBtn\" data-cb-prev-mode=\"day\">Day</button>\n   <button type=\"button\" id=\"cbPrevNightBtn\" data-cb-prev-mode=\"night\">Night</button>\n  </div>\n  <button type=\"button\" class=\"cb-compare-pill\" id=\"cbCompareBtn\">Hold to compare</button>\n </div>\n</div>\n<div class=\"cb-controls\" id=\"cbControls\">\n <div class=\"cb-expanded\" id=\"cbExpanded\">\n  <button type=\"button\" class=\"cb-drag\" data-cb-sheet-toggle aria-label=\"Collapse controls\" aria-expanded=\"true\"></button>\n  <div class=\"cb-head\" data-cb-sheet-tap>\n   <div class=\"cb-head-left\"><h2 class=\"cb-title\">Map builder</h2><span class=\"cb-badge\" id=\"cbActiveBadge\"></span></div>\n   <button type=\"button\" class=\"cb-x\" id=\"cbCloseBtn\" aria-label=\"Close Map builder\">&times;</button>\n  </div>\n  <div class=\"cb-preset-strip\" id=\"cbPresetStrip\"></div>\n  <div class=\"cb-tabs\" role=\"tablist\"><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-tab=\"roads\">Roads</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-tab=\"buildings\">Buildings</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-tab=\"nature\">Nature</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-tab=\"water\">Water</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-tab=\"labels\">Labels</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-tab=\"saved\">My styles</button></div>\n  <div class=\"cb-body\" id=\"cbBody\"></div>\n  <div class=\"cb-foot\">\n   <button type=\"button\" id=\"cbUndoBtn\">Undo</button>\n   <button type=\"button\" id=\"cbResetClassicBtn\">Reset</button>\n   <button type=\"button\" class=\"cb-apply\" id=\"cbDoneBtn\">Apply to map</button>\n  </div>\n </div>\n <div class=\"cb-mini\" id=\"cbMini\" data-cb-sheet-tap aria-hidden=\"true\" inert>\n  <button type=\"button\" class=\"cb-drag\" data-cb-sheet-toggle aria-label=\"Expand controls\" aria-expanded=\"false\"></button>\n  <div class=\"cb-tabs cb-mini-tabs\" role=\"tablist\"><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-mini-tab=\"roads\">Roads</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-mini-tab=\"buildings\">Buildings</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-mini-tab=\"nature\">Nature</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-mini-tab=\"water\">Water</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-mini-tab=\"labels\">Labels</button><button type=\"button\" class=\"cb-tab\" role=\"tab\" data-cb-mini-tab=\"saved\">My styles</button></div>\n  <button type=\"button\" class=\"cb-mini-apply\" id=\"cbMiniApply\">Apply to map</button>\n </div>\n</div>\n</div>";
    document.body.appendChild(uiEl);


    uiEl.querySelector('#cbMiniApply').addEventListener('click',function(){ applyNow(true); close(); });
    uiEl.querySelectorAll('[data-cb-mini-tab]').forEach(function(btn){
      btn.addEventListener('click',function(){
        activeTab=btn.getAttribute('data-cb-mini-tab');
        renderUI();
        setSheetCollapsed(false);
      });
    });
    var controls=uiEl.querySelector('#cbControls');
    var sheetDrag=null, suppressSheetClick=false;
    function sheetTravel() {
      return Math.max(0,controls.offsetHeight-uiEl.querySelector('#cbMini').offsetHeight);
    }
    controls.addEventListener('pointerdown',function(e){
      if(e.pointerType==='mouse' && e.button!==0) return;
      suppressSheetClick=false;
      var t=e.target;
      if(!t.closest || t.closest('input,textarea,select,#cbCloseBtn')) return;
      var body=t.closest('.cb-body');
      sheetDrag={id:e.pointerId,x:e.clientX,y:e.clientY,start:sheetCollapsed?sheetTravel():0,travel:sheetTravel(),collapsed:sheetCollapsed,moved:false,time:Date.now(),body:body};
    });
    window.addEventListener('pointermove',function(e){
      if(!sheetDrag || e.pointerId!==sheetDrag.id) return;
      var d=sheetDrag, dx=e.clientX-d.x, dy=e.clientY-d.y;
      if(!d.moved) {
        if(Math.abs(dx)>10 && Math.abs(dx)>Math.abs(dy)){sheetDrag=null;return;}
        if(Math.abs(dy)<8) return;
        if(d.body && (d.body.scrollHeight>d.body.clientHeight+2)) {
          sheetDrag=null;return;
        }
        d.moved=true;
        controls.classList.add('dragging');
        try{controls.setPointerCapture(e.pointerId);}catch(err){}
      }
      var pos=Math.max(0,Math.min(d.travel,d.start+dy));
      controls.style.transform='translate3d(0,'+pos+'px,0)';
      var f=d.travel?pos/d.travel:0;
      var ex=uiEl.querySelector('#cbExpanded'), mi=uiEl.querySelector('#cbMini');
      ex.style.opacity=String(Math.max(0,1-f*1.8));
      mi.style.opacity=String(Math.min(1,Math.max(0,(f-.35)*1.8)));
      e.preventDefault();
    },{passive:false});
    function finishSheetDrag(e) {
      if(!sheetDrag || (e && e.pointerId!==sheetDrag.id)) return;
      var d=sheetDrag; sheetDrag=null;
      if(!d.moved) return;
      suppressSheetClick=true;
      var dy=e ? e.clientY-d.y : 0;
      var next=d.collapsed;
      if(dy>48) next=true;
      else if(dy< -48) next=false;
      else if(e && e.type!=='pointercancel') {
        var speed=dy/Math.max(1,Date.now()-d.time);
        if(Math.abs(speed)>.55 && Math.abs(dy)>15) next=dy>0;
      }
      controls.classList.remove('dragging');
      controls.style.transform='';
      uiEl.querySelector('#cbExpanded').style.opacity='';
      uiEl.querySelector('#cbMini').style.opacity='';
      setSheetCollapsed(next);
      setTimeout(function(){suppressSheetClick=false;},350);
    }
    window.addEventListener('pointerup',finishSheetDrag);
    window.addEventListener('pointercancel',finishSheetDrag);
    controls.addEventListener('click',function(e){
      if(suppressSheetClick){e.preventDefault();e.stopPropagation();suppressSheetClick=false;return;}
      var t=e.target;
      if(t.closest('#cbCloseBtn')) return;
      if(t.closest('[data-cb-sheet-toggle]')){setSheetCollapsed(!sheetCollapsed);return;}
      if(t.closest('[data-cb-sheet-tap]') && !t.closest('button')) setSheetCollapsed(!sheetCollapsed);
    },true);
    window.addEventListener('resize',function(){if(isOpen) fitTownPreview();});

    uiEl.querySelector('#cbCloseBtn').addEventListener('click', close);
    uiEl.querySelector('#cbDoneBtn').addEventListener('click', function() {
      applyNow(true);
      close();
    });
    uiEl.querySelector('#cbUndoBtn').addEventListener('click', undo);
    uiEl.querySelector('#cbResetClassicBtn').addEventListener('click', function() { resetToClassic(); });

    uiEl.querySelectorAll('[data-cb-prev-mode]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        previewNight = btn.getAttribute('data-cb-prev-mode') === 'night';
         uiEl.classList.toggle('cb-night-ui', previewNight); uiEl.classList.toggle('cb-day-ui', !previewNight);
        updatePreviewSvg();
        renderUI();
      });
    });

    // Press-and-hold to compare with original Classic (works on button or preview canvas)
    var startCompare = function(e) {
      if (!e.target || !e.target.closest || !e.target.closest('#cbCompareBtn')) return;
      comparingOriginal = true;
      updatePreviewSvg();
    };
    var endCompare = function() {
      if (!comparingOriginal) return;
      comparingOriginal = false;
      updatePreviewSvg();
    };
    var prevWrap = uiEl.querySelector('#cbPreviewWrap');
    prevWrap.addEventListener('pointerdown', startCompare);
    var compareBtn=uiEl.querySelector('#cbCompareBtn');
    compareBtn.addEventListener('contextmenu',function(e){e.preventDefault();});
    compareBtn.addEventListener('keydown',function(e){if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();comparingOriginal=true;updatePreviewSvg();}});
    compareBtn.addEventListener('keyup',function(e){if(e.key===' '||e.key==='Enter')endCompare();});
    window.addEventListener('pointerup', endCompare);
    window.addEventListener('pointercancel', endCompare);
    prevWrap.addEventListener('pointerleave', endCompare);

    uiEl.querySelectorAll('[data-cb-tab]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        activeTab = btn.getAttribute('data-cb-tab');
        renderUI();
      });
    });
    return uiEl;
  }

  function getActiveColorKey() {
    if (activeTab === 'roads') return subKey.roads || 'major';
    if (activeTab === 'buildings') return 'bldg';
    if (activeTab === 'nature') return subKey.nature || 'park';
    if (activeTab === 'water') return 'water';
    if (activeTab === 'labels') return 'label';
    return 'major';
  }

  function getCurrentElementHex(key) {
    var p = resolvePaletteForState(activeState, previewNight);
    return normHex(p[key] || '#888888');
  }

  var pendingColorFrame = 0, pendingColorJob = null, applyingColorSlider = false;
  function flushColorSlider(inFrame) {
    if (pendingColorFrame) {
      cancelAnimationFrame(pendingColorFrame);
      pendingColorFrame = 0;
    }
    var job = pendingColorJob;
    pendingColorJob = null;
    if (!job) return;
    applyingColorSlider = true;
    try { job(); } finally { applyingColorSlider = false; }
    if (inFrame === true && pendingRaf) {
      cancelAnimationFrame(pendingRaf);
      pendingRaf = 0;
      if (isOpen) updatePreviewSvg();
      applyNow(false);
    }
  }
  function queueColorSlider(job) {
    pendingColorJob = job;
    if (!pendingColorFrame) {
      pendingColorFrame = requestAnimationFrame(function() {
        pendingColorFrame = 0;
        flushColorSlider(true);
      });
    }
  }

  function hueNumber(h) { return Math.round(((h % 360) + 360) % 360) % 360; }

  function updateSwatchSelection(hex) {
    if (!uiEl) return;
    uiEl.querySelectorAll('[data-cb-swatch]').forEach(function(btn) {
      var on = normHex(btn.getAttribute('data-cb-swatch')) === normHex(hex);
      btn.classList.toggle('on', on);
    });
  }

  function setHueDisplay(h) {
    var out = uiEl && uiEl.querySelector('#cbHueVal');
    var v = hueNumber(h);
    if (out) out.textContent = v + '°';
    var inp = uiEl && uiEl.querySelector('#cbHueRange');
    if (inp) inp.setAttribute('aria-valuetext', v + ' degrees');
  }

  function showColorReset(show) {
    var btn = uiEl && uiEl.querySelector('#cbClearOvBtn');
    if (!btn) return;
    btn.style.visibility = show ? 'visible' : 'hidden';
    btn.disabled = !show;
    btn.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  function updatePickerVisuals() {
    if (!uiEl) return;
    var key = getActiveColorKey();
    var hex = getCurrentElementHex(key), o = hexToOklch(hex);
    var hexEl = uiEl.querySelector('#cbHexVal');
    if (hexEl) hexEl.textContent = hex;
    var lSlider = uiEl.querySelector('#cbLightRange');
    if (lSlider) {
      lSlider.style.background = lightGradient(key, hex);
      if (!applyingColorSlider) {
        lSlider.value = sliderFromColor(hex, key, previewNight);
        var hSlider = uiEl.querySelector('#cbHueRange');
        if (hSlider) hSlider.value = hueNumber(o[2]);
        setHueDisplay(o[2]);
        pickerSyncCount++;
      }
      updateLightReadout();
    }
    showColorReset(!!(activeState && activeState.overrides && activeState.overrides[key]));
    updateSwatchSelection(hex);
    var undoBtn = uiEl.querySelector('#cbUndoBtn');
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    var badge = uiEl.querySelector('#cbActiveBadge');
    if (badge) badge.textContent = activeState ? (activeState.name || (PRESET_MAP[activeState.preset] ? PRESET_MAP[activeState.preset].name : 'Custom')) : 'Classic';
  }
  var pickerSyncCount = 0;

  // mbcolors: the Lightness readout always shows the slider position, live.
  function updateLightReadout() {
    if (!uiEl) return;
    var lSlider = uiEl.querySelector('#cbLightRange');
    var out = uiEl.querySelector('#cbLightVal');
    if (lSlider && out) {
      var value = Math.round(Number(lSlider.value));
      out.textContent = value + '%';
      lSlider.setAttribute('aria-valuetext', value + '%');
    }
  }

  function lightGradient(key, hex) {
    var o = hexToOklch(hex), rg = lightnessRange(key, previewNight);
    var stops = [];
    for (var i = 0; i <= 4; i++) {
      var L = rg[0] + (rg[1] - rg[0]) * i / 4;
      stops.push(oklchToHex(L, chromaAtLightness(o[1], o[0], L), o[2]) + ' ' + (i * 25) + '%');
    }
    return 'linear-gradient(90deg, ' + stops.join(', ') + ')';
  }

  var cachedHueGradient = '';
  function hueGradient() {
    if (!cachedHueGradient) {
      var stops = [];
      for (var i = 0; i <= 12; i++) {
        stops.push(oklchToHex(0.73, 0.14, i * 30) + ' ' + (i * 100 / 12).toFixed(2) + '%');
      }
      cachedHueGradient = 'linear-gradient(90deg, ' + stops.join(', ') + ')';
    }
    return cachedHueGradient;
  }

  function renderColorControlsHtml(key) {
    var curHex = getCurrentElementHex(key);
    var o = hexToOklch(curHex);
    var swList = SWATCHES[key] || SWATCHES.major;
    var hasOv = !!(activeState && activeState.overrides && activeState.overrides[key]);
    var pos = sliderFromColor(curHex, key, previewNight);
    var hue = hueNumber(o[2]);
    var swatches = swList.map(function(sw) {
      var shown = swatchForMode(sw, key, previewNight);
      var act = shown === curHex || normHex(sw) === curHex;
      return '<button type="button" class="cb-sw' + (act ? ' on' : '') + '" data-cb-swatch="' + shown + '" style="background:' + shown + '" aria-label="Color ' + shown + '"></button>';
    }).join('');
    return [
      '<div class="cb-swatch-row">' + swatches + '</div>',
      '<div class="cb-slider-row cb-color-row"><label class="cb-slider-lbl" for="cbHueRange">Hue</label><input type="range" class="cb-range hue" id="cbHueRange" min="0" max="359" step="1" value="' + hue + '" aria-valuetext="' + hue + ' degrees" style="background:' + hueGradient() + '"><span class="cb-color-readout" id="cbHueVal">' + hue + '°</span><span class="cb-color-side" id="cbHexVal">' + curHex + '</span></div>',
      '<div class="cb-slider-row cb-color-row"><label class="cb-slider-lbl" for="cbLightRange">Lightness</label><input type="range" class="cb-range" id="cbLightRange" min="0" max="100" step="1" value="' + pos + '" aria-valuetext="' + pos + '%" style="background:' + lightGradient(key, curHex) + '">' +
        '<span class="cb-color-readout" id="cbLightVal">' + pos + '%</span>' +
        '<span class="cb-color-side"><button type="button" class="cb-row-act" id="cbClearOvBtn" aria-label="Reset this color" style="height:24px;font-size:10.5px;padding:0 6px;visibility:' + (hasOv ? 'visible' : 'hidden') + ';"' + (hasOv ? '' : ' disabled') + ' aria-hidden="' + (hasOv ? 'false' : 'true') + '">Reset</button></span></div>'
    ].join('');
  }

  function wireColorControls(body, key) {
    var base = hexToOklch(getCurrentElementHex(key));
    var curL = base[0], curC = base[1], curH = base[2];
    var anchorL = curL, anchorC = curC;
    var seenSync = pickerSyncCount;
    body.querySelectorAll('[data-cb-swatch]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        setElementColor(key, btn.getAttribute('data-cb-swatch'), true);
        renderUI();
      });
    });
    var hueInp = body.querySelector('#cbHueRange');
    var lightInp = body.querySelector('#cbLightRange');
    var gesture = { recorded: false, target: null };
    var onSlide = function(e) {
      if (seenSync !== pickerSyncCount) {
        var fresh = hexToOklch(getCurrentElementHex(key));
        curL = anchorL = fresh[0]; curC = anchorC = fresh[1]; curH = fresh[2];
        seenSync = pickerSyncCount;
      }
      var target = e.currentTarget || e.target;
      if (gesture.target && gesture.target !== target) {
        flushColorSlider();
        gesture = { recorded: false, target: target };
      }
      gesture.target = target;
      if (target === lightInp) {
        var pct = Math.max(0, Math.min(100, Number(lightInp.value)));
        var rg = lightnessRange(key, previewNight);
        curL = rg[0] + (rg[1] - rg[0]) * pct / 100;
        curC = chromaAtLightness(anchorC, anchorL, curL);
      } else {
        curH = Number(hueInp.value);
        // A neutral color needs a little chroma before a hue change can be seen.
        if (curC < 0.003) {
          curC = darkCharacter(previewNight) ? 0.045 : 0.055;
          anchorC = curC; anchorL = curL;
        }
      }
      var next = oklchToHex(curL, curC, curH);
      var g = gesture;
      updateLightReadout();
      setHueDisplay(Number(hueInp.value));
      var hexEl = uiEl.querySelector('#cbHexVal');
      if (hexEl) hexEl.textContent = next;
      queueColorSlider(function() {
        setElementColor(key, next, !g.recorded);
        g.recorded = true;
      });
    };
    var onEnd = function() {
      flushColorSlider();
      gesture = { recorded: false, target: null };
    };
    [hueInp, lightInp].forEach(function(inp) {
      if (!inp) return;
      inp.addEventListener('input', onSlide);
      inp.addEventListener('change', onEnd);
    });
    var clr = body.querySelector('#cbClearOvBtn');
    if (clr) clr.addEventListener('click', function() { clearElementColor(key); });
  }

  function renderUI() {
    flushColorSlider();
    if (!uiEl) return;
    queueMicrotask(function(){
      var b=uiEl && uiEl.querySelector('#cbBody');
      if(b) b.style.touchAction=b.scrollHeight>b.clientHeight+2?'pan-y':'none';
    });
    var activePresetId = activeState ? activeState.preset : 'classic';
    var badge = uiEl.querySelector('#cbActiveBadge');
    if (badge) badge.textContent = activeState ? (activeState.name || (PRESET_MAP[activePresetId] ? PRESET_MAP[activePresetId].name : 'Custom')) : 'Classic';

    uiEl.querySelector('#cbPrevDayBtn').classList.toggle('on', !previewNight);
    uiEl.querySelector('#cbPrevNightBtn').classList.toggle('on', previewNight);
    uiEl.querySelector('#cbUndoBtn').disabled = undoStack.length === 0;

    // Preset strip
    var strip = uiEl.querySelector('#cbPresetStrip');
    strip.innerHTML = PRESETS.map(function(pr) {
      var pal = pr[previewNight ? 'night' : 'day'];
      var isAct = (!activeState && pr.id === 'classic') || (activeState && activeState.preset === pr.id);
      return '<button type="button" class="cb-preset-chip' + (isAct ? ' on' : '') + '" data-cb-preset="' + pr.id + '">' +
        '<div class="cb-swatch-bar"><span style="background:' + pal.land + '"></span><span style="background:' + pal.water + '"></span><span style="background:' + pal.park + '"></span><span style="background:' + pal.mot + '"></span></div>' +
        '<span class="cb-preset-name">' + escHtml(pr.name) + '</span>' +
      '</button>';
    }).join('');
    strip.querySelectorAll('[data-cb-preset]').forEach(function(btn) {
      btn.addEventListener('click', function() { selectPreset(btn.getAttribute('data-cb-preset')); });
    });

    uiEl.querySelectorAll('[data-cb-tab]').forEach(function(btn) {
      var on = btn.getAttribute('data-cb-tab') === activeTab;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    uiEl.querySelectorAll('[data-cb-mini-tab]').forEach(function(btn) {
      var on=btn.getAttribute('data-cb-mini-tab')===activeTab;
      btn.classList.toggle('on',on);
      btn.setAttribute('aria-selected',on?'true':'false');
    });

    var body = uiEl.querySelector('#cbBody');
    var roadScale = activeState && typeof activeState.roadScale === 'number' ? activeState.roadScale : 1;
    var bldgOp = activeState && typeof activeState.bldgOpacity === 'number' ? activeState.bldgOpacity : 0.72;
    var density = activeState && activeState.labelDensity ? activeState.labelDensity : 'normal';

    if (activeTab === 'roads') {
      var rk = subKey.roads || 'major';
      body.innerHTML = '<div class="cb-card">' +
        '<div class="cb-sub-seg"><button type="button" data-cb-sub="major" class="' + (rk === 'major' ? 'on' : '') + '">Major &amp; highway</button><button type="button" data-cb-sub="minor" class="' + (rk === 'minor' ? 'on' : '') + '">Minor streets</button></div>' +
        renderColorControlsHtml(rk) +
      '</div><div class="cb-card">' +
        '<div class="cb-slider-row"><span class="cb-slider-lbl">Road width</span><input type="range" class="cb-range" id="cbRoadScale" min="0.6" max="1.8" step="0.05" value="' + roadScale + '"><span class="cb-slider-val" id="cbRoadScaleVal">' + roadScale.toFixed(2) + 'x</span></div>' +
      '</div>';
      body.querySelectorAll('[data-cb-sub]').forEach(function(b) { b.addEventListener('click', function() { subKey.roads = b.getAttribute('data-cb-sub'); renderUI(); }); });
      wireColorControls(body, rk);
      var rInp = body.querySelector('#cbRoadScale'), rVal = body.querySelector('#cbRoadScaleVal'), rRec = false;
      rInp.addEventListener('input', function() { var v = Number(rInp.value); rVal.textContent = v.toFixed(2) + 'x'; setRoadScale(v, !rRec); rRec = true; });
      rInp.addEventListener('change', function() { rRec = false; });
      return;
    }

    if (activeTab === 'buildings') {
      body.innerHTML = '<div class="cb-card">' + renderColorControlsHtml('bldg') + '</div>' +
        '<div class="cb-card"><div class="cb-slider-row"><span class="cb-slider-lbl">Opacity</span><input type="range" class="cb-range" id="cbBldgOp" min="0" max="1" step="0.05" value="' + bldgOp + '"><span class="cb-slider-val" id="cbBldgOpVal">' + Math.round(bldgOp * 100) + '%</span></div></div>';
      wireColorControls(body, 'bldg');
      var bInp = body.querySelector('#cbBldgOp'), bVal = body.querySelector('#cbBldgOpVal'), bRec = false;
      bInp.addEventListener('input', function() { var v = Number(bInp.value); bVal.textContent = Math.round(v * 100) + '%'; setBldgOpacity(v, !bRec); bRec = true; });
      bInp.addEventListener('change', function() { bRec = false; });
      return;
    }

    if (activeTab === 'nature') {
      var nk = subKey.nature || 'park';
      body.innerHTML = '<div class="cb-card">' +
        '<div class="cb-sub-seg"><button type="button" data-cb-sub="park" class="' + (nk === 'park' ? 'on' : '') + '">Parks &amp; green</button><button type="button" data-cb-sub="land" class="' + (nk === 'land' ? 'on' : '') + '">Land &amp; ground</button></div>' +
        renderColorControlsHtml(nk) +
      '</div>';
      body.querySelectorAll('[data-cb-sub]').forEach(function(b) { b.addEventListener('click', function() { subKey.nature = b.getAttribute('data-cb-sub'); renderUI(); }); });
      wireColorControls(body, nk);
      return;
    }

    if (activeTab === 'water') {
      body.innerHTML = '<div class="cb-card">' + renderColorControlsHtml('water') + '</div>';
      wireColorControls(body, 'water');
      return;
    }

    if (activeTab === 'labels') {
      body.innerHTML = '<div class="cb-card">' + renderColorControlsHtml('label') + '</div>' +
        '<div class="cb-card"><div class="cb-slider-row"><span class="cb-slider-lbl">Density</span><div class="cb-seg" role="radiogroup" aria-label="Label density">' +
          '<button type="button" data-cb-density="fewer" class="' + (density === 'fewer' ? 'on' : '') + '">Fewer</button>' +
          '<button type="button" data-cb-density="normal" class="' + (density === 'normal' ? 'on' : '') + '">Normal</button>' +
          '<button type="button" data-cb-density="more" class="' + (density === 'more' ? 'on' : '') + '">More</button>' +
        '</div></div></div>';
      wireColorControls(body, 'label');
      body.querySelectorAll('[data-cb-density]').forEach(function(b) { b.addEventListener('click', function() { setLabelDensity(b.getAttribute('data-cb-density')); }); });
      return;
    }

    if (activeTab === 'saved') {
      var list = loadSavedStyles();
      var rowsHtml = !list.length
        ? '<div class="cb-empty">No saved styles yet. Name your look above to keep it.</div>'
        : '<div class="cb-saved-list">' + list.map(function(item) {
            var isAct = activeState && activeState.savedId === item.id;
            var dots = (item.swatches || ['#F4F0E8','#CDD1C6','#E5E3D8','#B8B1A5']).slice(0, 4).map(function(c) { return '<span style="background:' + escHtml(c) + '"></span>'; }).join('');
            if (renamingId === item.id) {
              return '<div class="cb-saved-row' + (isAct ? ' on' : '') + '"><input type="text" class="cb-inline-rename" id="cbRenameInput" value="' + escHtml(item.name) + '" maxlength="32"><button type="button" class="cb-row-act" data-cb-rename-ok="' + escHtml(item.id) + '">Save</button><button type="button" class="cb-row-act" data-cb-rename-cancel="1">Cancel</button></div>';
            }
            var pName = PRESET_MAP[item.preset] ? PRESET_MAP[item.preset].name : 'Custom';
            return '<div class="cb-saved-row' + (isAct ? ' on' : '') + '">' +
              '<button type="button" class="cb-saved-apply" data-cb-apply="' + escHtml(item.id) + '"><div class="cb-mini-dots">' + dots + '</div><div style="min-width:0"><div class="cb-saved-name">' + escHtml(item.name) + '</div><div class="cb-saved-sub">' + escHtml(pName) + '</div></div></button>' +
              '<button type="button" class="cb-row-act" data-cb-rename="' + escHtml(item.id) + '">Rename</button>' +
              '<button type="button" class="cb-row-act" data-cb-delete="' + escHtml(item.id) + '">Delete</button>' +
            '</div>';
          }).join('') + '</div>';

      body.innerHTML = '<div class="cb-save-bar"><input type="text" class="cb-input" id="cbStyleNameInput" placeholder="Name this style..." maxlength="32"><button type="button" class="cb-save-btn" id="cbSaveStyleBtn"' + (list.length >= MAX_SAVED_STYLES ? ' disabled' : '') + '>Save (' + list.length + '/' + MAX_SAVED_STYLES + ')</button></div>' + rowsHtml;
      var nameInp = body.querySelector('#cbStyleNameInput');
      var doSave = function() { var r = saveCurrentStyle(nameInp.value); if (r.ok) nameInp.value = ''; };
      body.querySelector('#cbSaveStyleBtn').addEventListener('click', doSave);
      nameInp.addEventListener('keydown', function(e) { if (e.key === 'Enter') doSave(); });
      body.querySelectorAll('[data-cb-apply]').forEach(function(b) { b.addEventListener('click', function() { applySavedStyle(b.getAttribute('data-cb-apply')); }); });
      body.querySelectorAll('[data-cb-rename]').forEach(function(b) { b.addEventListener('click', function() { renamingId = b.getAttribute('data-cb-rename'); renderUI(); var ri = uiEl.querySelector('#cbRenameInput'); if (ri) { ri.focus(); ri.select(); } }); });
      body.querySelectorAll('[data-cb-rename-ok]').forEach(function(b) { b.addEventListener('click', function() { var ri = uiEl.querySelector('#cbRenameInput'); var id = b.getAttribute('data-cb-rename-ok'); renamingId = null; if (ri) renameSavedStyle(id, ri.value); else renderUI(); }); });
      body.querySelectorAll('[data-cb-rename-cancel]').forEach(function() { renamingId = null; renderUI(); });
      body.querySelectorAll('[data-cb-delete]').forEach(function(b) { b.addEventListener('click', function() { deleteSavedStyle(b.getAttribute('data-cb-delete')); }); });
    }
  }

  function open(tab) {
    if (typeof closeRoutePanel === 'function') { try { closeRoutePanel(); } catch (e) {} }
    buildSheet();
    previewNight = document.body.classList.contains('night');
     uiEl.classList.toggle('cb-night-ui', previewNight); uiEl.classList.toggle('cb-day-ui', !previewNight);
    if (tab && ['roads','buildings','nature','water','labels','saved'].indexOf(tab) !== -1) activeTab = tab;
    else if (tab === 'presets' || tab === 'customize') activeTab = 'roads';
    isOpen = true;
    comparingOriginal = false;
    setSheetCollapsed(false);
    updatePreviewSvg();
    fitTownPreview();
    renderUI();
    document.body.classList.add('cb-editor-open');
    requestAnimationFrame(function() { if (uiEl) uiEl.classList.add('open'); });
  }

  function close() {
    flushColorSlider();
    isOpen = false;
    renamingId = null;
    comparingOriginal = false;
    document.body.classList.remove('cb-editor-open');
    if (uiEl) uiEl.classList.remove('open');
  }

  activeState = loadActiveFromStorage();
  syncLabelDensity();
  syncMenuSubtitle();
  if (activeState && typeof mapReady !== 'undefined' && mapReady) applyNow(true);

  window.CastleBuilder = {
    _loaded: true,
    PRESETS: PRESETS,
    open: open,
    close: close,
    isOpen: function() { return isOpen; },
    isActive: function() { return !!activeState; },
    getActiveState: function() { return cloneState(activeState); },
    getActivePalette: getResolvedPalette,
    applyMap: applyMap,
    selectPreset: selectPreset,
    setElementColor: setElementColor,
    clearElementColor: clearElementColor,
    setRoadScale: setRoadScale,
    setBldgOpacity: setBldgOpacity,
    setLabelDensity: setLabelDensity,
    undo: undo,
    canUndo: function() { return undoStack.length > 0; },
    setPreviewNight: function(n) { previewNight = !!n; if (uiEl)  uiEl.classList.toggle('cb-night-ui', previewNight); uiEl.classList.toggle('cb-day-ui', !previewNight); if (isOpen) { updatePreviewSvg(); renderUI(); } },
    setCompareOriginal: function(c) { comparingOriginal = !!c; if (isOpen) updatePreviewSvg(); },
    resetToClassic: resetToClassic,
    clearActive: clearActive,
    saveCurrentStyle: saveCurrentStyle,
    applySavedStyle: applySavedStyle,
    renameSavedStyle: renameSavedStyle,
    deleteSavedStyle: deleteSavedStyle,
    getSavedStyles: loadSavedStyles,
    setCollapsed: setSheetCollapsed,
    isCollapsed: function() { return sheetCollapsed; },
    setTab: function(t) { activeTab = t; if (isOpen) renderUI(); },
    renderUI: renderUI
  };
})();
