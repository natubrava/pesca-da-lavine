/**
 * Gerstner Wave parameters for synchronized ocean physics
 */
const WAVES = [
  { dirX: 0.8, dirZ: 0.6, freq: 0.06, amp: 0.42, speed: 1.6 },
  { dirX: -0.6, dirZ: 0.8, freq: 0.12, amp: 0.18, speed: 2.2 },
  { dirX: 0.35, dirZ: -0.92, freq: 0.24, amp: 0.08, speed: 3.1 }
];

/**
 * Calculates exact Gerstner ocean wave height at world position (x, z) at time
 */
export function getWaveHeight(x, z, time) {
  let height = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i];
    const dot = (x * w.dirX + z * w.dirZ) * w.freq;
    const phase = dot + time * w.speed;
    height += Math.sin(phase) * w.amp;
  }
  return height;
}

/**
 * Navigation - Boat physics, hydrodynamics, 4-point wave buoyancy, and PC keyboard controls
 */
export const PROPULSION_MODE = {
  OFF: 'off',
  ENGINE: 'engine',
  ROWING: 'rowing'
};

export function getSteeringTilt(beta, gamma, orientationAngle = 0) {
  if (orientationAngle === 90) return beta;
  if (orientationAngle === 270 || orientationAngle === -90) {
    return beta === null ? null : -beta;
  }
  return gamma;
}

/**
 * Navigation - Boat physics, hydrodynamics, 4-point wave buoyancy, and PC keyboard controls
 */
export class Navigation {
  constructor(audioSynthesizer) {
    this.audio = audioSynthesizer;

    // Boat state
    this.x = 0;
    this.z = 0;
    this.heading = 0; // angle in radians
    this.speed = 0;
    this.maxSpeed = 10.5; // child-friendly cruise speed for engine
    this.rowingMaxSpeed = 5.2; // relaxed automatic rowing speed
    this.steeringAngle = 0; // -1 (full left) to +1 (full right)
    this.rollAngle = 0; // tilt during turns
    this.pitchAngle = 0;

    // Drift / Inertia
    this.driftVelX = 0;
    this.driftVelZ = 0;

    // Mechanics & Propulsion
    this.propulsionMode = PROPULSION_MODE.OFF;
    this.isAnchorDropped = false;

    // Gyroscope / DeviceOrientation
    this.gyroAvailable = false;
    this.sensorListening = false;
    this.pendingCalibration = true;
    this.baselineTilt = 0;
    this.rawTilt = 0;
    this.filteredTilt = 0;
    this.alphaFilter = 0.12;
    this.onGyroStatus = null;

    // Automatic rowing cadence
    this.rowStrokeTimer = 0;
    this.rowPulse = 0;

    // Manual Touch / Keyboard steering
    this.touchSteer = 0;
    this.keys = {
      up: false,
      down: false,
      left: false,
      right: false
    };

    this.initKeyboard();
  }

  get isEngineRunning() {
    return this.propulsionMode === PROPULSION_MODE.ENGINE;
  }

  get isRowingActive() {
    return this.propulsionMode === PROPULSION_MODE.ROWING;
  }

  async enableSensors() {
    if (!window.DeviceOrientationEvent) {
      this.onGyroStatus?.('blocked');
      return 'blocked';
    }

    try {
      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        const permission = await window.DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') {
          this.onGyroStatus?.('blocked');
          return 'blocked';
        }
      }

      if (!this.sensorListening) {
        window.addEventListener('deviceorientation', (event) => this.handleOrientation(event), true);
        this.sensorListening = true;
      }
      this.pendingCalibration = true;
      return 'waiting';
    } catch (_) {
      this.onGyroStatus?.('blocked');
      return 'blocked';
    }
  }

  handleOrientation(event) {
    const angle = screen.orientation?.angle ?? window.orientation ?? 0;
    const tilt = getSteeringTilt(event.beta, event.gamma, angle);

    if (tilt === null || !Number.isFinite(tilt)) return;

    this.rawTilt = tilt;
    if (this.pendingCalibration || !this.gyroAvailable) {
      this.baselineTilt = tilt;
      this.pendingCalibration = false;
    }

    if (!this.gyroAvailable) {
      this.gyroAvailable = true;
      this.onGyroStatus?.('ready');
    }
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') {
        this.keys.up = true;
        if (this.propulsionMode === PROPULSION_MODE.OFF && !this.isAnchorDropped) {
          this.toggleEngine();
        }
      }
      if (code === 'KeyS' || code === 'ArrowDown') this.keys.down = true;
      if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = true;

      if (code === 'Space') {
        e.preventDefault();
        this.toggleAnchor();
      }
      if (code === 'KeyE' || code === 'Enter') {
        e.preventDefault();
        this.toggleEngine();
      }
      if (code === 'KeyR') {
        e.preventDefault();
        this.toggleRowing();
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') this.keys.up = false;
      if (code === 'KeyS' || code === 'ArrowDown') this.keys.down = false;
      if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = false;
    });
  }

  calibrateGyro() {
    this.baselineTilt = this.rawTilt;
    this.pendingCalibration = !this.gyroAvailable;
    this.filteredTilt = 0;
    this.touchSteer = 0;
  }

  toggleEngine() {
    if (this.propulsionMode === PROPULSION_MODE.ENGINE) {
      this.propulsionMode = PROPULSION_MODE.OFF;
      this.audio.stopEngine();
    } else {
      this.propulsionMode = PROPULSION_MODE.ENGINE;
      this.audio.startEngine();
    }
    return this.propulsionMode;
  }

  toggleRowing() {
    if (this.propulsionMode === PROPULSION_MODE.ENGINE) {
      this.audio.stopEngine();
    }

    if (this.propulsionMode === PROPULSION_MODE.ROWING) {
      this.propulsionMode = PROPULSION_MODE.OFF;
    } else {
      this.propulsionMode = PROPULSION_MODE.ROWING;
      this.rowStrokeTimer = 0;
    }
    return this.propulsionMode;
  }

  toggleAnchor() {
    this.isAnchorDropped = !this.isAnchorDropped;
    this.audio.playAnchor();
    return this.isAnchorDropped;
  }

  setTouchSteer(value) {
    this.touchSteer = value;
  }

  /**
   * Samples wave heights around boat (4 points) to calculate exact physical pitch & roll
   */
  getBuoyancyAttitude(time) {
    const forwardLength = 2.5;
    const sideWidth = 1.4;

    const fX = this.x + Math.sin(this.heading) * forwardLength;
    const fZ = this.z + Math.cos(this.heading) * forwardLength;
    const bX = this.x - Math.sin(this.heading) * forwardLength;
    const bZ = this.z - Math.cos(this.heading) * forwardLength;

    const lX = this.x - Math.cos(this.heading) * sideWidth;
    const lZ = this.z + Math.sin(this.heading) * sideWidth;
    const rX = this.x + Math.cos(this.heading) * sideWidth;
    const rZ = this.z - Math.cos(this.heading) * sideWidth;

    const hCenter = getWaveHeight(this.x, this.z, time);
    const hFront = getWaveHeight(fX, fZ, time);
    const hBack = getWaveHeight(bX, bZ, time);
    const hLeft = getWaveHeight(lX, lZ, time);
    const hRight = getWaveHeight(rX, rZ, time);

    const pitchWave = Math.atan2(hBack - hFront, forwardLength * 2.0) * 0.55;
    const rollWave = Math.atan2(hLeft - hRight, sideWidth * 2.0) * 0.60;

    return {
      centerHeight: hCenter,
      wavePitch: pitchWave,
      waveRoll: rollWave
    };
  }

  update(delta) {
    // 1. Process steering input from Keyboard, Gyro or Touch
    let currentInput = 0;

    // Keyboard steering (A = Left = +1.0, D = Right = -1.0)
    if (this.keys.left) currentInput += 1.0;
    if (this.keys.right) currentInput -= 1.0;

    if (this.gyroAvailable && currentInput === 0) {
      const deltaTilt = this.rawTilt - this.baselineTilt;
      if (Math.abs(deltaTilt) > 2.5) {
        currentInput = -(deltaTilt - Math.sign(deltaTilt) * 2.5) / 22;
      }
    }

    if (Math.abs(this.touchSteer) > 0) {
      currentInput = this.touchSteer;
    }

    currentInput = Math.max(-1, Math.min(1, currentInput));

    this.filteredTilt += (currentInput - this.filteredTilt) * this.alphaFilter;
    this.steeringAngle = this.filteredTilt;

    // 2. Target Speed & Hydrodynamic Drag
    let targetSpeed = 0;

    if (this.isAnchorDropped) {
      targetSpeed = 0;
    } else if (this.isEngineRunning) {
      if (this.keys.down) {
        targetSpeed = -2.8;
      } else if (this.keys.up) {
        targetSpeed = this.maxSpeed;
      } else {
        targetSpeed = this.maxSpeed * 0.68;
      }
    } else if (this.isRowingActive) {
      if (this.keys.down) {
        targetSpeed = -1.7;
      } else if (this.keys.up) {
        targetSpeed = this.rowingMaxSpeed;
      } else {
        targetSpeed = this.rowingMaxSpeed * 0.66;
      }

      this.rowStrokeTimer -= delta;
      this.rowPulse = Math.max(0, this.rowPulse - delta * 1.9);
      if (this.rowStrokeTimer <= 0) {
        this.rowStrokeTimer = 1.08 + Math.random() * 0.12;
        this.rowPulse = 1;
        this.audio.playRowStroke(0.85 + Math.random() * 0.15);
      }
      targetSpeed += this.rowPulse * 0.75;
    } else {
      if (this.keys.up) {
        targetSpeed = 4.0;
      } else if (this.keys.down) {
        targetSpeed = -2.0;
      }
    }

    // Quadratic hydrodynamic resistance
    const accelRate = this.isAnchorDropped
      ? 9.0
      : (this.isEngineRunning ? 2.8 : (this.isRowingActive ? 1.6 : 1.0));

    this.speed += (targetSpeed - this.speed) * Math.min(1, delta * accelRate);

    // Update audio dynamic speeds
    const activeMax = this.isEngineRunning ? this.maxSpeed : this.rowingMaxSpeed;
    const speedRatio = Math.abs(this.speed) / activeMax;

    // Background hull water wash sound
    this.audio.setWaterWashSpeed(speedRatio);

    if (this.isEngineRunning) {
      this.audio.setEngineSpeed(speedRatio);
    }

    // 3. Turning, Yaw & Hydrodynamic Drift
    const turnSensitivity = 0.82 * (Math.abs(this.speed) / activeMax + 0.38);
    const speedDir = this.speed >= 0 ? 1 : -1;
    this.heading += this.steeringAngle * turnSensitivity * speedDir * delta;

    // Bank angle (roll into turn)
    const targetRoll = -this.steeringAngle * 0.075;
    this.rollAngle += (targetRoll - this.rollAngle) * (delta * 5.0);

    // Bow rise on acceleration
    const targetPitch = (this.speed / activeMax) * 0.045;
    this.pitchAngle += (targetPitch - this.pitchAngle) * (delta * 3.5);

    // 4. Update Position towards -Z (Forward in 3D camera space)
    const fwdX = -Math.sin(this.heading) * this.speed;
    const fwdZ = -Math.cos(this.heading) * this.speed;

    this.x += fwdX * delta;
    this.z += fwdZ * delta;

    // Apply collision drift forces (written by CollisionSystem)
    this.x += this.driftVelX * delta;
    this.z += this.driftVelZ * delta;

    // Decay drift velocity (water drag)
    this.driftVelX *= Math.max(0, 1 - delta * 3.0);
    this.driftVelZ *= Math.max(0, 1 - delta * 3.0);
  }
}

