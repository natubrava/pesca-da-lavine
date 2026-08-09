import * as THREE from 'three';
import { AudioSynthesizer } from './engine/AudioSynthesizer.js';
import { Navigation, getWaveHeight } from './engine/Navigation.js';
import { CollisionSystem } from './engine/CollisionSystem.js';
import { BoatHull } from './models/BoatHull.js';
import { SteeringWheel } from './models/SteeringWheel.js';
import { Anchor } from './models/Anchor.js';
import { Ocean } from './world/Ocean.js';
import { Sky } from './world/Sky.js';
import { Islands } from './world/Islands.js';
import { WorldBoundary } from './world/WorldBoundary.js';
import { FishingSpots } from './world/FishingSpots.js';
import { HUD } from './ui/HUD.js';
import { CalibrationOverlay } from './ui/CalibrationOverlay.js';

class GameApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    const params = new URLSearchParams(window.location.search);
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 4;
    this.tabletProfile = params.get('quality') === 'tablet' || coarsePointer || lowMemory;
    this.targetFrameMs = this.tabletProfile ? 1000 / 30 : 0;
    this.lastFrameTime = 0;
    this.lastRenderTime = 0;
    this.elapsedTime = 0;

    this.initThree();
    this.initGame();
    window.gameApp = this;
    this.animate();
    this.registerServiceWorker();
  }

  initThree() {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x87CEEB, 0.0008);

    // Camera (First Person inside boat looking out prow)
    this.camera = new THREE.PerspectiveCamera(
      54,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    // Eye-level camera height inside boat helm
    this.camera.position.set(0, 0.72, 0.18);
    this.camera.rotation.x = -0.05; // Slight downward tilt to frame prow deck & wheel

    // Renderer (Capped DPR for Samsung Galaxy Tab A7 Lite smoothness)
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.tabletProfile,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    const pixelRatioCap = this.tabletProfile ? 1.0 : 1.35;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, pixelRatioCap));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    window.addEventListener('resize', () => this.onWindowResize());
  }

  initGame() {
    // Systems
    this.audio = new AudioSynthesizer();
    this.nav = new Navigation(this.audio);
    this.collision = new CollisionSystem(this.audio);

    // Boat Group (Carries camera, hull, wheel & anchor together)
    this.boatGroup = new THREE.Group();
    this.boatGroup.add(this.camera);

    this.hull = new BoatHull();
    this.boatGroup.add(this.hull.group);

    this.wheel = new SteeringWheel();
    this.boatGroup.add(this.wheel.group);

    this.anchor = new Anchor();
    this.boatGroup.add(this.anchor.group);

    this.scene.add(this.boatGroup);

    // World
    this.ocean = new Ocean({ tabletProfile: this.tabletProfile });
    this.scene.add(this.ocean.group);

    this.sky = new Sky(this.scene, this.renderer);
    this.islands = new Islands(this.scene, { tabletProfile: this.tabletProfile });
    this.worldBoundary = new WorldBoundary(this.scene);
    this.collision.setColliders(this.islands.colliders);

    // UI
    this.hud = new HUD(
      () => this.nav.toggleEngine(),
      () => this.nav.toggleRowing(),
      () => {
        const isDropped = this.nav.toggleAnchor();
        this.anchor.setDropped(isDropped);
        return isDropped;
      },
      (val) => this.nav.setTouchSteer(val),
      () => this.nav.calibrateGyro()
    );

    this.nav.onGyroStatus = (status) => this.hud.updateSensorStatus(status);

    this.fishingSpots = new FishingSpots(this.scene, this.audio, this.hud);

    this.overlay = new CalibrationOverlay(async () => {
      this.audio.init();
      const sensorStatus = await this.nav.enableSensors();
      this.hud.updateSensorStatus(sensorStatus);
      this.nav.calibrateGyro();
    });

    this.lastUiMode = null;
    this.lastAnchorState = null;
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  registerServiceWorker() {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !window.isSecureContext) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
    }, { once: true });
  }

  animate(timestamp = performance.now()) {
    requestAnimationFrame((nextTimestamp) => this.animate(nextTimestamp));
    if (this.targetFrameMs && timestamp - this.lastRenderTime < this.targetFrameMs) return;

    const rawDelta = this.lastFrameTime ? (timestamp - this.lastFrameTime) / 1000 : 1 / 60;
    const delta = Math.min(rawDelta, 0.075);
    this.lastFrameTime = timestamp;
    this.lastRenderTime = timestamp;
    this.elapsedTime += delta;
    const elapsedTime = this.elapsedTime;

    // 1. Update navigation physics
    this.nav.update(delta);

    // 1b. Collision detection & physical response
    this.collision.update(this.nav, delta, elapsedTime);

    // 2. Dynamic 4-Point Ocean Buoyancy (Boat floats and tilts with exact wave geometry)
    const attitude = this.nav.getBuoyancyAttitude(elapsedTime);
    const boatY = attitude.centerHeight + 0.46; // Deck elevation above sea level

    this.boatGroup.position.set(this.nav.x, boatY, this.nav.z);
    this.boatGroup.rotation.y = this.nav.heading;

    // 3. Physical Wave Pitch & Roll Combined with Steer Bank & Acceleration Pitch
    this.boatGroup.rotation.x = attitude.wavePitch + this.nav.pitchAngle;
    this.boatGroup.rotation.z = attitude.waveRoll + this.nav.rollAngle;

    // 3b. Screen shake on collision impact
    const shake = this.collision.getScreenShake();
    this.camera.position.set(shake.x, 0.75 + shake.y, 0.22 + shake.z);


    // 4. Update Steering Wheel & Anchor
    this.wheel.setAngle(this.nav.steeringAngle);
    this.anchor.update(delta);

    // 5. Update World (Ocean, Sky, Fishing spots & World boundary)
    this.ocean.update(elapsedTime, this.nav.x, this.nav.z, this.nav.heading);
    this.sky.update(this.nav.x, this.nav.z);
    this.fishingSpots.update(elapsedTime, this.nav.x, this.nav.z, this.nav.isAnchorDropped, this.nav, delta);
    this.worldBoundary.update(this.nav, delta, elapsedTime, this.hud);

    if (this.lastUiMode !== this.nav.propulsionMode) {
      this.hud.updatePropulsionUI(this.nav.propulsionMode);
      this.lastUiMode = this.nav.propulsionMode;
    }
    if (this.lastAnchorState !== this.nav.isAnchorDropped) {
      this.hud.updateAnchorUI(this.nav.isAnchorDropped);
      this.lastAnchorState = this.nav.isAnchorDropped;
    }

    // 6. Render Frame
    this.renderer.render(this.scene, this.camera);
  }
}

// Launch Game
new GameApp();
