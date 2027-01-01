/* Castle Maps — Reusable Arcade Drift & Car Physics Module (castle-carphysics.js)
 *
 * Zero-allocation arcade-rally slip-angle physics with counter-steer drift assist
 * and angle stabilization (Art of Rally / Forza Horizon style, tuned for touch & keys).
 * Shared by CastleRally (rally stages) and CastleDrive (3D free-roam).
 *
 * STABLE PUBLIC API (window.CastleCarPhysics, also CommonJS module.exports):
 *   CastleCarPhysics.VERSION                   -> '1.0.0'
 *   CastleCarPhysics.SURFACES                  -> preset map: gravel, tarmac, water, offtrack, city, wet, snow
 *   CastleCarPhysics.DEFAULT_CONFIG            -> default car tuning parameters
 *   CastleCarPhysics.create(config?)           -> CarInstance { step, reset, state, config }
 *   CastleCarPhysics.createState(init?)        -> plain State object
 *   CastleCarPhysics.step(state, dt, input, surface, config?) -> state (in-place, zero GC)
 *
 * CarInstance:
 *   car.step(dt, input, surface) -> state
 *   car.reset(init?)             -> state
 *   car.state                    -> live State object
 *   car.config                   -> merged config object
 *
 * Coordinate convention:
 *   +x = East, +y = South, heading = 0 is North (0, -1), heading = +PI/2 is East (+1, 0).
 *   Forward = (sin(heading), -cos(heading)), Right = (cos(heading), sin(heading)).
 *
 * Input:   { steer: -1..1, gas: 0..1, brake: 0..1, handbrake: boolean }
 * Surface: preset name string OR { grip, driftGrip, drag, maxSpeed, driftBias?, slipDrag?, splashDrag?, label? }
 *
 * State output fields:
 *   x, y, vx, vy, heading, yawRate, speed (m/s), speedMph,
 *   vFwd, vLat, steer (smoothed -1..1), rawSteer (-1..1),
 *   slipAngle (rad, signed), driftAngleDeg (deg, >= 0),
 *   drifting (bool), driftDir (-1|0|1), driftBlend (0..1), counterSteer (0..1),
 *   braking (bool), handbrake (bool), airborne (bool),
 *   accelLong (m/s^2), accelLat (m/s^2), wheelSpin (0..1),
 *   surface (string), waterSplashTimer (s)
 */
(function(root) {
  'use strict';

  var VERSION = '1.0.0';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  var SURFACES = {
    gravel:   { id: 'gravel',   grip: 6.2,  driftGrip: 2.35, drag: 0.19, maxSpeed: 58, driftBias: 1.00, slipDrag: 0.18, splashDrag: 0,    label: 'GRAVEL' },
    tarmac:   { id: 'tarmac',   grip: 10.6, driftGrip: 3.60, drag: 0.14, maxSpeed: 64, driftBias: 0.78, slipDrag: 0.22, splashDrag: 0,    label: 'TARMAC' },
    water:    { id: 'water',    grip: 4.8,  driftGrip: 2.25, drag: 0.24, maxSpeed: 54, driftBias: 1.05, slipDrag: 0.22, splashDrag: 0.28, label: 'WATER'  },
    offtrack: { id: 'offtrack', grip: 3.8,  driftGrip: 1.95, drag: 0.62, maxSpeed: 36, driftBias: 1.10, slipDrag: 0.30, splashDrag: 0,    label: 'ROUGH'  },
    city:     { id: 'city',     grip: 9.8,  driftGrip: 3.35, drag: 0.15, maxSpeed: 72, driftBias: 0.85, slipDrag: 0.20, splashDrag: 0,    label: 'ROAD'   },
    wet:      { id: 'wet',      grip: 7.0,  driftGrip: 2.55, drag: 0.18, maxSpeed: 60, driftBias: 1.05, slipDrag: 0.18, splashDrag: 0.04, label: 'WET'    },
    snow:     { id: 'snow',     grip: 4.4,  driftGrip: 1.85, drag: 0.22, maxSpeed: 52, driftBias: 1.18, slipDrag: 0.16, splashDrag: 0,    label: 'SNOW'   }
  };

  var DEFAULT_CONFIG = {
    accel: 27.0,              // m/s^2 launch acceleration
    reverseAccel: 13.0,       // m/s^2 reverse acceleration
    brakeDecel: 34.0,         // m/s^2 footbrake deceleration
    handbrakeDecel: 11.5,     // m/s^2 handbrake longitudinal scrub
    maxReverseSpeed: 15.0,    // m/s
    maxSpeedScale: 1.0,       // multiplier on surface.maxSpeed
    steerRateIn: 11.5,        // rad-equiv/s touch-friendly turn-in smoothing
    steerRateOut: 16.0,       // rad-equiv/s crisp centering & counter-steer response
    baseYawRate: 2.35,        // rad/s peak grip yaw rate
    highSpeedSteerFade: 0.013,// reduces twitchiness smoothly at high speed
    driftEntrySpeed: 10.5,    // m/s minimum forward speed to initiate drift
    driftHoldMinSpeed: 6.5,   // m/s below this drift exits cleanly
    driftTargetSteerIn: 0.68, // rad (~39 deg) target drift angle when steering into corner
    driftTargetNeutral: 0.40, // rad (~23 deg) target drift angle on throttle neutral
    driftTargetCounter: 0.34, // rad (~19.5 deg) held angle at mid counter-steer
    driftMaxSafeAngle: 0.90,  // rad (~51.5 deg) soft ceiling before anti-spin kicks in
    driftKp: 6.4,             // angle stabilizer proportional gain
    driftKd: 1.65,            // angle stabilizer damping gain
    driftTurnAuthority: 1.95, // how strongly drift angle carves the corner trajectory
    driftThrottleKick: 4.4,   // extra tail-out drive on throttle in loose surfaces
    airDrag: 0.055,           // aerodynamic drag while airborne
    airYawDamp: 1.9           // yaw damping while airborne
  };

  function mergeConfig(cfg) {
    var out = {};
    var k;
    for (k in DEFAULT_CONFIG) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_CONFIG, k)) out[k] = DEFAULT_CONFIG[k];
    }
    if (cfg) {
      for (k in cfg) {
        if (Object.prototype.hasOwnProperty.call(cfg, k) && cfg[k] !== undefined) out[k] = cfg[k];
      }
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
      _exitCooldown: 0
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
    s.speedMph = s.speed * 2.23694;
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
    return s;
  }

  function step(s, dt, inp, surface, cfg) {
    if (dt <= 0) return s;
    var C = cfg || DEFAULT_CONFIG;
    var surf = resolveSurface(surface);
    var surfId = surf.id || (typeof surface === 'string' ? surface : 'gravel');
    var prevSurfId = s._prevSurface;
    s.surface = surfId;

    var rawSteer = clamp((inp && inp.steer) || 0, -1, 1);
    var gas = clamp((inp && inp.gas) || 0, 0, 1);
    var brake = clamp((inp && inp.brake) || 0, 0, 1);
    var handbrake = !!(inp && inp.handbrake);
    s.rawSteer = rawSteer;
    s.braking = brake > 0.05 || handbrake;
    s.handbrake = handbrake;

    // Asymmetric touch-friendly steering smoothing:
    // crisp when returning toward center or counter-steering, smooth on turn-in.
    var steeringAway = (Math.abs(rawSteer) < Math.abs(s.steer)) || (rawSteer * s.steer < 0);
    var steerRate = steeringAway ? C.steerRateOut : C.steerRateIn;
    s.steer += (rawSteer - s.steer) * (1 - Math.exp(-steerRate * dt));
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

    // Water splash brief drag impulse (~12% momentary speed scrub on entry, not a bog-down)
    if (surf.splashDrag && surf.splashDrag > 0 && prevSurfId !== surfId && !s.airborne) {
      s.waterSplashTimer = 0.42;
      var entryScrub = 1 - surf.splashDrag * 0.45;
      vFwd *= entryScrub;
      vLat *= entryScrub;
    }
    if (s.waterSplashTimer > 0) {
      s.waterSplashTimer = Math.max(0, s.waterSplashTimer - dt);
    }
    if (s._exitCooldown > 0) {
      s._exitCooldown = Math.max(0, s._exitCooldown - dt);
    }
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
      s.speedMph = s.speed * 2.23694;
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

    var maxSpd = (surf.maxSpeed || 58) * C.maxSpeedScale;
    var driftBias = surf.driftBias !== undefined ? surf.driftBias : 1.0;

    // --- 1. Longitudinal forces (gas, brake, handbrake, rolling/splash drag) ---
    if (gas > 0) {
      var speedRatio = clamp(vFwd / maxSpd, 0, 1.25);
      // Punchy torque curve that pulls strongly through mid-range
      var torque = C.accel * (1 - 0.54 * speedRatio);
      // Slightly less longitudinal push during deep drifts so car doesn't rocket sideways
      var driftPush = 1 - s.driftBlend * 0.14;
      vFwd += gas * Math.max(3.2, torque) * driftPush * dt;
    }
    if (brake > 0) {
      if (vFwd > 1.2) {
        vFwd = Math.max(0, vFwd - brake * C.brakeDecel * dt);
      } else {
        vFwd = Math.max(-C.maxReverseSpeed, vFwd - brake * C.reverseAccel * dt);
      }
    }
    if (handbrake && vFwd > 1.5) {
      vFwd = Math.max(0, vFwd - C.handbrakeDecel * dt);
    }

    // Rolling + brief splash drag
    var effDrag = (surf.drag || 0.19) + (s.waterSplashTimer > 0 && surf.splashDrag ? surf.splashDrag * 1.15 : 0);
    vFwd -= vFwd * effDrag * dt;
    if (Math.abs(vFwd) > maxSpd) {
      vFwd += (Math.sign(vFwd) * maxSpd - vFwd) * (1 - Math.exp(-3.5 * dt));
    }

    // --- 2. Slip angle & drift state evaluation ---
    var absFwd = Math.abs(vFwd);
    var slipAngle = Math.atan2(vLat, Math.max(absFwd, 2.0)); // right turn -> vLat < 0 -> slipAngle < 0
    var absSlip = Math.abs(slipAngle);

    // Speed-dependent steering authority
    var lowSpeedRamp = clamp(absFwd / 6.0, 0, 1);
    var highSpeedScale = 1 / (1 + Math.max(0, absFwd - 14) * C.highSpeedSteerFade);
    var dirSign = vFwd >= -0.4 ? 1 : -1;

    // Determine whether we are initiating or sustaining a drift
    var wantsHandbrakeDrift = handbrake && vFwd > C.driftEntrySpeed * 0.72 && (Math.abs(steer) > 0.10 || s.driftDir !== 0);
    var wantsBrakeDrift = brake > 0.22 && Math.abs(steer) > 0.32 && vFwd > C.driftEntrySpeed * 1.15;
    var flickSpeed = surfId === 'tarmac' || surfId === 'city' ? C.driftEntrySpeed * 2.15 : C.driftEntrySpeed * 1.45;
    var wantsFlickDrift = Math.abs(steer) > 0.58 && vFwd > flickSpeed && gas > 0.25;
    var hasDriftSlip = absSlip > 0.135 && vFwd > C.driftHoldMinSpeed;

    var inDrift = false;
    if (vFwd > C.driftHoldMinSpeed) {
      if (s.driftDir !== 0) {
        // Already drifting: stay in drift until angle unwinds cleanly or speed drops
        var curAlpha = -slipAngle * s.driftDir;
        var steerRelNow = steer * s.driftDir;
        // Exit if angle is small and player isn't actively kicking tail out
        if (curAlpha < 0.075 && !wantsHandbrakeDrift && steerRelNow <= 0.25) {
          s.driftDir = 0;
          s._exitCooldown = 0.22;
          inDrift = false;
        } else if (curAlpha < -0.14) {
          // Transitioned cleanly into opposite-direction drift (Scandinavian flick / S-curve!)
          s.driftDir = -s.driftDir;
          inDrift = true;
        } else {
          inDrift = true;
        }
      } else if (wantsHandbrakeDrift || ((s._exitCooldown <= 0) && (wantsBrakeDrift || wantsFlickDrift || hasDriftSlip))) {
        // Initiate drift in the direction of steer (or existing slip)
        if (Math.abs(steer) > 0.12) {
          s.driftDir = steer > 0 ? 1 : -1;
          inDrift = true;
        } else if (absSlip > 0.15) {
          s.driftDir = slipAngle < 0 ? 1 : -1;
          inDrift = true;
        }
      }
    } else {
      s.driftDir = 0;
    }

    var targetBlend = inDrift ? 1 : 0;
    var blendRate = inDrift ? 10.5 : 7.0;
    s.driftBlend += (targetBlend - s.driftBlend) * (1 - Math.exp(-blendRate * dt));
    if (s.driftBlend < 0.01 && !inDrift) s.driftBlend = 0;

    // --- 3. Yaw dynamics: Grip mode vs Assisted Drift mode ---
    var momentumX = fx * vFwd + rx * vLat;
    var momentumY = fy * vFwd + ry * vLat;

    var gripYaw = steer * dirSign * lowSpeedRamp * highSpeedScale * C.baseYawRate;
    var targetYaw = gripYaw;
    var counterSteerAmt = 0;

    if (s.driftDir !== 0 && s.driftBlend > 0.02) {
      var dDir = s.driftDir;
      // Positive drift angle alpha (rad) in the current drift direction
      var alpha = -slipAngle * dDir;
      var alphaRate = (alpha - s._prevAlpha) / dt;
      s._prevAlpha = alpha;

      // steerRel > 0: steering deeper into the corner
      // steerRel < 0: counter-steering to hold/control/exit the drift
      var steerRel = steer * dDir;
      counterSteerAmt = steerRel < 0 ? clamp(-steerRel, 0, 1) : 0;

      // Compute target drift angle from player's steering & throttle:
      // - Steering into corner (+1) -> deep dramatic angle (~39°, or ~46° with handbrake)
      // - Neutral (0) on gas        -> natural mid-angle (~23°), off gas -> gently unwinds (~10°)
      // - Mid counter-steer (-0.5)  -> holds a sweet controllable drift (~22°-28°)
      // - Full counter-steer (-1.0) -> smoothly unwinds toward ~3° for clean straight exit
      var targetAlpha;
      if (steerRel >= 0) {
        var baseNeu = lerp(0.18, C.driftTargetNeutral, clamp(gas + (handbrake ? 0.5 : 0), 0, 1));
        var maxIn = C.driftTargetSteerIn * (handbrake ? 1.18 : 1.0) * clamp(driftBias, 0.85, 1.15);
        targetAlpha = lerp(baseNeu, maxIn, steerRel);
      } else {
        var cs = -steerRel; // 0..1 counter-steer magnitude
        if (cs <= 0.65) {
          // Counter-steer sweet spot: smoothly holds drift angle around 20°–30°!
          var holdMid = lerp(0.16, C.driftTargetCounter * clamp(driftBias, 0.9, 1.12), clamp(gas * 0.85 + 0.25, 0, 1));
          var neuA = lerp(0.18, C.driftTargetNeutral, clamp(gas, 0, 1));
          targetAlpha = lerp(neuA, holdMid, cs / 0.65);
        } else {
          // Strong counter-steer (0.65..1.0): smoothly unwinds angle for crisp exit
          var holdEdge = lerp(0.16, C.driftTargetCounter * clamp(driftBias, 0.9, 1.12), clamp(gas * 0.85 + 0.25, 0, 1));
          var exitT = (cs - 0.65) / 0.35;
          targetAlpha = lerp(holdEdge, 0.04, exitT);
        }
      }

      // Soft anti-spin ceiling: prevents accidental spin-outs unless severely overdone
      if (alpha > C.driftMaxSafeAngle) {
        targetAlpha = Math.min(targetAlpha, C.driftMaxSafeAngle - 0.08);
      }

      // Trajectory curvature rate: while drifting at angle alpha, the car carves the corner in dDir
      var speedNorm = clamp(absFwd / 36, 0.25, 1.15);
      // Counter-steering widens the arc slightly; steering in tightens the arc
      var arcMod = clamp(1.0 + steerRel * 0.34, 0.58, 1.38);
      var cornerYaw = dDir * clamp(alpha, 0.05, 0.85) * C.driftTurnAuthority * speedNorm * arcMod;

      // PD angle stabilizer keeps nose locked smoothly onto targetAlpha relative to velocity
      var angleErr = targetAlpha - alpha;
      var stabYaw = dDir * (angleErr * C.driftKp - clamp(alphaRate, -6, 6) * C.driftKd);

      // Extra anti-spin restoring torque if angle pushes past safe ceiling
      if (alpha > C.driftMaxSafeAngle) {
        stabYaw -= dDir * (alpha - C.driftMaxSafeAngle) * 14.0;
      }

      var driftYaw = clamp(cornerYaw + stabYaw, -3.6, 3.6);
      targetYaw = lerp(gripYaw, driftYaw, s.driftBlend);
    } else {
      s._prevAlpha = 0;
    }

    s.yawRate += (targetYaw - s.yawRate) * (1 - Math.exp(-15.0 * dt));
    s.heading = wrapAngle(s.heading + s.yawRate * dt);

    // --- 4. Re-project velocity onto new heading & apply lateral tire grip ---
    fx = Math.sin(s.heading);
    fy = -Math.cos(s.heading);
    rx = Math.cos(s.heading);
    ry = Math.sin(s.heading);

    // In grip mode, tires redirect momentum tightly; in drift mode, momentum carries sideways naturally
    var momKeep = lerp(0.72, 0.94, s.driftBlend);
    vFwd = lerp(vFwd, momentumX * fx + momentumY * fy, momKeep);
    vLat = lerp(vLat, momentumX * rx + momentumY * ry, momKeep);

    // Lateral tire force: lower during handbrake/drift so slides hold smoothly, high in grip
    var baseGrip = surf.grip || 6.2;
    var dGrip = surf.driftGrip || 2.35;
    var latGrip = lerp(baseGrip, dGrip, s.driftBlend);
    if (handbrake) latGrip *= 0.58;
    // When full counter-steering to exit, gently boost grip so exit feels crisp
    if (counterSteerAmt > 0.72) {
      latGrip *= lerp(1.0, 1.45, (counterSteerAmt - 0.72) / 0.28);
    }
    vLat *= Math.exp(-latGrip * dt);

    // Subtle rally throttle-out kick when initiating/holding drift on gas
    if (s.driftDir !== 0 && gas > 0.25 && vFwd > 10) {
      var kickScale = (handbrake ? 1.35 : 1.0) * driftBias * (1 - counterSteerAmt * 0.65);
      // Kick vLat in -driftDir (remember: right drift dDir=+1 has vLat < 0)
      vLat -= s.driftDir * C.driftThrottleKick * gas * kickScale * dt;
    }

    // Mild cornering scrub proportional to slip angle so speed feels physical without bogging down
    var newSlip = Math.atan2(vLat, Math.max(Math.abs(vFwd), 2.0));
    var slipDrag = surf.slipDrag !== undefined ? surf.slipDrag : 0.18;
    vFwd *= Math.exp(-Math.abs(newSlip) * slipDrag * dt);

    // Reconstruct world velocity & integrate position
    s.vx = fx * vFwd + rx * vLat;
    s.vy = fy * vFwd + ry * vLat;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    // --- 5. Output telemetry for rendering, camera, smoke & audio ---
    s.vFwd = vFwd;
    s.vLat = vLat;
    s.speed = Math.hypot(s.vx, s.vy);
    s.speedMph = s.speed * 2.23694;
    s.slipAngle = Math.atan2(vLat, Math.max(Math.abs(vFwd), 1.5));
    s.driftAngleDeg = Math.abs(s.slipAngle) * (180 / Math.PI);
    s.drifting = s.driftBlend > 0.35 && s.driftAngleDeg > 7.5 && vFwd > C.driftHoldMinSpeed;
    s.counterSteer = counterSteerAmt;

    // Smoothed accelerations for camera lag, pitch, and body roll
    var rawAccLong = (vFwd - prevVFwd) / dt;
    var rawAccLat = (vLat - prevVLat) / dt + s.yawRate * vFwd;
    var accSmooth = 1 - Math.exp(-10 * dt);
    s.accelLong += (clamp(rawAccLong, -35, 35) - s.accelLong) * accSmooth;
    s.accelLat += (clamp(rawAccLat, -35, 35) - s.accelLat) * accSmooth;

    s.wheelSpin = clamp((Math.abs(vLat) / 10) + (handbrake && s.speed > 5 ? 0.65 : 0) + (gas > 0.7 && s.drifting ? 0.3 : 0), 0, 1);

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
