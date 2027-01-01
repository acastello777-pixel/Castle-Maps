/* Castle Maps — Reusable Arcade Drift & Car Physics Module (castle-carphysics.js)
 *
 * Art of Rally-inspired arcade rally physics with:
 *   - Calm thumbstick steering: larger deadzone, non-linear expo curve,
 *     slower steer ramp, strong speed-sensitive reduction (full lock at low speed)
 *   - 5-gear progressive acceleration curve (0-60 mph ~3.5s, top speed ~13-14s)
 *   - Easy drift initiation: Scandinavian flick, HB tap, BRK+steer, and lift-off oversteer
 *   - Drift-assist angle control: stick sets target slip angle (15-50 deg),
 *     throttle sustains/extends, easing off straightens, counter-steer unwinds smoothly
 *   - Anti-spin balance (no spin-outs unless extreme), zero twitchy oscillation
 *   - Zero per-frame allocations (all state mutated in place)
 *
 * Shared by CastleRally (rally stages) and CastleDrive (3D free-roam).
 *
 * STABLE PUBLIC API (window.CastleCarPhysics, also CommonJS module.exports):
 *   CastleCarPhysics.VERSION                   -> '2.1.0'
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

  var VERSION = '2.1.0';
  var DEG2RAD = Math.PI / 180;
  var RAD2DEG = 180 / Math.PI;
  var MPS_TO_MPH = 2.23694;

  // =========================================================================
  // EASY-TO-TUNE PHYSICS & HANDLING CONSTANTS
  // Grouped by subsystem for quick tuning without digging into step().
  // =========================================================================
  var TUNING = {
    // --- Speed, Gearbox & Acceleration (0-60 ~3.5s, top speed ~13-14s) ---
    maxSpeed: 71.5264,              // m/s absolute top speed cap (160 mph)
    maxSpeedScale: 1.0,             // multiplier on surface.maxSpeed
    acceleration: 11.4,             // m/s^2 base launch acceleration (0-60 mph ~3.5s on gravel)
    accelHighSpeedTaper: 0.56,      // torque taper toward top speed (0..1)
    accelMinTorque: 4.8,            // m/s^2 floor torque near top speed so car still pulls to maxSpeed
    dragScale: 0.40,                // multiplier on surface.drag so long accel curve reaches top speed in ~13-14s
    gearShiftCutTime: 0.085,        // s brief torque dip on upshift for tactile gear feel
    gearShiftCutMul: 0.55,          // torque multiplier during upshift
    reverseAccel: 13.0,             // m/s^2 reverse acceleration
    brakeDecel: 34.0,               // m/s^2 normal straight-line braking deceleration
    handbrakeDecel: 3.6,            // m/s^2 handbrake (HB / Space) longitudinal scrub, floored at driftHoldMinSpeed
    maxReverseSpeed: 15.0,          // m/s max reverse speed

    // --- Calm Thumbstick Steering (full lock kept for low-speed hairpins) ---
    steerDeadzone: 0.12,            // resting-thumb deadzone (0..1) to prevent jitter
    steerExpo: 1.75,                // non-linear response exponent (>1 = calmer center, full lock at edges)
    steerLerpIn: 7.5,               // 1/s slower turn-in smoothing rate
    steerLerpOut: 12.5,             // 1/s return-to-center & counter-steer smoothing rate
    turnSpeed: 2.25,                // rad/s base grip yaw rate (full lock available at low speed)
    highSpeedSteerFade: 0.042,      // stronger speed-sensitive steering reduction at high speed
    minHighSpeedSteer: 0.28,        // floor on speed-sensitive steering scale

    // --- Handbrake (HB button next to GAS/BRK, or Space on desktop) ---
    handbrakeSteerThreshold: 0.12,  // |steer| above this + HB kicks the rear out immediately
    handbrakeRearGrip: 0.58,        // rear lateral grip multiplier while HB is held (looser, wider slide)
    handbrakeEntryKick: 1.15,       // rear step-out kick strength on HB pull
    handbrakeSlipBonus: 1.10,       // slip-angle multiplier while HB is held and steering into corner

    // --- Drift Initiation (Scandinavian flick, HB, BRK+steer, lift-off oversteer) ---
    driftMinSpeed: 10.0,            // m/s (~22 mph) min forward speed for BRK/HB drift initiation
    driftHoldMinSpeed: 5.5,         // m/s (~12 mph) below this speed, drift exits cleanly
    driftBrakeSteerThreshold: 0.40, // |steer| > 0.40 + BRK kicks the rear out
    driftBrakeDecel: 3.8,           // m/s^2 light speed scrub during BRK-drift (keeps >85% speed)
    driftFlickSteerThreshold: 0.35, // |steer| threshold for Scandinavian flick (left-then-right or vice versa)
    driftFlickWindow: 0.48,         // s time window to reverse steer for a Scandinavian flick
    driftFlickMinSpeed: 13.5,       // m/s (~30 mph) min speed for Scandinavian flick initiation
    driftFullLockThreshold: 0.82,   // |steer| > 0.82 at high speed on gravel also initiates a slide
    driftFullLockMinSpeed: 20.0,    // m/s (~45 mph) min speed for sustained full-lock initiation
    driftLiftOffSteerThreshold: 0.52, // |steer| while lifting off gas to trigger lift-off oversteer
    driftLiftOffMinSpeed: 15.5,     // m/s (~35 mph) min speed for lift-off oversteer on gravel
    driftEntryKick: 2.75,           // rad/s yaw kick on drift entry to step rear out within ~0.3-0.5s
    driftEntryLatFrac: 0.22,        // fraction of speed rotated into initial rear step-out on entry

    // --- Drift Control & Angle Assist (stick sets target 15-50 deg, zero twitch) ---
    normalGrip: 6.4,                // 1/s baseline normal lateral tire grip (per-surface overrides)
    driftGrip: 1.28,                // 1/s baseline drift lateral tire grip (lower = wider sweeping slide)
    driftMinSlipAngle: 14.0,        // deg target slip angle when strongly counter-steering (unwinding)
    driftCounterSlipAngle: 21.0,    // deg steady slip angle at moderate counter-steer
    driftSlipAngle: 28.0,           // deg neutral/balanced target slip angle during a drift
    driftDeepSlipAngle: 44.0,       // deg deep target slip angle when steering into corner on throttle
    driftMaxSafeAngle: 54.0,        // deg anti-spin soft ceiling (prevents 180 deg spin-outs)
    driftThrottleSlipBonus: 3.0,    // deg extra slip angle sustained while on throttle
    driftCoastSlipDrop: 7.0,        // deg slip reduction when easing off throttle (helps straighten)
    driftTargetSlew: 11.5,           // 1/s smooth slew on target slip angle (prevents twitchy oscillation)
    driftAssistStrength: 8.4,       // proportional drift-angle stabilizer gain
    driftAssistDamping: 2.35,       // derivative damping gain (critically damped, steady angle hold)
    driftTurnAuthority: 1.22,       // corner carving authority while sliding
    driftThrottleKick: 3.6,         // sideways rear drive on throttle during gravel/loose slides
    driftExitSnapGrip: 9.0,         // 1/s velocity-to-heading alignment rate when straightening stick
    driftExitBoost: 2.2,            // m/s subtle forward speed boost on clean drift exit
    driftExitBoostTime: 0.35,       // s duration of exit speed boost

    // --- Chase Camera & Body Roll (read by castle-rally.js) ---
    cameraFollowLag: 0.36,          // s chase camera angular lag during a drift (shows slip angle)
    cameraGripFollow: 7.5,          // 1/s chase camera angular follow rate in normal grip
    bodyRollStrength: 0.145,        // rad (~8.3 deg) Z-axis chassis tilt when turning

    // --- Airborne ---
    airDrag: 0.045,                 // aerodynamic drag while airborne
    airYawDamp: 1.9,                // yaw damping while airborne

    // --- Legacy aliases (kept for compatibility with existing configs) ---
    accel: 11.4,
    baseYawRate: 2.25,
    steerRateIn: 7.5,
    steerRateOut: 12.5,
    driftEntrySpeed: 10.0,
    driftKp: 8.4,
    driftKd: 2.35
  };

  var GEAR_THRESHOLDS = [0.22, 0.42, 0.62, 0.80, 1.05];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  var SURFACES = {
    gravel:   { id: 'gravel',   grip: 6.4,  driftGrip: 1.28, drag: 0.19, maxSpeed: 58,      driftBias: 1.00, slipDrag: 0.11, splashDrag: 0,    label: 'GRAVEL' },
    tarmac:   { id: 'tarmac',   grip: 10.6, driftGrip: 2.05, drag: 0.14, maxSpeed: 64,      driftBias: 0.82, slipDrag: 0.14, splashDrag: 0,    label: 'TARMAC' },
    water:    { id: 'water',    grip: 4.8,  driftGrip: 1.25, drag: 0.24, maxSpeed: 54,      driftBias: 1.05, slipDrag: 0.18, splashDrag: 0.28, label: 'WATER'  },
    offtrack: { id: 'offtrack', grip: 3.8,  driftGrip: 1.15, drag: 0.62, maxSpeed: 36,      driftBias: 1.10, slipDrag: 0.26, splashDrag: 0,    label: 'ROUGH'  },
    city:     { id: 'city',     grip: 9.8,  driftGrip: 1.95, drag: 0.15, maxSpeed: 71.5264, driftBias: 0.85, slipDrag: 0.14, splashDrag: 0,    label: 'ROAD'   },
    wet:      { id: 'wet',      grip: 7.0,  driftGrip: 2.20, drag: 0.18, maxSpeed: 60,      driftBias: 1.05, slipDrag: 0.14, splashDrag: 0.04, label: 'WET'    },
    snow:     { id: 'snow',     grip: 4.4,  driftGrip: 1.65, drag: 0.22, maxSpeed: 52,      driftBias: 1.18, slipDrag: 0.12, splashDrag: 0,    label: 'SNOW'   }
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
      gear: 1,
      rpmNorm: 0,
      surface: 'gravel',
      waterSplashTimer: 0,
      _prevSurface: 'gravel',
      _prevAlpha: 0,
      _alphaRateSmooth: 0,
      _targetAlphaSmooth: 0,
      _prevVFwd: 0,
      _prevVLat: 0,
      _prevGas: 0,
      _flickSign: 0,
      _flickTimer: 0,
      _gearShiftTimer: 0,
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
    s.vFwd = 0;
    s.vLat = 0;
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
    s.gear = 1;
    s.rpmNorm = 0;
    s.surface = init.surface || 'gravel';
    s.waterSplashTimer = 0;
    s._prevSurface = s.surface;
    s._prevAlpha = 0;
    s._alphaRateSmooth = 0;
    s._targetAlphaSmooth = 0;
    s._prevVFwd = 0;
    s._prevVLat = 0;
    s._prevGas = 0;
    s._flickSign = 0;
    s._flickTimer = 0;
    s._gearShiftTimer = 0;
    s._exitCooldown = 0;
    s._exitSnapTimer = 0;
    s._exitBoostTimer = 0;
    s._peakDriftDeg = 0;
    return s;
  }

  function step(s, dt, input, surface, config) {
    if (!dt || dt <= 0) return s;
    if (dt > 0.05) dt = 0.05;
    var C = config || TUNING;
    var surf = resolveSurface(surface);
    var prevSurfId = s._prevSurface || s.surface;
    var surfId = surf.id || 'gravel';
    s.surface = surfId;

    var inSteer = input && input.steer !== undefined ? clamp(input.steer, -1, 1) : 0;
    var gas = input && input.gas ? clamp(Number(input.gas), 0, 1) : 0;
    var brake = input && input.brake ? clamp(Number(input.brake), 0, 1) : 0;
    var handbrake = !!(input && input.handbrake);
    s.braking = brake > 0.1;
    s.handbrake = handbrake;

    // --- 1. Calm Thumbstick Deadzone, Expo Curve & Asymmetric Input Lerping ---
    var dz = C.steerDeadzone;
    var absIn = Math.abs(inSteer);
    var linSteer = absIn <= dz ? 0 : (inSteer - Math.sign(inSteer) * dz) / (1 - dz);
    var expo = C.steerExpo || 1.0;
    var rawSteer = linSteer === 0 ? 0 : Math.sign(linSteer) * Math.pow(Math.abs(linSteer), expo);
    s.rawSteer = rawSteer;

    // Track recent opposite-direction steering for Scandinavian flick detection
    if (s._flickTimer > 0) {
      s._flickTimer = Math.max(0, s._flickTimer - dt);
      if (s._flickTimer <= 0) s._flickSign = 0;
    }
    var scandiFlick = false;
    var flickThresh = C.driftFlickSteerThreshold;
    if (absIn >= flickThresh) {
      var curSign = inSteer > 0 ? 1 : -1;
      if (s._flickSign !== 0 && s._flickSign !== curSign && s._flickTimer > 0) {
        scandiFlick = true;
        s._flickSign = 0;
        s._flickTimer = 0;
      } else {
        s._flickSign = curSign;
        s._flickTimer = C.driftFlickWindow;
      }
    }

    var steeringAway = (rawSteer === 0) ||
                       (rawSteer * s.steer < 0) ||
                       (Math.abs(rawSteer) < Math.abs(s.steer));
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
    if (s._gearShiftTimer > 0) s._gearShiftTimer = Math.max(0, s._gearShiftTimer - dt);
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
      s._prevGas = gas;
      return s;
    }

    var maxSpd = Math.min(C.maxSpeed, (surf.maxSpeed || 58) * C.maxSpeedScale);
    var driftBias = surf.driftBias !== undefined ? surf.driftBias : 1.0;

    // --- 2. Multi-Trigger Drift Initiation & Exit Evaluation ---
    var absFwd = Math.abs(vFwd);
    var totalSpdBefore = Math.hypot(vFwd, vLat);
    var slipAngle = Math.atan2(vLat, Math.max(absFwd, 2.0)); // right drift -> vLat < 0 -> slipAngle < 0
    var absSteerIn = Math.abs(inSteer);

    var wantsHandbrakeDrift = handbrake && vFwd > C.driftMinSpeed * 0.65 && (absSteerIn > C.handbrakeSteerThreshold || s.driftDir !== 0);
    var wantsBrakeDrift = brake > 0.15 && absSteerIn > C.driftBrakeSteerThreshold && vFwd > C.driftMinSpeed;
    var wantsScandiFlick = scandiFlick && vFwd > C.driftFlickMinSpeed / clamp(driftBias, 0.8, 1.2) && brake < 0.15;
    var wantsLiftOff = (s._prevGas > 0.35 && gas < 0.18 || (gas < 0.12 && driftBias >= 0.95)) &&
                       absSteerIn > C.driftLiftOffSteerThreshold &&
                       vFwd > C.driftLiftOffMinSpeed / clamp(driftBias, 0.8, 1.2) &&
                       brake < 0.15;
    var wantsFullLock = absSteerIn > C.driftFullLockThreshold &&
                        vFwd > C.driftFullLockMinSpeed / clamp(driftBias, 0.78, 1.2) &&
                        brake < 0.15;

    var wasDrifting = s.driftDir !== 0;
    var justEnteredDrift = false;
    var inDrift = false;
    var initKind = 0; // 1=hb, 2=brake, 3=flick, 4=liftoff, 5=fulllock

    if (vFwd > C.driftHoldMinSpeed) {
      if (wasDrifting) {
        var curAlpha = -slipAngle * s.driftDir;
        var curDeg = curAlpha * RAD2DEG;
        if (curDeg > s._peakDriftDeg) s._peakDriftDeg = curDeg;

        // Straightening the stick cleanly exits the drift (or coasting with minimal steer & low angle)
        var stickStraight = absSteerIn < 0.14 && brake < 0.15 && !handbrake;
        var coastUnwound = gas < 0.12 && !handbrake && brake < 0.15 && curDeg < 11.0 && (inSteer * s.driftDir) <= 0.15;
        if (stickStraight || coastUnwound) {
          s.driftDir = 0;
          s._exitCooldown = 0.22;
          s._exitSnapTimer = 0.50;
          if (s._peakDriftDeg >= 12) {
            s._exitBoostTimer = C.driftExitBoostTime;
          }
          s._peakDriftDeg = 0;
          inDrift = false;
        } else if (curAlpha < -0.16 && (steer * s.driftDir) < -0.28) {
          // Clean S-curve transition into opposite-direction drift
          s.driftDir = -s.driftDir;
          s._peakDriftDeg = 0;
          s._targetAlphaSmooth = C.driftSlipAngle * DEG2RAD;
          inDrift = true;
        } else {
          inDrift = true;
        }
      } else if (wantsHandbrakeDrift || wantsBrakeDrift || (s._exitCooldown <= 0 && (wantsScandiFlick || wantsLiftOff || wantsFullLock))) {
        var initDir = inSteer !== 0 ? (inSteer > 0 ? 1 : -1) : (slipAngle < 0 ? 1 : -1);
        s.driftDir = initDir;
        s._peakDriftDeg = 0;
        s._exitSnapTimer = 0;
        s._exitBoostTimer = 0;
        s._targetAlphaSmooth = C.driftSlipAngle * DEG2RAD;
        s._alphaRateSmooth = 0;
        inDrift = true;
        justEnteredDrift = true;
        initKind = wantsHandbrakeDrift ? 1 : wantsBrakeDrift ? 2 : wantsScandiFlick ? 3 : wantsLiftOff ? 4 : 5;
      }
    } else {
      s.driftDir = 0;
      s._peakDriftDeg = 0;
    }

    // Immediate rear-end step-out on drift initiation (reaches >20 deg within ~0.35-0.5s)
    if (justEnteredDrift) {
      var kickMul = initKind === 1 ? C.handbrakeEntryKick :
                    initKind === 2 ? 1.0 :
                    initKind === 3 ? 1.05 :
                    initKind === 4 ? 0.88 : 0.80;
      s.yawRate += s.driftDir * C.driftEntryKick * kickMul;
      var kickLat = -s.driftDir * totalSpdBefore * C.driftEntryLatFrac * kickMul;
      if ((s.driftDir > 0 && vLat > kickLat) || (s.driftDir < 0 && vLat < kickLat)) {
        vLat = kickLat;
        vFwd = Math.sqrt(Math.max(1.0, totalSpdBefore * totalSpdBefore - vLat * vLat));
      }
    }

    var targetBlend = inDrift ? 1 : 0;
    var blendRate = inDrift ? 16.0 : 9.5;
    s.driftBlend += (targetBlend - s.driftBlend) * (1 - Math.exp(-blendRate * dt));
    if (s.driftBlend < 0.01 && !inDrift) s.driftBlend = 0;

    // --- 3. 5-Gear Progressive Longitudinal Forces ---
    var speedRatio = clamp(vFwd / maxSpd, 0, 1.25);
    var wantGear = s.gear || 1;
    while (wantGear < 5 && speedRatio > GEAR_THRESHOLDS[wantGear - 1]) wantGear++;
    while (wantGear > 1 && speedRatio < GEAR_THRESHOLDS[wantGear - 2] - 0.045) wantGear--;
    if (wantGear > s.gear && gas > 0.25 && vFwd > 4) {
      s._gearShiftTimer = C.gearShiftCutTime;
    }
    s.gear = wantGear;
    var gLow = wantGear === 1 ? 0 : GEAR_THRESHOLDS[wantGear - 2];
    var gHigh = GEAR_THRESHOLDS[wantGear - 1];
    s.rpmNorm = clamp((speedRatio - gLow) / Math.max(0.08, gHigh - gLow), 0.12, 1.0);

    var isDriftBraking = brake > 0.15 && (wantsBrakeDrift || (inDrift && absSteerIn > 0.30));
    if (gas > 0) {
      var shiftMul = s._gearShiftTimer > 0 ? C.gearShiftCutMul : 1.0;
      var torque = C.acceleration * (1 - C.accelHighSpeedTaper * Math.pow(speedRatio, 0.72));
      var driftPush = 1 - s.driftBlend * 0.08;
      vFwd += gas * Math.max(C.accelMinTorque, torque) * shiftMul * driftPush * dt;
    }
    if (brake > 0) {
      if (isDriftBraking) {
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

    // Rolling drag (scaled for 13-14s top speed build) + brief water splash drag
    var effDrag = (surf.drag || 0.19) * C.dragScale + (s.waterSplashTimer > 0 && surf.splashDrag ? surf.splashDrag * 1.15 : 0);
    vFwd -= vFwd * effDrag * dt;
    if (Math.abs(vFwd) > maxSpd) {
      vFwd += (Math.sign(vFwd) * maxSpd - vFwd) * (1 - Math.exp(-4.5 * dt));
    }

    // --- 4. Speed-Sensitive Steering & Drift-Assist Angle Control ---
    absFwd = Math.abs(vFwd);
    var lowSpeedRamp = clamp(absFwd / 5.5, 0, 1);
    var highSpeedScale = Math.max(C.minHighSpeedSteer, 1 / (1 + Math.max(0, absFwd - 13) * C.highSpeedSteerFade));
    var dirSign = vFwd >= -0.4 ? 1 : -1;

    var momentumX = fx * vFwd + rx * vLat;
    var momentumY = fy * vFwd + ry * vLat;

    var gripYaw = steer * dirSign * lowSpeedRamp * highSpeedScale * C.turnSpeed;
    var targetYaw = gripYaw;
    var counterSteerAmt = 0;

    if (s.driftBlend > 0.01 && s.driftDir !== 0 && absFwd > 2.5) {
      var dDir = s.driftDir;
      var dGrip = surf.driftGrip !== undefined ? surf.driftGrip : C.driftGrip;
      var alpha = -slipAngle * dDir; // positive when tail is out in drift direction
      var rawAlphaRate = (alpha - s._prevAlpha) / dt;
      s._alphaRateSmooth += (clamp(rawAlphaRate, -6, 6) - s._alphaRateSmooth) * (1 - Math.exp(-18 * dt));
      s._prevAlpha = alpha;

      // Use linear stick position inside drift so stick maps predictably to target slip angle (15-50 deg)
      var driftStick = linSteer;
      var steerRel = driftStick * dDir; // >0 = steering into turn, <0 = counter-steering
      counterSteerAmt = steerRel < 0 ? clamp(-steerRel, 0, 1) : 0;

      var biasClamp = clamp(driftBias, 0.90, 1.12);
      var minRad = C.driftMinSlipAngle * DEG2RAD;
      var counterRad = C.driftCounterSlipAngle * DEG2RAD * biasClamp;
      var midRad = C.driftSlipAngle * DEG2RAD * biasClamp;
      var deepRad = C.driftDeepSlipAngle * DEG2RAD * biasClamp;
      var maxSafeRad = C.driftMaxSafeAngle * DEG2RAD;

      // Map stick smoothly across 15..50 deg:
      // - steerRel in [0, +1]: midRad (30 deg) -> deepRad (46 deg, or ~50 deg with HB)
      // - steerRel in [-0.5, 0]: counterRad (24 deg) -> midRad (30 deg)
      // - steerRel in [-1, -0.5]: minRad (16 deg) -> counterRad (24 deg)
      var rawTargetAlpha;
      if (steerRel >= 0) {
        var deepMul = handbrake ? C.handbrakeSlipBonus : (isDriftBraking ? 1.05 : 1.0);
        rawTargetAlpha = lerp(midRad, Math.min(maxSafeRad, deepRad * deepMul), steerRel);
      } else if (steerRel >= -0.5) {
        rawTargetAlpha = lerp(midRad, counterRad, -steerRel * 2.0);
      } else {
        rawTargetAlpha = lerp(counterRad, minRad, (-steerRel - 0.5) * 2.0);
      }

      // Throttle sustains/extends slip angle; easing off gas gently reduces angle toward straightening
      if (gas > 0.25) {
        rawTargetAlpha += C.driftThrottleSlipBonus * DEG2RAD * ((gas - 0.25) / 0.75);
      } else if (!handbrake && brake < 0.15) {
        rawTargetAlpha = Math.max(minRad * 0.65, rawTargetAlpha - C.driftCoastSlipDrop * DEG2RAD * (1 - gas / 0.25));
      }

      rawTargetAlpha = clamp(rawTargetAlpha, 8 * DEG2RAD, maxSafeRad - 0.04);

      // Smooth target slew eliminates twitchy oscillation when modulating stick
      if (s._targetAlphaSmooth <= 0) s._targetAlphaSmooth = rawTargetAlpha;
      s._targetAlphaSmooth += (rawTargetAlpha - s._targetAlphaSmooth) * (1 - Math.exp(-C.driftTargetSlew * dt));
      var targetAlpha = s._targetAlphaSmooth;

      // Soft anti-spin ceiling prevents spinning past 90 deg
      if (alpha > maxSafeRad) {
        targetAlpha = Math.min(targetAlpha, maxSafeRad - 0.08);
      }

      // Corner carving rate matched to driftGrip
      var speedNorm = clamp(absFwd / 32, 0.30, 1.15);
      var arcMod = clamp(1.0 + steerRel * 0.28, 0.65, 1.32);
      var gripMod = steerRel >= 0 ? lerp(1.0, 1.30, steerRel) : lerp(1.0, 0.40, -steerRel);
      var velTurnRate = dDir * (dGrip * gripMod * Math.sin(clamp(alpha, 0.05, 1.05)) * 0.70 + clamp(alpha, 0.05, 0.85) * C.driftTurnAuthority * 0.34 * speedNorm) * arcMod;

      // Critically damped PD angle stabilizer holds visual heading cleanly at targetAlpha
      var angleErr = targetAlpha - alpha;
      var stabYaw = dDir * (angleErr * C.driftAssistStrength - s._alphaRateSmooth * C.driftAssistDamping);

      // Strong anti-spin restoring torque past safe ceiling
      if (alpha > maxSafeRad) {
        stabYaw -= dDir * (alpha - maxSafeRad) * 18.0;
      }

      var driftYaw = clamp(velTurnRate + stabYaw, -3.8, 3.8);
      targetYaw = lerp(gripYaw, driftYaw, s.driftBlend);
    } else {
      s._prevAlpha = 0;
      s._alphaRateSmooth = 0;
      s._targetAlphaSmooth = 0;
    }

    s.yawRate += (targetYaw - s.yawRate) * (1 - Math.exp(-15.5 * dt));
    s.heading = wrapAngle(s.heading + s.yawRate * dt);

    // --- 5. Re-project velocity onto new heading & apply lateral tire grip ---
    fx = Math.sin(s.heading);
    fy = -Math.cos(s.heading);
    rx = Math.cos(s.heading);
    ry = Math.sin(s.heading);

    vFwd = momentumX * fx + momentumY * fy;
    vLat = momentumX * rx + momentumY * ry;

    var baseGrip = surf.grip !== undefined ? surf.grip : C.normalGrip;
    var slideGrip = surf.driftGrip !== undefined ? surf.driftGrip : C.driftGrip;
    var latGrip = lerp(baseGrip, slideGrip, s.driftBlend);

    if (handbrake && s.driftBlend > 0.1) {
      latGrip *= C.handbrakeRearGrip;
    }

    if (s.driftBlend > 0.1 && counterSteerAmt > 0) {
      latGrip *= lerp(1.0, 0.45, counterSteerAmt);
    } else if (s.driftBlend > 0.1 && s.driftDir !== 0 && (linSteer * s.driftDir) > 0) {
      latGrip *= lerp(1.0, 1.32, clamp(linSteer * s.driftDir, 0, 1));
    }

    if (s._exitSnapTimer > 0 && !inDrift) {
      latGrip = Math.max(latGrip, C.driftExitSnapGrip);
    }

    vLat *= Math.exp(-latGrip * dt);

    if (s.driftBlend > 0.25 && gas > 0.3 && s.driftDir !== 0 && vFwd > C.driftHoldMinSpeed) {
      var curAlphaPost = -Math.atan2(vLat, Math.max(Math.abs(vFwd), 2.0)) * s.driftDir;
      var maxSafePost = C.driftMaxSafeAngle * DEG2RAD;
      if (curAlphaPost < maxSafePost - 0.12) {
        var kickScale = clamp(1 - curAlphaPost / maxSafePost, 0.15, 1.0);
        vLat -= s.driftDir * gas * C.driftThrottleKick * driftBias * kickScale * dt;
      }
    }

    if (Math.abs(vLat) > 0.4 && Math.abs(vFwd) > 2) {
      var slipDrag = surf.slipDrag !== undefined ? surf.slipDrag : 0.12;
      var slipRatio = clamp(Math.abs(vLat) / Math.max(Math.abs(vFwd), 6), 0, 1.2);
      vFwd -= vFwd * slipDrag * slipRatio * (1 - 0.40 * counterSteerAmt) * dt;
    }

    var finalSpd = Math.hypot(vFwd, vLat);
    if (finalSpd > maxSpd) {
      var capScale = maxSpd / finalSpd;
      vFwd *= capScale;
      vLat *= capScale;
    }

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
    s._prevGas = gas;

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
