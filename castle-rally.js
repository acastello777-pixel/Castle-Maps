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
  var TRACK_HALF_W = 7.0;  // 14 m wide Hardpack-style narrow rally stage
  var SHOULDER_W = 3.2;  // outer barrier at 10.2 m from centerline
  var VERGE_W = 11.0;    // road + shoulder ribbon outer edge

  // =========================================================================
  // EASY-TO-TUNE RALLY HANDLING, CAMERA & BODY-ROLL CONSTANTS
  // Core physics values live at the top of castle-carphysics.js (TUNING);
  // override any key below to customize rally-stage feel, camera lag & roll.
  // =========================================================================
  var RALLY_HANDLING = {
    // --- Hardpack-style chase camera tunables ---
    cameraHeight: 2.15,          // m chase camera height above car ground (lower = faster feel)
    cameraTiltDeg: 10.5,         // deg downward pitch of chase camera
    cameraClosePortrait: 0.56,   // fraction of screen width the car occupies at rest in portrait (within 0.40..0.70)
    cameraCloseLandscape: 0.55,  // fraction of screen width in landscape
    cameraFollowLag: 0.42,       // s chase camera rotational lag during a drift (so car's side shows)
    cameraGripFollow: 5.2,       // 1/s chase camera rotational follow rate in normal grip
    cameraDriftSlipTrack: 0.96,  // 0..1 how strongly camera follows travel velocity during a slide
    cameraGripSlipTrack: 0.55,   // 0..1 travel velocity blending during normal cornering
    cameraCornerLook: 0.14,      // rad subtle look-into-corner yaw anticipation from steer/yawRate
    cameraSideSwing: 0.78,       // m lateral camera offset opposite slide so car flank & apex read clearly
    cameraBaseFovPortrait: 78,   // deg base vertical FOV in portrait
    cameraSpeedFovPortrait: 15,  // deg strong speed-based FOV widen in portrait (78 -> 96 deg)
    cameraBaseFovLandscape: 56,  // deg base vertical FOV in landscape
    cameraSpeedFovLandscape: 16, // deg strong speed-based FOV widen in landscape (56 -> 74 deg)
    // --- Chassis suspension tunables ---
    bodyRollStrength: 0.145,     // rad (~8.3 deg) Z-axis chassis tilt away from cornering
    bodyRollDriftBonus: 0.055    // rad extra Z-axis tilt leaning into a sustained drift
  };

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

  // Multi-stage rally courses (no mud; water splashes slow only ~10-15% briefly)
  var STAGES = [
    {
      id: 'finland',
      name: 'Finland Gravel',
      shortName: 'Finland',
      subtitle: 'Fast gravel · 4 crests & water ford',
      defaultSurface: 'gravel',
      creekSNorm: 0.825,
      roadBase: '#be9d70',
      rutColor: '#ad8d62',
      seed: 1337,
      ctrlPts: [
        [480, 960],  // Start/Finish straight East
        [760, 960],
        [1050, 945], // Jump #1 ("Crest Jump")
        [1290, 865], // Fast sweeper
        [1410, 690],
        [1390, 470], // Jump #2 ("Ouninpohja Crest")
        [1280, 260],
        [1070, 175], // Fast left into S-curve
        [880, 250],
        [740, 390],  // Technical hairpin
        [590, 250],
        [420, 185],  // Jump #3 ("Ridge Jump")
        [235, 275],
        [195, 455],  // Sweeping S-bend
        [325, 595],
        [210, 745],  // Creek water splash
        [230, 895],
        [340, 955]   // Jump #4 ("Finish Tabletop")
      ],
      zones: [
        { start: 0.36, end: 0.48, type: 'tarmac' },
        { start: 0.815, end: 0.835, type: 'water' }
      ],
      jumps: [
        { name: 'Crest Jump', sStart: 0.095, sCrest: 0.122, sEnd: 0.148, slope: 0.30, rampH: 1.7 },
        { name: 'Ouninpohja Crest', sStart: 0.255, sCrest: 0.285, sEnd: 0.312, slope: 0.32, rampH: 1.9 },
        { name: 'Ridge Jump', sStart: 0.610, sCrest: 0.638, sEnd: 0.665, slope: 0.28, rampH: 1.5 },
        { name: 'Finish Tabletop', sStart: 0.905, sCrest: 0.932, sEnd: 0.960, slope: 0.27, rampH: 1.4 }
      ]
    },
    {
      id: 'montecarlo',
      name: 'Monte Carlo Hairpins',
      shortName: 'Monte Carlo',
      subtitle: 'Mountain tarmac · Hairpins & 3 crests',
      defaultSurface: 'tarmac',
      creekSNorm: null,
      roadBase: '#63635d',
      rutColor: '#575751',
      seed: 2027,
      ctrlPts: [
        [520, 980],  // Start/Finish tarmac straight
        [820, 980],
        [1120, 960], // Fast entry
        [1360, 875], // Hairpin 1 entry
        [1415, 725], // Hairpin 1 apex
        [1170, 680], // Switchback West
        [985, 600],  // Hairpin 2 apex
        [1185, 500], // Switchback East + Jump #1
        [1380, 385], // Hairpin 3 entry
        [1325, 215], // Hairpin 3 apex
        [1060, 185], // High mountain ridge + Jump #2
        [780, 210],
        [540, 290],  // Alpine S-curves
        [350, 215],
        [200, 335],  // West descent
        [255, 525],
        [195, 725],  // Sweeping left + Jump #3
        [295, 920]
      ],
      zones: [
        { start: 0.60, end: 0.70, type: 'gravel' }
      ],
      jumps: [
        { name: 'Col Crest', sStart: 0.365, sCrest: 0.390, sEnd: 0.415, slope: 0.27, rampH: 1.4 },
        { name: 'Alpine Ridge', sStart: 0.560, sCrest: 0.588, sEnd: 0.615, slope: 0.30, rampH: 1.65 },
        { name: 'Descent Leap', sStart: 0.875, sCrest: 0.902, sEnd: 0.928, slope: 0.28, rampH: 1.5 }
      ]
    },
    {
      id: 'welsh',
      name: 'Welsh Forest',
      shortName: 'Welsh Forest',
      subtitle: 'Forest gravel · S-curves & creek ford',
      defaultSurface: 'gravel',
      creekSNorm: 0.825,
      roadBase: '#ad8e64',
      rutColor: '#9b7d55',
      seed: 4219,
      ctrlPts: [
        [500, 955],  // Forest start straight
        [770, 955],
        [1020, 925], // Flowing S-curve 1
        [1190, 815],
        [1355, 735], // East forest sweeper + Jump #1
        [1390, 540],
        [1265, 395], // S-curve 2
        [1310, 235],
        [1110, 175], // North crest + Jump #2
        [880, 230],
        [760, 375],  // Forest hairpin
        [615, 235],
        [415, 200],  // Timber chicane
        [245, 305],
        [335, 480],  // Winding forest esses
        [200, 635],  // Forest creek ford (water splash!)
        [230, 825],  // Jump #3 into finish
        [350, 935]
      ],
      zones: [
        { start: 0.40, end: 0.49, type: 'tarmac' },
        { start: 0.815, end: 0.838, type: 'water' }
      ],
      jumps: [
        { name: 'Pine Crest', sStart: 0.205, sCrest: 0.232, sEnd: 0.258, slope: 0.29, rampH: 1.6 },
        { name: 'Timber Ridge', sStart: 0.445, sCrest: 0.472, sEnd: 0.498, slope: 0.31, rampH: 1.75 },
        { name: 'Forest Tabletop', sStart: 0.885, sCrest: 0.912, sEnd: 0.938, slope: 0.27, rampH: 1.45 }
      ]
    }
  ];

  var activeStage = STAGES[0];
  var CTRL_PTS = activeStage.ctrlPts;
  var ZONES = activeStage.zones;
  var JUMPS = activeStage.jumps;

  var SURFACES = (window.CastleCarPhysics && window.CastleCarPhysics.SURFACES) ? window.CastleCarPhysics.SURFACES : {
    gravel:   { grip: 6.2,  driftGrip: 2.35, drag: 0.19, maxSpeed: 58, label: 'GRAVEL' },
    tarmac:   { grip: 10.6, driftGrip: 3.60, drag: 0.14, maxSpeed: 64, label: 'TARMAC' },
    water:    { grip: 4.8,  driftGrip: 2.25, drag: 0.24, maxSpeed: 54, splashDrag: 0.28, label: 'WATER' },
    offtrack: { grip: 3.8,  driftGrip: 1.95, drag: 0.62, maxSpeed: 36, label: 'ROUGH' }
  };

  // ---- Track geometry & pre-rendered offscreen layers ----
  var track = null;
  var stageColliders = [];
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
    return activeStage.defaultSurface || 'gravel';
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
        bank: 0,
        surface: surfaceAtSNorm(sNorm)
      };
    }
    // Compute smooth corner banking (outside of turn lifted, up to ~8 deg)
    var rawBank = new Float32Array(n);
    var creekSNTrack = typeof activeStage.creekSNorm === 'number' ? activeStage.creekSNorm : -1;
    for (var bm = 0; bm < n; bm++) {
      var sp0 = samples[(bm - 3 + n) % n], sp1 = samples[(bm + 3) % n];
      var cross = sp0.tx * sp1.ty - sp0.ty * sp1.tx;
      var snb = samples[bm].sNorm;
      var flatFactor = 1;
      if (snb < 0.03 || snb > 0.97) flatFactor = 0;
      if (creekSNTrack >= 0 && Math.abs(snb - creekSNTrack) < 0.035) flatFactor = 0;
      for (var bj = 0; bj < JUMPS.length; bj++) {
        if (snb >= JUMPS[bj].sStart - 0.015 && snb <= JUMPS[bj].sEnd + 0.01) flatFactor = 0;
      }
      rawBank[bm] = -clamp(cross * 0.42, -0.145, 0.145) * flatFactor;
    }
    for (var sm = 0; sm < n; sm++) {
      var accB = 0;
      for (var bo = -5; bo <= 5; bo++) accB += rawBank[(sm + bo + n) % n];
      samples[sm].bank = accB / 11;
    }

    // Generate deterministic scenery (trees, rocks, hay bales, tire walls) safely outside track
    var rng = seededRand(activeStage.seed || 1983037);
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

  function nearestTrackSample(x, y, hintIdx, out) {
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
        return makeTrackQuery(samples, bestIdx, x, y, out);
      }
    }
    for (var i = 0; i < n; i++) {
      var dx2 = x - samples[i].x, dy2 = y - samples[i].y;
      var d22 = dx2 * dx2 + dy2 * dy2;
      if (d22 < bestD2) { bestD2 = d22; bestIdx = i; }
    }
    return makeTrackQuery(samples, bestIdx, x, y, out);
  }

  var queryBefore = {}, queryAfter = {}, idleInput = { steer: 0, gas: 0, brake: 0, handbrake: false };
  function makeTrackQuery(samples, idx, x, y, out) {
    var s = samples[idx];
    var dx = x - s.x, dy = y - s.y;
    var signedLat = dx * s.nx + dy * s.ny;
    var dist = Math.abs(signedLat);
    var surf = dist <= TRACK_HALF_W ? s.surface : 'offtrack';
    var result = out || {};
    result.idx = idx;
    result.sample = s;
    result.sNorm = s.sNorm;
    result.signedLat = signedLat;
    result.dist = dist;
    result.surface = surf;
    return result;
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
    var overviewCreek = typeof activeStage.creekSNorm === 'number' ? activeStage.creekSNorm : 0.778;
    var creekIdx = samples.findIndex(function(s) { return s.sNorm >= overviewCreek; }); if (creekIdx < 0) creekIdx = Math.floor(overviewCreek * samples.length);
    var cs = samples[creekIdx];
    if (activeStage.creekSNorm !== null) {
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
    }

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

    // 4. Special surface patches for the current stage
    var tz = ZONES.find(function(z) { return z.type === 'tarmac'; });
    if (tz) {
        // Tarmac patch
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
    }

    var gz = ZONES.find(function(z) { return z.type === 'gravel'; });
    if (gz) {
      traceRangePath(ctx, samples, gz.start, gz.end, S);
      ctx.strokeStyle = night ? '#3B342B' : '#C5A272';
      ctx.lineWidth = (TRACK_HALF_W * 2) * S;
      ctx.stroke();
    }

    var wz = ZONES.find(function(z) { return z.type === 'water'; });
    if (wz) {
        // Water splash crossing over track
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
    p.height = roadProfile ? elevation(x, y, st.trackIdx, true) : 0;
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
    s.height = roadProfile ? (st.ground || 0) : 0;
    s.slope = Math.tan(st.bodyPitch || 0);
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
  var stageBtnEl = null, stageMenuEl = null, stageMenuOpen = false;
  var resetBtnEl = null, resetVeilEl = null, lastResetVis = false;
  var carPhys = null;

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
    // Camera & feel
    camX: 540, camY: 960,
    camAngle: Math.PI / 2,
    camZoom: 5.6, // px per meter
    camAccelLag: 0,
    accelLong: 0, accelLat: 0,
    drifting: false, driftDir: 0, counterSteer: 0, driftAngleDeg: 0,
    gear: 1, rpmNorm: 0, gasInput: 0,
    // Stuck / off-track reset
    stuckTimer: 0, offTrackTimer: 0, penetratingCollider: false,
    resetVisible: false, resetFade: 0, resetCount: 0,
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

  function loadBestMap() {
    try {
      var raw = localStorage.getItem(BEST_KEY);
      if (!raw) return {};
      if (raw.charAt(0) === '{') {
        var parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object') ? parsed : {};
      }
      var num = parseFloat(raw);
      if (isFinite(num) && num > 1) {
        var migrated = { finland: +num.toFixed(3) };
        try { localStorage.setItem(BEST_KEY, JSON.stringify(migrated)); } catch (e2) {}
        return migrated;
      }
    } catch (e) {}
    return {};
  }

  function loadBestLap(stageId) {
    var map = loadBestMap();
    var id = stageId || activeStage.id;
    var val = parseFloat(map[id]);
    return (isFinite(val) && val > 1) ? val : null;
  }

  function saveBestLap(sec, stageId) {
    try {
      var map = loadBestMap();
      var id = stageId || activeStage.id;
      map[id] = +sec.toFixed(3);
      localStorage.setItem(BEST_KEY, JSON.stringify(map));
    } catch (e) {}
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
    st.camAccelLag = 0;
    st.accelLong = 0; st.accelLat = 0;
    st.drifting = false; st.driftDir = 0; st.counterSteer = 0; st.driftAngleDeg = 0;
    st.gear = 1; st.rpmNorm = 0; st.gasInput = 0;
    st.stuckTimer = 0; st.offTrackTimer = 0; st.penetratingCollider = false;
    st.resetVisible = false; st.resetFade = 0;
    st.accum = 0;
    if (window.CastleCarPhysics) {
      if (!carPhys) carPhys = window.CastleCarPhysics.create();
      carPhys.reset({ x: s0.x, y: s0.y, vx: 0, vy: 0, heading: s0.heading, surface: s0.surface, airborne: false });
    }
    st.skidAccum = 0;
    st.dustAccum = 0;
    for (var i = 0; i < MAX_PARTICLES; i++) particles[i].active = false;
    for (var j = 0; j < MAX_SKIDS; j++) skids[j].active = false;
    resetVertical();
  }

  // Smoothly place car back on nearest centerline point facing race direction (speed 0, fair lap timing)
  function resetToTrack() {
    var tr = buildTrack();
    var q = nearestTrackSample(st.x, st.y, st.trackIdx);
    var targetIdx = q.idx;
    // Prevent shortcut exploit: never jump forward across a sector or start/finish line
    var sDiff = q.sNorm - st.sNorm;
    if (sDiff > 0.08 && sDiff < 0.75) {
      targetIdx = st.trackIdx;
    } else if (st.sNorm > 0.80 && q.sNorm < 0.20) {
      targetIdx = st.trackIdx;
    }
    var smp = tr.samples[targetIdx];
    st.x = smp.x;
    st.y = smp.y;
    st.vx = 0;
    st.vy = 0;
    st.heading = smp.heading;
    st.yawRate = 0;
    st.speed = 0;
    st.steer = 0;
    st.braking = false;
    st.handbrake = false;
    st.z = 0;
    st.vz = 0;
    st.airborne = false;
    st.wasAirborne = false;
    st.squash = 0;
    st.squashVel = 0;
    st.shake = 0;
    st.trackIdx = targetIdx;
    st.sNorm = smp.sNorm;
    st.prevSNorm = smp.sNorm;
    st.surface = smp.surface;
    st.drifting = false;
    st.driftDir = 0;
    st.driftBlend = 0;
    st.slipAngle = 0;
    st.counterSteer = 0;
    st.driftAngleDeg = 0;
    st.accelLong = 0;
    st.accelLat = 0;
    st.gear = 1;
    st.rpmNorm = 0;
    st.stuckTimer = 0;
    st.offTrackTimer = 0;
    st.penetratingCollider = false;
    st.resetVisible = false;
    st.resetFade = 1.0;
    st.resetCount++;
    st.camX = smp.x;
    st.camY = smp.y;
    st.camAngle = smp.heading;
    st.camSideSwing = 0;
    st.camCornerLook = 0;
    if (carPhys) {
      carPhys.reset({ x: smp.x, y: smp.y, vx: 0, vy: 0, heading: smp.heading, surface: smp.surface, airborne: false });
    }
    resetVertical();
    if (resetBtnEl) resetBtnEl.classList.remove('visible');
    if (resetVeilEl) resetVeilEl.style.opacity = '0.55';
    return true;
  }

  // ---- Drift scoring, pooled smoke and secondary HUD ----
  var MAX_SMOKE=40;
  var smoke=[],smokeSeed=7319,smokeAccum=0,smokeSide=1;
  for(var smokeI=0;smokeI<MAX_SMOKE;smokeI++){
    smoke.push({active:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,maxLife:1,size:1,rot:0,spin:0,kind:0});
  }
  var drift={active:false,score:0,angle:0,fadeTime:0,opacity:0,shownScore:-1,shownAngle:-1};
  var driftEl=null,driftScoreEl=null,driftAngleEl=null,miniMapEl=null,miniDotEl=null;
  var miniScale=1,miniOffX=0,miniOffY=0,miniLastX=-999,miniLastY=-999;
  var SMOKE_LIMITS=[40,24,16,12,8];
  function smokeLimit(){return R3?SMOKE_LIMITS[Math.min(R3.quality,4)]:MAX_SMOKE;}
  function smokeRand(){smokeSeed=(smokeSeed*1664525+1013904223)>>>0;return smokeSeed/4294967296;}
  function resetDrift3(){
    drift.active=false;drift.score=0;drift.angle=0;drift.fadeTime=0;drift.opacity=0;
    smokeAccum=0;
    for(var i=0;i<MAX_SMOKE;i++)smoke[i].active=false;
  }
  function trimSmoke3(){
    var limit=smokeLimit(),count=0;
    for(var i=0;i<MAX_SMOKE;i++){
      if(!smoke[i].active)continue;
      if(i>=limit||count>=limit)smoke[i].active=false;
      else count++;
    }
  }
  function spawnSmoke3(side,fx,fy,rx,ry){
    var limit=smokeLimit(),p=null,oldest=null;
    for(var i=0;i<limit;i++){
      var q=smoke[i];
      if(!q.active){p=q;break;}
      if(!oldest||q.life/q.maxLife>oldest.life/oldest.maxLife)oldest=q;
    }
    if(!p)p=oldest;
    if(!p)return;
    var x=st.x-fx*1.35+rx*side*1.12;
    var y=st.y-fy*1.35+ry*side*1.12;
    p.active=true;p.x=x;p.z=y;
    p.y=elevation(x,y,st.trackIdx,true)+.48;
    var outsideSide = st.driftDir ? -st.driftDir : side;
    var isOutsideRear = st.drifting && side === outsideSide;
    var outward = (isOutsideRear ? 1.55 : 0.75) + smokeRand() * (isOutsideRear ? 1.35 : 1.0);
    p.vx = st.vx * .22 - fx * (isOutsideRear ? 2.4 : 0.8) + rx * side * outward;
    p.vz = st.vy * .22 - fy * (isOutsideRear ? 2.4 : 0.8) + ry * side * outward;
    p.vy=.55+smokeRand()*.55;
    p.life=0;p.maxLife=1.05+smokeRand()*.45;
    p.size=.48+smokeRand()*.24;
    p.rot=smokeRand()*Math.PI*2;
    p.spin=(smokeRand()-.5)*1.8;
    var isWater = st.surface === 'water';
    if (isWater) {
      p.vy = 1.65 + smokeRand() * 1.35;
      p.vx = st.vx * .55 + rx * side * (2.6 + smokeRand() * 2.4);
      p.vz = st.vy * .55 + ry * side * (2.6 + smokeRand() * 2.4);
      p.maxLife = 0.65 + smokeRand() * 0.28;
      p.size = 0.36 + smokeRand() * 0.16;
      p.kind = 3;
    } else {
      p.kind = st.surface === 'tarmac' ? 2 : 0;
    }
  }
  function stepDrift3(dt){
    for(var i=0;i<MAX_SMOKE;i++){
      var p=smoke[i];if(!p.active)continue;
      p.life+=dt;
      if(p.life>=p.maxLife){p.active=false;continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      var drag=1/(1+1.6*dt);
      var horizontalDrag=1/(1+.08*dt);
      p.vx*=horizontalDrag;p.vz*=horizontalDrag;p.vy*=drag;
      p.rot+=p.spin*dt;
    }
    var fx=Math.sin(st.heading),fy=-Math.cos(st.heading);
    var rx=Math.cos(st.heading),ry=Math.sin(st.heading);
    var forward=st.vx*fx+st.vy*fy;
    var lateral=st.vx*rx+st.vy*ry;
    var speed=Math.sqrt(st.vx*st.vx+st.vy*st.vy);
    var angle=Math.atan2(Math.abs(lateral),Math.abs(forward))*180/Math.PI;
    var ground=!st.airborne&&forward>6;
    var sliding=ground&&angle<75&&angle>(drift.active&&drift.fadeTime<=.4?5.5:8);
    var waterSplash = !st.airborne && st.surface === 'water' && speed > 6;
    var smokeSlide = ground && (sliding || st.drifting || (st.handbrake && speed > 7));
    var gravelWake = ground && (st.surface === 'gravel' || st.surface === 'offtrack') && speed > 13;
    if (smokeSlide || waterSplash || gravelWake) {
      var rate = waterSplash ? 34 : smokeSlide ? 26 : 12;
      smokeAccum += dt * rate * (smokeLimit() / MAX_SMOKE);
      while (smokeAccum >= 1) {
        smokeAccum -= 1;
        // Bias gravel/dust roost toward the outside rear wheel during slides
        var emitSide = (st.drifting && st.driftDir && smokeRand() < 0.72) ? -st.driftDir : smokeSide;
        spawnSmoke3(emitSide, fx, fy, rx, ry);
        smokeSide = -smokeSide;
      }
    } else smokeAccum = 0;

    if(sliding){
      if(!drift.active){
        drift.active=true;drift.score=0;drift.angle=angle;
      }
      drift.fadeTime=0;
      drift.angle+=(angle-drift.angle)*Math.min(1,dt*12);
      drift.score+=dt*speed*angle*1.2;
      drift.opacity=1;
    }else if(drift.active){
      drift.fadeTime+=dt;
      if(drift.fadeTime<=.4)drift.opacity=1;
      else drift.opacity=clamp(1-(drift.fadeTime-.4)/.65,0,1);
      if(drift.opacity===0)drift.active=false;
    }
  }
  function mountDriftHud3(){
    if(!host||!host.overlay||driftEl)return;
    driftEl=document.createElement('div');
    driftEl.id='crDriftHud';driftEl.className='cr-drift-hud';
    driftEl.setAttribute('aria-hidden','true');
    driftEl.innerHTML='<span class="cr-drift-label">DRIFT</span><span class="cr-drift-score">0</span><span class="cr-drift-sep"></span><span class="cr-drift-angle">0°</span>';
    host.overlay.appendChild(driftEl);
    driftScoreEl=driftEl.querySelector('.cr-drift-score');
    driftAngleEl=driftEl.querySelector('.cr-drift-angle');
    drift.shownScore=-1;drift.shownAngle=-1;

    var tr=buildTrack(),minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,i;
    for(i=0;i<tr.n;i++){
      var s=tr.samples[i];
      minX=Math.min(minX,s.x);maxX=Math.max(maxX,s.x);
      minY=Math.min(minY,s.y);maxY=Math.max(maxY,s.y);
    }
    miniScale=Math.min(82/Math.max(1,maxX-minX),58/Math.max(1,maxY-minY));
    miniOffX=46-(minX+maxX)*.5*miniScale;
    miniOffY=35-(minY+maxY)*.5*miniScale;
    var d='';
    for(i=0;i<tr.n;i+=4){
      s=tr.samples[i];
      d+=(i?'L':'M')+(miniOffX+s.x*miniScale).toFixed(1)+' '+(miniOffY+s.y*miniScale).toFixed(1);
    }
    d+='Z';
    miniMapEl=document.createElement('div');
    miniMapEl.id='crMiniMap';miniMapEl.className='cr-mini-map';
    miniMapEl.setAttribute('aria-hidden','true');
    miniMapEl.innerHTML='<svg viewBox="0 0 92 70" width="92" height="70"><path d="'+d+'" fill="none" stroke="rgba(30,29,25,.22)" stroke-width="3.6" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="rgba(255,250,235,.92)" stroke-width="1.5" stroke-linejoin="round"/><circle cx="'+(miniOffX+tr.samples[0].x*miniScale).toFixed(1)+'" cy="'+(miniOffY+tr.samples[0].y*miniScale).toFixed(1)+'" r="1.8" fill="#fffaf0"/></svg><span class="cr-mini-dot"></span>';
    host.overlay.appendChild(miniMapEl);
    miniDotEl=miniMapEl.querySelector('.cr-mini-dot');
    miniLastX=-999;miniLastY=-999;
    checkMiniMap3();
  }
  function checkMiniMap3(){
    if(!miniMapEl)return;
    miniMapEl.hidden=false;
    if(window.innerWidth<360||window.innerHeight<420){miniMapEl.hidden=true;return;}
    var a=miniMapEl.getBoundingClientRect();
    var ids=['cdStickBase','cdGasBtn','cdBrakeBtn','cdHandbrakeBtn','crLapHud'];
    for(var i=0;i<ids.length;i++){
      var el=document.getElementById(ids[i]);if(!el)continue;
      var b=el.getBoundingClientRect();
      if(b.width&&b.height&&a.left<b.right+8&&a.right>b.left-8&&a.top<b.bottom+8&&a.bottom>b.top-8){
        miniMapEl.hidden=true;return;
      }
    }
  }
  function unmountDriftHud3(){
    if(driftEl&&driftEl.parentNode)driftEl.parentNode.removeChild(driftEl);
    if(miniMapEl&&miniMapEl.parentNode)miniMapEl.parentNode.removeChild(miniMapEl);
    driftEl=null;driftScoreEl=null;driftAngleEl=null;miniMapEl=null;miniDotEl=null;
  }
  function syncDriftHud3(){
    if(driftEl){
      var opacity=String(Math.round(drift.opacity*100)/100);
      if(driftEl.style.opacity!==opacity)driftEl.style.opacity=opacity;
      if(drift.opacity>0){
        var score=Math.floor(drift.score/10)*10,angle=Math.round(drift.angle);
        if(score!==drift.shownScore){drift.shownScore=score;driftScoreEl.textContent=String(score);}
        if(angle!==drift.shownAngle){drift.shownAngle=angle;driftAngleEl.textContent=angle+'°';}
      }
    }
    if(miniDotEl){
      var x=Math.round(clamp(miniOffX+st.x*miniScale,3,89)*2)/2;
      var y=Math.round(clamp(miniOffY+st.y*miniScale,3,67)*2)/2;
      if(x!==miniLastX||y!==miniLastY){
        miniLastX=x;miniLastY=y;
        miniDotEl.style.transform='translate('+(x-3.5)+'px,'+(y-3.5)+'px)';
      }
    }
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
      '.cr-stage-btn { height: 38px; padding: 0 10px; border-radius: 999px; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; background: var(--cd-bg); color: var(--cd-gold); border: 1px solid var(--cd-border); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: var(--cd-shadow); font: 500 11px/1 "Inter", -apple-system, BlinkMacSystemFont, sans-serif; letter-spacing: 0.01em; cursor: pointer; pointer-events: auto; }',
      '.cr-stage-btn:active { transform: scale(0.96); }',
      '.cr-stage-menu { position: absolute; top: calc(max(14px, env(safe-area-inset-top, 14px)) + 48px); right: 14px; min-width: 224px; padding: 6px; border-radius: 16px; background: var(--cd-bg); color: var(--cd-ink); border: 1px solid var(--cd-border); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); box-shadow: var(--cd-shadow); z-index: 20; display: none; flex-direction: column; gap: 4px; pointer-events: auto; }',
      '.cr-stage-menu.open { display: flex; }',
      '.cr-stage-item { width: 100%; border: 0; border-radius: 11px; padding: 9px 11px; background: transparent; color: var(--cd-ink); text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif; }',
      '.cr-stage-item.active { background: rgba(201,168,106,0.18); }',
      '.cr-stage-item:active { transform: scale(0.98); }',
      '.cr-stage-item-name { font-size: 13px; font-weight: 500; line-height: 1.2; }',
      '.cr-stage-item-sub { font-size: 10px; color: var(--cd-muted); margin-top: 2px; }',
      '.cr-stage-item-best { font-size: 11px; color: var(--cd-gold); font-variant-numeric: tabular-nums; white-space: nowrap; }',
      '.cr-reset-btn { position: absolute; top: calc(max(14px, env(safe-area-inset-top, 14px)) + 98px); left: 50%; transform: translate(-50%, -6px); height: 38px; padding: 0 18px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; background: var(--cd-bg); color: var(--cd-ink); border: 1px solid var(--cd-border); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: var(--cd-shadow); font: 500 12px/1 "Inter", -apple-system, BlinkMacSystemFont, sans-serif; letter-spacing: 0.03em; cursor: pointer; pointer-events: none; opacity: 0; transition: opacity 0.25s ease, transform 0.25s ease; z-index: 8; }',
      '.cr-reset-btn.visible { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }',
      '.cr-reset-btn:active { transform: translate(-50%, 0) scale(0.96); }',
      '.cr-reset-veil { position: absolute; inset: 0; background: #0f0e0d; opacity: 0; pointer-events: none; z-index: 7; transition: opacity 0.28s ease; }',
      '.cd-garage-open .cr-hud-lap, .cd-garage-open .cr-mini-map, .cd-garage-open .cr-drift-hud, .cd-garage-open .cr-reset-btn { opacity: 0 !important; pointer-events: none !important; transition: opacity 0.15s ease; }',
      '.cr-drift-hud { position:absolute; top:calc(max(14px, env(safe-area-inset-top, 14px)) + 102px); left:20px; display:flex; align-items:baseline; gap:8px; color:#fffaf0; font:300 24px/1 "Inter", -apple-system, BlinkMacSystemFont, sans-serif; font-variant-numeric:tabular-nums; text-shadow:0 1px 4px rgba(25,30,30,.55); opacity:0; pointer-events:none; z-index:6; white-space:nowrap; }',
      '.cr-drift-label { font-size:10px; font-weight:300; letter-spacing:.12em; }',
      '.cr-drift-angle { font-size:16px; font-weight:300; }',
      '.cr-drift-sep { width:1px; height:13px; align-self:center; background:rgba(255,250,235,.55); }',
      '.cr-mini-map { position:absolute; top:calc(max(14px, env(safe-area-inset-top, 14px)) + 98px); right:14px; width:92px; height:70px; pointer-events:none; z-index:6; opacity:.88; }',
      '.cr-mini-map[hidden] { display:none; }',
      '.cr-mini-map svg { display:block; overflow:visible; }',
      '.cr-mini-dot { position:absolute; left:0; top:0; width:7px; height:7px; box-sizing:border-box; border-radius:50%; background:#c94439; border:1.5px solid #fffaf0; box-shadow:0 1px 3px rgba(25,25,20,.4); }',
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
    if (actions && !stageBtnEl) {
      stageBtnEl = document.createElement('button');
      stageBtnEl.type = 'button';
      stageBtnEl.id = 'crStageBtn';
      stageBtnEl.className = 'cr-stage-btn';
      stageBtnEl.title = 'Choose rally stage';
      stageBtnEl.setAttribute('aria-label', 'Choose rally stage');
      stageBtnEl.textContent = activeStage.shortName + ' ▾';
      stageBtnEl.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleStageMenu();
      });
      actions.insertBefore(stageBtnEl, cityBtnEl);
    }
    if (!stageMenuEl) {
      stageMenuEl = document.createElement('div');
      stageMenuEl.id = 'crStageMenu';
      stageMenuEl.className = 'cr-stage-menu';
      stageMenuEl.setAttribute('role', 'menu');
      renderStageMenu();
      host.overlay.appendChild(stageMenuEl);
    }
    if (!resetBtnEl) {
      resetBtnEl = document.createElement('button');
      resetBtnEl.type = 'button';
      resetBtnEl.id = 'crResetBtn';
      resetBtnEl.className = 'cr-reset-btn';
      resetBtnEl.title = 'Reset car to track';
      resetBtnEl.setAttribute('aria-label', 'Reset car to track');
      resetBtnEl.textContent = 'Reset';
      resetBtnEl.addEventListener('click', function(e) {
        e.stopPropagation();
        resetToTrack();
      });
      host.overlay.appendChild(resetBtnEl);
    }
    if (!resetVeilEl) {
      resetVeilEl = document.createElement('div');
      resetVeilEl.id = 'crResetVeil';
      resetVeilEl.className = 'cr-reset-veil';
      host.overlay.appendChild(resetVeilEl);
    }
    mountDriftHud3();
    syncHudDom();
  }

  function renderStageMenu() {
    if (!stageMenuEl) return;
    var bestMap = loadBestMap();
    stageMenuEl.innerHTML = '';
    for (var i = 0; i < STAGES.length; i++) {
      (function(sg) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cr-stage-item' + (sg.id === activeStage.id ? ' active' : '');
        btn.setAttribute('data-stage', sg.id);
        var bVal = parseFloat(bestMap[sg.id]);
        var bText = (isFinite(bVal) && bVal > 1) ? fmtTime(bVal) : '--:--.--';
        btn.innerHTML = '<div><div class="cr-stage-item-name">' + sg.name + '</div><div class="cr-stage-item-sub">' + sg.subtitle + '</div></div><div class="cr-stage-item-best">' + bText + '</div>';
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          closeStageMenu();
          setStage(sg.id);
        });
        stageMenuEl.appendChild(btn);
      })(STAGES[i]);
    }
  }

  function toggleStageMenu() {
    stageMenuOpen = !stageMenuOpen;
    if (stageMenuEl) {
      if (stageMenuOpen) renderStageMenu();
      stageMenuEl.classList.toggle('open', stageMenuOpen);
    }
  }

  function closeStageMenu() {
    stageMenuOpen = false;
    if (stageMenuEl) stageMenuEl.classList.remove('open');
  }

  function unmountHud() {
    document.body.classList.remove('castle-rally-active');
    if (hudEl && hudEl.parentNode) hudEl.parentNode.removeChild(hudEl);
    if (cityBtnEl && cityBtnEl.parentNode) cityBtnEl.parentNode.removeChild(cityBtnEl);
    if (stageBtnEl && stageBtnEl.parentNode) stageBtnEl.parentNode.removeChild(stageBtnEl);
    if (stageMenuEl && stageMenuEl.parentNode) stageMenuEl.parentNode.removeChild(stageMenuEl);
    if (resetBtnEl && resetBtnEl.parentNode) resetBtnEl.parentNode.removeChild(resetBtnEl);
    if (resetVeilEl && resetVeilEl.parentNode) resetVeilEl.parentNode.removeChild(resetVeilEl);
    hudEl = null; cityBtnEl = null; stageBtnEl = null; stageMenuEl = null; stageMenuOpen = false;
    resetBtnEl = null; resetVeilEl = null; lastResetVis = false;
    unmountDriftHud3();
    lapEl = null; timerEl = null; bestEl = null; surfEl = null;
  }

  function setHudText(el, value) { if (el && el.textContent !== value) el.textContent = value; }
  function syncHudDom() {
    if (host && host.setHudSpeed) {
      host.setHudSpeed(Math.round(Math.abs(st.speed) * 2.23694));
    }
    setHudText(lapEl, String(st.lap));
    setHudText(timerEl, fmtTime(st.lapTime));
    setHudText(bestEl, fmtTime(st.bestLap));
    setHudText(surfEl, st.airborne ? 'AIR' : (SURFACES[st.surface] ? SURFACES[st.surface].label : 'GRAVEL'));
    var rv = !!st.resetVisible; if (resetBtnEl && rv !== lastResetVis) { lastResetVis = rv; resetBtnEl.classList.toggle('visible', rv); }
    syncDriftHud3();
  }

  // ---- True 3D rally stage (three.js, loaded only on entry) ----------------
  var THREE = null, threeLoading = null, R3 = null;
  var SCRIPT_BASE = (function() {
    try {
      var cs = document.currentScript;
      return new URL('.', cs && cs.src ? cs.src : location.href).href;
    } catch (e) { return './'; }
  })();

  function prepare() {
    if (THREE) return Promise.resolve(true);
    if (threeLoading) return threeLoading;
    threeLoading = import(new URL('vendor/three.module.min.js', SCRIPT_BASE).href).then(function(mod) {
      THREE = mod; threeLoading = null; return true;
    }, function(err) {
      threeLoading = null; throw err;
    });
    return threeLoading;
  }

  var roadProfile = null, PROFILE_N = 0;
  var HQ = { idx: 0, sn: 0, lat: 0, dist: 0 };
  var CRESTS = [
    { at: .075, width: 48, height: 5.5 },
    { at: .145, width: 55, height: -3.5 },
    { at: .300, width: 43, height: 5.0 },
    { at: .555, width: 45, height: 5.5 },
    { at: .715, width: 42, height: 4.5 },
    { at: .778, width: 30, height: -2.2 },
    { at: .955, width: 50, height: 3.8 }
  ];

  function smooth3(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function trackDelta(a, b) {
    var d = a - b;
    if (d > .5) d -= 1; else if (d < -.5) d += 1;
    return d;
  }

  function wildHeight(x, y) {
    return 13 + 8 * Math.sin(x * .0052 + 1.2) * Math.cos(y * .0061 - .3)
      + 5 * Math.sin(x * .011 + y * .008 + .7)
      + 2.4 * Math.sin(x * .024 - y * .019)
      + 1.1 * Math.cos(x * .047 + y * .038);
  }

  function initElevation() {
    if (roadProfile) return;
    var tr = buildTrack();
    // Add a third ramp on the north-western part of the stage.
    if (JUMPS.length < 3) JUMPS.push({ name: 'Forest Jump', sStart: .525, sCrest: .555, sEnd: .585, slope: .27, rampH: 2.8 });
    // Keep the third ramp ahead of the mud and remove the conflicting forest crest.
    for (var j = 0; j < JUMPS.length; j++) {
      JUMPS[j].sStart = JUMPS[j].sCrest - 24 / tr.totalLen;
      JUMPS[j].sEnd = JUMPS[j].sCrest + 48 / tr.totalLen;
      JUMPS[j].rampH = j === 0 ? 3.2 : 2.8;
      JUMPS[j].slope = .27;
    }
    CRESTS[3].height = 1.5;
    // Match the water handling zone to the visible creek for the active stage.
    var stageCreekSN = typeof activeStage.creekSNorm === 'number' ? activeStage.creekSNorm : null;
    if (stageCreekSN !== null) {
      for (var zwi = 0; zwi < ZONES.length; zwi++) if (ZONES[zwi].type === 'water') {
        ZONES[zwi].start = stageCreekSN - 22 / tr.totalLen;
        ZONES[zwi].end = stageCreekSN + 22 / tr.totalLen;
      }
    }
    for (var zsi = 0; zsi < tr.n; zsi++) tr.samples[zsi].surface = surfaceAtSNorm(tr.samples[zsi].sNorm);

    PROFILE_N = Math.ceil(tr.totalLen);
    roadProfile = new Float32Array(PROFILE_N + 1);
    for (var i = 0; i <= PROFILE_N; i++) {
      var sn = i / PROFILE_N, a = sn * Math.PI * 2;
      var h = 11 + 5.0 * Math.sin(a * 2 + .4) + 3.3 * Math.sin(a * 3 + 1.7) + 1.6 * Math.sin(a * 7 + .2);
      for (var c = 0; c < CRESTS.length; c++) {
        var cr = CRESTS[c], d = trackDelta(sn, cr.at) * tr.totalLen / cr.width;
        h += cr.height * Math.exp(-.5 * d * d);
      }
      // Gentle landing mounds just beyond each ramp.
      for (var k = 0; k < JUMPS.length; k++) {
        var jd = trackDelta(sn, JUMPS[k].sCrest) * tr.totalLen;
        var ld = (jd - 48) / 22;
        h -= 1.5 * Math.exp(-.5 * ((jd - 20) / 17) * ((jd - 20) / 17));
        h += 1.8 * Math.exp(-.5 * ld * ld);
      }
      roadProfile[i] = h;
    }
    // Level the creek ford so the water covers the entire crossing.
    if (stageCreekSN !== null) {
      var fordHeight = roadProfile[Math.round(stageCreekSN * PROFILE_N)];
      for (var fi = 0; fi <= PROFILE_N; fi++) {
        var fd = Math.abs(trackDelta(fi / PROFILE_N, stageCreekSN)) * tr.totalLen;
        if (fd < 100) roadProfile[fi] = lerp(fordHeight, roadProfile[fi], smooth3((fd - 32) / 68));
      }
    }
  }

  function baseRoad(sn) {
    sn = sn - Math.floor(sn);
    var f = sn * PROFILE_N, i = Math.floor(f);
    if (i >= PROFILE_N) return roadProfile[0];
    return roadProfile[i] + (roadProfile[i + 1] - roadProfile[i]) * (f - i);
  }

  function rampElevation(sn) {
    for (var i = 0; i < JUMPS.length; i++) {
      var j = JUMPS[i];
      if (sn >= j.sStart && sn <= j.sCrest) {
        var t = (sn - j.sStart) / (j.sCrest - j.sStart);
        return j.rampH * t * t * (1.65 - .65 * t);
      }
    }
    return 0;
  }

  function locateHeight(x, y, hint) {
    var tr = track, arr = tr.samples, n = tr.n;
    var best = 0, bd = Infinity, i, dx, dy, d;
    if (typeof hint === 'number' && hint >= 0) {
      for (var o = -12; o <= 12; o++) {
        i = (hint + o + n) % n;
        dx = x - arr[i].x; dy = y - arr[i].y; d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
    }
    if (typeof hint !== 'number' || hint < 0 || bd > 2500) {
      bd = Infinity;
      for (i = 0; i < n; i += 4) {
        dx = x - arr[i].x; dy = y - arr[i].y; d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      var coarse = best;
      for (var r = -4; r <= 4; r++) {
        i = (coarse + r + n) % n;
        dx = x - arr[i].x; dy = y - arr[i].y; d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
    }
    var a = arr[best];
    var along = (x - a.x) * a.tx + (y - a.y) * a.ty;
    var i0 = along < 0 ? (best - 1 + n) % n : best;
    var i1 = i0 + 1 === n ? 0 : i0 + 1;
    var p = arr[i0], q = arr[i1];
    var sx = q.x - p.x, sy = q.y - p.y;
    var ll = sx * sx + sy * sy || 1;
    var t = clamp(((x - p.x) * sx + (y - p.y) * sy) / ll, 0, 1);
    var cx = p.x + sx * t, cy = p.y + sy * t;
    dx = x - cx; dy = y - cy;
    HQ.idx = best;
    HQ.sn = (p.s + t * Math.sqrt(ll)) / tr.totalLen;
    HQ.lat = (dx * -sy + dy * sx) / Math.sqrt(ll);
    HQ.dist = Math.sqrt(dx * dx + dy * dy);
    return HQ;
  }

  function bankAtSNorm(sn) {
    if (!track || !track.samples) return 0;
    var arr = track.samples, n = track.n;
    sn = sn - Math.floor(sn);
    var f = sn * n, i0 = Math.floor(f) % n, i1 = (i0 + 1) % n;
    return lerp(arr[i0].bank || 0, arr[i1].bank || 0, f - Math.floor(f));
  }

  function elevation(x, y, hint, includeRamp) {
    var h = locateHeight(x, y, hint);
    var road = baseRoad(h.sn) + clamp(h.lat, -VERGE_W, VERGE_W) * bankAtSNorm(h.sn);
    var d = h.dist;
    if (includeRamp) road += rampElevation(h.sn) * (1 - smooth3((d - TRACK_HALF_W) / 3.5));
    if (d <= VERGE_W) return road;
    var blend = smooth3((d - VERGE_W) / 80);
    var rough = (Math.sin(x * .083 + y * .031) + Math.cos(y * .071 - x * .027)) * .32;
    return lerp(road, wildHeight(x, y), blend) + rough * smooth3((d - VERGE_W) / 12);
  }

  var trackPoint = { x: 0, y: 0, nx: 0, ny: 0, tx: 0, ty: 0 };
  function pointOnTrack(sn, out) {
    var tr = track, arr = tr.samples;
    sn -= Math.floor(sn);
    var d = sn * tr.totalLen, lo = 0, hi = tr.n - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (arr[mid].s <= d) lo = mid; else hi = mid - 1;
    }
    var a = arr[lo], b = arr[lo + 1 === tr.n ? 0 : lo + 1];
    var end = lo + 1 === tr.n ? tr.totalLen : b.s;
    var t = clamp((d - a.s) / Math.max(.001, end - a.s), 0, 1);
    out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t);
    var tx = lerp(a.tx, b.tx, t), ty = lerp(a.ty, b.ty, t), len = Math.sqrt(tx * tx + ty * ty) || 1;
    out.tx = tx / len; out.ty = ty / len;
    out.nx = -out.ty; out.ny = out.tx;
    return out;
  }

  function resetVertical() {
    initElevation();
    st.ground = elevation(st.x, st.y, st.trackIdx, true);
    st.worldY = st.ground;
    st.z = 0; st.vz = 0;
    st.bodyPitch = 0; st.bodyRoll = 0;
    st.suspPitch = 0; st.suspPitchVel = 0;
    st.suspRoll = 0; st.suspRollVel = 0;
    st.camHeight = st.worldY;
    st.camX = st.x; st.camY = st.y; st.camAngle = st.heading;
    st.camAngleVel = 0; st.camSpeed = 0; st.camLift = 0;
    st.camCornerLook = 0; st.camSideSwing = 0;
    st.shake = 0;
    st.prevVerticalSurface = st.sNorm;
    st.vertPrevS = st.sNorm;
    st.airTime = 0; st.coolLand = 0;
    st.prevSpeed3 = 0;
    resetDrift3();
  }

  function landingBurst(impact) {
    // Visible suspension compression & spring-damper rebound on landing
    st.squashVel = -clamp(impact * .14, .55, 1.65);
    st.squash = Math.min(st.squash, -.025);
    st.suspPitchVel = (st.suspPitchVel || 0) - clamp(impact * .11, .35, 1.15);
    st.suspRollVel = (st.suspRollVel || 0) + (fastRand() - .5) * clamp(impact * .08, .18, .65);
    st.shake = clamp(impact * .30, .75, 2.9);
    var kind = st.surface === 'water' ? 'water' : (st.surface === 'mud' ? 'mud' : 'dust');
    for (var b = 0; b < 20; b++) {
      var a = b / 20 * Math.PI * 2 + fastRand() * .3;
      var sp = 3 + fastRand() * 7;
      spawnParticle(st.x + (fastRand() - .5) * 2, st.y + (fastRand() - .5) * 2,
        st.vx * .25 + Math.cos(a) * sp, st.vy * .25 + Math.sin(a) * sp,
        1.2 + fastRand() * 1.2, 2.4, .45 + fastRand() * .4, kind);
    }
  }

  function stepVertical3(dt) {
    var ground = elevation(st.x, st.y, st.trackIdx, true);
    var sn = HQ.sn, dist = HQ.dist;
    var prev = st.prevVerticalSurface;
    var delta = trackDelta(sn, prev);
    var launch = null;
    if (delta > 0 && delta < .03 && dist <= TRACK_HALF_W + 1) {
      for (var j = 0; j < JUMPS.length; j++) {
        var jp = JUMPS[j];
        if (prev <= jp.sCrest && sn >= jp.sCrest) launch = jp;
        else {
          // Crossing exactly between the stored positions is handled above.
        }
      }
    }
    var horizontal = Math.hypot(st.vx, st.vy);
    st.coolLand = Math.max(0, (st.coolLand || 0) - dt);

    if (!st.airborne && launch && horizontal > 9) {
      st.airborne = true;
      st.worldY = Math.max(st.worldY, baseRoad(launch.sCrest) + launch.rampH);
      st.vz = clamp(horizontal * launch.slope, 4.5, 11.5);
      st.jumpCount++;
      st.airTime = 0;
      // Unload suspension upward and kick nose slightly up at ramp lip
      st.squashVel = Math.max(st.squashVel || 0, 0.55);
      st.suspPitchVel = Math.max(st.suspPitchVel || 0, 0.65);
    } else if (!st.airborne) {
      var predicted = st.worldY + st.vz * dt - .5 * 12.5 * dt * dt;
      // Fast crests let the suspension unload and the car leave the ground.
      if (horizontal > 19 && st.coolLand <= 0 && st.vz > 1.2 && predicted - ground > .12 && rampElevation(sn) === 0) {
        st.airborne = true;
        st.worldY = predicted;
        st.vz -= 12.5 * dt;
        st.jumpCount++;
        st.airTime = 0;
      } else {
        var newVz = (ground - st.worldY) / dt;
        st.vz = lerp(st.vz, clamp(newVz, -16, 16), 1 - Math.exp(-18 * dt));
        st.worldY = ground;
      }
    } else {
      st.airTime += dt;
      st.vz -= 12.5 * dt;
      st.worldY += st.vz * dt;
    }

    if (st.airborne && st.airTime > .06 && st.worldY <= ground) {
      var impact = Math.max(0, st.vz * -1);
      st.worldY = ground;
      st.vz = 0;
      st.airborne = false;
      st.wasAirborne = true;
      st.coolLand = .45;
      landingBurst(impact);
    }
    if (!st.airborne) {
      // Keep wheels on the road after normal contact.
      st.worldY = ground;
    }
    st.ground = ground;
    st.z = Math.max(0, st.worldY - ground);
    if (st.airborne && st.z > st.maxAirZ) st.maxAirZ = st.z;
    st.prevVerticalSurface = sn;

    // Chassis ground/air attitude + visual spring-damper suspension on carBody.
    var fx = Math.sin(st.heading), fy = -Math.cos(st.heading);
    var rx = Math.cos(st.heading), ry = Math.sin(st.heading);
    var pitchTarget, rollTarget;
    var suspPitchTarget = 0, suspRollTarget = 0;
    var acceleration = clamp((st.speed - (st.prevSpeed3 || 0)) / dt, -40, 40);
    st.prevSpeed3 = st.speed;
    if (st.airborne) {
      // Car pitches naturally along its flight trajectory (nose up on launch, arcing over, dipping to land)
      pitchTarget = clamp(Math.atan2(st.vz, Math.max(horizontal, 6)) * 1.05, -0.45, 0.42);
      rollTarget = st.bodyRoll * 0.85;
    } else {
      var front = elevation(st.x + fx * 1.35, st.y + fy * 1.35, st.trackIdx, true);
      var rear = elevation(st.x - fx * 1.35, st.y - fy * 1.35, st.trackIdx, true);
      var right = elevation(st.x + rx * .85, st.y + ry * .85, st.trackIdx, true);
      var left = elevation(st.x - rx * .85, st.y - ry * .85, st.trackIdx, true);
      pitchTarget = Math.atan2(front - rear, 2.7);
      rollTarget = Math.atan2(right - left, 1.7);

      // Nose dip under braking, squat on throttle (visual suspension pitch on carBody)
      var longA = clamp(st.accelLong !== undefined ? st.accelLong : acceleration, -24, 18);
      if (longA < 0) suspPitchTarget = clamp(longA * 0.0052 - (st.braking ? 0.022 : 0), -0.105, 0);
      else suspPitchTarget = clamp(longA * 0.0040, 0, 0.068);

      // Body roll away from turn + drift weight transfer (visual suspension roll on carBody)
      var rollStr = RALLY_HANDLING.bodyRollStrength;
      var rollDrift = RALLY_HANDLING.bodyRollDriftBonus;
      var speedScale = clamp(st.speed / 19, 0, 1);
      var steerRoll = st.steer * speedScale * rollStr;
      var latRoll = clamp((st.accelLat || 0) * 0.0065, -0.075, 0.075);
      var driftRoll = (st.driftDir || 0) * (st.driftBlend || 0) * clamp((st.driftAngleDeg || 0) / 28, 0, 1.25) * rollDrift;
      suspRollTarget = clamp(steerRoll + latRoll * 0.45 + driftRoll, -(rollStr + rollDrift), rollStr + rollDrift);

      if (st.surface === 'gravel' || st.surface === 'mud' || st.surface === 'offtrack') {
        var rough = st.surface === 'gravel' ? .012 : .022;
        var spR = clamp(st.speed / 18, 0, 1);
        suspPitchTarget += Math.sin(st.lapTime * 31) * rough * spR;
        suspRollTarget += Math.sin(st.lapTime * 23 + 1.3) * rough * spR;
      }
    }
    st.bodyPitch += (pitchTarget - st.bodyPitch) * (1 - Math.exp(-(st.airborne ? 10 : 14) * dt));
    st.bodyRoll += (rollTarget - st.bodyRoll) * (1 - Math.exp(-(st.airborne ? 3.5 : 14) * dt));

    // 2nd-order spring-damper for body suspension pitch & roll (responsive with natural rebound)
    var spK = 78, spC = 10.5;
    st.suspPitch = st.suspPitch || 0; st.suspPitchVel = st.suspPitchVel || 0;
    st.suspPitchVel += (spK * (suspPitchTarget - st.suspPitch) - spC * st.suspPitchVel) * dt;
    st.suspPitch = clamp(st.suspPitch + st.suspPitchVel * dt, -0.18, 0.16);

    var srK = 66, srC = 9.2;
    st.suspRoll = st.suspRoll || 0; st.suspRollVel = st.suspRollVel || 0;
    st.suspRollVel += (srK * (suspRollTarget - st.suspRoll) - srC * st.suspRollVel) * dt;
    st.suspRoll = clamp(st.suspRoll + st.suspRollVel * dt, -0.22, 0.22);

    // Gravity slows uphill driving and adds a little speed downhill.
    if (!st.airborne && Math.abs(st.speed) > 1) {
      var slope = Math.sin(st.bodyPitch);
      var change = clamp(-9.81 * slope * dt * .32, -.15, .15);
      st.vx += fx * change; st.vy += fy * change;
    }
  }

  function updateCamera3(dt) {
    // Softly follow car position (zero jitter, slight lateral swing in drifts)
    st.camX = st.x;
    st.camY = st.y;
    var dBlend = st.driftBlend || 0;
    var target = st.heading;
    var fwd = st.vx * Math.sin(st.heading) - st.vy * Math.cos(st.heading);
    var slip = 0;
    if (st.speed > 4 && fwd > 1.5) {
      slip = wrapAngle(Math.atan2(st.vx, -st.vy) - st.heading);
      if (Math.abs(slip) < 1.45) {
        // Blend velocity direction with heading; in slides follow travel strongly so the car's side shows
        var slipWeight = lerp(RALLY_HANDLING.cameraGripSlipTrack, RALLY_HANDLING.cameraDriftSlipTrack, dBlend);
        target += slip * slipWeight;
      }
    } else if (st.speed > 4 && fwd < -1.5) {
      target = Math.atan2(-st.vx, st.vy);
    }
    // Look slightly into the upcoming corner based on steering and yaw rate
    var cornerLookTarget = clamp((st.steer * 0.65 + (st.yawRate || 0) * 0.18) * clamp(st.speed / 16, 0, 1), -1, 1) * RALLY_HANDLING.cameraCornerLook;
    st.camCornerLook = (st.camCornerLook || 0) + (cornerLookTarget - (st.camCornerLook || 0)) * (1 - Math.exp(-4.2 * dt));

    var camLag = RALLY_HANDLING.cameraFollowLag;
    var gripFollow = RALLY_HANDLING.cameraGripFollow;
    var driftFollow = 1 / Math.max(0.12, camLag);
    var followRate = lerp(gripFollow, driftFollow, clamp(dBlend + Math.min(1, Math.abs(slip) * 1.4) * 0.5, 0, 1));
    var diff = wrapAngle(target - st.camAngle);
    st.camAngle = wrapAngle(st.camAngle + diff * (1 - Math.exp(-followRate * dt)));

    // Subtle lateral camera swing opposite the slide so the car's side and exit apex open up
    var sideSwingTarget = clamp(slip * 1.35, -1, 1) * RALLY_HANDLING.cameraSideSwing * clamp(st.speed / 14, 0, 1);
    st.camSideSwing = (st.camSideSwing || 0) + (sideSwingTarget - (st.camSideSwing || 0)) * (1 - Math.exp(-4.0 * dt));

    var sp = clamp((st.speed - 5) / 49, 0, 1);
    st.camSpeed += (sp - st.camSpeed) * (1 - Math.exp(-3.2 * dt));
    var targetLag = clamp((st.accelLong || 0) * 0.032, -0.32, 0.78);
    st.camAccelLag += (targetLag - (st.camAccelLag || 0)) * (1 - Math.exp(-4.5 * dt));
    var lift = st.airborne ? clamp(.18 + st.z * .14, 0, .95) : 0;
    st.camLift += (lift - st.camLift) * (1 - Math.exp(-5.5 * dt));
    st.camHeight += (st.worldY - st.camHeight) * (1 - Math.exp(-11 * dt));
  }

  // Geometry builder used only during scene creation.  // Geometry builder used only during scene creation.
  function makeBuilder(T) {
    var positions = [], colors = [];
    var color = new T.Color(), obj = new T.Object3D(), v = new T.Vector3();
    var B = {
      tri: function(ax,ay,az,bx,by,bz,cx,cy,cz,col) {
        color.set(col);
        positions.push(ax,ay,az,bx,by,bz,cx,cy,cz);
        for(var i=0;i<3;i++) colors.push(color.r,color.g,color.b);
      },
      quad: function(a,b,c,d,col) {
        B.tri(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],col);
        B.tri(a[0],a[1],a[2],c[0],c[1],c[2],d[0],d[1],d[2],col);
      },
      add: function(g,col,x,y,z,sx,sy,sz,rx,ry,rz) {
        obj.position.set(x||0,y||0,z||0);
        obj.rotation.set(rx||0,ry||0,rz||0);
        obj.scale.set(sx===undefined?1:sx,sy===undefined?1:sy,sz===undefined?1:sz);
        obj.updateMatrix();
        var p=g.attributes.position, idx=g.index;
        var count=idx?idx.count:p.count;
        color.set(col);
        for(var i=0;i<count;i++){
          v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(obj.matrix);
          positions.push(v.x,v.y,v.z); colors.push(color.r,color.g,color.b);
        }
        return B;
      },
      merge: function(other) {
        for(var i=0;i<other.positions.length;i++)positions.push(other.positions[i]);
        for(var j=0;j<other.colors.length;j++)colors.push(other.colors[j]);
      },
      positions:positions, colors:colors,
      geometry:function() {
        var g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        g.computeVertexNormals();
        g.computeBoundingSphere();
        g.computeBoundingBox();
        return g;
      }
    };
    return B;
  }

  function bakeBaseAO3(builder,height,minimum){
    for(var i=0;i<builder.positions.length;i+=3){
      var shade=minimum+(1-minimum)*smooth3(builder.positions[i+1]/height);
      builder.colors[i]*=shade;builder.colors[i+1]*=shade;builder.colors[i+2]*=shade;
    }
  }
  function bakeCarEnvironments3(T,renderer){
    var pmrem=new T.PMREMGenerator(renderer),result=[];
    try{
      for(var n=0;n<2;n++){
        var canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
        var c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,64);
        if(n){
          g.addColorStop(0,'#0b1c40');g.addColorStop(.32,'#183763');
          g.addColorStop(.48,'#52739e');g.addColorStop(.52,'#34415a');
          g.addColorStop(.65,'#202631');g.addColorStop(1,'#11151d');
        }else{
          g.addColorStop(0,'#4f94c8');g.addColorStop(.32,'#a9cedb');
          g.addColorStop(.48,'#f4dcba');g.addColorStop(.52,'#b9a88c');
          g.addColorStop(.65,'#887d65');g.addColorStop(1,'#5d5647');
        }
        c.fillStyle=g;c.fillRect(0,0,128,64);
        var glow=c.createRadialGradient(36,17,1,36,17,22);
        glow.addColorStop(0,n?'rgba(165,190,235,.65)':'rgba(255,248,226,.9)');
        glow.addColorStop(1,n?'rgba(165,190,235,0)':'rgba(255,248,226,0)');
        c.fillStyle=glow;c.fillRect(0,0,128,32);
        var source=new T.CanvasTexture(canvas);
        source.mapping=T.EquirectangularReflectionMapping;
        source.colorSpace=T.SRGBColorSpace;
        try{result.push(pmrem.fromEquirectangular(source));}
        finally{source.dispose();canvas.width=0;canvas.height=0;}
      }
    }finally{pmrem.dispose();}
    return result;
  }
  function makeGravelTexture3(T){
    var size=128,canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
    var c=canvas.getContext('2d'),random=seededRand(37037),height=new Float32Array(size*size);
    for(var n=0;n<420;n++){
      var cx=random()*size,cy=random()*size,rad=1.3+random()*2.8;
      var strength=.45+random()*.55;
      for(var oy=-5;oy<=5;oy++)for(var ox=-5;ox<=5;ox++){
        var x=Math.floor(cx)+ox,y=Math.floor(cy)+oy;
        var dx=(x+.5-cx)/rad,dy=(y+.5-cy)/(rad*.78),d=dx*dx+dy*dy;
        if(d>=1)continue;
        var id=((y+size)%size)*size+((x+size)%size);
        height[id]=Math.max(height[id],(1-d)*strength);
      }
    }
    var image=c.createImageData(size,size);
    for(var yy=0;yy<size;yy++)for(var xx=0;xx<size;xx++){
      var p=(yy*size+xx)*4;
      var hx=height[yy*size+(xx+1)%size]-height[yy*size+(xx-1+size)%size];
      var hy=height[((yy+1)%size)*size+xx]-height[((yy-1+size)%size)*size+xx];
      image.data[p]=Math.round(127.5-hx*100);
      image.data[p+1]=Math.round(127.5-hy*100);
      image.data[p+2]=Math.round(height[yy*size+xx]*255);
      image.data[p+3]=255;
    }
    c.putImageData(image,0,0);
    var texture=new T.CanvasTexture(canvas);
    texture.wrapS=T.RepeatWrapping;texture.wrapT=T.RepeatWrapping;
    texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    return texture;
  }

  function addChunked3D(T,scene,geometry,material,renderOrder,kind) {
    var pos=geometry.attributes.position,col=geometry.attributes.color,idx=geometry.index;
    var count=idx?idx.count:pos.count;
    var chunks=[];
    for(var c=0;c<4;c++)chunks.push([]);
    for(var t=0;t<count;t+=3){
      var a=idx?idx.getX(t):t,b=idx?idx.getX(t+1):t+1,d=idx?idx.getX(t+2):t+2;
      var x=(pos.getX(a)+pos.getX(b)+pos.getX(d))/3;
      var z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(d))/3;
      var ci=(x>=WORLD_W*.5?1:0)+(z>=WORLD_H*.5?2:0);
      chunks[ci].push(a,b,d);
    }
    var gravel=geometry.attributes.gravel;
    for(c=0;c<4;c++){
      var list=chunks[c];if(!list.length)continue;
      var p=new Float32Array(list.length*3),colors=new Float32Array(list.length*3);
      for(var k=0;k<list.length;k++){
        var v=list[k],o=k*3;
        p[o]=pos.getX(v);p[o+1]=pos.getY(v);p[o+2]=pos.getZ(v);
        colors[o]=col.getX(v);colors[o+1]=col.getY(v);colors[o+2]=col.getZ(v);
      }
      var g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(p,3));
      if(gravel){
        var gd=new Float32Array(list.length);
        for(var dk=0;dk<list.length;dk++)gd[dk]=gravel.getX(list[dk]);
        g.setAttribute('gravel',new T.BufferAttribute(gd,1));
      }
      g.setAttribute('color',new T.BufferAttribute(colors,3));
      g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
      var mesh=new T.Mesh(g,material);mesh.renderOrder=renderOrder||0;mesh.name=kind||'';scene.add(mesh);
    }
    geometry.dispose();
  }

  function init3D() {
    if(R3)return;
    var T=THREE, tr=buildTrack();
    initElevation();
    var renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    var dom=renderer.domElement;
    dom.id='cr3dCanvas';
    dom.setAttribute('aria-hidden','true');
    dom.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
    host.overlay.insertBefore(dom,host.canvas);

    var scene=new T.Scene();
    var camera=new T.PerspectiveCamera(72,window.innerWidth/window.innerHeight,.3,1100);
    scene.background=new T.Color('#d6e2dc');
    scene.fog=new T.Fog('#d6e2dc',150,650);
    var hemi=new T.HemisphereLight('#edf4ff','#82765d',1.85);
    scene.add(hemi);
    var sun=new T.DirectionalLight('#ffefc8',3.0);
    sun.position.set(-115,58,-72);
    scene.add(sun);scene.add(sun.target);
    sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);
    sun.shadow.camera.left=-44;sun.shadow.camera.right=44;
    sun.shadow.camera.top=44;sun.shadow.camera.bottom=-44;
    sun.shadow.camera.near=1;sun.shadow.camera.far=260;
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.0012;sun.shadow.normalBias=.16;sun.shadow.radius=2.5;
    var mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
    var doubleMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shadowSide:T.FrontSide});
    var rng=seededRand((activeStage.seed || 1983037) + 42);
    var cA=new T.Color(),cB=new T.Color();
    var i,j,k;

    // Heightmap terrain.
    var x0=-180,y0=-180,step=12,nx=164,ny=131;
    var terrainPos=new Float32Array((nx+1)*(ny+1)*3);
    var terrainCol=new Float32Array((nx+1)*(ny+1)*3);
    var terrainH=new Float32Array((nx+1)*(ny+1));
    var grassA=new T.Color('#829b68'),grassB=new T.Color('#a6ad79'),grassC=new T.Color('#718c62');
    for(j=0;j<=ny;j++)for(i=0;i<=nx;i++){
      var id=j*(nx+1)+i;
      var x=x0+i*step,y=y0+j*step;
      var h=elevation(x,y,-1,false),d=HQ.dist;
      // Lower terrain beneath the road ribbon to prevent z-fighting.
      if(d<VERGE_W)h-=1.15;
      else if(d<VERGE_W+11)h-=1.15*(1-smooth3((d-VERGE_W)/11));
      terrainH[id]=h;
      terrainPos[id*3]=x;terrainPos[id*3+1]=h;terrainPos[id*3+2]=y;
      var n=.5+.25*Math.sin(x*.018+y*.011)+.25*Math.cos(y*.021-x*.009);
      cA.copy(grassA).lerp(grassB,clamp(n,0,1));
      if(h>23)cA.lerp(grassC,clamp((h-23)/16,0,.65));
      cA.offsetHSL(0,0,(rng()-.5)*.035);
      terrainCol[id*3]=cA.r;terrainCol[id*3+1]=cA.g;terrainCol[id*3+2]=cA.b;
    }
    var terrainIdx=new Uint32Array(nx*ny*6),ti=0;
    for(j=0;j<ny;j++)for(i=0;i<nx;i++){
      var a=j*(nx+1)+i,b=a+1,c=a+nx+1,d0=c+1;
      terrainIdx[ti++]=a;terrainIdx[ti++]=c;terrainIdx[ti++]=b;
      terrainIdx[ti++]=b;terrainIdx[ti++]=c;terrainIdx[ti++]=d0;
    }
    var terrainGeo=new T.BufferGeometry();
    terrainGeo.setAttribute('position',new T.BufferAttribute(terrainPos,3));
    terrainGeo.setAttribute('color',new T.BufferAttribute(terrainCol,3));
    terrainGeo.setIndex(new T.BufferAttribute(terrainIdx,1));
    terrainGeo.computeVertexNormals();terrainGeo.computeBoundingSphere();
    addChunked3D(T,scene,terrainGeo,mat,0,'ground');

    function terrainMeshHeight(x,y) {
      var gx=clamp((x-x0)/step,0,nx-.0001),gy=clamp((y-y0)/step,0,ny-.0001);
      var ix=Math.floor(gx),iy=Math.floor(gy),u=gx-ix,v=gy-iy;
      var id=iy*(nx+1)+ix;
      var ha=terrainH[id],hb=terrainH[id+1],hc=terrainH[id+nx+1],hd=terrainH[id+nx+1];
      hd=terrainH[id+nx+2];
      if(u+v<=1)return ha+(hb-ha)*u+(hc-ha)*v;
      return hd+(hc-hd)*(1-u)+(hb-hd)*(1-v);
    }

    // Road ribbon, shoulders, ruts and raised ramp walls merged into one mesh.
    var road=makeBuilder(T);
    var A={x:0,y:0,nx:0,ny:0,tx:0,ty:0},B0={x:0,y:0,nx:0,ny:0,tx:0,ty:0};
    function roadV(p,sn,l,extra) {
      var bankH=clamp(l,-VERGE_W,VERGE_W)*bankAtSNorm(sn);
      var rh=baseRoad(sn)+bankH+rampElevation(sn)*(1-smooth3((Math.abs(l)-TRACK_HALF_W)/3.5));
      return [p.x+p.nx*l,rh+(extra||0)+.10,p.y+p.ny*l];
    }
    var roadDetail=[];
    function strip(sn0,sn1,l0,l1,col,extra,detail) {
      pointOnTrack(sn0,A);pointOnTrack(sn1,B0);
      var a1=roadV(A,sn0,l0,extra),a2=roadV(A,sn0,l1,extra);
      var b1=roadV(B0,sn1,l0,extra),b2=roadV(B0,sn1,l1,extra);
      while(roadDetail.length<road.positions.length/3)roadDetail.push(0);
      road.quad(a1,a2,b2,b1,col);
      for(var dv=0;dv<6;dv++)roadDetail.push(detail||0);
    }

    // Build sampling cuts, including exact ramp and surface boundaries.
    var cuts=[];
    var count=Math.ceil(tr.totalLen/3);
    for(i=0;i<count;i++)cuts.push(i/count);
    for(i=0;i<JUMPS.length;i++){
      cuts.push(JUMPS[i].sStart,JUMPS[i].sCrest,JUMPS[i].sCrest+.000001);
      for(j=1;j<24;j++)cuts.push(lerp(JUMPS[i].sStart,JUMPS[i].sCrest,j/24));
    }
    for(i=0;i<ZONES.length;i++)cuts.push(ZONES[i].start,ZONES[i].end);
    cuts.push(1);cuts.sort(function(a,b){return a-b;});
    var clean=[];
    for(i=0;i<cuts.length;i++)if(!clean.length||cuts[i]-clean[clean.length-1]>.0000001)clean.push(cuts[i]);
    cuts=clean;

    var roadBands=[-TRACK_HALF_W,-3.3,-1.65,1.65,3.3,TRACK_HALF_W];
    for(i=0;i<cuts.length-1;i++){
      var s0=cuts[i],s1=cuts[i+1],sm=(s0+s1)*.5;
      var surf=surfaceAtSNorm(sm);
      var stageGravel = activeStage.roadBase || '#be9d70';
      var stageRut = activeStage.rutColor || '#9a7a50';
      var base = surf==='tarmac' ? '#5e5e58' : surf==='water' ? '#6d5e48' : stageGravel;
      cA.set(base);cA.offsetHSL(0,0,(rng()-.5)*.022);
      var mainColor='#'+cA.getHexString();
      var shoulderCol = surf==='water' ? '#7a6c56' : '#a89a78';
      strip(s0,s1,-VERGE_W,-TRACK_HALF_W,shoulderCol,-.04,.7);
      strip(s0,s1,TRACK_HALF_W,VERGE_W,shoulderCol,-.04,.7);
      for(k=0;k<roadBands.length-1;k++){
        var rut=(k===1||k===3)&&(surf==='gravel');
        var col=mainColor;
        if(rut)col=stageRut;
        else if(surf==='gravel'&&k===2)col=i%3===0?'#cbb085':'#c4a77b';
        else if(surf==='tarmac'&&(k===1||k===3))col='#52524c';
        strip(s0,s1,roadBands[k],roadBands[k+1],col,rut?-.015:0,surf==='gravel'?1:surf==='tarmac'?.25:0);
      }
      // Skirts hide the gap between road and terrain, and form the sides of ramps.
      pointOnTrack(s0,A);pointOnTrack(s1,B0);
      for(var side=-1;side<=1;side+=2){
        var l=side*VERGE_W;
        var p1=roadV(A,s0,l,-.04),p2=roadV(B0,s1,l,-.04);
        var p3=[p2[0],Math.min(p2[1]-1.5,baseRoad(s1)-1.8),p2[2]];
        var p4=[p1[0],Math.min(p1[1]-1.5,baseRoad(s1)-1.8),p1[2]];
        p4[1]=Math.min(p1[1]-1.5,baseRoad(s0)-1.8);
        if(side>0)road.quad(p1,p4,p3,p2,rampElevation(sm)>0?'#8d7050':'#9c8d6d');
        else road.quad(p2,p3,p4,p1,rampElevation(sm)>0?'#8d7050':'#9c8d6d');
        if(rampElevation(sm)>0){
          var e0=side*TRACK_HALF_W,e1=side*(TRACK_HALF_W-.55);
          strip(s0,s1,Math.min(e0,e1),Math.max(e0,e1),(Math.floor(sm*tr.totalLen/3)%2)?'#efe5cd':'#bd4d3d',.035);
        }else if(surf!=='water'&&(surf==='tarmac'||Math.floor(sm*tr.totalLen/8)%2===0)){
          var m0=side*(TRACK_HALF_W-.20),m1=side*TRACK_HALF_W;
          strip(s0,s1,Math.min(m0,m1),Math.max(m0,m1),surf==='tarmac'?'#e8dfc9':'#d4be98',.018);
        }
      }
    }

    // Ramp lips, chevrons and start line.
    for(j=0;j<JUMPS.length;j++){
      var jp=JUMPS[j];
      pointOnTrack(jp.sCrest,A);
      var edges=[-VERGE_W,-TRACK_HALF_W,TRACK_HALF_W,VERGE_W];
      for(k=0;k<edges.length-1;k++){
        var top1=roadV(A,jp.sCrest,edges[k],0),top2=roadV(A,jp.sCrest,edges[k+1],0);
        var bot1=[top1[0],baseRoad(jp.sCrest)-.2,top1[2]],bot2=[top2[0],baseRoad(jp.sCrest)-.2,top2[2]];
        road.quad(top1,bot1,bot2,top2,'#806444');
      }
      strip(jp.sCrest-.45/tr.totalLen,jp.sCrest,-TRACK_HALF_W,TRACK_HALF_W,'#f2e7cb',.045);
      for(k=0;k<3;k++){
        var cs=jp.sStart+(jp.sCrest-jp.sStart)*(.32+k*.24);
        pointOnTrack(cs,A);
        for(var ch=-1;ch<=1;ch+=2){
          var pts=[[0,1.4],[ch*3.4,-1.4],[ch*3.4,-.45],[0,2.35]];
          var vv=[];
          for(var q=0;q<4;q++){
            var f=pts[q][1],l2=pts[q][0],sn2=cs+f/tr.totalLen;
            vv.push([A.x+A.tx*f+A.nx*l2,baseRoad(sn2)+rampElevation(sn2)+.16,A.y+A.ty*f+A.ny*l2]);
          }
          road.quad(vv[0],vv[1],vv[2],vv[3],'#f3e8cc');
        }
      }
    }
    for(i=0;i<12;i++)for(j=0;j<2;j++){
      var lStart=-TRACK_HALF_W+i*(TRACK_HALF_W*2)/12;
      strip((j-1)*1.15/tr.totalLen,j*1.15/tr.totalLen,lStart,lStart+(TRACK_HALF_W*2)/12,(i+j)%2?'#302e29':'#f2eddf',.04);
    }
    // Negative normalized distances wrap through floor in the lookup functions.
    while(roadDetail.length<road.positions.length/3)roadDetail.push(0);
    var roadGeometry=road.geometry();
    roadGeometry.setAttribute('gravel',new T.Float32BufferAttribute(roadDetail,1));
    var gravelTexture=makeGravelTexture3(T);
    var roadMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shadowSide:T.FrontSide});
    roadMat.onBeforeCompile=function(shader){
      shader.uniforms.gravelTexture={value:gravelTexture};
      shader.vertexShader='attribute float gravel; varying float vGravel; varying vec2 vGravelPos;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGravel=gravel;vGravelPos=position.xz*.72;');
      shader.fragmentShader='uniform sampler2D gravelTexture; varying float vGravel; varying vec2 vGravelPos;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec4 gravelSample=texture2D(gravelTexture,vGravelPos);\nfloat gravelFade=vGravel*(1.0-smoothstep(18.0,95.0,length(vViewPosition)));\ndiffuseColor.rgb*=1.0+(gravelSample.b-.5)*.09*gravelFade;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 gravelNormal=mat3(viewMatrix)*vec3(gravelSample.r*2.0-1.0,0.0,gravelSample.g*2.0-1.0);\nnormal=normalize(normal+gravelNormal*.38*gravelFade);');
    };
    roadMat.customProgramCacheKey=function(){return 'rally-gravel-v1';};
    addChunked3D(T,scene,roadGeometry,roadMat,0,'ground');

    // Creek and shallow ford (when stage has a water zone).
    var water=makeBuilder(T),banks=makeBuilder(T);
    var hasCreek = typeof activeStage.creekSNorm === 'number';
    var creekSN = hasCreek ? activeStage.creekSNorm : 0.825;
    var cp = hasCreek ? pointOnTrack(creekSN,{x:0,y:0,nx:0,ny:0,tx:0,ty:0}) : {x:-9999,y:-9999,nx:1,ny:0,tx:0,ty:1};
    if (hasCreek) {
    var creek=[];
    for(i=0;i<=80;i++){
      var off=-230+i*460/80;
      var bend=Math.sin(off*.018)*9-Math.sin(0);
      var xx=cp.x+cp.nx*off+cp.tx*bend;
      var yy=cp.y+cp.ny*off+cp.ty*bend;
      creek.push([xx,yy]);
    }
    var waterLevel=baseRoad(creekSN)+.24;
    for(i=0;i<creek.length-1;i++){
      var pA=creek[i],pB=creek[i+1];
      var dx=pB[0]-pA[0],dy=pB[1]-pA[1],dl=Math.hypot(dx,dy)||1;
      var wx=-dy/dl,wy=dx/dl;
      var offA=-230+i*460/80,offB=-230+(i+1)*460/80;
      function creekHeight(p,o) {
        if(Math.abs(o)<19)return waterLevel;
        var th=terrainMeshHeight(p[0],p[1])+.32;
        return lerp(waterLevel,th,smooth3((Math.abs(o)-19)/24));
      }
      var hA=creekHeight(pA,offA),hB=creekHeight(pB,offB);
      // Darker wet edge strips + semi-transparent ripple-shaded creek water
      water.quad([pA[0]-wx*21.5,hA,pA[1]-wy*21.5],[pB[0]-wx*21.5,hB,pB[1]-wy*21.5],
                 [pB[0]+wx*21.5,hB,pB[1]+wy*21.5],[pA[0]+wx*21.5,hA,pA[1]+wy*21.5],i%3===0?'#3b7688':i%3===1?'#417e90':'#366f80');
      for(var bs=-1;bs<=1;bs+=2){
        banks.quad([pA[0]+wx*bs*19.5,hA-.08,pA[1]+wy*bs*19.5],
          [pB[0]+wx*bs*19.5,hB-.08,pB[1]+wy*bs*19.5],
          [pB[0]+wx*bs*23.5,hB-.18,pB[1]+wy*bs*23.5],
          [pA[0]+wx*bs*23.5,hA-.18,pA[1]+wy*bs*23.5],'#5c5240');
        banks.quad([pA[0]+wx*bs*23.5,hA-.18,pA[1]+wy*bs*23.5],
          [pB[0]+wx*bs*23.5,hB-.18,pB[1]+wy*bs*23.5],
          [pB[0]+wx*bs*30,hB-.55,pB[1]+wy*bs*30],
          [pA[0]+wx*bs*30,hA-.55,pA[1]+wy*bs*30],'#8f8065');
      }
    }
    // Water overlay following the curved road through the ford, with darker wet edges
    var fordA={x:0,y:0,nx:0,ny:0,tx:0,ty:0},fordB={x:0,y:0,nx:0,ny:0,tx:0,ty:0};
    for(i=0;i<22;i++){
      var fa=creekSN+(-22+i*2)/tr.totalLen,fb=creekSN+(-20+i*2)/tr.totalLen;
      pointOnTrack(fa,fordA);pointOnTrack(fb,fordB);
      var ha=baseRoad(fa)+.22,hb=baseRoad(fb)+.22;
      var edgeZone = i < 2 || i >= 20;
      water.quad([fordA.x-fordA.nx*TRACK_HALF_W,ha,fordA.y-fordA.ny*TRACK_HALF_W],
        [fordA.x+fordA.nx*TRACK_HALF_W,ha,fordA.y+fordA.ny*TRACK_HALF_W],
        [fordB.x+fordB.nx*TRACK_HALF_W,hb,fordB.y+fordB.ny*TRACK_HALF_W],
        [fordB.x-fordB.nx*TRACK_HALF_W,hb,fordB.y-fordB.ny*TRACK_HALF_W],edgeZone?'#2d5866':'#3d798b');
    }
    var bankMesh=new T.Mesh(banks.geometry(),doubleMat);scene.add(bankMesh);
    var waterUniform={value:0};
    var waterMat=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide});
    waterMat.onBeforeCompile=function(shader){
      shader.uniforms.uWaterTime=waterUniform;
      shader.vertexShader='varying vec3 vWaterWorld;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWaterWorld=position;');
      shader.fragmentShader='uniform float uWaterTime; varying vec3 vWaterWorld;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n' +
        'float w1=sin(vWaterWorld.x*0.9+vWaterWorld.z*0.55+uWaterTime*2.4)*0.5+0.5;\n' +
        'float w2=sin(vWaterWorld.x*1.7-vWaterWorld.z*1.3-uWaterTime*1.8)*0.5+0.5;\n' +
        'float ripple=smoothstep(0.62,0.96,w1*0.6+w2*0.4);\n' +
        'vec3 viewDirW=normalize(vViewPosition);\n' +
        'float fresnel=pow(1.0-clamp(abs(viewDirW.y),0.0,1.0),2.2);\n' +
        'diffuseColor.rgb=mix(diffuseColor.rgb*0.86,vec3(0.76,0.88,0.92),fresnel*0.32+ripple*0.24);\n' +
        'diffuseColor.a=clamp(0.56+fresnel*0.24+ripple*0.12,0.52,0.84);');
    };
    waterMat.customProgramCacheKey=function(){return 'rally-water-v2';};
    var waterMesh=new T.Mesh(water.geometry(),waterMat);waterMesh.renderOrder=2;scene.add(waterMesh);
    }

    // Low-poly instanced scenery.
    var box=new T.BoxGeometry(1,1,1);
    var pine=makeBuilder(T);
    var trunk=new T.CylinderGeometry(.22,.34,1,5);
    var cone=new T.ConeGeometry(1,1,7,1);
    pine.add(trunk,'#75593f',0,1.65,0,1,3.3,1);
    pine.add(cone,'#48694b',0,4.0,0,2.55,4.5,2.55);
    pine.add(cone,'#587c56',0,5.8,0,2.05,4.0,2.05);
    pine.add(cone,'#6a8e63',0,7.5,0,1.42,3.3,1.42);
    var rock=makeBuilder(T),dodeca=new T.DodecahedronGeometry(1,0);
    // Tall broadleaf/deciduous trees for Hardpack-style forest variety
    var broadleaf=makeBuilder(T);
    broadleaf.add(trunk,'#6f563e',0,2.6,0,0.85,5.2,0.85);
    broadleaf.add(dodeca,'#557749',0,5.9,0,2.35,2.45,2.25,0.2,0.4,0.1);
    broadleaf.add(dodeca,'#658852',-1.15,5.2,0.65,1.55,1.65,1.55,0.4,1.1,0.2);
    broadleaf.add(dodeca,'#72945c',1.0,6.4,-0.55,1.45,1.55,1.45,0.1,2.2,0.3);
    rock.add(dodeca,'#aaa598',0,.40,0,1,.72,.78,.1,.3,.08);
    var hay=makeBuilder(T);
    hay.add(box,'#d1ae61',0,.72,0,3.5,1.44,1.8);
    hay.add(box,'#a98443',- .95,.73,0,.12,1.48,1.84);
    hay.add(box,'#a98443',.95,.73,0,.12,1.48,1.84);
    hay.add(box,'#dfbd72',0,1.45,0,3.35,.04,1.65);
    var tires=makeBuilder(T);
    var torus=new T.TorusGeometry(.57,.27,3,7);
    for(k=0;k<3;k++){
      var tx=(k-1)*1.65;
      tires.add(torus,k===1?'#eee5d2':'#353532',tx,.28,0,1,1,1,Math.PI/2,0,0);
      tires.add(torus,k===1?'#bd4b3e':'#ded6c4',tx,.80,0,1,1,1,Math.PI/2,0,0);
    }
    // Close roadside rally marker posts + grass tufts for strong peripheral speed parallax (zero extra draw calls)
    var postBld=makeBuilder(T);
    postBld.add(box,activeStage.id==='montecarlo'?'#e8e3d5':'#8c6b48',0,.68,0,.20,1.36,.20);
    postBld.add(box,activeStage.id==='montecarlo'?'#cf4436':'#efe6d2',0,1.16,0,.24,.28,.24);
    var tuftCone=new T.ConeGeometry(1,1,3,1);
    postBld.add(tuftCone,'#587344',.44,.24,.18,.34,.52,.34,.14,.4,-.12);
    stageColliders = [];
    var placements={tree:[],broadleaf:[],rock:[],hay:[],tire:[],post:[]};
    function place(kind,x,y,scale,rot,hint) {
      var hh=locateHeight(x,y,hint).dist;
      if(hh<(kind==='post'?TRACK_HALF_W+0.55:TRACK_HALF_W+1.85))return false;
      var creekSide=(x-cp.x)*cp.nx+(y-cp.y)*cp.ny;
      var creekAlong=(x-cp.x)*cp.tx+(y-cp.y)*cp.ty-Math.sin(creekSide*.018)*9;
      if(Math.abs(creekSide)<235&&Math.abs(creekAlong)<27)return false;
      var height=terrainMeshHeight(x,y);
      placements[kind].push({x:x,y:height-.08,z:y,s:scale,r:rot,shade:rng()});
      if (kind !== 'post' && hh <= VERGE_W + 2.8) {
        var colR = (kind === 'tree' || kind === 'broadleaf') ? (0.58 * scale) : kind === 'rock' ? (0.85 * scale) : 1.35;
        stageColliders.push({ x: x, y: y, r: colR, kind: kind });
      }
      return true;
    }
    for(i=0;i<tr.props.length;i++){
      var pr=tr.props[i];
      var kind=pr.kind==='tires'?'tire':pr.kind;
      // Original random scenery; reduce oversized tree and rock footprints.
      place(kind,pr.x,pr.y,kind==='tree'?.8+rng()*.65:kind==='rock'?.8+rng()*1.4:1,
        kind==='hay'||kind==='tire'?-pr.angle:rng()*Math.PI*2,-1);
    }
    for(i=0;i<tr.n;i++){
      var smp=tr.samples[i];
      for(side=-1;side<=1;side+=2){
        var roll=rng();
        if(roll<.30)continue;
        var kk=roll<.76?'tree':roll<.84?'rock':roll<.93?'hay':'tire';
        if(smp.surface==='tarmac'&&kk==='hay')kk='tire';
        if(smp.surface==='water'&&kk!=='tree')continue;
        if((kk==='hay'||kk==='tire')&&i%3!==0)kk='tree';
        if (kk === 'tree' && rng() < 0.38) kk = 'broadleaf';
        var isTreeKind = kk === 'tree' || kk === 'broadleaf';
        var distance = isTreeKind ? (TRACK_HALF_W + (i % 4 === 0 ? 2.0 + rng() * 1.2 : 3.4 + rng() * 19)) : kk === 'rock' ? (TRACK_HALF_W + 2.2 + rng() * 8) : (TRACK_HALF_W + 3.0);
        place(kk,smp.x+smp.nx*side*distance,smp.y+smp.ny*side*distance,
          isTreeKind ? (1.15 + rng() * 1.05) : kk === 'rock' ? (.65 + rng() * 1.15) : 1,
          kk==='hay'||kk==='tire'?-Math.atan2(smp.ty,smp.tx):rng()*Math.PI*2,i);
        if (i % 3 === 0 && smp.surface !== 'water') {
          var postDist = TRACK_HALF_W + 0.78 + (side > 0 ? 0.16 : 0);
          place('post', smp.x + smp.nx * side * postDist, smp.y + smp.ny * side * postDist, 1, -Math.atan2(smp.ty, smp.tx), i);
        }
      }
    }
    var dummy=new T.Object3D();
    bakeBaseAO3(pine,4.2,.60);
    bakeBaseAO3(broadleaf,4.8,.62);
    bakeBaseAO3(rock,1.0,.62);
    var geometries={tree:pine.geometry(),broadleaf:broadleaf.geometry(),rock:rock.geometry(),hay:hay.geometry(),tire:tires.geometry(),post:postBld.geometry()};
    var shadowBuilder=makeBuilder(T);
    function addShadow(x,y,z,rx,rz) {
      var seg=7;
      for(var q=0;q<seg;q++){
        var a0=q/seg*Math.PI*2,a1=(q+1)/seg*Math.PI*2;
        var ax=x+Math.cos(a0)*rx,az=z+Math.sin(a0)*rz;
        var bx=x+Math.cos(a1)*rx,bz=z+Math.sin(a1)*rz;
        shadowBuilder.tri(x,terrainMeshHeight(x,z)+.09,z,
          bx,terrainMeshHeight(bx,bz)+.09,bz,ax,terrainMeshHeight(ax,az)+.09,az,'#263024');
      }
    }
    // Spatial chunks let the camera cull scenery behind and beside the car.
    var names=['tree','broadleaf','rock','hay','tire','post'];
    for(j=0;j<names.length;j++){
      var name=names[j],all=placements[name];
      var chunks=[[],[],[],[],[],[]];
      for(i=0;i<all.length;i++){
        var objItem=all[i];
        var chunkX=clamp(Math.floor(objItem.x/WORLD_W*3),0,2);
        var chunkZ=clamp(Math.floor(objItem.z/WORLD_H*2),0,1);
        chunks[chunkZ*3+chunkX].push(objItem);
      }
      for(var ci=0;ci<chunks.length;ci++){
        var list=chunks[ci];
        if(!list.length)continue;
        var inst=new T.InstancedMesh(geometries[name],mat,list.length);
        for(i=0;i<list.length;i++){
          var it=list[i];
          dummy.position.set(it.x,it.y,it.z);
          dummy.rotation.set(0,it.r,0);
          var isTr=name==='tree'||name==='broadleaf';
          dummy.scale.set(it.s,it.s*(isTr?.9+it.shade*.25:1),it.s);
          dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);
          var shade=.86+it.shade*.14;
          cB.setRGB(shade,shade+(isTr?.03:0),shade);
          inst.setColorAt(i,cB);
          if (name !== 'post') {
            var sr=isTr?2.6*it.s:name==='rock'?1.25*it.s:2.2;
            addShadow(it.x+sr*.35,it.y,it.z+sr*.22,sr,sr*.65);
          }
        }
        inst.instanceMatrix.needsUpdate=true;
        if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
        inst.computeBoundingSphere();
        inst.name=name;
        scene.add(inst);
      }
    }
    var shadowMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide});
    addChunked3D(T,scene,shadowBuilder.geometry(),shadowMat,1,'blob');

    // Start/finish gantry, merged into one mesh plus lamps.
    var gantry=makeBuilder(T),gantryLamps=makeBuilder(T);
    var start=tr.samples[0],gh=baseRoad(0);
    var gRot=-Math.atan2(start.tx,-start.ty);
    // Local gantry coordinates: x across the road, z along it.
    function gadd(Bld,geo,col,x,y,z,sx,sy,sz) {
      var co=Math.cos(gRot),si=Math.sin(gRot);
      var wx2=start.x+co*x+si*z,wz2=start.y-si*x+co*z;
      Bld.add(geo,col,wx2,gh+y,wz2,sx,sy,sz,0,gRot,0);
    }
    for(side=-1;side<=1;side+=2){
      gadd(gantry,box,'#454139',side*9.6,4.1,0,1.05,8.2,1.15);
      gadd(gantry,box,'#d8cfb9',side*9.6,.55,0,1.8,1.1,1.8);
      gadd(gantry,box,'#b94c3d',side*9.6,2.0,.59,1.08,.45,.06);
    }
    gadd(gantry,box,'#302e29',0,7.65,0,20.8,2.0,1.0);
    gadd(gantry,box,'#e8dcc0',0,8.72,0,21.2,.18,1.15);
    gadd(gantry,box,'#e8dcc0',0,6.58,0,21.2,.18,1.15);
    for(i=0;i<18;i++)for(j=0;j<2;j++){
      if((i<5||i>12)){
        gadd(gantry,box,(i+j)%2?'#302e29':'#eee6d3',-8.5+i,7.15+j*1.0,.53,1,1,.06);
        gadd(gantry,box,(i+j)%2?'#302e29':'#eee6d3',-8.5+i,7.15+j*1.0,-.53,1,1,.06);
      }
    }
    for(i=-2;i<=2;i++)gadd(gantryLamps,box,'#fff0c7',i*3.6,6.42,0,1.1,.16,.65);

    // Trackside marker posts and striped jump markers, merged with the gantry.
    var post=new T.CylinderGeometry(.13,.16,1,4,1,true);
    for(i=0;i<tr.n;i+=6){
      var ps=tr.samples[i];
      for(side=-1;side<=1;side+=2){
        var px=ps.x+ps.nx*side*(TRACK_HALF_W+SHOULDER_W+.3),py=ps.y+ps.ny*side*(TRACK_HALF_W+SHOULDER_W+.3);
        var ph=baseRoad(ps.sNorm);
        gantry.add(post,'#eee5d0',px,ph+.48,py,1,.96,1);
        gantry.add(post,'#b65a43',px,ph+.90,py,1.08,.22,1.08);
      }
    }
    addChunked3D(T,scene,gantry.geometry(),mat,0,'scenery');
    var lampMat=new T.MeshBasicMaterial({vertexColors:true});
    var gantryLight=new T.Mesh(gantryLamps.geometry(),lampMat);scene.add(gantryLight);

    // Double-sided start/finish lettering.
    var signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=128;
    var signCtx=signCanvas.getContext('2d');
    signCtx.fillStyle='#f3ead5';signCtx.font='bold 76px sans-serif';signCtx.textAlign='center';signCtx.textBaseline='middle';
    signCtx.fillText('START / FINISH',512,66,980);
    var signTex=new T.CanvasTexture(signCanvas);signTex.colorSpace=T.SRGBColorSpace;
    var signMat=new T.MeshBasicMaterial({map:signTex,transparent:true,depthWrite:false});
    var signGeo=new T.PlaneGeometry(13,1.625);
    for(side=-1;side<=1;side+=2){
      var sign=new T.Mesh(signGeo,signMat);
      var sz=side*.565;
      sign.position.set(start.x+Math.sin(gRot)*sz,gh+7.65,start.y+Math.cos(gRot)*sz);
      sign.rotation.y=gRot+(side<0?Math.PI:0);
      scene.add(sign);
    }

    // Continuous, irregular low-poly mountain ridge on the horizon.
    var mountains=makeBuilder(T);
    function mountainPoint(idx,l){
      idx=(idx+72)%72;
      var a=idx/72*Math.PI*2;
      var h=50+17*Math.sin(a*3+1)+15*Math.sin(a*7+.4)+10*Math.cos(a*11)+7*Math.sin(a*17);
      h=Math.max(25,h);
      var rad=l===0?485:l===1?530+Math.sin(idx*2.7)*16:570;
      var yy=l===0?-25:l===1?h*.40:h*.78;
      return [Math.cos(a)*rad,yy,Math.sin(a)*rad];
    }
    for(i=0;i<72;i++){
      var b0=mountainPoint(i,0),b1=mountainPoint(i+1,0);
      var m0=mountainPoint(i,1),m1=mountainPoint(i+1,1);
      var t0=mountainPoint(i,2),t1=mountainPoint(i+1,2);
      mountains.quad(b0,b1,m1,m0,i%2?'#8fa392':'#93a695');
      mountains.quad(m0,m1,t1,t0,i%3===0?'#9cafa0':i%2?'#96a99b':'#99ac9c');
    }
    var mountainMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false,side:T.DoubleSide});
    var mountainMesh=new T.Mesh(mountains.geometry(),mountainMat);mountainMesh.frustumCulled=false;scene.add(mountainMesh);

    // Lancia 037-style car. Local -Z is forward.    // Lancia 037-style car. Local -Z is forward.
    var carRoot=new T.Group(),carBody=new T.Group();
    carRoot.rotation.order='YXZ';
    carRoot.add(carBody);scene.add(carRoot);
    var body=makeBuilder(T),frontLights=makeBuilder(T),fogLights=makeBuilder(T),tailLights=makeBuilder(T);

    function hull(Bld,sections,top,sideCol,endCol) {
      // section: z, bottom half width, top half width, bottom height, top height
      var centerZ=(sections[0][0]+sections[sections.length-1][0])*.5;
      var centerY=0;
      for(var q=0;q<sections.length;q++)centerY+=(sections[q][3]+sections[q][4])*.5;
      centerY/=sections.length;
      function face(points,col) {
        for(var q=1;q<points.length-1;q++){
          var a=points[0],b=points[q],c=points[q+1];
          var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
          var vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
          var nx2=uy*vz-uz*vy,ny2=uz*vx-ux*vz,nz2=ux*vy-uy*vx;
          var mx2=(a[0]+b[0]+c[0])/3,my2=(a[1]+b[1]+c[1])/3-centerY,mz2=(a[2]+b[2]+c[2])/3-centerZ;
          if(nx2*mx2+ny2*my2+nz2*mz2<0)Bld.tri(a[0],a[1],a[2],c[0],c[1],c[2],b[0],b[1],b[2],col);
          else Bld.tri(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],col);
        }
      }
      for(var q=0;q<sections.length-1;q++){
        var a=sections[q],b=sections[q+1];
        face([[-a[2],a[4],a[0]],[-b[2],b[4],b[0]],[b[2],b[4],b[0]],[a[2],a[4],a[0]]],top);
        face([[a[1],a[3],a[0]],[b[1],b[3],b[0]],[b[2],b[4],b[0]],[a[2],a[4],a[0]]],sideCol);
        face([[-a[1],a[3],a[0]],[-b[1],b[3],b[0]],[-b[2],b[4],b[0]],[-a[2],a[4],a[0]]],sideCol);
        face([[-a[1],a[3],a[0]],[-b[1],b[3],b[0]],[b[1],b[3],b[0]],[a[1],a[3],a[0]]],'#302f2b');
      }
      var e=sections[0],f=sections[sections.length-1];
      face([[-e[1],e[3],e[0]],[e[1],e[3],e[0]],[e[2],e[4],e[0]],[-e[2],e[4],e[0]]],endCol||sideCol);
      face([[-f[1],f[3],f[0]],[f[1],f[3],f[0]],[f[2],f[4],f[0]],[-f[2],f[4],f[0]]],endCol||sideCol);
    }
    var carSections=[
      [-2.16,.79,.74,.32,.55],
      [-.72,.91,.80,.29,.82],
      [1.03,.94,.85,.29,.94],
      [2.15,.94,.86,.32,.89]
    ];
    hull(body,carSections,'#f2eddf','#d8d1c0','#e5dece');
    function bodyTop(z) {
      for(var q=0;q<carSections.length-1;q++){
        var a=carSections[q],b=carSections[q+1];
        if(z>=a[0]&&z<=b[0])return lerp(a[4],b[4],(z-a[0])/(b[0]-a[0]));
      }
      return z<carSections[0][0]?carSections[0][4]:carSections[carSections.length-1][4];
    }
    function topStrip(Bld,za,zb,xa,xb,col,lift) {
      var cuts2=[za];
      for(var q=1;q<carSections.length-1;q++)if(carSections[q][0]>za&&carSections[q][0]<zb)cuts2.push(carSections[q][0]);
      cuts2.push(zb);
      for(var k2=0;k2<cuts2.length-1;k2++){
        var z0=cuts2[k2],z1=cuts2[k2+1];
        Bld.quad([xa,bodyTop(z0)+(lift||.012),z0],[xa,bodyTop(z1)+(lift||.012),z1],
          [xb,bodyTop(z1)+(lift||.012),z1],[xb,bodyTop(z0)+(lift||.012),z0],col);
      }
    }
    topStrip(body,-2.14,2.13,-.30,-.15,'#315f9c');
    topStrip(body,-2.14,2.13,-.15,.15,'#c94439');
    topStrip(body,-2.14,2.13,.15,.30,'#315f9c');

    // Cabin glass, roof and pillars.
    var glassStart=body.positions.length/3;
    hull(body,[[-.79,.72,.70,.81,.84],[-.18,.70,.55,.84,1.36],[.51,.72,.55,.90,1.34],[1.03,.74,.70,.93,.96]],
      '#3b4850','#35444d','#34434b');
    var glassEnd=body.positions.length/3;
    body.add(box,'#f2eddf',0,1.375,.165,1.16,.075,.75);
    body.add(box,'#315f9c',-.225,1.417,.165,.14,.012,.75);
    body.add(box,'#c94439',0,1.417,.165,.31,.012,.75);
    body.add(box,'#315f9c',.225,1.417,.165,.14,.012,.75);
    body.add(box,'#35332e',0,1.47,.12,.30,.12,.29);
    for(side=-1;side<=1;side+=2){
      // Front and rear pillars follow the windscreen and rear window slopes.
      pillar(body,[side*.70,.84,-.78],[side*.55,1.36,-.18],.075,'#eee8d9');
      pillar(body,[side*.72,.95,1.01],[side*.55,1.34,.51],.12,'#eee8d9');
      pillar(body,[side*.72,.89,.10],[side*.56,1.36,.08],.065,'#e6dfcf');
      for(k=0;k<2;k++){
        var wz=k?1.34:-1.34;
        var ax=side*.94;
        hullOffset(body,[[wz-.53,.13,.10,.47,.72],[wz-.35,.16,.14,.55,.84],[wz+.35,.16,.14,.55,.84],[wz+.53,.13,.10,.47,.72]],ax);
      }
      body.add(box,'#c94439',side*.935,.62,.10,.025,.12,1.45);
      body.add(box,'#315f9c',side*.94,.51,.10,.025,.07,1.45);
      body.add(box,'#d8d1c0',side*1.00,.96,-.48,.20,.10,.15);
      body.add(box,'#fff8e7',side*.59,.445,-2.175,.30,.13,.035);
      frontLights.add(box,'#ffffff',side*.59,.445,-2.195,.28,.11,.025);
      tailLights.add(box,'#ff3026',side*.59,.66,2.17,.43,.17,.035);
      body.add(box,'#35332e',side*.48,1.02,1.91,.10,.25,.16);
      body.add(box,'#c94439',side*.99,1.17,1.98,.07,.27,.43);
    }

    function pillar(Bld,a,b,width,col) {
      var va=new T.Vector3(a[0],a[1],a[2]),vb=new T.Vector3(b[0],b[1],b[2]);
      var dir=vb.clone().sub(va),len=dir.length();
      var o=new T.Object3D();
      o.position.copy(va).add(vb).multiplyScalar(.5);
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
      o.scale.set(width,len,width);o.updateMatrix();
      var g=box.clone();g.applyMatrix4(o.matrix);
      Bld.add(g,col,0,0,0);g.dispose();
    }
    function hullOffset(Bld,sections,offset) {
      var tmp=makeBuilder(T);
      hull(tmp,sections,'#f2eddf','#d5cdbb','#ded6c5');
      for(var q=0;q<tmp.positions.length;q+=3)tmp.positions[q]+=offset;
      Bld.merge(tmp);
    }

    for(k=0;k<5;k++){
      var lz=1.16+k*.17;
      topStrip(body,lz,lz+.075,-.66,.66,'#302f2b',.025);
    }
    topStrip(body,-1.45,-1.13,-.32,.32,'#35332e',.025);
    body.add(box,'#35332e',0,.36,2.18,1.91,.16,.13);
    body.add(box,'#35332e',0,.32,-2.18,1.65,.13,.12);
    body.add(box,'#e9e3d4',0,.55,2.17,.35,.13,.025);
    body.add(box,'#f2eddf',0,1.17,1.98,1.94,.09,.38);
    var exhaust=new T.CylinderGeometry(.065,.065,.25,6);
    body.add(exhaust,'#45423c',.52,.29,2.25,1,1,1,Math.PI/2,0,0);
    body.add(box,'#2e2d29',0,.43,-2.30,1.18,.27,.13);
    var lens=new T.CylinderGeometry(.115,.115,.055,10);
    for(k=0;k<4;k++)fogLights.add(lens,'#ffd94d',-.435+k*.29,.44,-2.385,1,1,1,Math.PI/2,0,0);

    // Livery strips use upward winding; double-sided body material handles all decals.
    var carFallbackMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
    var carEnvironments=bakeCarEnvironments3(T,renderer);
    var carMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,
      metalness:.32,roughness:.42,envMap:carEnvironments[0].texture,envMapIntensity:.9});
    var carGeometry=body.geometry(),carFinish=new Float32Array(body.positions.length/3);
    var darkTrim=new T.Color('#35332e'),darkVent=new T.Color('#302f2b');
    function sameColor(o,c){return Math.abs(body.colors[o]-c.r)<.0001&&Math.abs(body.colors[o+1]-c.g)<.0001&&Math.abs(body.colors[o+2]-c.b)<.0001;}
    for(i=0;i<carFinish.length;i++){
      if(i>=glassStart&&i<glassEnd&&!sameColor(i*3,darkVent))carFinish[i]=1;
      else if(sameColor(i*3,darkTrim)||sameColor(i*3,darkVent))carFinish[i]=2;
    }
    carGeometry.setAttribute('carFinish',new T.BufferAttribute(carFinish,1));
    carMat.onBeforeCompile=function(shader){
      shader.vertexShader='attribute float carFinish; varying float vCarFinish;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCarFinish=carFinish;');
      shader.fragmentShader='varying float vCarFinish;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(vCarFinish>.5&&vCarFinish<1.5)roughnessFactor=.18;else if(vCarFinish>=1.5)roughnessFactor=.9;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(vCarFinish>.5&&vCarFinish<1.5)metalnessFactor=.38;else if(vCarFinish>=1.5)metalnessFactor=0.0;');
    };
    carMat.customProgramCacheKey=function(){return 'rally-car-finish-v1';};
    var carPaintMesh=new T.Mesh(carGeometry,carMat);carPaintMesh.name='car-body';carBody.add(carPaintMesh);
    var whiteMat=new T.MeshBasicMaterial({color:'#e7e5da'});
    var yellowMat=new T.MeshBasicMaterial({color:'#dfc56d'});
    var redMat=new T.MeshBasicMaterial({color:'#b92e27'});
    // Basic single-colour materials are combined below; retain vertex colours for grouping.
    var headCombined=makeBuilder(T);
    headCombined.merge(frontLights);headCombined.merge(fogLights);
    var headMat=new T.MeshBasicMaterial({vertexColors:true,color:'#ffffff'});
    carBody.add(new T.Mesh(headCombined.geometry(),headMat));
    var tailGeoBuilder=makeBuilder(T);
    for(i=0;i<tailLights.positions.length;i+=3){
      tailGeoBuilder.positions.push(tailLights.positions[i],tailLights.positions[i+1],tailLights.positions[i+2]);
    }
    var tailGeometry=new T.BufferGeometry();
    tailGeometry.setAttribute('position',new T.Float32BufferAttribute(tailGeoBuilder.positions,3));
    tailGeometry.computeVertexNormals();
    var tailMesh=new T.Mesh(tailGeometry,redMat);carBody.add(tailMesh);
    whiteMat.dispose();yellowMat.dispose();

    var wheelBuilder=makeBuilder(T),wheelCylinder=new T.CylinderGeometry(.37,.37,.32,10);
    wheelBuilder.add(wheelCylinder,'#242421',0,0,0,1,1,1,0,0,Math.PI/2);
    var hub=new T.CylinderGeometry(.20,.20,.335,8);
    wheelBuilder.add(hub,'#b9a47c',0,0,0,1,1,1,0,0,Math.PI/2);
    var wheels=new T.InstancedMesh(wheelBuilder.geometry(),mat,4);
    wheels.frustumCulled=false;carRoot.add(wheels);
    var wheelAngle=0;

    // Soft circular shadow beneath the car.
    var shadowCanvas=document.createElement('canvas');shadowCanvas.width=64;shadowCanvas.height=64;
    var shctx=shadowCanvas.getContext('2d');
    var shgrad=shctx.createRadialGradient(32,32,4,32,32,32);
    shgrad.addColorStop(0,'rgba(15,13,10,.95)');shgrad.addColorStop(.62,'rgba(15,13,10,.78)');shgrad.addColorStop(1,'rgba(15,13,10,0)');
    shctx.fillStyle=shgrad;shctx.fillRect(0,0,64,64);
    var shadowTex=new T.CanvasTexture(shadowCanvas);
    var carShadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.65,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
    var carShadow=new T.Mesh(new T.PlaneGeometry(3.1,5.5,2,6),carShadowMat);
carShadow.frustumCulled=false;
var shadowAttr=carShadow.geometry.attributes.position;
shadowAttr.setUsage(T.DynamicDrawUsage);
var shadowBase=new Float32Array(shadowAttr.array);
    carShadow.rotation.order='YXZ';carShadow.renderOrder=3;scene.add(carShadow);

    // Actual night spotlights: two white corner headlights and two yellow fog lamps.
    var spots=[];
    for(k=0;k<4;k++){
      var yellow=k>=2,sgn=k%2?1:-1;
      var light=new T.SpotLight(yellow?0xffc938:0xfff8ed,0,yellow?48:105,yellow?.72:.43,yellow?.7:.5,1.05);
      light.position.set(yellow?sgn*.30:sgn*.63,1.05,-2.30);
      light.target.position.set(yellow?sgn*5.5:sgn*1.4,-.3,yellow?-17:-32);
      carBody.add(light);carBody.add(light.target);
      spots.push(light);
    }
    // Tire tracks.
    var skidPos=new Float32Array(MAX_SKIDS*6*3),skidAlpha=new Float32Array(MAX_SKIDS*6);
    var skidGeo=new T.BufferGeometry();
    var skidPosAttr=new T.BufferAttribute(skidPos,3).setUsage(T.DynamicDrawUsage);
    var skidAlphaAttr=new T.BufferAttribute(skidAlpha,1).setUsage(T.DynamicDrawUsage);
    skidGeo.setAttribute('position',skidPosAttr);skidGeo.setAttribute('alpha',skidAlphaAttr);
    var skidMat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{fogColor:{value:scene.fog.color}},
      vertexShader:'attribute float alpha; varying float vAlpha; varying float vDepth; void main(){vAlpha=alpha;vec4 mv=modelViewMatrix*vec4(position,1.0);vDepth=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader:'varying float vAlpha; varying float vDepth; void main(){gl_FragColor=vec4(0.22,0.17,0.12,vAlpha*.38);}'
    });
    var skidMesh=new T.Mesh(skidGeo,skidMat);skidMesh.frustumCulled=false;scene.add(skidMesh);

    // One pooled point cloud for dust, mud, water, rain and snow.
    var WEATHER_N=140,TOTAL_P=MAX_PARTICLES+WEATHER_N;
    var pp=new Float32Array(TOTAL_P*3),pcol=new Float32Array(TOTAL_P*3);
    var psize=new Float32Array(TOTAL_P),palpha=new Float32Array(TOTAL_P);
    var pgeo=new T.BufferGeometry();
    var attrs={
      position:new T.BufferAttribute(pp,3),color:new T.BufferAttribute(pcol,3),
      size:new T.BufferAttribute(psize,1),alpha:new T.BufferAttribute(palpha,1)
    };
    for(var key in attrs){attrs[key].setUsage(T.DynamicDrawUsage);pgeo.setAttribute(key,attrs[key]);}
    var pmat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{scale:{value:500},pr:{value:1},brightness:{value:1}},
      vertexShader:'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vColor; varying float vAlpha; uniform float scale; uniform float pr; void main(){vColor=color;vAlpha=alpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp(size*scale/max(.5,-mv.z),0.0,96.0*pr);gl_Position=projectionMatrix*mv;if(size<=0.0)gl_Position=vec4(2.0,2.0,2.0,1.0);}',
      fragmentShader:'varying vec3 vColor; varying float vAlpha; uniform float brightness; void main(){vec2 d=gl_PointCoord-vec2(.5);float r=length(d)*2.0;if(r>1.0)discard;float soft=pow(1.0-r,1.85);float a=soft*vAlpha;gl_FragColor=vec4(vColor*brightness,a);}'
    });
    var points=new T.Points(pgeo,pmat);points.frustumCulled=false;points.renderOrder=5;scene.add(points);
    var weatherSeeds=new Float32Array(WEATHER_N*3);
    for(i=0;i<WEATHER_N*3;i++)weatherSeeds[i]=rng();

    // Dispose primitive geometries after copying them into merged/instanced meshes.
    box.dispose();trunk.dispose();cone.dispose();dodeca.dispose();torus.dispose();
    post.dispose();exhaust.dispose();lens.dispose();wheelCylinder.dispose();hub.dispose();

    // Sky dome: gradient and procedural stars in a single draw call.
    var skyMat=new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,
      uniforms:{top:{value:new T.Vector3()},middle:{value:new T.Vector3()},horizon:{value:new T.Vector3()},stars:{value:0}},
      vertexShader:'varying vec3 vSky; void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:[
        'uniform vec3 top; uniform vec3 middle; uniform vec3 horizon; uniform float stars; varying vec3 vSky;',
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'void main(){',
        'vec3 d=normalize(vSky); float h=max(d.y,0.0);',
        'vec3 c=mix(horizon,middle,smoothstep(0.0,0.22,h));',
        'c=mix(c,top,smoothstep(0.08,0.48,h));',
        'if(stars>0.001 && d.y>0.0){',
        'vec2 uv=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.0,1.0)));',
        'vec2 g=uv*105.0; vec2 id=floor(g); float n=hash(id);',
        'vec2 f=fract(g)-vec2(.2+.6*hash(id+3.1),.2+.6*hash(id+7.7));',
        'f.x*=max(.3,cos(uv.y));',
        'float star=(1.0-smoothstep(.06,.19,length(f)))*step(.965,n);',
        'c+=vec3(.88,.92,1.0)*star*stars*smoothstep(.015,.16,d.y)*(.55+.45*hash(id+1.3));',
        '}',
        'gl_FragColor=vec4(c,1.0);',
        '}'
      ].join('\n')
    });
    var skyDome=new T.Mesh(new T.SphereGeometry(900,32,16),skyMat);
    skyDome.frustumCulled=false;skyDome.renderOrder=-100;scene.add(skyDome);

    // Instanced low-poly smoke; one draw call and a fixed pool.
    var smokeGeometry=new T.IcosahedronGeometry(1,1);
    var smokeAlpha=new T.InstancedBufferAttribute(new Float32Array(MAX_SMOKE),1);
    smokeAlpha.setUsage(T.DynamicDrawUsage);
    smokeGeometry.setAttribute('puffAlpha',smokeAlpha);
    var smokeMaterial=new T.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:true,depthWrite:false});
    smokeMaterial.onBeforeCompile=function(shader){
      shader.vertexShader='attribute float puffAlpha; varying float vPuffAlpha;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPuffAlpha=puffAlpha;');
      shader.fragmentShader='varying float vPuffAlpha;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat puffFacing=abs(dot(normalize(normal),normalize(vViewPosition)));\ndiffuseColor.a*=vPuffAlpha*(.35+.65*smoothstep(0.0,.8,puffFacing));');
    };
    smokeMaterial.customProgramCacheKey=function(){return 'rally-smoke-v1';};
    var smokeMesh=new T.InstancedMesh(smokeGeometry,smokeMaterial,MAX_SMOKE);
    smokeMesh.name='smoke';smokeMesh.frustumCulled=false;smokeMesh.renderOrder=4;
    smokeMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    var smokeColors=[new T.Color('#f1d5ad'),new T.Color('#a88d70'),new T.Color('#e5e3dc'),new T.Color('#d8f1f6')];
    for(i=0;i<MAX_SMOKE;i++)smokeMesh.setColorAt(i,smokeColors[0]);
    smokeMesh.instanceColor.setUsage(T.DynamicDrawUsage);
    smokeMesh.count=0;smokeMesh.visible=false;scene.add(smokeMesh);
    var smokeDummy=new T.Object3D();
    var treeChunks=[],blobScenery=[];
    scene.traverse(function(o){
      if(!o.isMesh)return;
      if(o.name==='ground'){o.receiveShadow=true;}
      else if(o.name==='tree'||o.name==='broadleaf'||o.name==='scenery'||o.name==='rock'||o.name==='hay'||o.name==='tire'){
        o.castShadow=true;o.receiveShadow=(o.name!=='tree'&&o.name!=='broadleaf');
        if(o.name==='tree'||o.name==='broadleaf')treeChunks.push({mesh:o,matrices:null,colors:null,total:o.count,hidden:0});
      }else if(o.name==='blob')blobScenery.push(o);
    });
    if (bankMesh) bankMesh.receiveShadow=true;
    carRoot.traverse(function(o){if(o.isMesh&&o.material&&(o.material.isMeshLambertMaterial||o.name==='car-body')){o.castShadow=true;o.receiveShadow=false;}});

    R3={
      waterUniform:typeof waterUniform!=='undefined'?waterUniform:null,
      carPaintMesh:carPaintMesh,carMat:carMat,carFallbackMat:carFallbackMat,carEnvironments:carEnvironments,
      reflectionsEnabled:true,roadMat:roadMat,roadFallbackMat:doubleMat,gravelTexture:gravelTexture,
      smokeMesh:smokeMesh,smokeAlpha:smokeAlpha,smokeColors:smokeColors,smokeDummy:smokeDummy,
      skyDome:skyDome,skyMat:skyMat,treeChunks:treeChunks,blobScenery:blobScenery,
      quality:0,resSteps:0,shadowsEnabled:true,treesThinned:false,
      frameTimes:new Float32Array(40),frameIndex:0,frameSamples:0,avgFrameMs:0,qualityWait:2.0,
      thinX:0,thinY:0,thinTime:0,sunDir:new T.Vector3(-115,58,-72).normalize(),
      sunRight:new T.Vector3(),sunUp:new T.Vector3(),
      renderer:renderer,scene:scene,camera:camera,hemi:hemi,sun:sun,mat:mat,mountains:mountainMesh,mountainMat:mountainMat,
      carRoot:carRoot,carBody:carBody,wheels:wheels,shadowAttr:shadowAttr,shadowBase:shadowBase,dummy:dummy,carShadow:carShadow,carShadowMat:carShadowMat,
      spots:spots,headMat:headMat,redMat:redMat,shadowMat:shadowMat,
      skidGeo:skidGeo,skidPos:skidPos,skidAlpha:skidAlpha,skidPosAttr:skidPosAttr,skidAlphaAttr:skidAlphaAttr,
      pgeo:pgeo,pp:pp,pcol:pcol,psize:psize,palpha:palpha,attrs:attrs,pmat:pmat,weatherSeeds:weatherSeeds,
      w:window.innerWidth,h:window.innerHeight,dpr:Math.min(window.devicePixelRatio||1,2),
      night:null,weather:'',weatherRaw:undefined,weatherCheck:-100,wheelAngle:0,
      color:new T.Color(),target:new T.Vector3(),probe:new T.Vector3(),probe2:new T.Vector3(),
      frames:0,lastNow:0,time:0,terrainMeshHeight:terrainMeshHeight
    };
  }

  var PARTICLE_COLORS={
    dust:[.79,.68,.49],water:[.88,.97,1],mud:[.36,.25,.16],smoke:[.78,.77,.73]
  };

  function normalizeWeather(v) {
    if(v===null||v===undefined)return '';
    var k=String(v).toLowerCase();
    if(k==='thunder'||k==='thunderstorm')k='storm';
    if(k==='foggy'||k==='mist')k='fog';
    return (k==='clear'||k==='rain'||k==='snow'||k==='fog'||k==='storm')?k:'';
  }

  function readWeather3(now) {
    var r=R3;
    if(now-r.weatherCheck<500 && r.weather)return r.weather;
    r.weatherCheck=now;
    var raw=null,result='';
    try{raw=localStorage.getItem('castle_maps_game_weather_v1');}catch(e){}
    if(raw){
      if(raw.charAt(0)==='{'){
        try{
          var o=JSON.parse(raw);
          if(o){
            if(o.mode==='manual')result=normalizeWeather(o.kind||o.weather);
            else if(o.mode==='auto')result=normalizeWeather(host&&host.getWeather?host.getWeather():'clear')||'clear';
            else result=normalizeWeather(o.kind||o.weather||o.current);
          }
        }catch(e){}
      }else if(raw!=='auto')result=normalizeWeather(raw);
    }
    if(!result)result=normalizeWeather(host&&host.getWeather?host.getWeather():'clear')||'clear';
    return result;
  }

  function skyColor3(v,hex) { v.set(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255); }
  function applyEnvironment3(night,weather) {
    var r=R3;
    if(r.night===night&&r.weather===weather)return;
    r.night=night;r.weather=weather;
    if(r.reflectionsEnabled){
      r.carMat.envMap=r.carEnvironments[night?1:0].texture;
      r.carMat.envMapIntensity=night?.85:.9;
    }
    var foggy=weather==='fog',wet=weather==='rain'||weather==='storm';
    var overcast=foggy||wet||weather==='snow';
    var top,middle,horizon;
    if(night){
      top=foggy?0x202b3b:0x071632;
      middle=foggy?0x293849:0x112b55;
      horizon=foggy?0x394858:0x2b4770;
    }else if(overcast){
      top=foggy?0xaeb9bc:wet?0x899eaa:0xb8c6ce;
      middle=foggy?0xc2c8c4:0xb0bec0;
      horizon=weather==='snow'?0xdce0d8:wet?0xc7cbc1:0xc9ccc3;
    }else{
      top=0x4f94c8;middle=0xa9cedb;horizon=0xf4dcba;
    }
    var u=r.skyMat.uniforms;
    skyColor3(u.top.value,top);skyColor3(u.middle.value,middle);skyColor3(u.horizon.value,horizon);
    u.stars.value=night?(foggy?.08:wet?.15:weather==='snow'?.35:1):0;
    r.scene.background.setHex(horizon);r.scene.fog.color.setHex(horizon);
    r.scene.fog.near=foggy?18:wet?65:night?90:100;
    r.scene.fog.far=foggy?145:wet?430:night?560:650;
    r.hemi.color.set(night?'#829bbd':'#edf4ff');
    r.hemi.groundColor.set(night?'#252a32':'#82765d');
    r.hemi.intensity=night?.78:foggy?1.9:1.85;
    r.sun.color.set(night?'#8ca7d1':'#fff3d8');
    r.sun.intensity=night?.42:foggy?1.35:wet?1.6:2.55;
    r.sun.shadow.intensity=night?.35:foggy?.35:wet?.5:1;
    r.renderer.toneMappingExposure=night?1.25:1.15;
    r.mountains.visible=!foggy;
    r.mountainMat.color.set(night?'#8291b0':wet?'#c5cccc':'#e9e5d6');
    for(var i=0;i<r.spots.length;i++){
      r.spots[i].visible=night;
      r.spots[i].intensity=night?(i<2?150:95):0;
    }
    r.headMat.color.set(night?'#ffffff':'#c8c5b8');
    r.shadowMat.opacity=night?.10:.17;
    r.pmat.uniforms.brightness.value=night?.38:1;
    syncShadows3(r);
  }

  function syncShadows3(r) {
    var cast=r.shadowsEnabled;
    r.sun.castShadow=cast;
    for(var i=0;i<r.blobScenery.length;i++)r.blobScenery[i].visible=!cast;
  }

  function pixelRatio3(r) {
    var base=Math.min(window.devicePixelRatio||1,2);
    if(!r)return base;
    if(r.resSteps===1)return Math.max(Math.min(base,.75),base*.75);
    if(r.resSteps>=2)return Math.max(Math.min(base,.6),base*.5);
    return base;
  }

  // Hide only trees whose canopy or trunk surrounds the chase camera or blocks the car.
  // A spatial grid keeps the per-frame work local, and buffers change only when visibility changes.
  function restoreCameraTrees3(r) {
    var hidden=r.cameraHiddenTrees;
    if(!hidden||!hidden.length)return;
    for(var i=0;i<hidden.length;i++){
      var t=hidden[i],m=t.mesh.instanceMatrix,a=m.array,o=t.o;
      for(var k=0;k<12;k++)a[o+k]=t.saved[k];
      t.hidden=false;
      m.needsUpdate=true;
    }
    hidden.length=0;
  }

  function buildCameraTrees3(r) {
    var grid=new Map();
    for(var c=0;c<r.treeChunks.length;c++){
      var ch=r.treeChunks[c],m=ch.mesh,a=m.instanceMatrix.array;
      for(var i=0;i<m.count;i++){
        var o=i*16,x=a[o+12],z=a[o+14];
        var key=(Math.floor(x/16)+1000)*4000+Math.floor(z/16)+1000;
        var cell=grid.get(key);
        if(!cell){cell=[];grid.set(key,cell);}
        var sx=Math.sqrt(a[o]*a[o]+a[o+1]*a[o+1]+a[o+2]*a[o+2]);
        cell.push({mesh:m,o:o,x:x,y:a[o+13],z:z,s:sx,sy:a[o+5],
          broad:m.name==='broadleaf',hidden:false,seen:0,saved:new Float32Array(12)});
      }
    }
    r.cameraTreeGrid=grid;
    r.cameraHiddenTrees=[];
    r.cameraTreeStamp=0;
  }

  function updateCameraTrees3(r) {
    if(!r.cameraTreeGrid)buildCameraTrees3(r);
    var grid=r.cameraTreeGrid,hidden=r.cameraHiddenTrees,c=r.camera.position;
    var ax=c.x,az=c.z,bx=st.x-ax,bz=st.y-az,len2=bx*bx+bz*bz;
    var reach=10;
    var x0=Math.floor((Math.min(ax,st.x)-reach)/16),x1=Math.floor((Math.max(ax,st.x)+reach)/16);
    var z0=Math.floor((Math.min(az,st.y)-reach)/16),z1=Math.floor((Math.max(az,st.y)+reach)/16);
    // A reset can briefly leave the old camera far behind; keep the lookup bounded.
    if(x1-x0>4||z1-z0>4){
      x0=Math.floor((ax-reach)/16);x1=Math.floor((ax+reach)/16);
      z0=Math.floor((az-reach)/16);z1=Math.floor((az+reach)/16);
    }
    var stamp=++r.cameraTreeStamp;
    var n=0;
    for(var i=0;i<hidden.length;i++)hidden[i].seen=0;
    for(var gx=x0;gx<=x1;gx++){
      for(var gz=z0;gz<=z1;gz++){
        var cell=grid.get((gx+1000)*4000+gz+1000);
        if(!cell)continue;
        for(var j=0;j<cell.length;j++){
          var t=cell[j],dx=ax-t.x,dz=az-t.z;
          var extra=t.hidden?.6:0;
          var radius=(t.broad?2.85:2.6)*t.s;
          var bottom=t.y+(t.broad?3.3:1.7)*t.sy;
          var top=t.y+(t.broad?8.6:9.2)*t.sy;
          var near=radius+1.5+extra;
          var block=c.y>=bottom-1.0-extra&&c.y<=top+1.0+extra&&dx*dx+dz*dz<near*near;
          if(!block){
            var trunk=.4*t.s+1.1+extra;
            block=c.y>=t.y-1&&c.y<=top&&dx*dx+dz*dz<trunk*trunk;
          }
          if(!block&&len2>.01&&len2<900){
            // Keep the car itself visible when a tree stands between it and the camera.
            var u=((t.x-ax)*bx+(t.z-az)*bz)/len2;
            if(u>0&&u<1){
              var qx=ax+bx*u-t.x,qz=az+bz*u-t.z;
              var qy=c.y+(st.ground+1.0-c.y)*u;
              var rr=radius+.35+extra;
              block=qy>=bottom-.3&&qy<=top&&qx*qx+qz*qz<rr*rr;
              if(!block){
                var tr=.4*t.s+.5+extra;
                block=qy>=t.y&&qy<=top&&qx*qx+qz*qz<tr*tr;
              }
            }
          }
          if(block){
            t.seen=stamp;
            if(!t.hidden){
              var m=t.mesh.instanceMatrix,a=m.array,o=t.o;
              for(var k=0;k<12;k++){t.saved[k]=a[o+k];a[o+k]=0;}
              m.needsUpdate=true;
              t.hidden=true;
              hidden.push(t);
            }
          }
        }
      }
    }
    for(i=0;i<hidden.length;i++){
      var h=hidden[i];
      if(h.seen===stamp){hidden[n++]=h;continue;}
      var hm=h.mesh.instanceMatrix,ha=hm.array;
      for(var q=0;q<12;q++)ha[h.o+q]=h.saved[q];
      hm.needsUpdate=true;
      h.hidden=false;
    }
    hidden.length=n;
  }

  function updateTrees3(r,force) {
    if(!r.treesThinned)return;
    var dx=st.x-r.thinX,dy=st.y-r.thinY;
    if(!force&&dx*dx+dy*dy<144&&r.time-r.thinTime<2)return;
    if(!force&&r.time-r.thinTime<.35)return;
    r.thinX=st.x;r.thinY=st.y;r.thinTime=r.time;
    restoreCameraTrees3(r);
    r.cameraTreeGrid=null;
    for(var c=0;c<r.treeChunks.length;c++){
      var ch=r.treeChunks[c],m=ch.mesh;
      if(!ch.matrices){
        ch.matrices=new Float32Array(m.instanceMatrix.array);
        ch.colors=m.instanceColor?new Float32Array(m.instanceColor.array):null;
      }
      var dst=m.instanceMatrix.array,src=ch.matrices;
      var dc=m.instanceColor?m.instanceColor.array:null,sc=ch.colors;
      var n=0;
      for(var i=0;i<ch.total;i++){
        var o=i*16,x=src[o+12]-st.x,z=src[o+14]-st.y,d2=x*x+z*z;
        if(d2>9604){
          if(d2>78400){if(i%4!==0)continue;}
          else if(d2>28900){if(i%3!==0)continue;}
          else if(i%2!==0)continue;
        }
        for(var k=0;k<16;k++)dst[n*16+k]=src[o+k];
        if(dc&&sc){dc[n*3]=sc[i*3];dc[n*3+1]=sc[i*3+1];dc[n*3+2]=sc[i*3+2];}
        n++;
      }
      m.count=n;ch.hidden=ch.total-n;
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }

  function lowerQuality3(r) {
    if(r.resSteps<2){r.resSteps++;}
    else if(r.shadowsEnabled){
      r.shadowsEnabled=false;
      r.renderer.shadowMap.enabled=false;
      syncShadows3(r);
      r.sun.shadow.dispose();
      r.sun.shadow.map=null;
      r.scene.traverse(function(o){
        if(o.material){
          if(Array.isArray(o.material)){for(var i=0;i<o.material.length;i++)o.material[i].needsUpdate=true;}
          else o.material.needsUpdate=true;
        }
      });
    }
    else if(!r.treesThinned){r.treesThinned=true;updateTrees3(r,true);}
    else return;
    var nextQuality=r.quality+1;
    if(nextQuality===3){
      r.scene.traverse(function(o){if(o.name==='ground')o.material=r.roadFallbackMat;});
    }
    if(nextQuality===2&&r.reflectionsEnabled){
      r.reflectionsEnabled=false;
      r.carPaintMesh.material=r.carFallbackMat;
      r.carMat.envMap=null;
      for(var ei=0;ei<r.carEnvironments.length;ei++)r.carEnvironments[ei].dispose();
    }
    r.quality++;
    r.frameIndex=0;r.frameSamples=0;r.avgFrameMs=0;r.qualityWait=1.5;
    trimSmoke3();
  }

  function sampleQuality3(rawDt) {
    var r=R3;
    if(!r||!rawDt||rawDt<=0||rawDt>5||st.transMode!=='none')return;
    if(r.qualityWait>0){r.qualityWait-=rawDt;return;}
    r.frameTimes[r.frameIndex]=rawDt*1000;
    r.frameIndex=(r.frameIndex+1)%r.frameTimes.length;
    if(r.frameSamples<r.frameTimes.length)r.frameSamples++;
    var sum=0;
    for(var i=0;i<r.frameSamples;i++)sum+=r.frameTimes[i];
    r.avgFrameMs=sum/r.frameSamples;
    if(r.frameSamples>=20&&r.avgFrameMs>20)lowerQuality3(r);
  }

  var skidCorners=[0,1,2,0,2,3];
  function render3D(ctx,w,h,now) {
    var r=R3,T=THREE;
    if(!r)return;
    var dpr=pixelRatio3(r);
    if(r.w!==w||r.h!==h||r.dpr!==dpr){
      r.w=w;r.h=h;r.dpr=dpr;
      r.renderer.setPixelRatio(dpr);r.renderer.setSize(w,h,false);
      checkMiniMap3();
    }
    var dt=r.lastNow?clamp((now-r.lastNow)/1000,0,.1):0;
    r.lastNow=now;r.time+=dt;
    if(r.waterUniform)r.waterUniform.value=r.time;
    var night=!!(host&&host.isNightMode&&host.isNightMode());
    var weather=readWeather3(now);
    applyEnvironment3(night,weather);

    r.carRoot.position.set(st.x,st.worldY+.10,st.y);
    r.carRoot.rotation.set(st.bodyPitch,-st.heading,st.bodyRoll,'YXZ');
    r.carBody.position.y=st.squash*.42;
    r.carBody.rotation.set(st.suspPitch||0,0,st.suspRoll||0,'YXZ');
    r.carBody.scale.set(1-st.squash*.06,1+st.squash*.22,1);
    var tailColor=st.braking?0xff4030:night?0xe7352b:0xa92e27;
    if(r.tailColor!==tailColor){r.tailColor=tailColor;r.redMat.color.setHex(tailColor);}

    r.wheelAngle-=st.speed*dt/.37;
    var gripWheelYaw = -st.steer * 0.40;
    var driftWheelYaw = clamp((st.slipAngle || 0) * 0.85 - st.steer * 0.22, -0.58, 0.58);
    var frontWheelYaw = lerp(gripWheelYaw, driftWheelYaw, clamp((st.driftBlend || 0) * 1.1, 0, 1));
    for(var wi=0;wi<4;wi++){
      var front=wi<2;
      r.dummy.position.set(wi%2?.91:-.91,.37,front?-1.34:1.34);
      r.dummy.rotation.set(r.wheelAngle,front?frontWheelYaw:0,0,'YXZ');
      r.dummy.scale.set(1,1,1);r.dummy.updateMatrix();
      r.wheels.setMatrixAt(wi,r.dummy.matrix);
    }
    r.wheels.instanceMatrix.needsUpdate=true;

    var spread=1+st.z*.14;
    var sh=r.shadowAttr.array,sb=r.shadowBase;
    var shx=Math.sin(st.heading),shy=-Math.cos(st.heading);
    var srx=Math.cos(st.heading),sry=Math.sin(st.heading);
    var sunShiftX=-r.sunDir.x*st.z*.42,sunShiftZ=-r.sunDir.z*st.z*.42;
    for(var shi=0;shi<sh.length;shi+=3){
      var slx=sb[shi]*spread,sly=sb[shi+1]*spread;
      var swx=st.x+.10+sunShiftX+srx*slx+shx*sly,swy=st.y+.08+sunShiftZ+sry*slx+shy*sly;
      sh[shi]=swx;sh[shi+1]=elevation(swx,swy,st.trackIdx,true)+.13;sh[shi+2]=swy;
    }
    r.shadowAttr.needsUpdate=true;
    r.carShadowMat.opacity=clamp((r.shadowsEnabled?.58:.82)*Math.exp(-st.z*.28),.08,.85);

    // Low, close Hardpack-style chase camera with soft yaw lag, corner look-ahead & subtle speed FOV
    var portrait=h>=w;
    var baseVfov=portrait?RALLY_HANDLING.cameraBaseFovPortrait:RALLY_HANDLING.cameraBaseFovLandscape;
    var speedFovT=Math.pow(clamp((st.camSpeed||0),0,1),1.28);
    var vfov=baseVfov+speedFovT*(portrait?RALLY_HANDLING.cameraSpeedFovPortrait:RALLY_HANDLING.cameraSpeedFovLandscape);
    var aspect=w/h;
    var baseFocal=(h*.5)/Math.tan(baseVfov*Math.PI/360);
    var focal=(h*.5)/Math.tan(vfov*Math.PI/360);
    var desiredWidth=portrait?w*RALLY_HANDLING.cameraClosePortrait:Math.min(w*RALLY_HANDLING.cameraCloseLandscape,h*.80);
    var horizontal=baseFocal*2.12/desiredWidth+1.30;
    horizontal*=1+(st.camSpeed||0)*.05;
    horizontal+=(st.camAccelLag||0);
    var fx=Math.sin(st.camAngle),fy=-Math.cos(st.camAngle);
    var crx=Math.cos(st.camAngle),cry=Math.sin(st.camAngle);
    var sideSwing=st.camSideSwing||0;
    var cam=r.camera;
    var tilt=RALLY_HANDLING.cameraTiltDeg*Math.PI/180;
    cam.position.set(
      st.camX-fx*horizontal+crx*sideSwing,
      st.camHeight+RALLY_HANDLING.cameraHeight+(st.camLift||0),
      st.camY-fy*horizontal+cry*sideSwing
    );
    var shakeX=0,shakeY=0;
    var hiSpdT = clamp((st.speed - 24) / 34, 0, 1);
    var roadVib = (!st.airborne && st.speed > 10) ? (clamp((st.speed - 10) / 46, 0, 1) * (st.surface === 'tarmac' ? 0.16 : st.surface === 'water' ? 0.42 : st.surface === 'offtrack' ? 0.58 : 0.30) + hiSpdT * hiSpdT * 0.34) : 0;
    var totalShake = Math.min(3.5, Math.max(st.shake || 0, roadVib));
    if(totalShake>.03){
      shakeY=(Math.sin(now*.095)+Math.sin(now*.187)*.55)*totalShake*.016;
      shakeX=(Math.sin(now*.067+1.2)+Math.cos(now*.163)*.48)*totalShake*.011;
      cam.position.y+=shakeY;
      cam.position.x+=crx*shakeX;
      cam.position.z+=cry*shakeX;
    }
    // Cover the camera's near plane as well as its centre, including ramps.
    var floorC=Math.max(r.terrainMeshHeight(cam.position.x,cam.position.z),elevation(cam.position.x,cam.position.z,st.trackIdx,true)+.10);
    var aheadX=cam.position.x+fx*.65,aheadY=cam.position.z+fy*.65;
    var floorA=Math.max(r.terrainMeshHeight(aheadX,aheadY),elevation(aheadX,aheadY,st.trackIdx,true)+.10);
    var minCamY=Math.max(floorC,floorA)+.7;
    if(cam.position.y<minCamY)cam.position.y=minCamY;
    var lookAngle=st.camAngle+(st.camCornerLook||0);
    var lfx=Math.sin(lookAngle),lfy=-Math.cos(lookAngle);
    var viewTilt=tilt-shakeY*.12;
    r.target.set(cam.position.x+lfx*Math.cos(viewTilt),cam.position.y-Math.sin(viewTilt),cam.position.z+lfy*Math.cos(viewTilt));
    cam.lookAt(r.target);
    cam.fov=vfov;cam.aspect=aspect;
    cam.updateProjectionMatrix();
    // Place the horizon near the bottom of the upper portion of the screen.
    var naturalHorizon=.5-focal*Math.tan(tilt)/h;
    var horizonTarget=portrait?.47:.43;
    cam.projectionMatrix.elements[9]+=(horizonTarget-naturalHorizon)*2;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();

    // Tire marks    // Tire marks
    var sp=r.skidPos,sa=r.skidAlpha;
    for(var si=0;si<MAX_SKIDS;si++){
      var sk=skids[si],base=si*6;
      if(!sk.active){
        for(var z=0;z<6;z++)sa[base+z]=0;
        continue;
      }
      var sf=Math.sin(sk.angle),sc=-Math.cos(sk.angle),sr=Math.cos(sk.angle),ss=Math.sin(sk.angle);
      for(var c=0;c<6;c++){
        var corner=skidCorners[c];
        var across=(corner===0||corner===3)?-.17:.17;
        var along=corner<2?-.8:.8;
        var vi=(base+c)*3;
        sp[vi]=sk.x+sr*across+sf*along;
        sp[vi+1]=(sk.height===undefined?st.ground:sk.height)+(corner<2?-1:1)*(sk.slope||0)*.8+.19;
        sp[vi+2]=sk.y+ss*across+sc*along;
        sa[base+c]=sk.alpha;
      }
    }
    r.skidPosAttr.needsUpdate=true;r.skidAlphaAttr.needsUpdate=true;

    // Pooled particles
    for(var pi=0;pi<MAX_PARTICLES;pi++){
      var p=particles[pi],p3=pi*3;
      if(!p.active){r.psize[pi]=0;r.palpha[pi]=0;continue;}
      var life=p.life,t=life/p.maxLife;
      var water=p.kind==='water';
      var rise=water?((4.5+(pi%5)*.65)*life-7.5*life*life):(p.kind==='mud'?2.2*life-3.5*life*life:.22+1.25*life);
      r.pp[p3]=p.x;r.pp[p3+1]=(p.height===undefined?st.ground:p.height)+.22+Math.max(0,rise);r.pp[p3+2]=p.y;
      var pc=PARTICLE_COLORS[p.kind]||PARTICLE_COLORS.dust;
      r.pcol[p3]=pc[0];r.pcol[p3+1]=pc[1];r.pcol[p3+2]=pc[2];
      r.psize[pi]=p.size*(water?(pi%3===0?.30:.19):.82);
      var pdx=r.pp[p3]-r.camera.position.x,pdz=r.pp[p3+2]-r.camera.position.z;
      var pcam=Math.sqrt(pdx*pdx+pdz*pdz);
      var fadeOut=(1-t)*(1-t*.45);
      r.palpha[pi]=fadeOut*(water?.98:(st.airborne?.24:.44))*Math.min(1,life*10+.20)*clamp((pcam-1.2)/2.5,0,1);
    }
    for(var q=0;q<140;q++){
      var id=MAX_PARTICLES+q,j3=id*3;
      if(weather!=='rain'&&weather!=='storm'&&weather!=='snow'){
        r.psize[id]=0;r.palpha[id]=0;continue;
      }
      var a=r.weatherSeeds[q*3],b=r.weatherSeeds[q*3+1],cc=r.weatherSeeds[q*3+2];
      var snow=weather==='snow';
      var forward=a*65-8,lateral=(b-.5)*48;
      var fall=(cc*18-r.time*(snow?1.5:13+a*5));
      fall=((fall%18)+18)%18;
      r.pp[j3]=st.x+fx*forward+Math.cos(st.camAngle)*lateral+(snow?Math.sin(r.time+a*9)*.8:0);
      r.pp[j3+1]=st.camHeight+fall;
      r.pp[j3+2]=st.y+fy*forward+Math.sin(st.camAngle)*lateral;
      r.pcol[j3]=.82;r.pcol[j3+1]=.88;r.pcol[j3+2]=.91;
      r.psize[id]=snow?.16:.09;
      r.palpha[id]=snow?.85:.65;
    }
    r.attrs.position.needsUpdate=true;r.attrs.color.needsUpdate=true;
    r.attrs.size.needsUpdate=true;r.attrs.alpha.needsUpdate=true;
    r.pmat.uniforms.scale.value=focal*dpr;r.pmat.uniforms.pr.value=dpr;

    r.mountains.position.set(cam.position.x,0,cam.position.z);
    r.skyDome.position.copy(cam.position);
    if(r.shadowsEnabled){
      // Centre the tight shadow frustum slightly ahead of the car; snap to texels.
      var sd=r.sunDir;
      r.sunRight.set(sd.z,0,-sd.x).normalize();
      r.sunUp.crossVectors(sd,r.sunRight).normalize();
      r.probe.set(st.x+fx*20,st.ground,st.y+fy*20);
      var texel=88/1024;
      var aR=r.probe.dot(r.sunRight),aU=r.probe.dot(r.sunUp);
      r.probe.addScaledVector(r.sunRight,Math.round(aR/texel)*texel-aR);
      r.probe.addScaledVector(r.sunUp,Math.round(aU/texel)*texel-aU);
      r.sun.target.position.copy(r.probe);
      r.sun.position.copy(r.probe).addScaledVector(sd,120);
      r.sun.target.updateMatrixWorld();
    }
    var smokeCount=0,sdummy=r.smokeDummy;
    for(var ski=0;ski<MAX_SMOKE&&smokeCount<smokeLimit();ski++){
      var puff=smoke[ski];if(!puff.active)continue;
      var ptLife=puff.life/puff.maxLife;
      var puffSize=puff.size*(1+1.8*(1-(1-ptLife)*(1-ptLife)));
      sdummy.position.set(puff.x,puff.y,puff.z);
      sdummy.rotation.set(puff.rot*.7,puff.rot,puff.rot*.4);
      sdummy.scale.set(puffSize*1.15,puffSize*.85,puffSize);
      sdummy.updateMatrix();
      r.smokeMesh.setMatrixAt(smokeCount,sdummy.matrix);
      r.smokeMesh.setColorAt(smokeCount,r.smokeColors[puff.kind]);
      var cdx=puff.x-cam.position.x,cdy=puff.y-cam.position.y,cdz=puff.z-cam.position.z;
      var cameraDist=Math.sqrt(cdx*cdx+cdy*cdy+cdz*cdz);
      r.smokeAlpha.array[smokeCount]=.74*Math.min(1,puff.life*12+.20)*(1-ptLife)*(1-ptLife*.30)*clamp((cameraDist-1.0)/1.8,0,1)*clamp(((puff.x-st.x)*fx+(puff.z-st.y)*fy+4.5)/2.2,0,1);
      smokeCount++;
    }
    r.smokeMesh.count=smokeCount;r.smokeMesh.visible=smokeCount>0;
    if(smokeCount>0){
      r.smokeMesh.instanceMatrix.needsUpdate=true;
      r.smokeMesh.instanceColor.needsUpdate=true;
      r.smokeAlpha.needsUpdate=true;
    }
    updateTrees3(r,false);
    updateCameraTrees3(r);
    r.renderer.render(r.scene,cam);
    r.frames++;
    ctx.clearRect(0,0,w,h);
    // High-speed peripheral radial motion streaks at outer edges only at very high speed (zero per-frame allocations)
    var streakT = clamp((st.speed - 33) / 25, 0, 1);
    if (streakT > 0.02) {
      var cx = w * 0.5, cy = h * 0.46;
      var maxR = Math.hypot(cx, cy);
      var phase = (r.time || 0) * (3.2 + streakT * 2.8);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = night ? 'rgba(230,236,248,' + (streakT * 0.20).toFixed(3) + ')' : 'rgba(255,250,238,' + (streakT * 0.24).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var sl = 0; sl < 16; sl++) {
        var ang = (sl / 16) * Math.PI * 2 + (sl % 2) * 0.09;
        var prog = (phase + sl * 0.37) % 1;
        var r0 = maxR * (0.70 + prog * 0.20);
        var r1 = r0 + maxR * (0.07 + streakT * 0.13);
        var ca = Math.cos(ang), sa = Math.sin(ang);
        ctx.moveTo(cx + ca * r0, cy + sa * r0);
        ctx.lineTo(cx + ca * r1, cy + sa * r1);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function dispose3D() {
    if(!R3)return;
    var r=R3;R3=null;
    var geometries=new Set(),materials=new Set(),textures=new Set();
    r.scene.traverse(function(obj){
      if(obj.geometry)geometries.add(obj.geometry);
      if(obj.isInstancedMesh)obj.dispose();
      if(obj.material){
        if(Array.isArray(obj.material)){for(var i=0;i<obj.material.length;i++)materials.add(obj.material[i]);}
        else materials.add(obj.material);
      }
      if(obj.isLight&&obj.shadow)obj.shadow.dispose();
    });
    materials.add(r.carMat);materials.add(r.carFallbackMat);
    materials.add(r.roadMat);materials.add(r.roadFallbackMat);
    textures.add(r.gravelTexture);
    for(var ei=0;ei<r.carEnvironments.length;ei++)r.carEnvironments[ei].dispose();
    materials.forEach(function(m){
      if(m.map)textures.add(m.map);
      m.dispose();
    });
    textures.forEach(function(t){t.dispose();});
    geometries.forEach(function(g){g.dispose();});
    r.scene.clear();
    r.renderer.renderLists.dispose();
    r.renderer.dispose();
    r.renderer.forceContextLoss();
    if(r.renderer.domElement.parentNode)r.renderer.domElement.parentNode.removeChild(r.renderer.domElement);
    if(offDay){offDay.width=0;offDay.height=0;offDay=null;}
    if(offNight){offNight.width=0;offNight.height=0;offNight=null;}
  }

  // ---- Lightweight Wind & Road-Noise Audio (rises with speed & surface) ----
  var windAudio = null;
  function ensureWindAudio() {
    if (windAudio) return windAudio;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      var ctx = new AC();
      var len = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        last = (last + 0.06 * white) / 1.06;
        data[i] = last * 3.0;
      }
      var src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 320; bp.Q.value = 0.9;
      var gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(bp); bp.connect(gain); gain.connect(ctx.destination);
      src.start();
      // Lightweight 5-gear rally engine synth (sawtooth -> lowpass)
      var engOsc = ctx.createOscillator();
      engOsc.type = 'sawtooth';
      engOsc.frequency.value = 62;
      var engLp = ctx.createBiquadFilter();
      engLp.type = 'lowpass';
      engLp.frequency.value = 260;
      engLp.Q.value = 1.6;
      var engGain = ctx.createGain();
      engGain.gain.value = 0;
      engOsc.connect(engLp); engLp.connect(engGain); engGain.connect(ctx.destination);
      engOsc.start();
      windAudio = { ctx: ctx, bp: bp, gain: gain, engOsc: engOsc, engLp: engLp, engGain: engGain };
    } catch (e) { windAudio = null; }
    return windAudio;
  }
  function updateWindAudio() {
    var on = active && host && host.isSoundOn && host.isSoundOn();
    if (!on) {
      if (windAudio && windAudio.gain) {
        try {
          windAudio.gain.gain.setTargetAtTime(0, windAudio.ctx.currentTime, 0.08);
          if (windAudio.engGain) windAudio.engGain.gain.setTargetAtTime(0, windAudio.ctx.currentTime, 0.08);
        } catch (e) {}
      }
      return;
    }
    var wa = ensureWindAudio();
    if (!wa) return;
    if (wa.ctx.state === 'suspended') { try { wa.ctx.resume(); } catch (e) {} }
    var spT = clamp((st.speed - 6) / 50, 0, 1);
    var isWater = !st.airborne && st.surface === 'water';
    var isGravel = !st.airborne && st.surface === 'gravel';
    var freq = isWater ? (780 + spT * 900) : isGravel ? (260 + spT * 780) : (220 + spT * 920);
    var lvl = spT * spT * (isWater ? 0.11 : isGravel ? 0.075 : 0.055) + (st.drifting ? 0.022 : 0);
    var rpm = clamp((st.rpmNorm || 0), 0.12, 1.0);
    var gearPitch = 56 + (st.gear || 1) * 14 + rpm * 135 + spT * 38;
    var engLvl = 0.022 + (st.gasInput || 0) * 0.036 + spT * 0.018;
    try {
      wa.bp.frequency.setTargetAtTime(freq, wa.ctx.currentTime, 0.06);
      wa.gain.gain.setTargetAtTime(clamp(lvl, 0, 0.13), wa.ctx.currentTime, 0.06);
      if (wa.engOsc && wa.engLp && wa.engGain) {
        wa.engOsc.frequency.setTargetAtTime(gearPitch, wa.ctx.currentTime, 0.05);
        wa.engLp.frequency.setTargetAtTime(220 + rpm * 620 + (st.gasInput || 0) * 240, wa.ctx.currentTime, 0.06);
        wa.engGain.gain.setTargetAtTime(clamp(engLvl, 0, 0.08), wa.ctx.currentTime, 0.06);
      }
    } catch (e) {}
  }
  function stopWindAudio() {
    if (!windAudio) return;
    try {
      windAudio.gain.gain.setTargetAtTime(0, windAudio.ctx.currentTime, 0.05);
      if (windAudio.engGain) windAudio.engGain.gain.setTargetAtTime(0, windAudio.ctx.currentTime, 0.05);
    } catch (e) {}
  }

  // ---- Fixed-Timestep Rally Physics ----
  function stepPhysics(dt, inp) {
    var tr = buildTrack();
    var q = nearestTrackSample(st.x, st.y, st.trackIdx, queryBefore);
    st.trackIdx = q.idx;
    st.prevSNorm = st.sNorm;
    st.sNorm = q.sNorm;
    st.surface = q.surface;

    var surf = SURFACES[st.surface] || SURFACES.gravel;
    if (!carPhys && window.CastleCarPhysics) {
      carPhys = window.CastleCarPhysics.create();
      carPhys.reset({ x: st.x, y: st.y, vx: st.vx, vy: st.vy, heading: st.heading, surface: st.surface, airborne: st.airborne });
    }
    var ps;
    if (carPhys) {
      ps = carPhys.state;
      ps.x = st.x; ps.y = st.y; ps.vx = st.vx; ps.vy = st.vy;
      ps.heading = st.heading; ps.yawRate = st.yawRate; ps.airborne = st.airborne;
      carPhys.step(dt, inp, st.surface);
      st.x = ps.x; st.y = ps.y; st.vx = ps.vx; st.vy = ps.vy;
      st.heading = ps.heading; st.yawRate = ps.yawRate; st.speed = ps.speed;
      st.steer = ps.steer; st.braking = ps.braking; st.handbrake = ps.handbrake;
      st.accelLong = ps.accelLong; st.accelLat = ps.accelLat;
      st.drifting = ps.drifting; st.driftDir = ps.driftDir;
      st.driftBlend = ps.driftBlend; st.slipAngle = ps.slipAngle;
      st.counterSteer = ps.counterSteer; st.driftAngleDeg = ps.driftAngleDeg;
      st.gear = ps.gear || 1; st.rpmNorm = ps.rpmNorm || 0;
    } else {
      st.x += st.vx * dt; st.y += st.vy * dt; st.speed = Math.hypot(st.vx, st.vy);
    }

    var fx = Math.sin(st.heading);
    var fy = -Math.cos(st.heading);
    var rx = Math.cos(st.heading);
    var ry = Math.sin(st.heading);
    var vLat = st.vx * rx + st.vy * ry;

    st.gasInput = inp && inp.gas ? Number(inp.gas) : 0;
    if (!st.airborne) {
      var absLat = Math.abs(vLat);
      var speedNow = st.speed;
      if ((absLat > 1.8 || st.drifting || st.handbrake) && speedNow > 4) {
        st.skidAccum += dt;
        if (st.skidAccum >= 0.025) {
          st.skidAccum = 0;
          var rearX = st.x - fx * 1.45;
          var rearY = st.y - fy * 1.45;
          var travelAngle = speedNow > 2 ? Math.atan2(st.vx, -st.vy) : st.heading;
          spawnSkid(rearX - rx * 0.72, rearY - ry * 0.72, travelAngle, st.surface, absLat / 10 + 0.25);
          spawnSkid(rearX + rx * 0.72, rearY + ry * 0.72, travelAngle, st.surface, absLat / 10 + 0.25);
        }
      }
      if (speedNow > 4) {
        st.dustAccum += dt * (1 + absLat * 0.25 + clamp(speedNow / 24, 0, 1.2) * 0.5 + (st.surface === 'water' ? 2.2 : 0));
        var interval = st.surface === 'water' ? 0.015 : (st.surface === 'tarmac' ? 0.045 : 0.018);
        if (st.dustAccum >= interval) {
          st.dustAccum = 0;
          var pKind = st.surface === 'water' ? 'water' : (st.surface === 'tarmac' ? (absLat > 2.8 ? 'smoke' : null) : 'dust');
          if (pKind) {
            var rwx = st.x - fx * 1.95;
            var rwy = st.y - fy * 1.95;
            for (var side = -1; side <= 1; side += 2) {
              var spread = st.surface === 'water' ? 8.0 : 2.6;
              var isDust = pKind === 'dust' || pKind === 'smoke';
              spawnParticle(
                rwx + rx * side * (0.72 + (fastRand() - 0.5) * 0.35),
                rwy + ry * side * (0.72 + (fastRand() - 0.5) * 0.35),
                (pKind === 'water' ? fx * speedNow * 0.78 : fx * speedNow * 0.16) + rx * side * (0.8 + fastRand() * spread) + (fastRand() - 0.5) * 1.8,
                (pKind === 'water' ? fy * speedNow * 0.78 : fy * speedNow * 0.16) + ry * side * (0.8 + fastRand() * spread) + (fastRand() - 0.5) * 1.8,
                pKind === 'water' ? (1.1 + fastRand() * 1.0) : (2.3 + fastRand() * 1.5),
                pKind === 'water' ? 1.2 : 5.2,
                pKind === 'water' ? 0.55 : (1.05 + fastRand() * 0.42),
                pKind
              );
            }
          }
        }
      }
    }

    // Roadside tree/rock collisions: glancing deflection or firm head-on bounce-back, zero clipping
    var carColR = 1.12;
    st.penetratingCollider = false;
    for (var ci = 0; ci < stageColliders.length; ci++) {
      var col = stageColliders[ci];
      var cdx = st.x - col.x, cdy = st.y - col.y;
      var minR = carColR + col.r;
      var cd2 = cdx * cdx + cdy * cdy;
      if (cd2 < minR * minR) {
        st.penetratingCollider = true;
        var cd = Math.sqrt(cd2);
        var cnx = cd > 1e-4 ? cdx / cd : -fx;
        var cny = cd > 1e-4 ? cdy / cd : -fy;
        // Push car cleanly outside obstacle (no penetration/clipping)
        st.x = col.x + cnx * (minR + 0.03);
        st.y = col.y + cny * (minR + 0.03);
        var cvn = st.vx * cnx + st.vy * cny;
        if (cvn < 0) {
          var cSpd = Math.hypot(st.vx, st.vy);
          var headOn = (-cvn) / Math.max(cSpd, 0.1);
          // Tangential component along obstacle surface
          var ctx2 = -cny, cty2 = cnx;
          var cvt = st.vx * ctx2 + st.vy * cty2;
          if (headOn >= 0.65) {
            // Head-on impact: firm stop with crisp bounce-back
            var bounce = clamp(-cvn * 0.28, 1.8, 5.2);
            st.vx = cnx * bounce + ctx2 * cvt * 0.22;
            st.vy = cny * bounce + cty2 * cvt * 0.22;
            st.shake = Math.max(st.shake || 0, clamp(-cvn * 0.15, 1.3, 3.2));
            st.suspPitchVel = (st.suspPitchVel || 0) - clamp(-cvn * 0.07, 0.4, 1.1);
            st.squashVel = (st.squashVel || 0) - clamp(-cvn * 0.035, 0.18, 0.55);
          } else {
            // Glancing hit: deflect off obstacle with realistic scrape speed loss & small shake
            var keepT = lerp(0.84, 0.62, headOn / 0.65);
            var deflN = clamp(-cvn * 0.42, 0.9, 4.5);
            st.vx = cnx * deflN + ctx2 * cvt * keepT;
            st.vy = cny * deflN + cty2 * cvt * keepT;
            st.shake = Math.max(st.shake || 0, clamp(-cvn * 0.12, 0.55, 2.0));
            st.suspRollVel = (st.suspRollVel || 0) + (cvt >= 0 ? 0.55 : -0.55);
          }
          st.speed = Math.hypot(st.vx, st.vy);
          for (var dp = 0; dp < 6; dp++) {
            spawnParticle(
              col.x + cnx * col.r, col.y + cny * col.r,
              cnx * (2 + fastRand() * 5) + (fastRand() - 0.5) * 4,
              cny * (2 + fastRand() * 5) + (fastRand() - 0.5) * 4,
              1.6 + fastRand() * 1.2, 3.5, 0.55 + fastRand() * 0.3, 'dust'
            );
          }
        }
        if (carPhys) {
          carPhys.state.x = st.x; carPhys.state.y = st.y;
          carPhys.state.vx = st.vx; carPhys.state.vy = st.vy;
          carPhys.state.speed = st.speed;
        }
      }
    }

    // Outer barrier containment (smooth wall slide along outer verge)
    var qAfter = nearestTrackSample(st.x, st.y, st.trackIdx, queryAfter);
    var maxLat = VERGE_W;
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
        if (vn > 7) st.shake = Math.max(st.shake, clamp((vn - 5) * 0.22, .7, 3.5));
      }
      if (carPhys) {
        carPhys.state.x = st.x; carPhys.state.y = st.y;
        carPhys.state.vx = st.vx; carPhys.state.vy = st.vy;
      }
    }

    stepVertical3(dt);
    if (carPhys) carPhys.state.airborne = st.airborne;

    // Stuck & far-off-track detection -> Reset pill (>2s) and auto-reset (>4s far off track)
    var absLatTrack = Math.abs(qAfter.signedLat);
    var upsideDown = Math.abs(st.bodyRoll) > 1.2 || Math.abs(st.bodyPitch) > 1.2;
    var isStuckCond = (st.gasInput > 0.2 && st.speed < 2.24) ||
                      st.penetratingCollider ||
                      upsideDown ||
                      (absLatTrack > TRACK_HALF_W + SHOULDER_W - 0.3 && st.speed < 3.5);
    if (isStuckCond) {
      st.stuckTimer += dt;
    } else if (st.speed > 3.5 && !st.penetratingCollider && absLatTrack <= TRACK_HALF_W + 1.5) {
      st.stuckTimer = 0;
    }
    st.resetVisible = st.stuckTimer >= 2.0;

    if (absLatTrack > TRACK_HALF_W + 2.2) {
      st.offTrackTimer += dt;
      if (st.offTrackTimer >= 4.0) {
        resetToTrack();
      }
    } else {
      st.offTrackTimer = 0;
    }
    if (st.resetFade > 0) {
      st.resetFade = Math.max(0, st.resetFade - dt * 2.8);
      if (resetVeilEl) resetVeilEl.style.opacity = (st.resetFade * 0.55).toFixed(3);
    }

    // Suspension squash spring & camera shake decay (underdamped for visible landing bounce)
    var springK = 105, dampC = 9.5;
    var accSq = -springK * st.squash - dampC * st.squashVel;
    st.squashVel += accSq * dt;
    st.squash = clamp(st.squash + st.squashVel * dt, -0.26, 0.16);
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

    stepDrift3(dt);
    updateCamera3(dt);
  }

  // ---- Legacy car drawing for the optional overview ----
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
    ctx.save();
    render3D(ctx, w, h, now);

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
    if (!paused) sampleQuality3(rawDt);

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
      var inp = host.readInput ? host.readInput() : idleInput;
      st.accum = Math.min(st.accum + dt, 0.1);
      while (st.accum >= FIXED_DT) {
        stepPhysics(FIXED_DT, inp);
        st.accum -= FIXED_DT;
      }
    }

    syncHudDom();

    // Resize & render onto the shared drive canvas
    var dpr = pixelRatio3(R3);
    var w = window.innerWidth, h = window.innerHeight;
    if (host.canvas.width !== Math.round(w * dpr) || host.canvas.height !== Math.round(h * dpr)) {
      host.canvas.width = Math.round(w * dpr);
      host.canvas.height = Math.round(h * dpr);
    }
    host.ctx.save();
    host.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderTo(host.ctx, w, h, now || performance.now());
    updateWindAudio();
    host.ctx.restore();
  }

  // ---- Lifecycle ----
  function enter(hostApi, opts) {
    opts = opts || {};
    host = hostApi;
    active = true;
    buildTrack();
    initElevation();
    resetCarAtStart();
    try { init3D(); }
    catch (err) {
      dispose3D();
      var partial = host.overlay && host.overlay.querySelector('#cr3dCanvas');
      if (partial && partial.parentNode) partial.parentNode.removeChild(partial);
      active = false; host = null;
      throw err;
    }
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
    stopWindAudio();
    var cb = host && host.onExit;
    active = false;
    st.transMode = 'none';
    st.transT = 0;
    unmountHud();
    dispose3D();
    if (host && host.ctx && host.canvas) host.ctx.clearRect(0, 0, host.canvas.width, host.canvas.height);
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

  function setStage(stageId) {
    var next = null;
    for (var i = 0; i < STAGES.length; i++) {
      if (STAGES[i].id === stageId) { next = STAGES[i]; break; }
    }
    if (!next) return false;
    var changed = next.id !== activeStage.id;
    activeStage = next;
    CTRL_PTS = activeStage.ctrlPts;
    ZONES = activeStage.zones;
    JUMPS = activeStage.jumps;
    if (window.CastleRally) {
      window.CastleRally.JUMPS = JUMPS;
      window.CastleRally.ZONES = ZONES;
    }
    if (changed) {
      track = null;
      offDay = null;
      offNight = null;
      roadProfile = null;
      buildTrack();
      initElevation();
      if (active) {
        dispose3D();
        unmountDriftHud3();
        init3D();
        mountDriftHud3();
      }
    }
    resetCarAtStart();
    if (stageBtnEl) stageBtnEl.textContent = activeStage.shortName + ' ▾';
    if (stageMenuEl) renderStageMenu();
    syncHudDom();
    return true;
  }

  function teleportTo(sNorm, speedMps) {
    var tr = buildTrack();
    var targetS = clamp(sNorm, 0, 0.999) * tr.totalLen;
    var idx = 0;
    while (idx + 1 < tr.n && tr.samples[idx + 1].s <= targetS) idx++;
    var s = tr.samples[idx];
    var p = pointOnTrack(clamp(sNorm, 0, 0.999), { x:0, y:0, nx:0, ny:0, tx:0, ty:0 });
    st.x = p.x; st.y = p.y;
    st.heading = Math.atan2(p.tx, -p.ty);
    var sp = typeof speedMps === 'number' ? speedMps : 0;
    st.vx = Math.sin(s.heading) * sp;
    st.vy = -Math.cos(s.heading) * sp;
    st.speed = sp;
    st.trackIdx = idx;
    st.sNorm = clamp(sNorm, 0, 0.999);
    st.prevSNorm = st.sNorm;
    st.z = 0; st.vz = 0; st.airborne = false;
    st.camX = s.x; st.camY = s.y; st.camAngle = s.heading;
    st.surface = s.surface;
    if (carPhys) {
      carPhys.reset({ x: st.x, y: st.y, vx: st.vx, vy: st.vy, heading: st.heading, surface: st.surface, airborne: false });
    }
    resetVertical();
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
    prepare: prepare,
    CAR_DEF: CAR_DEF,
    JUMPS: JUMPS,
    ZONES: ZONES,
    stages: function() { return STAGES.map(function(s) { return { id: s.id, name: s.name, shortName: s.shortName, subtitle: s.subtitle, defaultSurface: s.defaultSurface, jumps: s.jumps.length }; }); },
    getStage: function() { return activeStage.id; },
    setStage: setStage,
    enter: enter,
    exit: exit,
    forceExit: forceExit,
    isActive: function() { return active; },
    frame: frame,
    stepDeterministic: stepDeterministic,
    teleportTo: teleportTo,
    resetToTrack: resetToTrack,
    resetLap: resetCarAtStart,
    renderOverview: renderOverview,
    colliders: function() { return stageColliders.slice(); },
    trackInfo: function() {
      var tr = buildTrack();
      return { totalLen: Math.round(tr.totalLen), samples: tr.n, jumps: JUMPS.length, zones: ZONES.length };
    },
    trackPoint: function(sn) {
      buildTrack(); initElevation();
      var p = pointOnTrack(sn, { x:0, y:0, nx:0, ny:0, tx:0, ty:0 });
      p.height = baseRoad(sn) + rampElevation(sn);
      return p;
    },
    renderInfo: function() {
      if (!R3) return { active:false, renderer:false };
      var r=R3, c=r.camera;
      r.carRoot.updateMatrixWorld(true);
      r.probe.set(-1.06,.55,1.34); r.carRoot.localToWorld(r.probe); r.probe.project(c);
      r.probe2.set(1.06,.55,1.34); r.carRoot.localToWorld(r.probe2); r.probe2.project(c);
      var width=Math.abs(r.probe.x-r.probe2.x)*.5*r.w;
      var minX=Infinity,maxX=-Infinity;
      for(var i=0;i<8;i++){
        r.probe.set(i&1?1.06:-1.06,i&2?1.42:.1,i&4?2.18:-2.35);
        r.carRoot.localToWorld(r.probe);r.probe.project(c);
        minX=Math.min(minX,r.probe.x);maxX=Math.max(maxX,r.probe.x);
      }
      width=(maxX-minX)*.5*r.w;
      r.probe.set(0,.65,0);r.carRoot.localToWorld(r.probe);r.probe.project(c);
      return {
        active:true, renderer:true, calls:r.renderer.info.render.calls, triangles:r.renderer.info.render.triangles,
        geometries:r.renderer.info.memory.geometries, textures:r.renderer.info.memory.textures,
        pixelRatio:r.renderer.getPixelRatio(), frames:r.frames, weather:r.weather, night:r.night,
        fog:{near:r.scene.fog.near,far:r.scene.fog.far},
        spotlights:r.spots.map(function(l){return {visible:l.visible,intensity:l.intensity,color:l.color.getHexString()};}),
        carWidth:width, carWidthFraction:width/r.w, carY:(1-r.probe.y)*.5,
        camera:{x:c.position.x,y:c.position.y,z:c.position.z},
        cameraTilt:Math.asin(clamp(-c.getWorldDirection(r.probe2).y,-1,1))*180/Math.PI,
        cameraClearance:c.position.y-Math.max(r.terrainMeshHeight(c.position.x,c.position.z),elevation(c.position.x,c.position.z,st.trackIdx,true)+.10),
        quality:r.quality,avgFrameMs:r.avgFrameMs,shadows:r.shadowsEnabled,shadowMap:r.sun.shadow.mapSize.x,
        reflections:r.reflectionsEnabled,environmentMap:!!(r.carPaintMesh.material.envMap),
        carMaterial:r.carPaintMesh.material.type,
        gravelTexture:r.scene.children.some(function(o){return o.name==='ground'&&o.material===r.roadMat;}),
        smoke:{active:r.smokeMesh.count,limit:smokeLimit(),capacity:MAX_SMOKE},
        drift:{active:drift.active,score:Math.round(drift.score),angle:+drift.angle.toFixed(1),opacity:+drift.opacity.toFixed(2)},
        stars:r.skyMat.uniforms.stars.value,treesThinned:r.treesThinned,
        hiddenTrees:r.treeChunks.reduce(function(n,ch){return n+ch.hidden;},0),
        fallbackSceneryShadows:r.blobScenery.length>0&&r.blobScenery[0].visible
      };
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
        carId: CAR_DEF.id,
        worldY: st.worldY,
        ground: st.ground,
        bodyPitch: st.bodyPitch + (st.suspPitch || 0),
        bodyRoll: st.bodyRoll + (st.suspRoll || 0),
        suspPitch: st.suspPitch || 0,
        suspRoll: st.suspRoll || 0,
        squash: st.squash,
        airTime: st.airTime,
        stage: activeStage.id,
        drifting: st.drifting,
        driftDir: st.driftDir,
        counterSteer: st.counterSteer,
        driftBlend: st.driftBlend || 0,
        slipAngle: st.slipAngle || 0,
        driftAngleDeg: st.driftAngleDeg,
        camAngle: st.camAngle,
        gear: st.gear,
        rpmNorm: st.rpmNorm,
        stuckTimer: st.stuckTimer,
        offTrackTimer: st.offTrackTimer,
        resetVisible: st.resetVisible,
        resetCount: st.resetCount
      };
    }
  };
})();
