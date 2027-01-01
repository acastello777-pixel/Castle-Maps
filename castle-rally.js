/* Castle Maps — Rally Track Mode (lazy-loaded by castle-drive.js) */
(function() {
  'use strict';
  if (window.CastleRally) return;

  var BEST_KEY = 'castle_maps_rally_best_v1';
  var FIXED_DT = 1 / 120;
  var GRAVITY = 14.2; // tuned for punchy arcade-rally airtime
  var WORLD_W = 1600;
  var WORLD_H = 1200;
  var TRACK_SCALE = 2.0; // offscreen px per meter -> 2000 x 1500
  var TRACK_HALF_W = 11.5; // 23 m wide rally stage (generous for drifts)
  var SHOULDER_W = 4.8; // outer barrier at 16.3 m from centerline

  // Exposed car definition (compatible with future car/sound hooks)
  var CAR_DEF = {
    id: 'rally',
    name: 'Rally car',
    len: 4.44,
    wid: 1.85,
    // Relative to car center in meters (x right, y rear; -y is nose)
    lights: {
      front: [[-0.64, -1.96], [0.64, -1.96]],
      pod: [[-0.44, -2.10], [-0.15, -2.14], [0.15, -2.14], [0.44, -2.10]],
      rear: [[-0.60, 1.98], [0.60, 1.98]]
    },
    // TODO: engine sound hook for repo-gamerain (profile id: 'rally' — supercharged 4-cyl rasp)
    soundProfile: 'rally'
  };

  // Closed-loop rally stage control points (clockwise, non-intersecting, ~1,350 m)
  var CTRL_PTS = [
    [540, 960],  // Start/Finish straight (heading East)
    [780, 960],
    [1040, 945],
    [1255, 865], // Fast sweeper onto East straight
    [1365, 705],
    [1370, 505], // Jump #1 ("Crest Jump") heading North
    [1315, 310],
    [1165, 200], // Tarmac switchback entry
    [980, 215],
    [855, 355],  // Tarmac hairpin apex
    [720, 235],
    [540, 195],  // Back onto gravel -> Mud chicane
    [350, 235],
    [235, 375],  // Mud bog bend
    [295, 535],
    [220, 685],  // Water splash / creek ford
    [235, 845],
    [345, 945]   // Jump #2 ("Tabletop Crest") into final straight
  ];

  // Surface zones by normalized track progress sNorm in [0, 1)
  // Default surface is 'gravel'.
  var ZONES = [
    { start: 0.34, end: 0.51, type: 'tarmac' },
    { start: 0.59, end: 0.70, type: 'mud' },
    { start: 0.768, end: 0.788, type: 'water' }
  ];

  // Jump ramps along the spline
  var JUMPS = [
    { name: 'Crest Jump', sStart: 0.205, sCrest: 0.238, sEnd: 0.268, slope: 0.29, rampH: 1.5 },
    { name: 'Tabletop Crest', sStart: 0.875, sCrest: 0.905, sEnd: 0.935, slope: 0.26, rampH: 1.3 }
  ];

  var SURFACES = {
    gravel:   { grip: 5.4,  driftGrip: 2.35, drag: 0.23, maxSpeed: 54, label: 'GRAVEL' },
    tarmac:   { grip: 10.2, driftGrip: 4.4,  drag: 0.16, maxSpeed: 62, label: 'TARMAC' },
    mud:      { grip: 2.5,  driftGrip: 1.55, drag: 0.88, maxSpeed: 31, label: 'MUD' },
    water:    { grip: 3.6,  driftGrip: 2.2,  drag: 1.65, maxSpeed: 27, label: 'WATER' },
    offtrack: { grip: 3.4,  driftGrip: 2.0,  drag: 0.95, maxSpeed: 29, label: 'ROUGH' }
  };

  // ---- Track geometry & pre-rendered offscreen layers ----
  var track = null;
  var offDay = null;
  var offNight = null;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function catmullRom(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }

  function surfaceAtSNorm(sNorm) {
    for (var i = 0; i < ZONES.length; i++) {
      if (sNorm >= ZONES[i].start && sNorm <= ZONES[i].end) return ZONES[i].type;
    }
    return 'gravel';
  }

  function jumpAtSNorm(sNorm) {
    for (var i = 0; i < JUMPS.length; i++) {
      var j = JUMPS[i];
      if (sNorm >= j.sStart && sNorm <= j.sEnd) return j;
    }
    return null;
  }

  function seededRand(seed) {
    var s = seed >>> 0;
    return function() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function buildTrack() {
    if (track) return track;
    var nCtrl = CTRL_PTS.length;
    var subPerSeg = 24;
    var pts = [];
    for (var i = 0; i < nCtrl; i++) {
      var p0 = CTRL_PTS[(i - 1 + nCtrl) % nCtrl];
      var p1 = CTRL_PTS[i];
      var p2 = CTRL_PTS[(i + 1) % nCtrl];
      var p3 = CTRL_PTS[(i + 2) % nCtrl];
      for (var k = 0; k < subPerSeg; k++) {
        pts.push(catmullRom(p0, p1, p2, p3, k / subPerSeg));
      }
    }
    var n = pts.length;
    var cum = new Float64Array(n + 1);
    cum[0] = 0;
    for (var j = 0; j < n; j++) {
      var a = pts[j], b = pts[(j + 1) % n];
      cum[j + 1] = cum[j] + Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    var totalLen = cum[n];

    // Compute tangents, normals, curvature, surface per sample
    var samples = new Array(n);
    for (var m = 0; m < n; m++) {
      var prev = pts[(m - 1 + n) % n];
      var cur = pts[m];
      var next = pts[(m + 1) % n];
      var tx = next[0] - prev[0], ty = next[1] - prev[1];
      var tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      var nx = -ty, ny = tx; // right-hand normal in canvas coords (x right, y down)
      var sNorm = cum[m] / totalLen;
      samples[m] = {
        x: cur[0], y: cur[1],
        tx: tx, ty: ty,
        nx: nx, ny: ny,
        s: cum[m], sNorm: sNorm,
        heading: Math.atan2(tx, -ty), // 0 = North (-y), PI/2 = East (+x)
        surface: surfaceAtSNorm(sNorm)
      };
    }

    // Generate deterministic scenery (trees, rocks, hay bales, tire walls) safely outside track
    var rng = seededRand(1983037);
    var props = [];

    function minDistToTrack(px, py) {
      var best = 1e9;
      for (var ii = 0; ii < n; ii += 2) {
        var d = Math.hypot(px - samples[ii].x, py - samples[ii].y);
        if (d < best) best = d;
      }
      return best;
    }

    // Corner hay bales & tire walls along tighter curves
    for (var c = 0; c < n; c += 3) {
      var sA = samples[(c - 4 + n) % n];
      var sB = samples[c];
      var sC = samples[(c + 4) % n];
      var cross = (sB.x - sA.x) * (sC.y - sB.y) - (sB.y - sA.y) * (sC.x - sB.x);
      var curv = Math.abs(cross) / (Math.hypot(sB.x - sA.x, sB.y - sA.y) * Math.hypot(sC.x - sB.x, sC.y - sB.y) + 1e-6);
      if (curv > 0.12 && sB.surface !== 'water') {
        // Place barriers on outside of curve
        var side = cross > 0 ? -1 : 1;
        var bx = sB.x + sB.nx * side * (TRACK_HALF_W + 3.2);
        var by = sB.y + sB.ny * side * (TRACK_HALF_W + 3.2);
        props.push({
          kind: sB.surface === 'tarmac' ? 'tires' : 'hay',
          x: bx, y: by,
          angle: Math.atan2(sB.ty, sB.tx),
          r: 2.1
        });
      }
    }

    // Trees & boulders scattered across terrain
    for (var t = 0; t < 340; t++) {
      var rx = 40 + rng() * (WORLD_W - 80);
      var ry = 40 + rng() * (WORLD_H - 80);
      var md = minDistToTrack(rx, ry);
      if (md < TRACK_HALF_W + SHOULDER_W + 6) continue;
      var kind = rng() < 0.78 ? 'tree' : 'rock';
      props.push({
        kind: kind,
        x: rx, y: ry,
        r: kind === 'tree' ? (6.5 + rng() * 7.5) : (2.8 + rng() * 4.2),
        shade: rng(),
        angle: rng() * Math.PI * 2
      });
    }

    track = {
      samples: samples,
      n: n,
      totalLen: totalLen,
      props: props
    };
    return track;
  }

  function nearestTrackSample(x, y, hintIdx) {
    var tr = buildTrack();
    var samples = tr.samples, n = tr.n;
    var bestIdx = 0, bestD2 = 1e18;
    if (typeof hintIdx === 'number' && hintIdx >= 0 && hintIdx < n) {
      // Local search window first
      for (var off = -28; off <= 28; off++) {
        var idx = (hintIdx + off + n) % n;
        var dx = x - samples[idx].x, dy = y - samples[idx].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < bestD2) { bestD2 = d2; bestIdx = idx; }
      }
      if (bestD2 < 2400) {
        return makeTrackQuery(samples, bestIdx, x, y);
      }
    }
    for (var i = 0; i < n; i++) {
      var dx2 = x - samples[i].x, dy2 = y - samples[i].y;
      var d22 = dx2 * dx2 + dy2 * dy2;
      if (d22 < bestD2) { bestD2 = d22; bestIdx = i; }
    }
    return makeTrackQuery(samples, bestIdx, x, y);
  }

  function makeTrackQuery(samples, idx, x, y) {
    var s = samples[idx];
    var dx = x - s.x, dy = y - s.y;
    var signedLat = dx * s.nx + dy * s.ny;
    var dist = Math.abs(signedLat);
    var surf = dist <= TRACK_HALF_W ? s.surface : 'offtrack';
    return {
      idx: idx,
      sample: s,
      sNorm: s.sNorm,
      signedLat: signedLat,
      dist: dist,
      surface: surf
    };
  }

  function traceLoopPath(ctx, samples, scale, offsetDist) {
    ctx.beginPath();
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      var px = (s.x + (offsetDist ? s.nx * offsetDist : 0)) * scale;
      var py = (s.y + (offsetDist ? s.ny * offsetDist : 0)) * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function traceRangePath(ctx, samples, sStart, sEnd, scale) {
    var started = false;
    ctx.beginPath();
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      if (s.sNorm >= sStart && s.sNorm <= sEnd) {
        var px = s.x * scale, py = s.y * scale;
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
    }
  }

  function renderStaticTrackCanvas(night) {
    var tr = buildTrack();
    var S = TRACK_SCALE;
    var cw = Math.round(WORLD_W * S);
    var ch = Math.round(WORLD_H * S);
    var c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    var ctx = c.getContext('2d');
    var samples = tr.samples;
    var rng = seededRand(night ? 99037 : 44037);

    // 1. Base terrain (Castle Maps warm ivory-sand day / deep charcoal-indigo night)
    ctx.fillStyle = night ? '#181B20' : '#E6DFCE';
    ctx.fillRect(0, 0, cw, ch);

    // Subtle organic terrain contours / meadows
    for (var m = 0; m < 45; m++) {
      var mx = rng() * cw, my = rng() * ch;
      var mr = (80 + rng() * 190) * S;
      var g = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      if (night) {
        g.addColorStop(0, m % 2 ? 'rgba(34, 40, 48, 0.42)' : 'rgba(22, 30, 28, 0.36)');
        g.addColorStop(1, 'rgba(24, 27, 32, 0)');
      } else {
        g.addColorStop(0, m % 2 ? 'rgba(186, 194, 162, 0.38)' : 'rgba(216, 203, 176, 0.35)');
        g.addColorStop(1, 'rgba(230, 223, 206, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    }

    // 2. Creek / river crossing the water splash zone (sNorm ~0.778)
    var creekIdx = samples.findIndex(function(s) { return s.sNorm >= 0.778; }); if (creekIdx < 0) creekIdx = Math.floor(0.778 * samples.length);
    var cs = samples[creekIdx];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo((cs.x - cs.nx * 240) * S, (cs.y - cs.ny * 240) * S);
    ctx.quadraticCurveTo((cs.x - cs.nx * 60 + 25) * S, (cs.y - cs.ny * 60 - 15) * S, cs.x * S, cs.y * S);
    ctx.quadraticCurveTo((cs.x + cs.nx * 70 - 20) * S, (cs.y + cs.ny * 70 + 18) * S, (cs.x + cs.nx * 250) * S, (cs.y + cs.ny * 250) * S);
    // Sandy bank
    ctx.strokeStyle = night ? '#2C2822' : '#CFC1A2';
    ctx.lineWidth = 54 * S;
    ctx.stroke();
    // Water body
    ctx.strokeStyle = night ? '#1E3342' : '#6FA4B4';
    ctx.lineWidth = 36 * S;
    ctx.stroke();
    // Shimmer center
    ctx.strokeStyle = night ? 'rgba(120, 175, 210, 0.16)' : 'rgba(230, 248, 255, 0.38)';
    ctx.lineWidth = 14 * S;
    ctx.stroke();
    ctx.restore();

    // 3. Track outer dirt shoulder / berm
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    traceLoopPath(ctx, samples, S, 0);
    ctx.strokeStyle = night ? '#26231E' : '#C8B99B';
    ctx.lineWidth = (TRACK_HALF_W * 2 + 8.4) * S;
    ctx.stroke();

    // Main gravel/dirt track bed
    ctx.strokeStyle = night ? '#3B342B' : '#C5A272';
    ctx.lineWidth = (TRACK_HALF_W * 2) * S;
    ctx.stroke();

    // Lighter packed center racing groove
    ctx.strokeStyle = night ? 'rgba(84, 73, 58, 0.55)' : 'rgba(222, 196, 152, 0.62)';
    ctx.lineWidth = (TRACK_HALF_W * 1.15) * S;
    ctx.stroke();

    // Subtle tire ruts along gravel
    ctx.strokeStyle = night ? 'rgba(28, 23, 18, 0.45)' : 'rgba(155, 118, 72, 0.32)';
    ctx.lineWidth = 1.6 * S;
    traceLoopPath(ctx, samples, S, -3.2); ctx.stroke();
    traceLoopPath(ctx, samples, S, 3.2); ctx.stroke();

    // 4. Special surface patches: Tarmac, Mud, Water ford
    // Tarmac patch
    var tz = ZONES[0];
    traceRangePath(ctx, samples, tz.start, tz.end, S);
    ctx.strokeStyle = night ? '#292B30' : '#65635E';
    ctx.lineWidth = (TRACK_HALF_W * 2) * S;
    ctx.stroke();
    // Crisp white edge lines on tarmac
    ctx.strokeStyle = night ? 'rgba(220, 210, 185, 0.32)' : 'rgba(248, 245, 238, 0.72)';
    ctx.lineWidth = 0.85 * S;
    ctx.setLineDash([8 * S, 6 * S]);
    traceRangePath(ctx, samples, tz.start, tz.end, S);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mud bog patch
    var mz = ZONES[1];
    traceRangePath(ctx, samples, mz.start, mz.end, S);
    ctx.strokeStyle = night ? '#2B2017' : '#735339';
    ctx.lineWidth = (TRACK_HALF_W * 2.08) * S;
    ctx.stroke();
    // Muddy glossy puddles
    traceRangePath(ctx, samples, mz.start + 0.01, mz.end - 0.01, S);
    ctx.strokeStyle = night ? 'rgba(54, 42, 32, 0.6)' : 'rgba(92, 65, 43, 0.58)';
    ctx.lineWidth = (TRACK_HALF_W * 0.95) * S;
    ctx.stroke();

    // Water splash crossing over track
    var wz = ZONES[2];
    traceRangePath(ctx, samples, wz.start, wz.end, S);
    ctx.strokeStyle = night ? 'rgba(30, 56, 74, 0.84)' : 'rgba(104, 162, 180, 0.78)';
    ctx.lineWidth = (TRACK_HALF_W * 2.15) * S;
    ctx.stroke();
    // White foam ripples across the ford
    ctx.strokeStyle = night ? 'rgba(160, 210, 235, 0.24)' : 'rgba(245, 252, 255, 0.58)';
    ctx.lineWidth = 1.4 * S;
    for (var ri = -2; ri <= 2; ri++) {
      var rIdx = (creekIdx + ri * 2 + samples.length) % samples.length;
      var rs = samples[rIdx];
      ctx.beginPath();
      ctx.moveTo((rs.x - rs.nx * TRACK_HALF_W) * S, (rs.y - rs.ny * TRACK_HALF_W) * S);
      ctx.lineTo((rs.x + rs.nx * TRACK_HALF_W) * S, (rs.y + rs.ny * TRACK_HALF_W) * S);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Gravel speckle texture along the track
    ctx.save();
    for (var gsp = 0; gsp < 1800; gsp++) {
      var si = Math.floor(rng() * samples.length);
      var sp = samples[si];
      if (sp.surface === 'tarmac' || sp.surface === 'water') continue;
      var lat = (rng() * 2 - 1) * (TRACK_HALF_W + 1.5);
      var gx = (sp.x + sp.nx * lat) * S;
      var gy = (sp.y + sp.ny * lat) * S;
      ctx.fillStyle = rng() < 0.5
        ? (night ? 'rgba(20, 16, 12, 0.35)' : 'rgba(130, 98, 60, 0.28)')
        : (night ? 'rgba(110, 98, 82, 0.22)' : 'rgba(248, 238, 215, 0.34)');
      var sz = (0.7 + rng() * 1.4) * S;
      ctx.fillRect(gx, gy, sz, sz);
    }
    ctx.restore();

    // 6. Jump ramps (raised wooden/dirt ramp planks + bright chevron markings)
    for (var ji = 0; ji < JUMPS.length; ji++) {
      var jp = JUMPS[ji];
      var crestIdx = Math.floor(jp.sCrest * samples.length) % samples.length;
      var startIdx = Math.floor(jp.sStart * samples.length) % samples.length;
      var jMidIdx = Math.floor(((jp.sStart + jp.sCrest) * 0.5) * samples.length) % samples.length;
      var jMid = samples[jMidIdx];
      var jAngle = Math.atan2(jMid.ty, jMid.tx);
      var rampLen = (jp.sCrest - jp.sStart) * tr.totalLen;

      ctx.save();
      ctx.translate(jMid.x * S, jMid.y * S);
      ctx.rotate(jAngle);

      // Ramp shadow behind crest
      ctx.fillStyle = night ? 'rgba(0, 0, 0, 0.52)' : 'rgba(65, 45, 25, 0.26)';
      ctx.fillRect(rampLen * 0.45 * S, -TRACK_HALF_W * 0.92 * S, 7 * S, TRACK_HALF_W * 1.84 * S);

      // Ramp surface gradient (rising brightness toward crest)
      var rg = ctx.createLinearGradient(-rampLen * 0.5 * S, 0, rampLen * 0.5 * S, 0);
      if (night) {
        rg.addColorStop(0, 'rgba(64, 54, 42, 0.2)');
        rg.addColorStop(0.85, 'rgba(110, 92, 66, 0.92)');
        rg.addColorStop(1, 'rgba(180, 148, 92, 0.95)');
      } else {
        rg.addColorStop(0, 'rgba(197, 162, 114, 0.2)');
        rg.addColorStop(0.85, 'rgba(222, 194, 145, 0.95)');
        rg.addColorStop(1, 'rgba(246, 232, 200, 0.98)');
      }
      ctx.fillStyle = rg;
      ctx.fillRect(-rampLen * 0.5 * S, -TRACK_HALF_W * 0.88 * S, rampLen * S, TRACK_HALF_W * 1.76 * S);

      // Forward chevrons painted on the ramp
      ctx.strokeStyle = night ? 'rgba(235, 192, 98, 0.72)' : 'rgba(186, 62, 48, 0.65)';
      ctx.lineWidth = 2.0 * S;
      for (var chv = -1; chv <= 1; chv++) {
        var cx0 = (chv * 7.5) * S;
        ctx.beginPath();
        ctx.moveTo(cx0 - 4 * S, -5.5 * S);
        ctx.lineTo(cx0 + 3 * S, 0);
        ctx.lineTo(cx0 - 4 * S, 5.5 * S);
        ctx.stroke();
      }

      // Red/white side approach boards
      ctx.fillStyle = night ? '#C9473A' : '#C63A32';
      ctx.fillRect(-rampLen * 0.35 * S, (-TRACK_HALF_W - 2.4) * S, rampLen * 0.8 * S, 1.8 * S);
      ctx.fillRect(-rampLen * 0.35 * S, (TRACK_HALF_W + 0.6) * S, rampLen * 0.8 * S, 1.8 * S);
      ctx.restore();
    }

    // 7. Start / Finish timing line on ground (sNorm = 0)
    var s0 = samples[0];
    ctx.save();
    ctx.translate(s0.x * S, s0.y * S);
    ctx.rotate(Math.atan2(s0.ty, s0.tx));
    var sq = 1.9 * S;
    var rows = Math.floor((TRACK_HALF_W * 2 * S) / sq);
    for (var r = 0; r < rows; r++) {
      for (var col = 0; col < 2; col++) {
        ctx.fillStyle = (r + col) % 2 === 0
          ? (night ? 'rgba(240, 232, 214, 0.82)' : 'rgba(250, 248, 242, 0.92)')
          : (night ? 'rgba(28, 26, 24, 0.86)' : 'rgba(40, 36, 32, 0.85)');
        ctx.fillRect((col - 1) * sq, -TRACK_HALF_W * S + r * sq, sq, sq);
      }
    }
    ctx.restore();

    // 8. Scenery props: hay bales, tire walls, rocks, trees
    for (var pi = 0; pi < tr.props.length; pi++) {
      var pr = tr.props[pi];
      var px = pr.x * S, py = pr.y * S;
      if (pr.kind === 'hay') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pr.angle);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(-2.4 * S + 2, -1.3 * S + 2, 4.8 * S, 2.6 * S);
        ctx.fillStyle = night ? '#8F7642' : '#D5B05A';
        ctx.fillRect(-2.4 * S, -1.3 * S, 4.8 * S, 2.6 * S);
        ctx.strokeStyle = night ? '#5F4B26' : '#A88234';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-0.8 * S, -1.3 * S); ctx.lineTo(-0.8 * S, 1.3 * S);
        ctx.moveTo(0.8 * S, -1.3 * S); ctx.lineTo(0.8 * S, 1.3 * S);
        ctx.stroke();
        ctx.restore();
      } else if (pr.kind === 'tires') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pr.angle);
        for (var ti = -1; ti <= 1; ti++) {
          ctx.fillStyle = ti === 0 ? (night ? '#9E3832' : '#C63A32') : (night ? '#D4CFC4' : '#ECE6DA');
          ctx.beginPath(); ctx.arc(ti * 2.1 * S, 0, 1.15 * S, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = night ? '#1E1D1C' : '#35322E';
          ctx.beginPath(); ctx.arc(ti * 2.1 * S, 0, 0.52 * S, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if (pr.kind === 'rock') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pr.angle);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.ellipse(2, 2.5, pr.r * S, pr.r * 0.72 * S, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = night ? '#3A3E44' : '#ABA596';
        ctx.beginPath(); ctx.ellipse(0, 0, pr.r * S, pr.r * 0.72 * S, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = night ? '#4C5159' : '#C5BFAF';
        ctx.beginPath(); ctx.ellipse(-pr.r * 0.2 * S, -pr.r * 0.15 * S, pr.r * 0.52 * S, pr.r * 0.36 * S, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (pr.kind === 'tree') {
        var r = pr.r * S;
        // Soft drop shadow
        ctx.fillStyle = night ? 'rgba(0,0,0,0.42)' : 'rgba(38, 34, 24, 0.18)';
        ctx.beginPath(); ctx.arc(px + r * 0.38, py + r * 0.42, r * 0.96, 0, Math.PI * 2); ctx.fill();
        // Pine canopy layers
        var baseCol = night
          ? (pr.shade < 0.5 ? '#1D2B24' : '#23332A')
          : (pr.shade < 0.5 ? '#5E7657' : '#6F8663');
        var hiCol = night ? '#2C4034' : '#859C76';
        ctx.fillStyle = baseCol;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = hiCol;
        ctx.beginPath(); ctx.arc(px - r * 0.18, py - r * 0.18, r * 0.58, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 9. Subtle night trackside amber delineator dots along edges
    if (night) {
      ctx.fillStyle = 'rgba(226, 186, 98, 0.55)';
      for (var di = 0; di < samples.length; di += 6) {
        var ds = samples[di];
        var d1x = (ds.x + ds.nx * (TRACK_HALF_W + 1.1)) * S;
        var d1y = (ds.y + ds.ny * (TRACK_HALF_W + 1.1)) * S;
        var d2x = (ds.x - ds.nx * (TRACK_HALF_W + 1.1)) * S;
        var d2y = (ds.y - ds.ny * (TRACK_HALF_W + 1.1)) * S;
        ctx.beginPath(); ctx.arc(d1x, d1y, 1.3 * S, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(d2x, d2y, 1.3 * S, 0, Math.PI * 2); ctx.fill();
      }
    }

    return c;
  }

  function getStaticCanvas(night) {
    if (night) {
      if (!offNight) offNight = renderStaticTrackCanvas(true);
      return offNight;
    }
    if (!offDay) offDay = renderStaticTrackCanvas(false);
    return offDay;
  }

  // ---- Object Pools (zero per-frame GC for 120 Hz mobile) ----
  var MAX_PARTICLES = 260;
  var particles = new Array(MAX_PARTICLES);
  var pCursor = 0;
  for (var pi0 = 0; pi0 < MAX_PARTICLES; pi0++) {
    particles[pi0] = { active: false, x: 0, y: 0, vx: 0, vy: 0, size: 1, grow: 1, alpha: 0, life: 0, maxLife: 1, kind: 'dust' };
  }

  function spawnParticle(x, y, vx, vy, size, grow, maxLife, kind) {
    var p = particles[pCursor];
    pCursor = (pCursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.x = x; p.y = y;
    p.vx = vx; p.vy = vy;
    p.size = size; p.grow = grow;
    p.life = 0; p.maxLife = maxLife;
    p.kind = kind;
    p.alpha = 1;
  }

  var MAX_SKIDS = 420;
  var skids = new Array(MAX_SKIDS);
  var skidCursor = 0;
  for (var si0 = 0; si0 < MAX_SKIDS; si0++) {
    skids[si0] = { active: false, x: 0, y: 0, angle: 0, alpha: 0, surface: 'gravel' };
  }

  function spawnSkid(x, y, angle, surface, strength) {
    var s = skids[skidCursor];
    skidCursor = (skidCursor + 1) % MAX_SKIDS;
    s.active = true;
    s.x = x; s.y = y;
    s.angle = angle;
    s.surface = surface;
    s.alpha = clamp(strength, 0.15, 0.75);
  }

  // Screen-space rain droplets pool
  var RAIN_COUNT = 64;
  var rainDrops = [];
  for (var ri0 = 0; ri0 < RAIN_COUNT; ri0++) {
    rainDrops.push({
      x: (ri0 * 73.13) % 1,
      y: (ri0 * 37.91) % 1,
      len: 10 + (ri0 % 5) * 4,
      spd: 0.9 + (ri0 % 7) * 0.16,
      w: 0.8 + (ri0 % 3) * 0.35
    });
  }

  // ---- Rally State ----
  var host = null;
  var active = false;
  var hudEl = null;
  var cityBtnEl = null;
  var lapEl = null;
  var timerEl = null;
  var bestEl = null;
  var surfEl = null;

  var st = {
    x: 540, y: 960,
    vx: 0, vy: 0,
    heading: Math.PI / 2, // East along start straight
    yawRate: 0,
    speed: 0,
    steer: 0,
    braking: false,
    handbrake: false,
    // Airborne / jump state
    z: 0,
    vz: 0,
    airborne: false,
    wasAirborne: false,
    jumpCount: 0,
    maxAirZ: 0,
    squash: 0,
    squashVel: 0,
    shake: 0,
    // Track progress & lap timing
    trackIdx: 0,
    sNorm: 0,
    prevSNorm: 0,
    surface: 'gravel',
    lap: 1,
    lapTime: 0,
    bestLap: null,
    lastLapTime: null,
    sectors: [false, false, false],
    lapsCompleted: 0,
    // Camera
    camX: 540, camY: 960,
    camAngle: Math.PI / 2,
    camZoom: 5.6, // px per meter
    // Transition
    transMode: 'none', // 'in' | 'out' | 'none'
    transT: 0,
    transDur: 0.65,
    // Accumulator
    accum: 0,
    skidAccum: 0,
    dustAccum: 0,
    rngSeed: 123456
  };

  function fastRand() {
    st.rngSeed = (st.rngSeed * 1664525 + 1013904223) >>> 0;
    return st.rngSeed / 4294967296;
  }

  function loadBestLap() {
    try {
      var raw = localStorage.getItem(BEST_KEY);
      var num = raw ? parseFloat(raw) : NaN;
      return (isFinite(num) && num > 1) ? num : null;
    } catch (e) { return null; }
  }

  function saveBestLap(sec) {
    try { localStorage.setItem(BEST_KEY, String(sec.toFixed(3))); } catch (e) {}
  }

  function fmtTime(sec) {
    if (sec === null || sec === undefined || !isFinite(sec)) return '--:--.--';
    var mins = Math.floor(sec / 60);
    var rem = sec - mins * 60;
    var whole = Math.floor(rem);
    var cs = Math.floor((rem - whole) * 100);
    return (mins < 10 ? '0' : '') + mins + ':' + (whole < 10 ? '0' : '') + whole + '.' + (cs < 10 ? '0' : '') + cs;
  }

  function resetCarAtStart() {
    var tr = buildTrack();
    var startIdx = (tr.n - 4 + tr.n) % tr.n;
    var s0 = tr.samples[startIdx];
    st.x = s0.x;
    st.y = s0.y;
    st.vx = 0; st.vy = 0;
    st.heading = s0.heading;
    st.yawRate = 0;
    st.speed = 0;
    st.steer = 0;
    st.braking = false;
    st.handbrake = false;
    st.z = 0; st.vz = 0;
    st.airborne = false; st.wasAirborne = false;
    st.jumpCount = 0; st.maxAirZ = 0;
    st.squash = 0; st.squashVel = 0; st.shake = 0;
    st.trackIdx = startIdx;
    st.sNorm = s0.sNorm; st.prevSNorm = s0.sNorm;
    st.surface = s0.surface;
    st.lap = 1;
    st.lapTime = 0;
    st.bestLap = loadBestLap();
    st.lastLapTime = null;
    st.sectors = [false, false, false];
    st.lapsCompleted = 0;
    st.camX = s0.x; st.camY = s0.y;
    st.camAngle = s0.heading;
    st.camZoom = 5.6;
    st.accum = 0;
    st.skidAccum = 0;
    st.dustAccum = 0;
    for (var i = 0; i < MAX_PARTICLES; i++) particles[i].active = false;
    for (var j = 0; j < MAX_SKIDS; j++) skids[j].active = false;
  }

  // ---- HUD & Styles ----
  var RALLY_STYLE_ID = 'castleRallyStyles';
  function injectStyles() {
    if (document.getElementById(RALLY_STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = RALLY_STYLE_ID;
    s.textContent = [
      '.cr-hud-lap {',
      '  position: absolute;',
      '  top: calc(max(14px, env(safe-area-inset-top, 14px)) + 52px);',
      '  left: 14px;',
      '  display: inline-flex; align-items: center; gap: 10px;',
      '  padding: 6px 13px; border-radius: 999px;',
      '  background: var(--cd-bg); color: var(--cd-ink);',
      '  border: 1px solid var(--cd-border);',
      '  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);',
      '  box-shadow: var(--cd-shadow);',
      '  font-size: 12px; font-weight: 400; letter-spacing: 0.02em;',
      '  font-variant-numeric: tabular-nums;',
      '  pointer-events: none; z-index: 6;',
      '}',
      '.cr-hud-lap .cr-tag { font-size: 10px; letter-spacing: 0.08em; color: var(--cd-muted); text-transform: uppercase; }',
      '.cr-hud-lap .cr-val { color: var(--cd-ink); font-weight: 500; }',
      '.cr-hud-lap .cr-best { color: var(--cd-gold); }',
      '.cr-hud-lap .cr-sep { width: 1px; height: 12px; background: var(--cd-border); }',
      '.cr-surf-pill {',
      '  font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase;',
      '  color: var(--cd-gold); font-weight: 500;',
      '}',
      '.cr-city-btn {',
      '  height: 38px; padding: 0 13px; border-radius: 999px;',
      '  display: inline-flex; align-items: center; justify-content: center; gap: 5px;',
      '  background: var(--cd-bg); color: var(--cd-ink);',
      '  border: 1px solid var(--cd-border);',
      '  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);',
      '  box-shadow: var(--cd-shadow);',
      '  font: 500 12px/1 "Inter", -apple-system, BlinkMacSystemFont, sans-serif;',
      '  letter-spacing: 0.02em; cursor: pointer; pointer-events: auto;',
      '}',
      '.cr-city-btn:active { transform: scale(0.96); }',
      'body.castle-rally-active #cdScore, body.castle-rally-active .cd-score-wrap, body.castle-rally-active .cd-div, body.castle-rally-active #cdTeleBtn { display: none !important; }',
      'body.castle-rally-active #map { visibility: hidden !important; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  function mountHud() {
    if (!host || !host.overlay) return;
    injectStyles();
    document.body.classList.add('castle-rally-active');

    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.className = 'cr-hud-lap';
      hudEl.id = 'crLapHud';
      hudEl.innerHTML = [
        '<span class="cr-tag">LAP</span><span class="cr-val" id="crLapNum">1</span>',
        '<span class="cr-sep"></span>',
        '<span class="cr-val" id="crLapTime">00:00.00</span>',
        '<span class="cr-sep"></span>',
        '<span class="cr-tag">BEST</span><span class="cr-val cr-best" id="crBestTime">--:--.--</span>',
        '<span class="cr-sep"></span>',
        '<span class="cr-surf-pill" id="crSurfTag">GRAVEL</span>'
      ].join('');
      host.overlay.appendChild(hudEl);
      lapEl = hudEl.querySelector('#crLapNum');
      timerEl = hudEl.querySelector('#crLapTime');
      bestEl = hudEl.querySelector('#crBestTime');
      surfEl = hudEl.querySelector('#crSurfTag');
    }

    var actions = host.overlay.querySelector('.cd-actions');
    if (actions && !cityBtnEl) {
      cityBtnEl = document.createElement('button');
      cityBtnEl.type = 'button';
      cityBtnEl.id = 'crCityBtn';
      cityBtnEl.className = 'cr-city-btn';
      cityBtnEl.title = 'Return to city';
      cityBtnEl.setAttribute('aria-label', 'Return to city');
      cityBtnEl.textContent = 'City';
      cityBtnEl.addEventListener('click', function(e) {
        e.stopPropagation();
        exit();
      });
      actions.insertBefore(cityBtnEl, actions.firstChild);
    }
    syncHudDom();
  }

  function unmountHud() {
    document.body.classList.remove('castle-rally-active');
    if (hudEl && hudEl.parentNode) hudEl.parentNode.removeChild(hudEl);
    if (cityBtnEl && cityBtnEl.parentNode) cityBtnEl.parentNode.removeChild(cityBtnEl);
    hudEl = null; cityBtnEl = null;
    lapEl = null; timerEl = null; bestEl = null; surfEl = null;
  }

  function syncHudDom() {
    if (host && host.setHudSpeed) {
      host.setHudSpeed(Math.round(Math.abs(st.speed) * 2.23694));
    }
    if (lapEl) lapEl.textContent = String(st.lap);
    if (timerEl) timerEl.textContent = fmtTime(st.lapTime);
    if (bestEl) bestEl.textContent = fmtTime(st.bestLap);
    if (surfEl) {
      surfEl.textContent = st.airborne ? 'AIR' : (SURFACES[st.surface] ? SURFACES[st.surface].label : 'GRAVEL');
    }
  }

  // ---- Fixed-Timestep Rally Physics ----
  function stepPhysics(dt, inp) {
    var tr = buildTrack();
    var q = nearestTrackSample(st.x, st.y, st.trackIdx);
    st.trackIdx = q.idx;
    st.prevSNorm = st.sNorm;
    st.sNorm = q.sNorm;
    st.surface = q.surface;

    var surf = SURFACES[st.surface] || SURFACES.gravel;
    var steerInput = clamp(inp.steer || 0, -1, 1);
    var gas = clamp(inp.gas || 0, 0, 1);
    var brake = clamp(inp.brake || 0, 0, 1);
    var handbrake = !!inp.handbrake;
    st.braking = brake > 0.05 || handbrake;
    st.handbrake = handbrake;

    // Smooth visual steering angle
    st.steer += (steerInput - st.steer) * Math.min(1, dt * 14);

    // Forward & right unit vectors (heading 0 = North (0,-1), PI/2 = East (1,0))
    var fx = Math.sin(st.heading);
    var fy = -Math.cos(st.heading);
    var rx = Math.cos(st.heading);
    var ry = Math.sin(st.heading);

    var vFwd = st.vx * fx + st.vy * fy;
    var vLat = st.vx * rx + st.vy * ry;

    // Check jump ramp elevation & launch
    var jp = (q.dist <= TRACK_HALF_W + 1.0) ? jumpAtSNorm(st.sNorm) : null;
    var movingTrackFwd = (fx * q.sample.tx + fy * q.sample.ty) > 0.25;

    if (!st.airborne) {
      if (jp && movingTrackFwd && st.sNorm >= jp.sStart && st.sNorm <= jp.sCrest) {
        var frac = (st.sNorm - jp.sStart) / Math.max(0.001, jp.sCrest - jp.sStart);
        st.z = frac * jp.rampH;
        // Crossing crest at speed -> launch!
        if (frac > 0.78 && vFwd > 11.5) {
          st.airborne = true;
          st.vz = clamp(vFwd * jp.slope, 4.2, 13.5);
          st.jumpCount++;
        }
      } else if (st.z > 0) {
        // Gentle settle if not launched
        st.z = Math.max(0, st.z - dt * 6);
      }
    }

    if (st.airborne) {
      // Airborne: zero tire grip, gravity pulls car down
      st.vz -= GRAVITY * dt;
      st.z += st.vz * dt;
      if (st.z > st.maxAirZ) st.maxAirZ = st.z;
      // Air drag is very light, yaw decays gently
      st.vx *= (1 - 0.06 * dt);
      st.vy *= (1 - 0.06 * dt);
      st.yawRate *= (1 - 1.8 * dt);
      st.heading = wrapAngle(st.heading + st.yawRate * dt);

      if (st.z <= 0) {
        st.z = 0;
        var impact = Math.abs(st.vz);
        st.vz = 0;
        st.airborne = false;
        st.wasAirborne = true;
        st.squashVel = -clamp(impact * 0.055, 0.12, 0.36);
        st.shake = clamp(impact * 0.55, 1.8, 5.5);
        // Landing dust/gravel burst from all four wheels
        var burstKind = st.surface === 'water' ? 'water' : (st.surface === 'mud' ? 'mud' : 'dust');
        for (var bi = 0; bi < 18; bi++) {
          var ba = (bi / 18) * Math.PI * 2 + fastRand() * 0.3;
          var bspd = 4 + fastRand() * 9;
          spawnParticle(
            st.x + (fastRand() - 0.5) * 2.2,
            st.y + (fastRand() - 0.5) * 2.2,
            st.vx * 0.25 + Math.cos(ba) * bspd,
            st.vy * 0.25 + Math.sin(ba) * bspd,
            1.6 + fastRand() * 1.6,
            3.2,
            0.45 + fastRand() * 0.35,
            burstKind
          );
        }
      }
    } else {
      // Grounded loose-surface rally physics
      var accel = 24.5; // crisp Group B turbo/supercharged launch
      var reverseAccel = 12.0;
      var brakeDecel = 32.0;

      if (gas > 0) {
        var speedRatio = clamp(vFwd / surf.maxSpeed, 0, 1.2);
        var torque = accel * (1 - 0.58 * speedRatio);
        vFwd += gas * Math.max(2.5, torque) * dt;
      }
      if (brake > 0) {
        if (vFwd > 1.2) {
          vFwd = Math.max(0, vFwd - brake * brakeDecel * dt);
        } else {
          vFwd = Math.max(-14, vFwd - brake * reverseAccel * dt);
        }
      }
      if (handbrake && vFwd > 2) {
        vFwd = Math.max(0, vFwd - 14 * dt);
      }

      // Rolling & surface drag (water/mud slow you down clearly)
      vFwd -= vFwd * surf.drag * dt;
      if (Math.abs(vFwd) > surf.maxSpeed) {
        vFwd += (Math.sign(vFwd) * surf.maxSpeed - vFwd) * Math.min(1, dt * 3.5);
      }

      // Steering & controllable rally drift
      var speedFactor = clamp(Math.abs(vFwd) / 7.5, 0, 1);
      var dirSign = vFwd >= -0.4 ? 1 : -1;
      var slipRatio = Math.abs(vLat) / (Math.abs(vFwd) + 4.5);
      var sliding = handbrake || slipRatio > 0.22 || (Math.abs(steerInput) > 0.55 && Math.abs(vFwd) > 16 && st.surface !== 'tarmac');

      var targetYawRate = steerInput * dirSign * speedFactor * (handbrake ? 3.2 : (sliding ? 2.55 : 2.25));
      st.yawRate += (targetYawRate - st.yawRate) * Math.min(1, dt * 11);
      st.heading = wrapAngle(st.heading + st.yawRate * dt);

      // Re-project velocity onto new heading (gives natural tail-out slip angle!)
      fx = Math.sin(st.heading);
      fy = -Math.cos(st.heading);
      rx = Math.cos(st.heading);
      ry = Math.sin(st.heading);

      // Lateral grip kills side-slip slower on gravel/mud -> smooth, catchable drifts
      var latGrip = handbrake ? surf.driftGrip * 0.55 : (sliding ? surf.driftGrip : surf.grip);
      vLat *= Math.exp(-latGrip * dt);

      // Slight rally throttle-out kick when sliding on loose surfaces
      if (gas > 0.4 && Math.abs(steerInput) > 0.35 && Math.abs(vFwd) > 14 && st.surface !== 'tarmac') {
        vLat -= steerInput * 3.2 * dt;
      }

      st.vx = fx * vFwd + rx * vLat;
      st.vy = fy * vFwd + ry * vLat;

      // Tire marks & surface particles
      var absLat = Math.abs(vLat);
      var speedNow = Math.hypot(st.vx, st.vy);
      if ((absLat > 2.4 || handbrake || (st.surface === 'mud' && speedNow > 6)) && speedNow > 4) {
        st.skidAccum += dt;
        if (st.skidAccum >= 0.025) {
          st.skidAccum = 0;
          var rearX = st.x - fx * 1.45;
          var rearY = st.y - fy * 1.45;
          spawnSkid(rearX - rx * 0.72, rearY - ry * 0.72, st.heading, st.surface, absLat / 10 + 0.25);
          spawnSkid(rearX + rx * 0.72, rearY + ry * 0.72, st.heading, st.surface, absLat / 10 + 0.25);
        }
      }

      if (speedNow > 5) {
        st.dustAccum += dt * (1 + absLat * 0.22 + (st.surface === 'water' ? 1.8 : 0));
        var interval = st.surface === 'water' ? 0.018 : (st.surface === 'tarmac' ? 0.06 : 0.026);
        if (st.dustAccum >= interval) {
          st.dustAccum = 0;
          var pKind = st.surface === 'water' ? 'water' : (st.surface === 'mud' ? 'mud' : (st.surface === 'tarmac' ? (absLat > 3.5 ? 'smoke' : null) : 'dust'));
          if (pKind) {
            var rwx = st.x - fx * 1.75;
            var rwy = st.y - fy * 1.75;
            for (var side = -1; side <= 1; side += 2) {
              var spread = st.surface === 'water' ? 7.5 : 3.2;
              spawnParticle(
                rwx + rx * side * 0.78,
                rwy + ry * side * 0.78,
                -fx * speedNow * 0.14 + rx * side * (1.2 + fastRand() * spread) + (fastRand() - 0.5) * 2,
                -fy * speedNow * 0.14 + ry * side * (1.2 + fastRand() * spread) + (fastRand() - 0.5) * 2,
                pKind === 'water' ? (1.1 + fastRand() * 1.0) : (1.3 + fastRand() * 1.2),
                pKind === 'water' ? 2.4 : 3.0,
                pKind === 'water' ? 0.38 : 0.58,
                pKind
              );
            }
          }
        }
      }
    }

    // Integrate position
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    st.speed = Math.hypot(st.vx, st.vy);

    // Outer barrier containment (smooth wall slide along hay bales / tire walls)
    var qAfter = nearestTrackSample(st.x, st.y, st.trackIdx);
    var maxLat = TRACK_HALF_W + SHOULDER_W;
    if (Math.abs(qAfter.signedLat) > maxLat) {
      var sgn = Math.sign(qAfter.signedLat);
      var nx = qAfter.sample.nx, ny = qAfter.sample.ny;
      st.x = qAfter.sample.x + nx * sgn * maxLat;
      st.y = qAfter.sample.y + ny * sgn * maxLat;
      var vn = st.vx * (nx * sgn) + st.vy * (ny * sgn);
      if (vn > 0) {
        st.vx -= nx * sgn * vn * 1.25;
        st.vy -= ny * sgn * vn * 1.25;
        st.vx *= 0.86;
        st.vy *= 0.86;
        if (vn > 4) st.shake = Math.max(st.shake, clamp(vn * 0.3, 1, 3.5));
      }
    }

    // Suspension squash spring & camera shake decay
    var springK = 140, dampC = 14;
    var accSq = -springK * st.squash - dampC * st.squashVel;
    st.squashVel += accSq * dt;
    st.squash += st.squashVel * dt;
    st.shake *= Math.exp(-10 * dt);

    // Lap timer & checkpoint gates (25%, 50%, 75%)
    st.lapTime += dt;
    if (st.sNorm >= 0.22 && st.sNorm <= 0.34) st.sectors[0] = true;
    if (st.sNorm >= 0.48 && st.sNorm <= 0.62) st.sectors[1] = true;
    if (st.sNorm >= 0.74 && st.sNorm <= 0.88) st.sectors[2] = true;

    // Detect crossing start/finish line forward (prevSNorm > 0.85 -> sNorm < 0.15)
    if (st.prevSNorm > 0.85 && st.sNorm < 0.15 && st.sectors[0] && st.sectors[1] && st.sectors[2]) {
      st.lastLapTime = st.lapTime;
      st.lapsCompleted++;
      if (st.bestLap === null || st.lapTime < st.bestLap) {
        st.bestLap = st.lapTime;
        saveBestLap(st.bestLap);
      }
      st.lap++;
      st.lapTime = 0;
      st.sectors = [false, false, false];
    }

    // Update particles & skid fade
    for (var pi = 0; pi < MAX_PARTICLES; pi++) {
      var pt = particles[pi];
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) { pt.active = false; continue; }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-2.8 * dt);
      pt.vy *= Math.exp(-2.8 * dt);
      pt.size += pt.grow * dt;
      pt.alpha = 1 - pt.life / pt.maxLife;
    }
    for (var si = 0; si < MAX_SKIDS; si++) {
      var sk = skids[si];
      if (!sk.active) continue;
      sk.alpha -= dt * 0.045;
      if (sk.alpha <= 0.01) sk.active = false;
    }

    // Smooth camera chase (follows car, turns with car by default, zooms out subtly with speed & jump)
    var lookAhead = clamp(st.speed * 0.35, 0, 14);
    var targetCamX = st.x + fx * lookAhead;
    var targetCamY = st.y + fy * lookAhead;
    st.camX += (targetCamX - st.camX) * Math.min(1, dt * 10);
    st.camY += (targetCamY - st.camY) * Math.min(1, dt * 10);

    var camMode = (host && host.getCameraMode) ? host.getCameraMode() : 'car';
    var targetAngle = camMode === 'north' ? 0 : st.heading;
    var angDiff = wrapAngle(targetAngle - st.camAngle);
    st.camAngle = wrapAngle(st.camAngle + angDiff * Math.min(1, dt * 7.5));

    var speedZoomOut = clamp((st.speed - 8) / 48, 0, 1) * 1.45;
    var airZoomOut = clamp(st.z * 0.28, 0, 0.9);
    var targetZoom = 6.2 - speedZoomOut - airZoomOut;
    st.camZoom += (targetZoom - st.camZoom) * Math.min(1, dt * 4.5);
  }

  // ---- Drawing: Lancia 037-inspired Group B Rally Car ----
  function drawRallyCar(ctx, pxPerM, night) {
    var s = pxPerM;
    var len = CAR_DEF.len * s;
    var wid = CAR_DEF.wid * s;
    var hw = wid * 0.5;
    var hl = len * 0.5;

    // Pseudo-3D jump scale + landing suspension squash
    var airScale = 1 + st.z * 0.095;
    var squashX = 1 - st.squash * 0.45;
    var squashY = 1 + st.squash * 0.35;

    // 1. Dynamic drop shadow (separates & softens with altitude z)
    ctx.save();
    var shOffX = (0.35 + st.z * 0.75) * s;
    var shOffY = (0.45 + st.z * 0.90) * s;
    var shAlpha = clamp((night ? 0.55 : 0.30) * (1 - st.z * 0.14), 0.10, 0.55);
    ctx.translate(shOffX, shOffY);
    ctx.fillStyle = 'rgba(12, 10, 8, ' + shAlpha.toFixed(3) + ')';
    roundRectPath(ctx, -hw * 1.04, -hl * 1.02, wid * 1.08, len * 1.04, hw * 0.32);
    ctx.fill();
    ctx.restore();

    ctx.save();
    // Slight visual lift when airborne
    ctx.translate(0, -st.z * 0.45 * s);
    ctx.scale(airScale * squashX, airScale * squashY);

    // 2. Night headlight cones + 4-lamp rally light pod beams (drawn behind nose)
    if (night) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Regular white headlights from front corners (longer, focused white cones)
      for (var hi = 0; hi < CAR_DEF.lights.front.length; hi++) {
        var lf = CAR_DEF.lights.front[hi];
        var lx = lf[0] * s, ly = lf[1] * s;
        var grad = ctx.createLinearGradient(lx, ly, lx, ly - 35 * s);
        grad.addColorStop(0, 'rgba(255, 254, 250, 0.52)');
        grad.addColorStop(0.48, 'rgba(246, 250, 255, 0.22)');
        grad.addColorStop(1, 'rgba(240, 248, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lx - 0.18 * s, ly);
        ctx.lineTo(lx - 7.4 * s, ly - 35 * s);
        ctx.lineTo(lx + 7.4 * s, ly - 35 * s);
        ctx.lineTo(lx + 0.18 * s, ly);
        ctx.closePath();
        ctx.fill();
      }
      // Nose-mounted 4-lamp selective-yellow rally fog/spot lamps (wider, shorter warm-yellow beams)
      for (var pi = 0; pi < CAR_DEF.lights.pod.length; pi++) {
        var lp = CAR_DEF.lights.pod[pi];
        var px = lp[0] * s, py = lp[1] * s;
        var spread = (pi === 0 ? -0.34 : (pi === 3 ? 0.34 : (pi === 1 ? -0.12 : 0.12)));
        var lenFog = (pi === 0 || pi === 3) ? 20 * s : 24 * s;
        var halfFan = (pi === 0 || pi === 3) ? 8.2 * s : 6.4 * s;
        var g2 = ctx.createLinearGradient(px, py, px + spread * lenFog, py - lenFog);
        g2.addColorStop(0, 'rgba(255, 218, 68, 0.44)');
        g2.addColorStop(0.45, 'rgba(255, 204, 48, 0.20)');
        g2.addColorStop(1, 'rgba(255, 192, 32, 0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.moveTo(px - 0.16 * s, py);
        ctx.lineTo(px + spread * lenFog - halfFan, py - lenFog);
        ctx.lineTo(px + spread * lenFog + halfFan, py - lenFog);
        ctx.lineTo(px + 0.16 * s, py);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Chunky rally wheels (front wheels steer)
    var wheelW = 0.34 * s, wheelL = 0.72 * s;
    var wheelPos = [
      { x: -hw * 0.94, y: -hl * 0.58, steer: true },
      { x:  hw * 0.94, y: -hl * 0.58, steer: true },
      { x: -hw * 0.98, y:  hl * 0.58, steer: false },
      { x:  hw * 0.98, y:  hl * 0.58, steer: false }
    ];
    ctx.fillStyle = '#1E1D1B';
    for (var wi = 0; wi < wheelPos.length; wi++) {
      var wp = wheelPos[wi];
      ctx.save();
      ctx.translate(wp.x, wp.y);
      if (wp.steer) ctx.rotate(st.steer * 0.42);
      roundRectPath(ctx, -wheelW * 0.5, -wheelL * 0.5, wheelW, wheelL, wheelW * 0.25);
      ctx.fill();
      ctx.restore();
    }

    // 4. Low wide Group B wedge body with boxy flared wheel arches
    var bodyBase = night ? '#DCD6C8' : '#F4F0E6';
    var bodyShade = night ? '#B9B2A3' : '#DED8CA';

    // Boxy flared arches (front & rear blisters)
    ctx.fillStyle = bodyShade;
    roundRectPath(ctx, -hw * 1.04, -hl * 0.76, wid * 1.08, hl * 0.46, hw * 0.14);
    ctx.fill();
    roundRectPath(ctx, -hw * 1.06, hl * 0.28, wid * 1.12, hl * 0.52, hw * 0.14);
    ctx.fill();

    // Main wedge chassis
    ctx.fillStyle = bodyBase;
    ctx.strokeStyle = night ? 'rgba(20,18,16,0.65)' : 'rgba(40,35,28,0.32)';
    ctx.lineWidth = Math.max(0.8, 0.06 * s);
    roundRectPath(ctx, -hw * 0.94, -hl, wid * 0.94, len, hw * 0.22);
    ctx.fill();
    ctx.stroke();

    // 5. Classic motorsport rally stripes (red & blue, zero logos or text)
    // Center twin stripe + outer accent stripes along nose & flanks
    ctx.fillStyle = '#2B5B9E'; // deep cobalt blue
    ctx.fillRect(-hw * 0.30, -hl * 0.98, hw * 0.16, len * 0.96);
    ctx.fillRect(hw * 0.14, -hl * 0.98, hw * 0.16, len * 0.96);
    ctx.fillStyle = '#C93A32'; // motorsport red
    ctx.fillRect(-hw * 0.14, -hl * 0.98, hw * 0.28, len * 0.96);

    // Side flank stripes
    ctx.fillStyle = '#C93A32';
    ctx.fillRect(-hw * 0.90, -hl * 0.36, hw * 0.10, hl * 0.88);
    ctx.fillRect(hw * 0.80, -hl * 0.36, hw * 0.10, hl * 0.88);

    // Front hood intake vent
    ctx.fillStyle = '#262422';
    roundRectPath(ctx, -hw * 0.32, -hl * 0.72, hw * 0.64, hl * 0.16, hw * 0.05);
    ctx.fill();

    // 6. Cabin: wrap-around dark windshield, roof, roof vent scoop
    ctx.fillStyle = night ? '#141920' : '#252B33';
    ctx.beginPath();
    ctx.moveTo(-hw * 0.72, -hl * 0.30);
    ctx.lineTo(hw * 0.72, -hl * 0.30);
    ctx.lineTo(hw * 0.62, -hl * 0.02);
    ctx.lineTo(-hw * 0.62, -hl * 0.02);
    ctx.closePath();
    ctx.fill();

    // Roof panel (clean white/ivory)
    ctx.fillStyle = bodyBase;
    roundRectPath(ctx, -hw * 0.60, -hl * 0.04, hw * 1.20, hl * 0.42, hw * 0.08);
    ctx.fill();

    // Roof vent / air scoop
    ctx.fillStyle = '#2B2825';
    roundRectPath(ctx, -hw * 0.16, hl * 0.02, hw * 0.32, hl * 0.14, hw * 0.04);
    ctx.fill();

    // 7. Signature Lancia 037 rear engine-deck louvres (dark horizontal slats)
    ctx.fillStyle = '#1E1D1B';
    roundRectPath(ctx, -hw * 0.56, hl * 0.40, hw * 1.12, hl * 0.36, hw * 0.06);
    ctx.fill();
    ctx.strokeStyle = night ? 'rgba(215, 208, 194, 0.35)' : 'rgba(244, 240, 230, 0.55)';
    ctx.lineWidth = Math.max(0.7, 0.05 * s);
    for (var lv = 0; lv < 4; lv++) {
      var ly2 = hl * (0.46 + lv * 0.08);
      ctx.beginPath();
      ctx.moveTo(-hw * 0.48, ly2);
      ctx.lineTo(hw * 0.48, ly2);
      ctx.stroke();
    }

    // 8. Wide Group B rear wing
    ctx.fillStyle = bodyBase;
    ctx.strokeStyle = night ? '#181614' : 'rgba(38, 34, 28, 0.45)';
    ctx.lineWidth = Math.max(0.8, 0.06 * s);
    roundRectPath(ctx, -hw * 0.96, hl * 0.80, wid * 0.96, hl * 0.18, hw * 0.05);
    ctx.fill();
    ctx.stroke();
    // Wing endplates (red)
    ctx.fillStyle = '#C93A32';
    ctx.fillRect(-hw * 0.98, hl * 0.78, hw * 0.10, hl * 0.22);
    ctx.fillRect(hw * 0.88, hl * 0.78, hw * 0.10, hl * 0.22);

    // 9. Regular white corner headlights + nose light pod (4 round selective-yellow rally fog/spot lamps)
    for (var fi = 0; fi < CAR_DEF.lights.front.length; fi++) {
      var fl = CAR_DEF.lights.front[fi];
      ctx.fillStyle = night ? '#FFFFFF' : '#ECEBE6';
      ctx.beginPath();
      ctx.arc(fl[0] * s, fl[1] * s, 0.15 * s, 0, Math.PI * 2);
      ctx.fill();
      if (night) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.arc(fl[0] * s, fl[1] * s, 0.28 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Pod housing bar
    ctx.fillStyle = '#23211F';
    roundRectPath(ctx, -0.54 * s, -2.18 * s, 1.08 * s, 0.22 * s, 0.08 * s);
    ctx.fill();
    // 4 round selective-yellow rally fog lamps
    for (var pdi = 0; pdi < CAR_DEF.lights.pod.length; pdi++) {
      var pl = CAR_DEF.lights.pod[pdi];
      ctx.fillStyle = night ? '#FFE055' : '#EED268';
      ctx.beginPath();
      ctx.arc(pl[0] * s, pl[1] * s, 0.13 * s, 0, Math.PI * 2);
      ctx.fill();
      if (night) {
        ctx.fillStyle = 'rgba(255, 214, 58, 0.55)';
        ctx.beginPath();
        ctx.arc(pl[0] * s, pl[1] * s, 0.27 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 10. Red taillights (brighten when braking)
    var brakeGlow = st.braking ? 1 : (night ? 0.65 : 0.35);
    for (var rli = 0; rli < CAR_DEF.lights.rear.length; rli++) {
      var rl = CAR_DEF.lights.rear[rli];
      ctx.fillStyle = st.braking ? '#FF3B30' : (night ? '#D9342B' : '#9E2B24');
      ctx.fillRect(rl[0] * s - 0.16 * s, rl[1] * s - 0.06 * s, 0.32 * s, 0.12 * s);
      if (night || st.braking) {
        ctx.fillStyle = 'rgba(255, 58, 48, ' + (0.35 * brakeGlow).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(rl[0] * s, rl[1] * s + 0.08 * s, (st.braking ? 0.42 : 0.26) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- Overhead Start/Finish Gantry (drawn ABOVE the car) ----
  function drawStartGantry(ctx, night) {
    var tr = buildTrack();
    var s0 = tr.samples[0];
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(Math.atan2(s0.ty, s0.tx));

    // Side truss pillars
    ctx.fillStyle = night ? '#3A3835' : '#4E4A44';
    ctx.fillRect(-1.3, -TRACK_HALF_W - 2.6, 2.6, 2.2);
    ctx.fillRect(-1.3, TRACK_HALF_W + 0.4, 2.6, 2.2);

    // Overhead bridge beam shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-1.2 + 2.4, -TRACK_HALF_W - 1.5 + 2.4, 3.2, (TRACK_HALF_W + 1.5) * 2);

    // Overhead gantry banner (clean dark & gold/ivory checkered motif, no sponsor text)
    ctx.fillStyle = night ? '#23201C' : '#2C2722';
    ctx.fillRect(-1.5, -TRACK_HALF_W - 1.8, 3.0, (TRACK_HALF_W + 1.8) * 2);

    // Gold/ivory accent bars along gantry
    ctx.fillStyle = night ? '#D9B362' : '#E8D9B5';
    ctx.fillRect(-1.5, -TRACK_HALF_W - 1.8, 0.45, (TRACK_HALF_W + 1.8) * 2);
    ctx.fillRect(1.05, -TRACK_HALF_W - 1.8, 0.45, (TRACK_HALF_W + 1.8) * 2);

    // Warm overhead floodlamps at night
    if (night) {
      for (var li = -2; li <= 2; li++) {
        var ly = li * 4.4;
        var lg = ctx.createRadialGradient(0, ly, 0.3, 0, ly, 5.2);
        lg.addColorStop(0, 'rgba(255, 232, 170, 0.72)');
        lg.addColorStop(1, 'rgba(255, 220, 140, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(0, ly, 5.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---- Main Render ----
  function renderTo(ctx, w, h, now) {
    var night = host && host.isNightMode ? host.isNightMode() : false;
    var weather = host && host.getWeather ? host.getWeather() : 'clear';
    var staticCanvas = getStaticCanvas(night);

    ctx.save();
    ctx.fillStyle = night ? '#181B20' : '#E6DFCE';
    ctx.fillRect(0, 0, w, h);

    // Camera transform: car sits slightly below center in chase view (like castle-drive.js)
    var camMode = (host && host.getCameraMode) ? host.getCameraMode() : 'car';
    var anchorX = w * 0.5;
    var anchorY = camMode === 'north' ? h * 0.5 : h * 0.62;
    var shakeX = st.shake > 0.05 ? (Math.sin(now * 0.09) * st.shake) : 0;
    var shakeY = st.shake > 0.05 ? (Math.cos(now * 0.11) * st.shake) : 0;
    var zoom = st.camZoom;

    ctx.save();
    ctx.translate(anchorX + shakeX, anchorY + shakeY);
    ctx.rotate(-st.camAngle);
    ctx.scale(zoom, zoom);
    ctx.translate(-st.camX, -st.camY);

    // 1. Pre-rendered static track & terrain in one fast drawImage call!
    ctx.drawImage(staticCanvas, 0, 0, WORLD_W, WORLD_H);

    // 2. Persistent fading tire / drift marks
    for (var si = 0; si < MAX_SKIDS; si++) {
      var sk = skids[si];
      if (!sk.active) continue;
      ctx.save();
      ctx.translate(sk.x, sk.y);
      ctx.rotate(sk.angle);
      if (sk.surface === 'tarmac') {
        ctx.fillStyle = 'rgba(20, 18, 16, ' + (sk.alpha * 0.65).toFixed(2) + ')';
      } else if (sk.surface === 'mud') {
        ctx.fillStyle = 'rgba(42, 28, 18, ' + (sk.alpha * 0.72).toFixed(2) + ')';
      } else {
        ctx.fillStyle = night
          ? 'rgba(22, 18, 14, ' + (sk.alpha * 0.62).toFixed(2) + ')'
          : 'rgba(130, 96, 56, ' + (sk.alpha * 0.52).toFixed(2) + ')';
      }
      ctx.fillRect(-0.22, -0.55, 0.44, 1.1);
      ctx.restore();
    }

    // 3. Object-pooled dust, gravel, mud, water splash particles
    for (var pi = 0; pi < MAX_PARTICLES; pi++) {
      var p = particles[pi];
      if (!p.active) continue;
      if (p.kind === 'water') {
        ctx.fillStyle = night
          ? 'rgba(180, 224, 245, ' + (p.alpha * 0.62).toFixed(2) + ')'
          : 'rgba(242, 250, 255, ' + (p.alpha * 0.78).toFixed(2) + ')';
      } else if (p.kind === 'mud') {
        ctx.fillStyle = 'rgba(72, 48, 30, ' + (p.alpha * 0.72).toFixed(2) + ')';
      } else if (p.kind === 'smoke') {
        ctx.fillStyle = 'rgba(215, 212, 206, ' + (p.alpha * 0.45).toFixed(2) + ')';
      } else {
        ctx.fillStyle = night
          ? 'rgba(116, 102, 82, ' + (p.alpha * 0.45).toFixed(2) + ')'
          : 'rgba(218, 192, 146, ' + (p.alpha * 0.58).toFixed(2) + ')';
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Lancia 037-inspired Rally Car
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(st.heading);
    drawRallyCar(ctx, 1, night);
    ctx.restore();

    // 5. Overhead Start/Finish gantry (car passes underneath)
    drawStartGantry(ctx, night);

    ctx.restore(); // end world transform

    // 6. Night subtle ambient vignette (focuses attention on the 4-lamp light pod beams)
    if (night) {
      var vig = ctx.createRadialGradient(anchorX, anchorY - 40, Math.min(w, h) * 0.25, anchorX, anchorY, Math.max(w, h) * 0.78);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(8, 10, 14, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // 7. Screen-space rain overlay when raining/storming
    if (weather === 'rain' || weather === 'storm') {
      ctx.save();
      var spdFactor = 1 + clamp(st.speed / 35, 0, 1.5);
      ctx.strokeStyle = night ? 'rgba(195, 220, 245, 0.34)' : 'rgba(235, 245, 255, 0.44)';
      for (var ri = 0; ri < RAIN_COUNT; ri++) {
        var rd = rainDrops[ri];
        var ry = ((rd.y + (now * 0.00085 * rd.spd * spdFactor)) % 1.15) * h - 20;
        var rx = ((rd.x + (now * 0.00012 * rd.spd)) % 1) * w;
        ctx.lineWidth = rd.w;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3.5, ry + rd.len * spdFactor);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8. Teleport warp transition effect (smooth fade + radial speed warp)
    if (st.transMode !== 'none') {
      var pT = clamp(st.transT / st.transDur, 0, 1);
      // Peak intensity at 0.0 (entering) or 1.0 (exiting)
      var intensity = st.transMode === 'in' ? (1 - pT) : pT;
      var eased = intensity * intensity * (3 - 2 * intensity);

      ctx.save();
      // Radial warp streaks
      var cx = w * 0.5, cy = h * 0.5;
      var maxR = Math.hypot(cx, cy);
      ctx.strokeStyle = night
        ? 'rgba(217, 179, 98, ' + (eased * 0.65).toFixed(3) + ')'
        : 'rgba(184, 138, 59, ' + (eased * 0.58).toFixed(3) + ')';
      for (var wi = 0; wi < 28; wi++) {
        var ang = (wi / 28) * Math.PI * 2 + eased * 0.4;
        var r0 = maxR * (0.14 + (1 - eased) * 0.35);
        var r1 = maxR * (0.45 + eased * 0.72);
        ctx.lineWidth = 1.2 + eased * 2.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.stroke();
      }
      // Smooth warm-gold / ivory / charcoal flash veil
      var veil = ctx.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR);
      if (night) {
        veil.addColorStop(0, 'rgba(217, 179, 98, ' + (eased * 0.32).toFixed(3) + ')');
        veil.addColorStop(1, 'rgba(14, 12, 10, ' + (eased * 0.96).toFixed(3) + ')');
      } else {
        veil.addColorStop(0, 'rgba(255, 250, 238, ' + (eased * 0.78).toFixed(3) + ')');
        veil.addColorStop(1, 'rgba(232, 222, 200, ' + (eased * 0.96).toFixed(3) + ')');
      }
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    ctx.restore();
  }

  // ---- Frame entry point called by castle-drive.js loop ----
  function frame(rawDt, now, paused) {
    if (!active || !host || !host.ctx || !host.canvas) return;

    var dt = clamp(rawDt || 0.016, 0, 0.1);

    // Advance teleport transition
    if (st.transMode !== 'none') {
      st.transT += dt;
      if (st.transT >= st.transDur) {
        var finishedMode = st.transMode;
        st.transMode = 'none';
        st.transT = 0;
        if (finishedMode === 'out') {
          finishExit();
          return;
        }
      }
    }

    if (!paused && st.transMode !== 'out') {
      var inp = host.readInput ? host.readInput() : { steer: 0, gas: 0, brake: 0, handbrake: false };
      st.accum = Math.min(st.accum + dt, 0.1);
      while (st.accum >= FIXED_DT) {
        stepPhysics(FIXED_DT, inp);
        st.accum -= FIXED_DT;
      }
    }

    syncHudDom();

    // Resize & render onto the shared drive canvas
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    if (host.canvas.width !== Math.round(w * dpr) || host.canvas.height !== Math.round(h * dpr)) {
      host.canvas.width = Math.round(w * dpr);
      host.canvas.height = Math.round(h * dpr);
    }
    host.ctx.save();
    host.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderTo(host.ctx, w, h, now || performance.now());
    host.ctx.restore();
  }

  // ---- Lifecycle ----
  function enter(hostApi, opts) {
    opts = opts || {};
    host = hostApi;
    active = true;
    buildTrack();
    resetCarAtStart();
    if (opts.instant) {
      st.transMode = 'none';
      st.transT = 0;
    } else {
      st.transMode = 'in';
      st.transT = 0;
    }
    mountHud();
    return true;
  }

  function exit(opts) {
    if (!active) return;
    opts = opts || {};
    if (opts.instant) {
      finishExit();
      return;
    }
    if (st.transMode === 'out') return;
    st.transMode = 'out';
    st.transT = 0;
  }

  function finishExit() {
    var cb = host && host.onExit;
    active = false;
    st.transMode = 'none';
    st.transT = 0;
    unmountHud();
    host = null;
    if (typeof cb === 'function') cb();
  }

  function forceExit() {
    if (!active) return;
    finishExit();
  }

  // ---- Helper for track overview rendering & deterministic testing ----
  function renderOverview(canvas, night) {
    var sc = getStaticCanvas(!!night);
    var ctx = canvas.getContext('2d');
    ctx.drawImage(sc, 0, 0, canvas.width, canvas.height);
    // Draw gantry & jump callout markers cleanly
    var sx = canvas.width / WORLD_W, sy = canvas.height / WORLD_H;
    ctx.save();
    ctx.scale(sx, sy);
    drawStartGantry(ctx, !!night);
    // Draw rally car at start line
    var s0 = buildTrack().samples[0];
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(s0.heading);
    drawRallyCar(ctx, 2.2, !!night);
    ctx.restore();
    ctx.restore();
  }

  function teleportTo(sNorm, speedMps) {
    var tr = buildTrack();
    var idx = Math.floor(clamp(sNorm, 0, 0.999) * tr.n) % tr.n;
    var s = tr.samples[idx];
    st.x = s.x; st.y = s.y;
    st.heading = s.heading;
    var sp = typeof speedMps === 'number' ? speedMps : 0;
    st.vx = Math.sin(s.heading) * sp;
    st.vy = -Math.cos(s.heading) * sp;
    st.speed = sp;
    st.trackIdx = idx;
    st.sNorm = s.sNorm;
    st.prevSNorm = s.sNorm;
    st.z = 0; st.vz = 0; st.airborne = false;
    st.camX = s.x; st.camY = s.y; st.camAngle = s.heading;
  }

  function stepDeterministic(dt, inp) {
    var steps = Math.max(1, Math.round(dt / FIXED_DT));
    var subDt = dt / steps;
    for (var i = 0; i < steps; i++) {
      stepPhysics(subDt, inp || { steer: 0, gas: 0, brake: 0, handbrake: false });
    }
    syncHudDom();
  }

  window.CastleRally = {
    CAR_DEF: CAR_DEF,
    JUMPS: JUMPS,
    ZONES: ZONES,
    enter: enter,
    exit: exit,
    forceExit: forceExit,
    isActive: function() { return active; },
    frame: frame,
    stepDeterministic: stepDeterministic,
    teleportTo: teleportTo,
    resetLap: resetCarAtStart,
    renderOverview: renderOverview,
    trackInfo: function() {
      var tr = buildTrack();
      return { totalLen: Math.round(tr.totalLen), samples: tr.n, jumps: JUMPS.length, zones: ZONES.length };
    },
    state: function() {
      return {
        active: active,
        x: st.x, y: st.y,
        heading: st.heading,
        speedMps: st.speed,
        speedMph: Math.round(st.speed * 2.23694),
        z: st.z,
        vz: st.vz,
        airborne: st.airborne,
        jumpCount: st.jumpCount,
        maxAirZ: st.maxAirZ,
        surface: st.surface,
        sNorm: st.sNorm,
        lap: st.lap,
        lapsCompleted: st.lapsCompleted,
        lapTime: st.lapTime,
        lastLapTime: st.lastLapTime,
        bestLap: st.bestLap,
        sectors: st.sectors.slice(),
        transMode: st.transMode,
        transT: st.transT,
        carId: CAR_DEF.id
      };
    }
  };
})();
