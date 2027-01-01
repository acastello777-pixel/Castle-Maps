/* Castle Maps — Reusable Arcade Drift & Car Physics Module (castle-carphysics.js)
 *
 * Snappy, Art of Rally-inspired low-poly arcade rally physics with:
 *   - Thumbstick deadzone, asymmetric input lerping & speed-sensitive steering
 *   - 2-button drift initiation (BRK tap + hard steer, or full-lock high-speed flick)
 *   - Angular separation between visual heading and velocity vector
 *   - Counter-steer drift assist & anti-spin balance for holding wide slides
 *   - Smooth velocity-to-heading snap-back with subtle exit speed boost
 *   - Zero per-frame allocations (all state mutated in place)
 *
 * Shared by CastleRally (rally stages) and CastleDrive (3D free-roam).
 *
 * STABLE PUBLIC API (window.CastleCarPhysics, also CommonJS module.exports):
 *   CastleCarPhysics.VERSION                   -> '2.0.0'
 *   CastleCarPhysics.TUNING                    -> grouped top-level tuning constants
 *   CastleCarPhysics.SURFACES                  -> preset map: gravel, tarmac, water, offtrack, city, wet, snow
 *   CastleCarPhysics.DEFAULT_CONFIG            -> alias of TUNING (back-compatible)
 *   CastleCarPhysics.create(config?)           -> CarInstance { step, reset, state, config }
 *   CastleCarPhysics.createState(init?)        -> plain State object
 *   CastleCarPhysics.step(state, dt, input, surface, config?) -> state (in-place, zero GC)
 *
 * Coordinate convention:
 *   +x = East, +y = South, heading = 0 is North (0, -1), heading = +PI/2 is East (+1, 0).
 *   Forward = (sin(heading), -cos(heading)), Right = (cos(heading), sin(heading)).
 *
 * Input:   { steer: -1..1, gas: 0..1, brake: 0..1, handbrake: boolean }
 * Surface: preset name string OR { grip, driftGrip, drag, maxSpeed, driftBias?, slipDrag?, splashDrag?, label? }
 */
(function(root) {
  'use strict';

  var VERSION = '2.0.0';
  var DEG2RAD = Math.PI / 180;
  var RAD2DEG = 180 / Math.PI;
  var MPS_TO_MPH = 2.23694;

  // =========================================================================
  // EASY-TO-TUNE PHYSICS & HANDLING CONSTANTS
  // Adjust these values to dial in how snappy, grippy, or slidey the car feels.
  // =========================================================================
  var TUNING = {
    // --- Speed & Power ---
    maxSpeed: 71.5264,              // m/s absolute top speed cap (160 mph)
    maxSpeedScale: 1.0,             // multiplier on surface.maxSpeed
    acceleration: 27.0,             // m/s^2 launch acceleration
    reverseAccel: 13.0,             // m/s^2 reverse acceleration
    brakeDecel: 34.0,               // m/s^2 normal straight-line braking deceleration
    handbrakeDecel: 9.0,            // m/s^2 handbrake (HB button / Space) longitudinal scrub, floored at driftHoldMinSpeed

    // --- Handbrake (HB button next to GAS/BRK, or Space on desktop) ---
    handbrakeSteerThreshold: 0.12,  // |steer| above this + HB held kicks the rear out (any small steer starts a drift)
    handbrakeRearGrip: 0.65,        // rear lateral grip multiplier while HB is held (lower = looser, wider slide)
    handbrakeEntryKick: 1.0,        // rear step-out kick strength on HB pull (1.0 = same as a BRK drift entry)
    handbrakeSlipBonus: 1.08,       // slip-angle multiplier while HB is held and steering into the corner
    maxReverseSpeed: 15.0,          // m/s max reverse speed

    // --- Thumbstick Steering ---
    steerDeadzone: 0.08,            // resting-thumb deadzone (0..1) to prevent jitter
    steerLerpIn: 11.5,              // 1/s turn-in smoothing rate
    steerLerpOut: 16.5,             // 1/s return-to-center & counter-steer smoothing rate
    turnSpeed: 2.35,                // rad/s base grip yaw rate
    highSpeedSteerFade: 0.020,      // reduces twitchiness on high-speed straights (120+ mph)
    minHighSpeedSteer: 0.42,        // floor on speed-sensitive steering scale

    // --- Grip & Gravel Drift Angles ---
    normalGrip: 6.4,                // 1/s baseline normal lateral tire grip (per-surface overrides)
    driftGrip: 1.35,                // 1/s baseline drift lateral tire grip (lower = wider sweeping slide)
    driftSlipAngle: 30.0,           // deg target slip angle during a balanced drift
    driftDeepSlipAngle: 38.0,       // deg target slip angle when steering deeper into corner
    driftCounterSlipAngle: 26.0,    // deg steady slip angle while holding counter-steer
    driftMaxSafeAngle: 52.0,        // deg anti-spin soft ceiling (prevents 180 deg spin-outs)

    // --- 2-Button Drift Initiation (GAS + BRK) ---
    driftMinSpeed: 12.0,            // m/s (~27 mph) min forward speed to initiate a drift
    driftHoldMinSpeed: 6.5,         // m/s (~15 mph) below this speed, drift exits cleanly
    driftBrakeSteerThreshold: 0.60, // |steer| > 0.60 + BRK tap/hold kicks the rear out
    driftFlickSteerThreshold: 0.85, // |steer| > 0.85 at high speed triggers Scandinavian flick
    driftFlickMinSpeed: 22.0,       // m/s (~49 mph on gravel) min speed for full-lock flick drift
    driftBrakeDecel: 4.2,           // m/s^2 light speed scrub during BRK-drift (keeps >80% speed)
    driftEntryKick: 2.45,           // rad/s yaw kick on drift entry to step the rear out immediately
    driftEntryLatFrac: 0.16,        // fraction of speed rotated into initial rear step-out on BRK entry

    // --- Drift Assist, Counter-Steer & Exit Boost ---
    driftAssistStrength: 7.2,       // proportional drift-angle stabilizer gain
    driftAssistDamping: 1.85,       // derivative damping gain (smooth, zero wobble)
    driftTurnAuthority: 1.25,       // corner carving authority while sliding
    driftThrottleKick: 3.4,         // sideways rear drive on throttle during gravel/loose slides
    driftExitSnapGrip: 8.5,         // 1/s velocity-to-heading alignment rate when straightening stick
    driftExitBoost: 2.6,            // m/s subtle forward speed boost on clean drift exit
    driftExitBoostTime: 0.35,       // s duration of exit speed boost

    // --- Chase Camera & Body Roll (read by castle-rally.js) ---
    cameraFollowLag: 0.28,          // s chase camera angular lag during a drift (shows slip angle)
    cameraGripFollow: 8.5,          // 1/s chase camera angular follow rate in normal grip
    bodyRollStrength: 0.125,        // rad (~7.2 deg) Z-axis chassis tilt when turning
    bodyRollDriftBonus: 0.045,      // rad extra Z-axis tilt leaning into a sustained drift

    // --- Airborne ---
    airDrag: 0.055,                 // aerodynamic drag while airborne
    airYawDamp: 1.9,                // yaw damping while airborne

    // --- Legacy aliases (kept for compatibility with existing configs) ---
    accel: 27.0,
    baseYawRate: 2.35,
    steerRateIn: 11.5,
    steerRateOut: 16.5,
    driftEntrySpeed: 12.0,
    driftKp: 7.2,
    driftKd: 1.85
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  var SURFACES = {
    gravel:   { id: 'gravel',   grip: 6.4,  driftGrip: 1.35, drag: 0.19, maxSpeed: 58,      driftBias: 1.00, slipDrag: 0.12, splashDrag: 0,    label: 'GRAVEL' },
    tarmac:   { id: 'tarmac',   grip: 10.6, driftGrip: 2.10, drag: 0.14, maxSpeed: 64,      driftBias: 0.80, slipDrag: 0.15, splashDrag: 0,    label: 'TARMAC' },
    water:    { id: 'water',    grip: 4.8,  driftGrip: 1.30, drag: 0.24, maxSpeed: 54,      driftBias: 1.05, slipDrag: 0.18, splashDrag: 0.28, label: 'WATER'  },
    offtrack: { id: 'offtrack', grip: 3.8,  driftGrip: 1.15, drag: 0.62, maxSpeed: 36,      driftBias: 1.10, slipDrag: 0.26, splashDrag: 0,    label: 'ROUGH'  },
    city:     { id: 'city',     grip: 9.8,  driftGrip: 2.00, drag: 0.15, maxSpeed: 71.5264, driftBias: 0.85, slipDrag: 0.14, splashDrag: 0,    label: 'ROAD'   },
    wet:      { id: 'wet',      grip: 7.0,  driftGrip: 2.40, drag: 0.18, maxSpeed: 60,      driftBias: 1.05, slipDrag: 0.14, splashDrag: 0.04, label: 'WET'    },
    snow:     { id: 'snow',     grip: 4.4,  driftGrip: 1.80, drag: 0.22, maxSpeed: 52,      driftBias: 1.18, slipDrag: 0.12, splashDrag: 0,    label: 'SNOW'   }
  };

  var DEFAULT_CONFIG = TUNING;

  function mergeConfig(cfg) {
    var out = {};
    var k;
    for (k in TUNING) {
      if (Object.prototype.hasOwnProperty.call(TUNING, k)) out[k] = TUNING[k];
    }
    if (cfg) {
      for (k in cfg) {
        if (Object.prototype.hasOwnProperty.call(cfg, k) && cfg[k] !== undefined) out[k] = cfg[k];
      }
      // Sync legacy aliases if caller passed old names
      if (cfg.accel !== undefined && cfg.acceleration === undefined) out.acceleration = cfg.accel;
      if (cfg.baseYawRate !== undefined && cfg.turnSpeed === undefined) out.turnSpeed = cfg.baseYawRate;
      if (cfg.steerRateIn !== undefined && cfg.steerLerpIn === undefined) out.steerLerpIn = cfg.steerRateIn;
      if (cfg.steerRateOut !== undefined && cfg.steerLerpOut === undefined) out.steerLerpOut = cfg.steerRateOut;
      if (cfg.driftEntrySpeed !== undefined && cfg.driftMinSpeed === undefined) out.driftMinSpeed = cfg.driftEntrySpeed;
      if (cfg.driftKp !== undefined && cfg.driftAssistStrength === undefined) out.driftAssistStrength = cfg.driftKp;
      if (cfg.driftKd !== undefined && cfg.driftAssistDamping === undefined) out.driftAssistDamping = cfg.driftKd;
    }
    return out;
  }

  function resolveSurface(surface) {
    if (!surface) return SURFACES.gravel;
    if (typeof surface === 'string') return SURFACES[surface] || SURFACES.gravel;
    return surface;
  }

  function createState(init) {
    var s = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      heading: 0,
      yawRate: 0,
      speed: 0,
      speedMph: 0,
      vFwd: 0,
      vLat: 0,
      steer: 0,
      rawSteer: 0,
      slipAngle: 0,
      driftAngleDeg: 0,
      drifting: false,
      driftDir: 0,
      driftBlend: 0,
      counterSteer: 0,
      braking: false,
      handbrake: false,
      airborne: false,
      accelLong: 0,
      accelLat: 0,
      wheelSpin: 0,
      surface: 'gravel',
      waterSplashTimer: 0,
      _prevSurface: 'gravel',
      _prevAlpha: 0,
      _prevVFwd: 0,
      _prevVLat: 0,
      _exitCooldown: 0,
      _exitSnapTimer: 0,
      _exitBoostTimer: 0,
      _peakDriftDeg: 0
    };
    if (init) applyInit(s, init);
    return s;
  }

  function applyInit(s, init) {
    s.x = init.x || 0;
    s.y = init.y || 0;
    s.vx = init.vx || 0;
    s.vy = init.vy || 0;
    s.heading = init.heading || 0;
    s.yawRate = init.yawRate || 0;
    s.speed = Math.hypot(s.vx, s.vy);
    s.speedMph = s.speed * MPS_TO_MPH;
    var fx = Math.sin(s.heading), fy = -Math.cos(s.heading);
    var rx = Math.cos(s.heading), ry = Math.sin(s.heading);
    s.vFwd = s.vx * fx + s.vy * fy;
    s.vLat = s.vx * rx + s.vy * ry;
    s.steer = 0;
    s.rawSteer = 0;
    s.slipAngle = 0;
    s.driftAngleDeg = 0;
    s.drifting = false;
    s.driftDir = 0;
    s.driftBlend = 0;
    s.counterSteer = 0;
    s.braking = false;
    s.handbrake = false;
    s.airborne = !!init.airborne;
    s.accelLong = 0;
    s.accelLat = 0;
    s.wheelSpin = 0;
    s.surface = init.surface || 'gravel';
    s.waterSplashTimer = 0;
    s._prevSurface = s.surface;
    s._prevAlpha = 0;
    s._prevVFwd = s.vFwd;
    s._prevVLat = s.vLat;
    s._exitCooldown = 0;
    s._exitSnapTimer = 0;
    s._exitBoostTimer = 0;
    s._peakDriftDeg = 0;
    return s;
  }

  function step(s, dt, inp, surface, cfg) {
    if (dt <= 0) return s;
    var C = cfg || TUNING;
    var surf = resolveSurface(surface);
    var surfId = surf.id || (typeof surface === 'string' ? surface : 'gravel');
    var prevSurfId = s._prevSurface;
    s.surface = surfId;

    // --- 1. Thumbstick input with deadzone & asymmetric smoothing ---
    var inSteer = clamp((inp && inp.steer) || 0, -1, 1);
    var dz = C.steerDeadzone || 0;
    var rawSteer = 0;
    if (Math.abs(inSteer) > dz) {
      rawSteer = (inSteer - Math.sign(inSteer) * dz) / (1 - dz);
    }
    var gas = clamp((inp && inp.gas) || 0, 0, 1);
    var brake = clamp((inp && inp.brake) || 0, 0, 1);
    var handbrake = !!(inp && inp.handbrake);
    s.rawSteer = rawSteer;
    s.braking = brake > 0.05 || handbrake;
    s.handbrake = handbrake;

    // Smooth turn-in, crisp centering & counter-steer
    var steeringAway = (Math.abs(rawSteer) < Math.abs(s.steer)) || (rawSteer * s.steer < 0);
    var steerRate = steeringAway ? C.steerLerpOut : C.steerLerpIn;
    s.steer += (rawSteer - s.steer) * (1 - Math.exp(-steerRate * dt));
    if (Math.abs(rawSteer) === 0 && Math.abs(s.steer) < 0.002) s.steer = 0;
    var steer = s.steer;

    // Forward & right unit vectors
    var fx = Math.sin(s.heading);
    var fy = -Math.cos(s.heading);
    var rx = Math.cos(s.heading);
    var ry = Math.sin(s.heading);

    var vFwd = s.vx * fx + s.vy * fy;
    var vLat = s.vx * rx + s.vy * ry;
    var prevVFwd = vFwd;
    var prevVLat = vLat;

    // Water splash brief drag impulse (~12% momentary speed scrub on entry)
    if (surf.splashDrag && surf.splashDrag > 0 && prevSurfId !== surfId && !s.airborne) {
      s.waterSplashTimer = 0.42;
      var entryScrub = 1 - surf.splashDrag * 0.45;
      vFwd *= entryScrub;
      vLat *= entryScrub;
    }
    if (s.waterSplashTimer > 0) s.waterSplashTimer = Math.max(0, s.waterSplashTimer - dt);
    if (s._exitCooldown > 0) s._exitCooldown = Math.max(0, s._exitCooldown - dt);
    if (s._exitSnapTimer > 0) s._exitSnapTimer = Math.max(0, s._exitSnapTimer - dt);
    if (s._exitBoostTimer > 0) s._exitBoostTimer = Math.max(0, s._exitBoostTimer - dt);
    s._prevSurface = surfId;

    if (s.airborne) {
      var airMul = Math.exp(-C.airDrag * dt);
      s.vx *= airMul;
      s.vy *= airMul;
      s.yawRate *= Math.exp(-C.airYawDamp * dt);
      s.heading = wrapAngle(s.heading + s.yawRate * dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.speed = Math.hypot(s.vx, s.vy);
      s.speedMph = s.speed * MPS_TO_MPH;
      fx = Math.sin(s.heading); fy = -Math.cos(s.heading);
      rx = Math.cos(s.heading); ry = Math.sin(s.heading);
      s.vFwd = s.vx * fx + s.vy * fy;
      s.vLat = s.vx * rx + s.vy * ry;
      s.accelLong = 0;
      s.accelLat = 0;
      s.wheelSpin = 0;
      s.counterSteer = 0;
      return s;
    }

    var maxSpd = Math.min(C.maxSpeed, (surf.maxSpeed || 58) * C.maxSpeedScale);
    var driftBias = surf.driftBias !== undefined ? surf.driftBias : 1.0;

    // --- 2. 2-Button Drift Initiation & Exit Evaluation ---
    var absFwd = Math.abs(vFwd);
    var totalSpdBefore = Math.hypot(vFwd, vLat);
    var slipAngle = Math.atan2(vLat, Math.max(absFwd, 2.0)); // right drift -> vLat < 0 -> slipAngle < 0
    var absSteerIn = Math.abs(inSteer);

    var wantsBrakeDrift = brake > 0.15 && absSteerIn > C.driftBrakeSteerThreshold && vFwd > C.driftMinSpeed;
    var wantsHandbrakeDrift = handbrake && vFwd > C.driftMinSpeed * 0.8 && (absSteerIn > C.handbrakeSteerThreshold || s.driftDir !== 0);
    var flickMin = C.driftFlickMinSpeed / clamp(driftBias, 0.75, 1.2);
    var wantsFlickDrift = absSteerIn > C.driftFlickSteerThreshold && vFwd > flickMin && brake < 0.15;

    var wasDrifting = s.driftDir !== 0;
    var justEnteredDrift = false;
    var inDrift = false;

    if (vFwd > C.driftHoldMinSpeed) {
      if (wasDrifting) {
        var curAlpha = -slipAngle * s.driftDir;
        var curDeg = curAlpha * RAD2DEG;
        if (curDeg > s._peakDriftDeg) s._peakDriftDeg = curDeg;

        // Straightening the joystick (releasing steer to center) cleanly exits the drift
        var stickStraight = absSteerIn < 0.16 && brake < 0.15 && !handbrake;
        if (stickStraight) {
          s.driftDir = 0;
          s._exitCooldown = 0.25;
          s._exitSnapTimer = 0.55;
          if (s._peakDriftDeg >= 12) {
            s._exitBoostTimer = C.driftExitBoostTime;
          }
          s._peakDriftDeg = 0;
          inDrift = false;
        } else if (curAlpha < -0.18 && (steer * s.driftDir) < -0.3) {
          // Clean S-curve transition into opposite-direction drift
          s.driftDir = -s.driftDir;
          s._peakDriftDeg = 0;
          inDrift = true;
        } else {
          inDrift = true;
        }
      } else if (wantsHandbrakeDrift || wantsBrakeDrift || (s._exitCooldown <= 0 && wantsFlickDrift)) {
        var initDir = inSteer !== 0 ? (inSteer > 0 ? 1 : -1) : (slipAngle < 0 ? 1 : -1);
        s.driftDir = initDir;
        s._peakDriftDeg = 0;
        s._exitSnapTimer = 0;
        s._exitBoostTimer = 0;
        inDrift = true;
        justEnteredDrift = true;
      }
    } else {
      s.driftDir = 0;
      s._peakDriftDeg = 0;
    }

    // Immediate rear-end kick on drift initiation (BRK tap or flick) without killing momentum
    if (justEnteredDrift) {
      var kickMul = wantsHandbrakeDrift ? C.handbrakeEntryKick : (wantsBrakeDrift ? 1.0 : 0.72);
      s.yawRate += s.driftDir * C.driftEntryKick * kickMul;
      // Rotate a fraction of forward velocity into lateral slip while conserving total speed
      var kickLat = -s.driftDir * totalSpdBefore * C.driftEntryLatFrac * kickMul;
      if ((s.driftDir > 0 && vLat > kickLat) || (s.driftDir < 0 && vLat < kickLat)) {
        vLat = kickLat;
        vFwd = Math.sqrt(Math.max(1.0, totalSpdBefore * totalSpdBefore - vLat * vLat));
      }
    }

    var targetBlend = inDrift ? 1 : 0;
    var blendRate = inDrift ? 14.0 : 9.0;
    s.driftBlend += (targetBlend - s.driftBlend) * (1 - Math.exp(-blendRate * dt));
    if (s.driftBlend < 0.01 && !inDrift) s.driftBlend = 0;

    // --- 3. Longitudinal forces (gas, drift-brake vs normal brake, exit boost, drag) ---
    var isDriftBraking = brake > 0.15 && (wantsBrakeDrift || (inDrift && absSteerIn > 0.35));
    if (gas > 0) {
      var speedRatio = clamp(vFwd / maxSpd, 0, 1.25);
      var torque = C.acceleration * (1 - 0.54 * speedRatio);
      var driftPush = 1 - s.driftBlend * 0.10;
      vFwd += gas * Math.max(3.2, torque) * driftPush * dt;
    }
    if (brake > 0) {
      if (isDriftBraking) {
        // Light speed scrub when tapping/holding BRK to kick out a drift (NOT a dead stop)
        vFwd = Math.max(C.driftHoldMinSpeed, vFwd - brake * C.driftBrakeDecel * dt);
      } else if (vFwd > 1.2) {
        vFwd = Math.max(0, vFwd - brake * C.brakeDecel * dt);
      } else {
        vFwd = Math.max(-C.maxReverseSpeed, vFwd - brake * C.reverseAccel * dt);
      }
    }
    if (handbrake && vFwd > 1.5) {
      vFwd = Math.max(C.driftHoldMinSpeed, vFwd - C.handbrakeDecel * dt);
    }

    // Subtle exit speed boost when straightening out of a drift
    if (s._exitBoostTimer > 0 && vFwd > 4) {
      var boostAccel = C.driftExitBoost / Math.max(0.05, C.driftExitBoostTime);
      vFwd = Math.min(maxSpd, vFwd + boostAccel * dt);
    }

    // Rolling + brief water splash drag
    var effDrag = (surf.drag || 0.19) + (s.waterSplashTimer > 0 && surf.splashDrag ? surf.splashDrag * 1.15 : 0);
    vFwd -= vFwd * effDrag * dt;
    if (Math.abs(vFwd) > maxSpd) {
      vFwd += (Math.sign(vFwd) * maxSpd - vFwd) * (1 - Math.exp(-4.5 * dt));
    }

    // --- 4. Speed-sensitive steering & Angular Separation (Heading vs Velocity) ---
    absFwd = Math.abs(vFwd);
    var lowSpeedRamp = clamp(absFwd / 6.0, 0, 1);
    var highSpeedScale = Math.max(C.minHighSpeedSteer, 1 / (1 + Math.max(0, absFwd - 14) * C.highSpeedSteerFade));
    var dirSign = vFwd >= -0.4 ? 1 : -1;

    var momentumX = fx * vFwd + rx * vLat;
    var momentumY = fy * vFwd + ry * vLat;

    var gripYaw = steer * dirSign * lowSpeedRamp * highSpeedScale * C.turnSpeed;
    var targetYaw = gripYaw;
    var counterSteerAmt = 0;

    var baseGrip = surf.grip !== undefined ? surf.grip : C.normalGrip;
    var dGrip = surf.driftGrip !== undefined ? surf.driftGrip : C.driftGrip;
    var latGrip = lerp(baseGrip, dGrip, s.driftBlend);
    if (handbrake) latGrip *= C.handbrakeRearGrip;

    if (s.driftDir !== 0 && s.driftBlend > 0.02) {
      var dDir = s.driftDir;
      slipAngle = Math.atan2(vLat, Math.max(absFwd, 2.0));
      var alpha = -slipAngle * dDir;
      var alphaRate = (alpha - s._prevAlpha) / dt;
      s._prevAlpha = alpha;

      // steerRel > 0: steering deeper into corner; steerRel < 0: counter-steering
      var steerRel = steer * dDir;
      counterSteerAmt = steerRel < 0 ? clamp(-steerRel, 0, 1) : 0;

      var midRad = C.driftSlipAngle * DEG2RAD * clamp(driftBias, 0.88, 1.12);
      var deepRad = C.driftDeepSlipAngle * DEG2RAD * clamp(driftBias, 0.88, 1.14);
      var counterRad = C.driftCounterSlipAngle * DEG2RAD * clamp(driftBias, 0.90, 1.10);
      var maxSafeRad = C.driftMaxSafeAngle * DEG2RAD;

      // Target slip angle:
      // - Steering into turn (+1): deep dramatic slide (~38 deg)
      // - Counter-steering (-0.1..-1.0): steady, wide controllable slide (~26-30 deg)
      var targetAlpha;
      if (steerRel >= 0) {
        targetAlpha = lerp(midRad, deepRad * (handbrake ? C.handbrakeSlipBonus : (isDriftBraking ? 1.08 : 1.0)), steerRel);
      } else {
        targetAlpha = lerp(midRad, counterRad, counterSteerAmt);
      }

      // Soft anti-spin ceiling prevents spinning past 90 deg (clamped around 52 deg)
      if (alpha > maxSafeRad) {
        targetAlpha = Math.min(targetAlpha, maxSafeRad - 0.08);
      }

      // Corner carving rate: matches how fast velocity vector naturally turns under driftGrip,
      // widened slightly when counter-steering and tightened when steering in.
      var speedNorm = clamp(absFwd / 32, 0.30, 1.15);
      var arcMod = clamp(1.0 + steerRel * 0.28, 0.68, 1.32);
      var gripMod = steerRel >= 0 ? lerp(1.0, 1.32, steerRel) : lerp(1.0, 0.42, -steerRel);
      var velTurnRate = dDir * (dGrip * gripMod * Math.sin(clamp(alpha, 0.05, 1.05)) * 0.72 + clamp(alpha, 0.05, 0.85) * C.driftTurnAuthority * 0.35 * speedNorm) * arcMod;

      // PD angle stabilizer holds visual heading cleanly at targetAlpha relative to velocity
      var angleErr = targetAlpha - alpha;
      var stabYaw = dDir * (angleErr * C.driftAssistStrength - clamp(alphaRate, -6, 6) * C.driftAssistDamping);

      // Strong anti-spin restoring torque past safe ceiling
      if (alpha > maxSafeRad) {
        stabYaw -= dDir * (alpha - maxSafeRad) * 16.0;
      }

      var driftYaw = clamp(velTurnRate + stabYaw, -3.8, 3.8);
      targetYaw = lerp(gripYaw, driftYaw, s.driftBlend);
    } else {
      s._prevAlpha = 0;
    }

    s.yawRate += (targetYaw - s.yawRate) * (1 - Math.exp(-15.5 * dt));
    s.heading = wrapAngle(s.heading + s.yawRate * dt);

    // --- 5. Re-project velocity onto new heading & apply lateral tire grip ---
    fx = Math.sin(s.heading);
    fy = -Math.cos(s.heading);
    rx = Math.cos(s.heading);
    ry = Math.sin(s.heading);

    // Momentum carries sideways in drift; tires redirect tightly in grip
    var momKeep = lerp(0.76, 0.96, s.driftBlend);
    vFwd = lerp(vFwd, momentumX * fx + momentumY * fy, momKeep);
    vLat = lerp(vLat, momentumX * rx + momentumY * ry, momKeep);

    if (s._exitSnapTimer > 0 && s.driftDir === 0) {
      // Smoothly snap velocity vector back in line with heading WITHOUT losing kinetic speed
      var preSnapSpd = Math.hypot(vFwd, vLat);
      var snapMul = Math.exp(-C.driftExitSnapGrip * dt);
      vLat *= snapMul;
      var targetFwd = Math.sqrt(Math.max(0, preSnapSpd * preSnapSpd - vLat * vLat));
      vFwd = vFwd >= 0 ? targetFwd : -targetFwd;
    } else {
      // Counter-steering widens the drift arc for long sweepers; steering in tightens for hairpins
      var effLatGrip = latGrip;
      if (s.driftDir !== 0) {
        var sr = steer * s.driftDir;
        effLatGrip *= sr >= 0 ? lerp(1.0, 1.32, sr) : lerp(1.0, 0.42, -sr);
      }
      vLat *= Math.exp(-effLatGrip * dt);
    }

    // Subtle rally throttle-out kick on loose surfaces while drifting on gas
    if (s.driftDir !== 0 && gas > 0.25 && vFwd > 10) {
      var kickScale = (isDriftBraking || handbrake ? 1.25 : 1.0) * driftBias * (1 - counterSteerAmt * 0.55);
      vLat -= s.driftDir * C.driftThrottleKick * gas * kickScale * dt;
    }

    // Mild slip drag so momentum is maintained through corners (no bog-down)
    var newSlip = Math.atan2(vLat, Math.max(Math.abs(vFwd), 2.0));
    var slipDrag = surf.slipDrag !== undefined ? surf.slipDrag : 0.12;
    vFwd *= Math.exp(-Math.abs(newSlip) * slipDrag * dt);

    // Hard clamp total speed to maxSpd (never exceeds 160 mph)
    var finalSpd = Math.hypot(vFwd, vLat);
    if (finalSpd > maxSpd) {
      var capScale = maxSpd / finalSpd;
      vFwd *= capScale;
      vLat *= capScale;
    }

    // Reconstruct world velocity & integrate position
    s.vx = fx * vFwd + rx * vLat;
    s.vy = fy * vFwd + ry * vLat;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    // --- 6. Output telemetry for rendering, camera, body roll, smoke & audio ---
    s.vFwd = vFwd;
    s.vLat = vLat;
    s.speed = Math.hypot(s.vx, s.vy);
    s.speedMph = s.speed * MPS_TO_MPH;
    s.slipAngle = Math.atan2(vLat, Math.max(Math.abs(vFwd), 1.5));
    s.driftAngleDeg = Math.abs(s.slipAngle) * RAD2DEG;
    s.drifting = s.driftBlend > 0.35 && s.driftAngleDeg > 7.5 && vFwd > C.driftHoldMinSpeed;
    s.counterSteer = counterSteerAmt;

    var rawAccLong = (vFwd - prevVFwd) / dt;
    var rawAccLat = (vLat - prevVLat) / dt + s.yawRate * vFwd;
    var accSmooth = 1 - Math.exp(-10 * dt);
    s.accelLong += (clamp(rawAccLong, -35, 35) - s.accelLong) * accSmooth;
    s.accelLat += (clamp(rawAccLat, -35, 35) - s.accelLat) * accSmooth;

    s.wheelSpin = clamp((Math.abs(vLat) / 10) + ((handbrake || isDriftBraking) && s.speed > 5 ? 0.65 : 0) + (gas > 0.7 && s.drifting ? 0.3 : 0), 0, 1);

    return s;
  }

  function create(config) {
    var cfg = mergeConfig(config);
    var st = createState();
    return {
      config: cfg,
      state: st,
      reset: function(init) { return applyInit(st, init || {}); },
      step: function(dt, input, surface) { return step(st, dt, input, surface, cfg); }
    };
  }

  var api = {
    VERSION: VERSION,
    TUNING: TUNING,
    SURFACES: SURFACES,
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    create: create,
    createState: createState,
    step: step
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CastleCarPhysics = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
