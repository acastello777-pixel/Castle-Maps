/* Castle Maps — driving game car roster (top-down vector art).
   Loaded before castle-drive.js. Exposes window.CastleCars.
   Sprite units: about 9.8 units = 1 m (matches the original garage models).
   Front of every car points to -y. */
(function () {
  'use strict';
  if (window.CastleCars) return;

  // len/wid: real metres (len drives on-screen scale). w/h: sprite footprint incl. tyres/wings.
  // hit: collision box in metres. lamps/tails: lamp centres in sprite units.
  var CARS = {
    sports:  { id: 'sports',  name: 'Sports car',          note: 'Quick and agile',
               len: 4.5, wid: 1.85, w: 21, h: 44, z: 5.5, cab: 5, front: -9, back: 12,
               speed: 1, accel: 1, turn: 1, grip: 1,
               hit: { len: 4.5, wid: 1.85 }, lamps: [[-6.6, -19.6], [6.6, -19.6]], tails: [[-6.4, 20.6], [6.4, 20.6]], defaultPaint: 'silver' },
    monster: { id: 'monster', name: 'Monster truck',       note: 'Big tyres, steady and tough',
               len: 5.3, wid: 2.9, w: 34, h: 52, z: 13, cab: 8, front: -8, back: 10,
               speed: .84, accel: .8, turn: .78, grip: 1.15,
               hit: { len: 5.3, wid: 2.9 }, lamps: [[-6.2, -24.4], [6.2, -24.4]], tails: [[-8.6, 24.2], [8.6, 24.2]], defaultPaint: 'red' },
    kart:    { id: 'kart',    name: 'Go-kart',             note: 'Tiny, light and nimble',
               len: 2.1, wid: 1.35, w: 17, h: 27, z: 3, cab: 4, front: -6, back: 6,
               speed: .72, accel: 1.05, turn: 1.3, grip: 1.05,
               hit: { len: 2.1, wid: 1.35 }, lamps: [[-3.2, -12.2], [3.2, -12.2]], tails: [[-3.4, 12.4], [3.4, 12.4]], defaultPaint: 'gold' },
    race:    { id: 'race',    name: 'Supercar',            note: 'Sharp, low and very fast',
               len: 4.8, wid: 2.03, w: 23, h: 47, z: 4.5, cab: 4, front: -8, back: 12,
               speed: 1, accel: 1.18, turn: 1.02, grip: 1.08,
               hit: { len: 4.8, wid: 2.03 }, lamps: [[-7.2, -17.2], [7.2, -17.2]], tails: [[-6.8, 22.2], [6.8, 22.2]], defaultPaint: 'gold' },
    classic: { id: 'classic', name: 'Classic convertible', note: 'Smooth and relaxed',
               len: 4.5, wid: 1.81, w: 21, h: 45, z: 5.5, cab: 4, front: -8, back: 13,
               speed: .9375, accel: .91, turn: 1.10, grip: .88,
               hit: { len: 4.5, wid: 1.81 }, lamps: [[-6.6, -20.8], [6.6, -20.8]], tails: [[-6.6, 21.2], [6.6, 21.2]], defaultPaint: 'ivory' },
    muscle:  { id: 'muscle',  name: 'Muscle car',          note: 'Fast and playful in corners',
               len: 4.0, wid: 1.75, w: 22, h: 41, z: 5, cab: 3, front: -6, back: 11,
               speed: 1, accel: 1.12, turn: .91, grip: .57,
               hit: { len: 4.0, wid: 1.9 }, lamps: [[-6.3, -17.6], [6.3, -17.6]], tails: [[-5.2, 19.4], [5.2, 19.4]], defaultPaint: 'blue' }
  };
  var ORDER = ['sports', 'monster', 'kart', 'race', 'classic', 'muscle'];
  // Saved choices from the old five-car garage map onto the new roster.
  var LEGACY = { coupe: 'sports', suv: 'monster', pickup: 'monster', convertible: 'classic', muscle: 'muscle' };

  function resolve(id) {
    if (id && Object.prototype.hasOwnProperty.call(CARS, id)) return id;
    if (id && LEGACY[id]) return LEGACY[id];
    return 'sports';
  }

  function shade(hex, amount) {
    if (!hex || hex.charAt(0) !== '#') return hex;
    var n = parseInt(hex.slice(1), 16);
    var out = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
    });
    return 'rgb(' + out.join(',') + ')';
  }

  /* ---------- path helpers (sprite units, front = -y) ---------- */
  // pts: [x, y] or [x, y, 'L'] for a straight segment ending there. Smooth closed curve otherwise.
  function trace(ctx, pts, P, z) {
    var n = pts.length;
    function q(p) { return P(p[0], p[1], z); }
    ctx.beginPath();
    var s = q(pts[0]);
    ctx.moveTo(s[0], s[1]);
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      var a = q(p1), b = q(p2);
      if (p2[2] === 'L' || p1[2] === 'L' && false) { ctx.lineTo(b[0], b[1]); continue; }
      var c0 = q(p0), c3 = q(p3);
      var k = 1 / 6;
      ctx.bezierCurveTo(a[0] + (b[0] - c0[0]) * k, a[1] + (b[1] - c0[1]) * k,
                        b[0] - (c3[0] - a[0]) * k, b[1] - (c3[1] - a[1]) * k, b[0], b[1]);
    }
    ctx.closePath();
  }
  // Mirror a right-half outline (front centre -> right side -> rear centre) into a full outline.
  function mirror(half) {
    var full = half.slice();
    for (var i = half.length - 2; i >= 1; i--) full.push([-half[i][0], half[i][1], half[i][2]]);
    return full;
  }

  function draw(ctx, cx, cy, kind, color, pitch, scale, doorOpenAmt, blinkPower, preview, env) {
    kind = resolve(kind);
    var v = CARS[kind];
    env = env || {};
    var night = !!env.night;
    var braking = !!env.braking && !preview;
    var t = Math.max(0, Math.min(1, (pitch || 0) / 57));
    var flat = 1 - .43 * t, lift = .88 * t;
    var h = v.h, w = v.w;
    function P(x, y, z) {
      var persp = 1 + (y / h) * .23 * t;
      return [x * persp, y * flat - (z || 0) * lift];
    }
    var ink = night ? 'rgba(255,244,214,.30)' : 'rgba(25,20,15,.40)';
    var glass = night ? '#1B1D1E' : '#232A2E';
    var glassHi = 'rgba(210,225,232,.22)';
    var chrome = '#CFCBC0';
    var tyre = '#161413';

    function fill(pts, style, stroke, lw, z, straight) {
      if (straight) {
        ctx.beginPath();
        pts.forEach(function (p, i) { var a = P(p[0], p[1], p[2] != null && typeof p[2] === 'number' ? p[2] : z); if (i) ctx.lineTo(a[0], a[1]); else ctx.moveTo(a[0], a[1]); });
        ctx.closePath();
      } else trace(ctx, pts, P, z);
      ctx.lineJoin = 'round';
      if (style) { ctx.fillStyle = style; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || .6; ctx.stroke(); }
    }
    function poly(pts, style, stroke, lw) { fill(pts, style, stroke, lw, 0, true); }
    function line(pts, stroke, lw, z) {
      ctx.beginPath();
      pts.forEach(function (p, i) { var a = P(p[0], p[1], z); if (i) ctx.lineTo(a[0], a[1]); else ctx.moveTo(a[0], a[1]); });
      ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
    }
    function ellipse(x, y, rx, ry, style, stroke, lw, z) {
      var c = P(x, y, z);
      ctx.beginPath();
      ctx.ellipse(c[0], c[1], Math.max(.1, rx), Math.max(.1, ry * flat), 0, 0, Math.PI * 2);
      if (style) { ctx.fillStyle = style; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || .5; ctx.stroke(); }
    }
    function rrect(x0, y0, x1, y1, r, style, stroke, lw, z) {
      var a = P(x0, y0, z), b = P(x1, y1, z);
      ctx.beginPath();
      ctx.moveTo(a[0] + r, a[1]); ctx.lineTo(b[0] - r, a[1]); ctx.quadraticCurveTo(b[0], a[1], b[0], a[1] + r);
      ctx.lineTo(b[0], b[1] - r); ctx.quadraticCurveTo(b[0], b[1], b[0] - r, b[1]);
      ctx.lineTo(a[0] + r, b[1]); ctx.quadraticCurveTo(a[0], b[1], a[0], b[1] - r);
      ctx.lineTo(a[0], a[1] + r); ctx.quadraticCurveTo(a[0], a[1], a[0] + r, a[1]);
      ctx.closePath();
      if (style) { ctx.fillStyle = style; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || .5; ctx.stroke(); }
    }
    function bodyGrad(pts, z, base) {
      var top = P(0, -h / 2, z), bot = P(0, h / 2, z);
      var g = ctx.createLinearGradient(top[0] - w * .4, top[1], bot[0] + w * .4, bot[1] + .01);
      g.addColorStop(0, shade(base, .26));
      g.addColorStop(.45, shade(base, .06));
      g.addColorStop(1, shade(base, -.14));
      return g;
    }
    // Extruded body: dark lower shell, then the top shell lifted by z (shows rear/side depth when tilted).
    function body(pts, z, base, straight) {
      fill(pts, shade(base, -.48), null, 0, 0, straight);
      if (t > .01) {
        // side band between ground shell and top shell
        fill(pts, shade(base, -.34), null, 0, z * .5, straight);
      }
      fill(pts, bodyGrad(pts, z, base), ink, .7, z, straight);
    }
    function wheel(x, y, ww, wl, z) {
      rrect(x - ww / 2, y - wl / 2, x + ww / 2, y + wl / 2, Math.min(ww, wl) * .35, tyre, null, 0, 0);
      if (t > .01) rrect(x - ww / 2, y - wl / 2, x + ww / 2, y + wl / 2, Math.min(ww, wl) * .35, '#242120', null, 0, (z || 1.2));
    }
    function seat(x, y, sw, sl, z, col) {
      rrect(x - sw / 2, y - sl / 2, x + sw / 2, y + sl / 2, 1.2, col, 'rgba(0,0,0,.25)', .4, z);
      rrect(x - sw / 2, y + sl / 2 - .4, x + sw / 2, y + sl / 2 + 2.2, .8, shade(col, -.18), null, 0, z);
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Soft ground shadow.
    ctx.save();
    var sc = P(1.5 + 2 * t, 1.5 + 2 * t, 0);
    ctx.translate(sc[0], sc[1]);
    ctx.scale(w * .62, h * .56 * flat + 2 * t);
    var sh = ctx.createRadialGradient(0, 0, .1, 0, 0, 1);
    sh.addColorStop(0, night ? 'rgba(0,0,0,.70)' : 'rgba(20,16,12,.38)');
    sh.addColorStop(.6, night ? 'rgba(0,0,0,.38)' : 'rgba(20,16,12,.20)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    var zb = v.z;
    var headCol = blinkPower > .2 ? '#FFF9E0' : (night ? '#FFF2C6' : '#EFE6CC');
    var tailCol = braking ? (night ? '#FF2020' : '#F02D24') : (night ? '#C41818' : '#8C221E');

    function headGlow(x, y, r) {
      if (!(night || blinkPower > .2)) return;
      var c = P(x, y, zb);
      var g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
      g.addColorStop(0, 'rgba(255,244,205,' + (night ? .55 : .35) + ')');
      g.addColorStop(1, 'rgba(255,244,205,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.fill();
    }
    function tailGlow(x, y) {
      if (!(braking || night)) return;
      var c = P(x, y, zb);
      var r = braking ? (night ? 8 : 5) : 5;
      var g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
      g.addColorStop(0, braking ? (night ? 'rgba(255,25,20,.65)' : 'rgba(255,30,20,.25)') : 'rgba(210,20,15,.28)');
      g.addColorStop(1, 'rgba(255,20,15,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.fill();
    }
    function door(hx, hy, len, base) {
      if (!(doorOpenAmt > .01)) return;
      var a = doorOpenAmt * .96;
      var dx = -Math.sin(a) * len, dy = Math.cos(a) * len;
      poly([[hx, hy, 2], [hx + dx, hy + dy, 2], [hx + dx, hy + dy, zb + 1.5], [hx, hy, zb + 1.5]], shade(base, .08), shade(base, -.35), .8);
    }
    function mirrors(x, y, base) {
      for (var s = -1; s <= 1; s += 2) ellipse(s * x, y, 1.5, 1.0, shade(base, .05), ink, .4, zb + .6);
    }

    /* ======================= SPORTS CAR (round modern coupe) ======================= */
    if (kind === 'sports') {
      var sp = mirror([[0, -22], [5.2, -21.6], [8.4, -19.4], [9.6, -14], [9.4, -6], [9.2, 2], [9.9, 9], [10.1, 15], [9.2, 20], [6.4, 21.8, 'L'], [0, 22, 'L']]);
      [[-1, -13.5], [1, -13.5], [-1, 13], [1, 13]].forEach(function (p) { wheel(p[0] * 9.2, p[1], 3.2, 8.4); });
      door(-9.3, -7, 10, color);
      body(sp, zb, color);
      // Rear haunch shading
      for (var s1 = -1; s1 <= 1; s1 += 2) ellipse(s1 * 7.6, 13, 1.8, 6, shade(color, .10), null, 0, zb + .05);
      // Bonnet crease lines
      line([[-3.2, -20.5], [-2.6, -10]], 'rgba(255,255,255,.16)', .5, zb + .05);
      line([[3.2, -20.5], [2.6, -10]], 'rgba(255,255,255,.16)', .5, zb + .05);
      // Cabin: windscreen, roof, rear glass
      var cab = mirror([[0, -9.2], [6.6, -8.4], [7.2, -3], [6.9, 6], [5.8, 12.5], [0, 13.6]]);
      fill(cab, glass, ink, .5, zb + .1);
      var roof = mirror([[0, -2.4], [5.4, -2.2], [5.6, 5.4], [4.6, 8.6], [0, 9.2]]);
      fill(roof, bodyGrad(roof, zb + 4.5, color), shade(color, -.25), .5, zb + 4.5);
      line([[-5.2, 10.4], [0, 11.6], [5.2, 10.4]], glassHi, .6, zb + .1);
      // Rear engine-lid louvres
      for (var lv = 0; lv < 3; lv++) line([[-3.6, 15.6 + lv * 1.5], [3.6, 15.6 + lv * 1.5]], 'rgba(0,0,0,.22)', .5, zb + .05);
      mirrors(10.2, -6.6, color);
      // Round headlights in the front corners
      v.lamps.forEach(function (l) { headGlow(l[0], l[1], 4.2); ellipse(l[0], l[1], 2.3, 2.6, headCol, 'rgba(60,50,30,.45)', .45, zb + .1); });
      // Full-width rear light strip
      rrect(-8.2, 20.2, 8.2, 21.4, .5, tailCol, null, 0, zb + .1);
      v.tails.forEach(function (l) { tailGlow(l[0], l[1]); });
    }

    /* ======================= MONSTER TRUCK ======================= */
    if (kind === 'monster') {
      // Oversized tyres that stick out past the body
      [[-1, -15], [1, -15], [-1, 15], [1, 15]].forEach(function (p) {
        var x = p[0] * 12.6, y = p[1];
        rrect(x - 4.4, y - 8.2, x + 4.4, y + 8.2, 2.2, tyre, '#0B0A09', .5, 0);
        for (var tr = -6; tr <= 6; tr += 3) line([[x - 4.2, y + tr], [x + 4.2, y + tr]], 'rgba(255,255,255,.07)', .7, .2);
        if (t > .01) {
          rrect(x - 4.4, y - 8.2, x + 4.4, y + 8.2, 2.2, '#1F1C1A', null, 0, 3.2);
          ellipse(x, y, 2.2, 3.6, '#6E6A64', null, 0, 3.4);
        }
      });
      // Lift kit / axles
      line([[-12, -15], [12, -15]], '#2A2724', 1.2, 4);
      line([[-12, 15], [12, 15]], '#2A2724', 1.2, 4);
      var mb = mirror([[0, -25.5, 'L'], [8.2, -25.5, 'L'], [9.4, -23.5, 'L'], [9.4, 22.5, 'L'], [8, 24.5, 'L'], [0, 24.5, 'L']]);
      door(-9.4, -6, 9, color);
      body(mb, zb, color);
      // Bonnet with scoop
      rrect(-3, -22.5, 3, -15.5, .8, shade(color, -.22), ink, .4, zb + .1);
      // Cab
      var mc = mirror([[0, -12.5, 'L'], [7.6, -12.5, 'L'], [8, -10, 'L'], [8, 8, 'L'], [7.4, 10, 'L'], [0, 10, 'L']]);
      fill(mc, glass, ink, .5, zb + .1);
      var mr = mirror([[0, -8.5, 'L'], [6.2, -8.5, 'L'], [6.4, 6.5, 'L'], [0, 6.5, 'L']]);
      fill(mr, bodyGrad(mr, zb + 7, color), shade(color, -.25), .5, zb + 7);
      // Roof light bar
      rrect(-5.2, -8.2, 5.2, -6.6, .6, night ? '#FFF2C6' : '#D9D2C0', 'rgba(0,0,0,.3)', .4, zb + 7.2);
      // Bed
      rrect(-7.6, 11.5, 7.6, 23, .8, shade(color, -.42), ink, .5, zb + .1);
      for (var rb = -4; rb <= 4; rb += 4) line([[rb, 13], [rb, 21.5]], 'rgba(255,255,255,.10)', .5, zb + .15);
      // Front bumper
      rrect(-9.6, -26.2, 9.6, -24.8, .6, '#3A3632', null, 0, 6);
      v.lamps.forEach(function (l) { headGlow(l[0], l[1], 4); rrect(l[0] - 2.2, l[1] - 1, l[0] + 2.2, l[1] + 1, .4, headCol, null, 0, zb + .1); });
      v.tails.forEach(function (l) { rrect(l[0] - 1, l[1] - 1.6, l[0] + 1, l[1] + 1.2, .3, tailCol, null, 0, zb + .1); tailGlow(l[0], l[1]); });
    }

    /* ======================= GO-KART ======================= */
    if (kind === 'kart') {
      // Exposed wheels
      [[-1, -8], [1, -8], [-1, 8.2], [1, 8.2]].forEach(function (p) {
        var rear = p[1] > 0;
        wheel(p[0] * 6.9, p[1], rear ? 3.2 : 2.4, rear ? 6.2 : 5.2);
      });
      // Bumpers: front, rear, side pods
      rrect(-7.6, -13.4, 7.6, -11.6, .9, '#2C2926', 'rgba(255,255,255,.12)', .4, 1.6);
      rrect(-7.8, 11.8, 7.8, 13.4, .9, '#2C2926', 'rgba(255,255,255,.12)', .4, 1.6);
      for (var ks = -1; ks <= 1; ks += 2) rrect(ks > 0 ? 5.2 : -8.2, -4.2, ks > 0 ? 8.2 : -5.2, 5.2, 1.2, shade(color, -.25), ink, .4, 1.8);
      // Frame / floor
      var kf = mirror([[0, -11, 'L'], [4.6, -11, 'L'], [5.2, -6, 'L'], [5.2, 9, 'L'], [4.2, 11, 'L'], [0, 11, 'L']]);
      fill(kf, shade(color, -.55), null, 0, 0, true);
      fill(kf, bodyGrad(kf, 2.2, color), ink, .55, 2.2, true);
      // Nose cone
      var kn = mirror([[0, -11.2], [3.6, -10.4], [4.2, -6.2], [0, -5.4]]);
      fill(kn, shade(color, .12), ink, .45, 2.6);
      // Seat
      seat(0, 3.2, 5.2, 6.2, 2.4, '#2A2622');
      // Steering wheel
      ellipse(0, -3.2, 2.1, 1.3, null, '#1A1816', .8, 3.6);
      // Driver helmet
      ellipse(0, 2.2, 2.9, 2.9, '#F1EBDD', 'rgba(0,0,0,.35)', .45, 5);
      var hv = P(0, .6, 5);
      ctx.fillStyle = '#232A2E'; ctx.beginPath(); ctx.ellipse(hv[0], hv[1], 2.2, 1.1 * flat + .3, 0, Math.PI, Math.PI * 2); ctx.fill();
      line([[-1.2, 2.4], [1.2, 2.4]], shade(color, -.1), .7, 5.1);
      v.lamps.forEach(function (l) { headGlow(l[0], l[1], 2.6); ellipse(l[0], l[1], 1.0, .8, headCol, null, 0, 2); });
      v.tails.forEach(function (l) { rrect(l[0] - 1.1, l[1] - .6, l[0] + 1.1, l[1] + .6, .3, tailCol, null, 0, 2); tailGlow(l[0], l[1]); });
    }

    /* ======================= SUPERCAR (wedge) ======================= */
    if (kind === 'race') {
      var wg = mirror([[0, -23.5, 'L'], [3.2, -23.2, 'L'], [7.6, -19.6, 'L'], [10.2, -13.5, 'L'], [10.6, -6, 'L'], [9.6, 1, 'L'], [10.8, 8, 'L'], [11.2, 16, 'L'], [10.4, 21.5, 'L'], [9.6, 22.8, 'L'], [0, 23, 'L']]);
      [[-1, -13.5], [1, -13.5], [-1, 13.5], [1, 13.5]].forEach(function (p) { wheel(p[0] * 9.6, p[1], 3.2, 8.6); });
      door(-9.8, -6, 10, color);
      body(wg, zb, color, true);
      // Sharp nose crease
      line([[0, -23], [0, -12]], 'rgba(255,255,255,.14)', .5, zb + .05);
      // Hexagonal front splitter hint
      poly([[-3.2, -23.3, zb], [3.2, -23.3, zb], [4.2, -21.8, zb], [-4.2, -21.8, zb]], '#1E1C1A');
      // Cab-forward glasshouse with angular edges
      var rc = [[-6.4, -12.2, zb], [6.4, -12.2, zb], [7.4, -6.5, zb], [6.6, 4.5, zb], [5.2, 8.2, zb], [-5.2, 8.2, zb], [-6.6, 4.5, zb], [-7.4, -6.5, zb]];
      poly(rc, glass, ink, .45);
      var rr = [[-4.6, -5.6, zb + 4], [4.6, -5.6, zb + 4], [5.0, 3.6, zb + 4], [3.8, 6.2, zb + 4], [-3.8, 6.2, zb + 4], [-5.0, 3.6, zb + 4]];
      poly(rr, bodyGrad(rr, zb + 4, color), shade(color, -.25), .45);
      line([[-5.6, -11.2], [5.6, -11.2]], glassHi, .5, zb + .1);
      // Big rear intakes / engine cover with hex vents
      poly([[-6.2, 9.6, zb], [6.2, 9.6, zb], [7.2, 19.5, zb], [-7.2, 19.5, zb]], shade(color, -.30), ink, .4);
      for (var hx = -4; hx <= 4; hx += 2.6) for (var hy = 0; hy < 3; hy++) {
        var yy = 11.4 + hy * 2.6;
        poly([[hx - .8, yy - .5, zb], [hx + .8, yy - .5, zb], [hx + 1.1, yy + .5, zb], [hx - 1.1, yy + .5, zb]], 'rgba(0,0,0,.45)');
      }
      // Side intakes
      for (var si = -1; si <= 1; si += 2) poly([[si * 8.2, 1.5, zb], [si * 9.8, 2.5, zb], [si * 10.2, 8.5, zb], [si * 8.6, 7.5, zb]], '#1A1816');
      mirrors(11.2, -9.5, color);
      // Y-shaped headlights
      for (var ys = -1; ys <= 1; ys += 2) {
        var lx = ys * 7.2, ly = -17.2;
        headGlow(lx, ly, 4);
        poly([[lx - ys * 2.6, ly - 1.6, zb], [lx + ys * 2.4, ly - 2.4, zb], [lx + ys * 2.0, ly - 1.2, zb], [lx - ys * .4, ly - .2, zb],
              [lx - ys * .2, ly + 2.2, zb], [lx - ys * 1.2, ly + 2.0, zb], [lx - ys * 1.2, ly - .2, zb]], headCol);
      }
      // Y-shaped tail lights
      for (var yt = -1; yt <= 1; yt += 2) {
        var tx = yt * 6.8, ty = 22.0;
        poly([[tx - yt * 2.2, ty + .6, zb], [tx + yt * 2.0, ty + .4, zb], [tx + yt * 1.6, ty - .4, zb], [tx + yt * .3, ty - .2, zb],
              [tx + yt * .2, ty - 2.0, zb], [tx - yt * .6, ty - 1.9, zb], [tx - yt * .5, ty - .3, zb]], tailCol);
        tailGlow(tx, ty);
      }
    }

    /* ======================= CLASSIC CONVERTIBLE (90s roadster) ======================= */
    if (kind === 'classic') {
      var cb = mirror([[0, -22.5], [6.4, -22.2], [9.0, -20.6], [9.8, -16], [9.7, -6], [9.6, 6], [9.7, 14], [9.3, 19.6], [7.4, 22, 'L'], [0, 22.4, 'L']]);
      [[-1, -13.8], [1, -13.8], [-1, 13.6], [1, 13.6]].forEach(function (p) { wheel(p[0] * 9.0, p[1], 3.0, 8.2); });
      door(-9.6, -6.5, 10.5, color);
      body(cb, zb, color);
      // Chrome bumpers
      rrect(-8.4, -23.2, 8.4, -22.2, .4, chrome, 'rgba(0,0,0,.25)', .35, 2.4);
      rrect(-8.2, 22.2, 8.2, 23.1, .4, chrome, 'rgba(0,0,0,.25)', .35, 2.4);
      // Long bonnet shut lines
      line([[-5.4, -21], [-5.0, -9.2]], 'rgba(0,0,0,.18)', .45, zb + .05);
      line([[5.4, -21], [5.0, -9.2]], 'rgba(0,0,0,.18)', .45, zb + .05);
      // Windscreen with chrome frame, slightly raked
      poly([[-7.4, -8.6, zb], [7.4, -8.6, zb], [6.8, -4.6, zb + 4.5], [-6.8, -4.6, zb + 4.5]], glass, chrome, .7);
      // Open cabin
      var cc = mirror([[0, -4.6, 'L'], [7.6, -4.6, 'L'], [7.8, 12.6, 'L'], [6.6, 13.6, 'L'], [0, 13.8, 'L']]);
      fill(cc, '#2B2520', chrome, .55, zb + .1, true);
      seat(-3.6, 3.4, 5.2, 7.2, zb + .3, '#B08D66');
      seat(3.6, 3.4, 5.2, 7.2, zb + .3, '#B08D66');
      ellipse(-3.6, -2.4, 1.5, .9, null, '#1A1816', .6, zb + 1.2);
      // Folded soft top on the short rear deck
      var ft = mirror([[0, 14.2], [6.6, 14.4], [6.8, 17.6], [0, 18.2]]);
      fill(ft, '#23201D', 'rgba(255,255,255,.10)', .4, zb + .6);
      for (var fl = -4; fl <= 4; fl += 4) line([[fl, 14.8], [fl * .9, 17.4]], 'rgba(255,255,255,.08)', .4, zb + .7);
      mirrors(10.4, -7.2, color);
      // Wide rectangular headlamps
      v.lamps.forEach(function (l) { headGlow(l[0], l[1], 4); rrect(l[0] - 2.6, l[1] - 1.1, l[0] + 2.6, l[1] + 1.1, .4, headCol, 'rgba(60,50,30,.4)', .35, zb + .1); });
      // Wide horizontal tail lamps
      v.tails.forEach(function (l) { rrect(l[0] - 2.6, l[1] - 1.0, l[0] + 2.6, l[1] + 1.0, .4, tailCol, null, 0, zb + .1); tailGlow(l[0], l[1]); });
    }

    /* ======================= MUSCLE CAR (short curvy 60s roadster) ======================= */
    if (kind === 'muscle') {
      var xb = mirror([[0, -20.4], [5.6, -20.2], [8.2, -18.6], [8.8, -14.5], [8.0, -9], [7.6, -3], [8.2, 3], [9.8, 9], [10.2, 14], [9.4, 18.4], [6.6, 20.2], [0, 20.5]]);
      [[-1, -12.6], [1, -12.6], [-1, 12.2], [1, 12.2]].forEach(function (p) { wheel(p[0] * 8.6, p[1], 3.2, 8.0); });
      // Side pipes
      for (var pp = -1; pp <= 1; pp += 2) {
        rrect(pp > 0 ? 8.4 : -10.6, -2.5, pp > 0 ? 10.6 : -8.4, 9.5, .9, chrome, 'rgba(0,0,0,.35)', .4, 2.2);
        for (var seg = 0; seg < 3; seg++) line([[pp * 8.6, -1 + seg * 3.4], [pp * 10.4, -1 + seg * 3.4]], 'rgba(0,0,0,.25)', .35, 2.3);
      }
      door(-7.8, -5, 9, color);
      body(xb, zb, color);
      // Rear haunch highlights
      for (var hs = -1; hs <= 1; hs += 2) ellipse(hs * 7.8, 12.5, 1.6, 5.2, shade(color, .14), null, 0, zb + .05);
      // Twin racing stripes
      [-2.9, 1.0].forEach(function (x) {
        poly([[x, -20.0, zb], [x + 1.9, -20.0, zb], [x + 1.9, -5.2, zb], [x, -5.2, zb]], 'rgba(244,238,222,.86)');
        poly([[x, 9.6, zb], [x + 1.9, 9.6, zb], [x + 1.9, 20.0, zb], [x, 20.0, zb]], 'rgba(244,238,222,.86)');
      });
      // Bonnet scoop
      rrect(-1.8, -15.5, 1.8, -10.5, .6, shade(color, -.25), ink, .4, zb + .3);
      // Small raked windscreen
      poly([[-6.4, -5.6, zb], [6.4, -5.6, zb], [5.8, -2.6, zb + 3.4], [-5.8, -2.6, zb + 3.4]], glass, chrome, .55);
      // Open cockpit
      var xc = mirror([[0, -2.6], [6.6, -2.4], [6.8, 8.4], [5.2, 10.2], [0, 10.6]]);
      fill(xc, '#26211D', ink, .45, zb + .1);
      seat(-3.0, 3.6, 4.6, 6.4, zb + .3, '#3A332D');
      seat(3.0, 3.6, 4.6, 6.4, zb + .3, '#3A332D');
      ellipse(-3.0, -1.0, 1.5, .8, null, '#151312', .6, zb + 1.2);
      // Roll bar hoops
      for (var rh = -1; rh <= 1; rh += 2) ellipse(rh * 3.0, 8.6, 1.3, .7, chrome, null, 0, zb + 1.4);
      mirrors(9.0, -4.6, color);
      // Round headlights
      v.lamps.forEach(function (l) { headGlow(l[0], l[1], 4); ellipse(l[0], l[1], 2.2, 2.2, headCol, chrome, .55, zb + .1); });
      // Oval mouth grille
      ellipse(0, -19.4, 3.0, 1.0, '#1C1A18', chrome, .45, zb + .1);
      // Round tail lights
      v.tails.forEach(function (l) { ellipse(l[0], l[1], 1.7, 1.3, tailCol, chrome, .4, zb + .1); tailGlow(l[0], l[1]); });
      ellipse(0, 19.6, 1.6, .8, chrome, null, 0, zb + .1);
    }

    ctx.restore();
  }

  window.CastleCars = {
    cars: CARS,
    order: ORDER,
    legacy: LEGACY,
    resolve: resolve,
    draw: draw,
    spec: function (id) { return CARS[resolve(id)]; },
    hitbox: function (id) { var c = CARS[resolve(id)]; return { len: c.hit.len, wid: c.hit.wid }; }
  };
})();
