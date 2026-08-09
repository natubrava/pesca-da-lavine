import * as THREE from 'three';

/**
 * FishingSpots - 3 Fishing locations marked with detailed nautical buoys,
 * waving flags, circling seagulls & beautifully animated jumping 3D fish with water splashes.
 */
export class FishingSpots {
  constructor(scene, audioSynthesizer, hud) {
    this.scene = scene;
    this.audio = audioSynthesizer;
    this.hud = hud;
    this.group = new THREE.Group();

    // Fixed Fishing Spot Coordinates around map (main area + behind islands)
    this.spots = [
      { x: -50, z: -70, visited: false, id: 1 },
      { x: 75,  z: -120, visited: false, id: 2 },
      { x: -90, z: -180, visited: false, id: 3 },
      { x: -270, z: -380, visited: false, id: 4 }, // Behind Island 1 (Left)
      { x: 260,  z: -420, visited: false, id: 5 }  // Behind Island 2 (Right)
    ];

    this.activeSpot = null;
    this.visitedCount = 0;

    this.buoyMeshes = [];
    this.spotGroups = [];
    this.flagMeshes = [];
    this.buoyPhysics = [];
    this.birdItems = [];
    this.fishItems = [];
    this.splashes = [];

    this.buildSpots();
    this.scene.add(this.group);
  }

  /**
   * Helper: Creates a realistic, sleek, silver 3D Fish Mesh (small, streamlined, non-cartoon)
   */
  createFishMesh() {
    const fishGroup = new THREE.Group();

    // Metallic silver and steel-blue materials for realistic fish sheen
    const backMat = new THREE.MeshStandardMaterial({
      color: 0x2e4659, // Dark metallic navy-gray for dorsal top
      metalness: 0.9,
      roughness: 0.18
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xe6eff5, // Shiny silver metallic belly & sides
      metalness: 0.95,
      roughness: 0.12
    });
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x90b0cb, // Semi-transparent metallic blue fin
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      metalness: 0.6,
      roughness: 0.2
    });

    // 1. Upper Body / Back (Dorsal half)
    const backGeo = new THREE.SphereGeometry(0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    backGeo.scale(0.18, 0.38, 1.1); // Sleek streamlined scale
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.position.y = 0.02;
    fishGroup.add(backMesh);

    // 2. Lower Body / Belly (Ventral half)
    const bellyGeo = new THREE.SphereGeometry(0.5, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    bellyGeo.scale(0.18, 0.38, 1.1);
    const bellyMesh = new THREE.Mesh(bellyGeo, bellyMat);
    bellyMesh.position.y = 0.02;
    fishGroup.add(bellyMesh);

    // 3. Tail Fin (Elegantly bifurcated V-tail)
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(0.35, 0.5);
    tailShape.lineTo(0.15, 0);
    tailShape.lineTo(0.35, -0.5);
    tailShape.closePath();

    const tailGeo = new THREE.ShapeGeometry(tailShape);
    const tailMesh = new THREE.Mesh(tailGeo, finMat);
    tailMesh.position.set(0, 0.02, -0.55);
    tailMesh.rotation.y = Math.PI / 2;
    fishGroup.add(tailMesh);

    // 4. Dorsal Fin (Top streamline fin)
    const dorsalShape = new THREE.Shape();
    dorsalShape.moveTo(0, 0);
    dorsalShape.lineTo(-0.3, 0.28);
    dorsalShape.lineTo(0.1, 0);
    dorsalShape.closePath();

    const dorsalGeo = new THREE.ShapeGeometry(dorsalShape);
    const dorsalFin = new THREE.Mesh(dorsalGeo, finMat);
    dorsalFin.position.set(0, 0.2, 0.05);
    dorsalFin.rotation.y = Math.PI / 2;
    fishGroup.add(dorsalFin);

    // 5. Small Pectoral Fins (Side fins)
    const pectoralGeo = new THREE.BufferGeometry();
    const pecVertices = new Float32Array([
      0, 0, 0,
      0.15, -0.06, -0.18,
      0, -0.1, -0.12
    ]);
    pectoralGeo.setAttribute('position', new THREE.BufferAttribute(pecVertices, 3));
    pectoralGeo.computeVertexNormals();

    const pecLeft = new THREE.Mesh(pectoralGeo, finMat);
    pecLeft.position.set(0.08, -0.02, 0.2);
    fishGroup.add(pecLeft);

    const pecRight = new THREE.Mesh(pectoralGeo, finMat);
    pecRight.scale.set(-1, 1, 1);
    pecRight.position.set(-0.08, -0.02, 0.2);
    fishGroup.add(pecRight);

    // Scale group to clean recognizable fish size
    fishGroup.scale.set(1.1, 1.1, 1.1);

    return fishGroup;
  }

  /**
   * Helper: Creates a realistic, articulated 3D Seagull with body, head, beak, tail & articulated flapping wings
   */
  createSeagullMesh() {
    const birdGroup = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f8,
      roughness: 0.65,
      metalness: 0.05
    });
    const wingTopMat = new THREE.MeshStandardMaterial({
      color: 0x949ea6,
      roughness: 0.55
    });
    const wingTipMat = new THREE.MeshStandardMaterial({
      color: 0x222629,
      roughness: 0.45
    });
    const beakMat = new THREE.MeshStandardMaterial({
      color: 0xff9800,
      roughness: 0.3,
      metalness: 0.1
    });

    // 1. Torso / Body
    const bodyGeo = new THREE.SphereGeometry(0.18, 12, 10);
    bodyGeo.scale(0.85, 0.85, 2.2);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    birdGroup.add(bodyMesh);

    // 2. Head
    const headGeo = new THREE.SphereGeometry(0.13, 10, 10);
    const headMesh = new THREE.Mesh(headGeo, bodyMat);
    headMesh.position.set(0, 0.08, 0.35);
    birdGroup.add(headMesh);

    // 3. Beak (pointing forward along +Z)
    const beakGeo = new THREE.ConeGeometry(0.04, 0.22, 8);
    beakGeo.rotateX(Math.PI / 2);
    const beakMesh = new THREE.Mesh(beakGeo, beakMat);
    beakMesh.position.set(0, 0.06, 0.52);
    birdGroup.add(beakMesh);

    // 4. Tail Fan
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(-0.15, -0.38);
    tailShape.lineTo(0.15, -0.38);
    tailShape.closePath();
    const tailGeo = new THREE.ShapeGeometry(tailShape);
    tailGeo.rotateX(Math.PI / 2);
    const tailMesh = new THREE.Mesh(tailGeo, bodyMat);
    tailMesh.position.set(0, 0.02, -0.38);
    birdGroup.add(tailMesh);

    // 5. Left Wing Assembly (Pivot at x: -0.12)
    const leftWingGroup = new THREE.Group();
    leftWingGroup.position.set(-0.12, 0.05, 0.05);

    const innerWingGeo = new THREE.BoxGeometry(0.65, 0.03, 0.28);
    innerWingGeo.translate(-0.325, 0, 0);
    const leftInner = new THREE.Mesh(innerWingGeo, wingTopMat);
    leftWingGroup.add(leftInner);

    // Outer Wingtip (Pivot at x: -0.65)
    const leftOuterGroup = new THREE.Group();
    leftOuterGroup.position.set(-0.65, 0, 0);

    const outerWingGeo = new THREE.BoxGeometry(0.55, 0.025, 0.22);
    outerWingGeo.translate(-0.275, 0, 0);
    const leftOuter = new THREE.Mesh(outerWingGeo, wingTipMat);
    leftOuterGroup.add(leftOuter);
    leftWingGroup.add(leftOuterGroup);

    birdGroup.add(leftWingGroup);

    // 6. Right Wing Assembly (Pivot at x: 0.12)
    const rightWingGroup = new THREE.Group();
    rightWingGroup.position.set(0.12, 0.05, 0.05);

    const rightInner = new THREE.Mesh(innerWingGeo, wingTopMat);
    rightInner.scale.set(-1, 1, 1);
    rightWingGroup.add(rightInner);

    const rightOuterGroup = new THREE.Group();
    rightOuterGroup.position.set(0.65, 0, 0);

    const rightOuter = new THREE.Mesh(outerWingGeo, wingTipMat);
    rightOuter.scale.set(-1, 1, 1);
    rightOuterGroup.add(rightOuter);
    rightWingGroup.add(rightOuterGroup);

    birdGroup.add(rightWingGroup);

    birdGroup.userData = {
      leftWing: leftWingGroup,
      rightWing: rightWingGroup,
      leftTip: leftOuterGroup,
      rightTip: rightOuterGroup
    };

    birdGroup.scale.set(1.5, 1.5, 1.5);
    return birdGroup;
  }

  /**
   * Helper: Creates a Splash / Ripple Ring Effect
   */
  triggerSplash(x, z) {
    const ringGeo = new THREE.RingGeometry(0.15, 0.45, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd0f2fe,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(x, 0.05, z);

    // Droplets burst
    const droplets = [];
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xb3e5fc, transparent: true, opacity: 0.85 });
    const dropGeo = new THREE.SphereGeometry(0.04, 6, 6);
    for (let d = 0; d < 5; d++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      const angle = (d / 5) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.5 + Math.random() * 0.4;
      drop.userData = {
        vx: Math.cos(angle) * speed * 0.6,
        vy: 0.8 + Math.random() * 0.6,
        vz: Math.sin(angle) * speed * 0.6
      };
      drop.position.set(0, 0, 0);
      ringMesh.add(drop);
      droplets.push(drop);
    }

    this.scene.add(ringMesh);
    this.splashes.push({
      mesh: ringMesh,
      droplets: droplets,
      age: 0,
      maxAge: 0.6
    });
  }

  buildSpots() {
    // Materials for Buoys & Flag
    const buoyMatRed = new THREE.MeshStandardMaterial({
      color: 0xef233c,
      roughness: 0.25,
      metalness: 0.1
    });
    const buoyMatWhite = new THREE.MeshStandardMaterial({
      color: 0xf8f9fa,
      roughness: 0.25
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x212529,
      roughness: 0.8
    });
    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xff5722,
      roughness: 0.4,
      side: THREE.DoubleSide
    });
    const lightMat = new THREE.MeshStandardMaterial({
      color: 0xffeb3b,
      emissive: 0xffc107,
      emissiveIntensity: 0.7
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x8d99ae,
      metalness: 0.8,
      roughness: 0.3
    });
    const birdMat = new THREE.MeshStandardMaterial({
      color: 0xf5f5f5,
      roughness: 0.8
    });

    this.spots.forEach((spot, spotIdx) => {
      const spotGroup = new THREE.Group();
      spotGroup.position.set(spot.x, 0, spot.z);

      // --- 1. Floating Nautical Buoy (Boia Estilizada) ---
      const buoyRoot = new THREE.Group();

      // Buoy Body: Lower Half (Red Sphere)
      const lowerGeo = new THREE.SphereGeometry(1.2, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      const lowerMesh = new THREE.Mesh(lowerGeo, buoyMatRed);
      buoyRoot.add(lowerMesh);

      // Buoy Body: Upper Half (White Sphere)
      const upperGeo = new THREE.SphereGeometry(1.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
      const upperMesh = new THREE.Mesh(upperGeo, buoyMatWhite);
      buoyRoot.add(upperMesh);

      // Central Rubber Bumper Ring
      const bumperGeo = new THREE.TorusGeometry(1.22, 0.22, 12, 24);
      const bumperMesh = new THREE.Mesh(bumperGeo, rubberMat);
      bumperMesh.rotation.x = Math.PI / 2;
      buoyRoot.add(bumperMesh);

      // Submerged Counterweight Cylinder (Bottom)
      const weightGeo = new THREE.CylinderGeometry(0.3, 0.4, 1.2, 12);
      const weightMesh = new THREE.Mesh(weightGeo, metalMat);
      weightMesh.position.y = -1.2;
      buoyRoot.add(weightMesh);

      // Top Beacon Light Dome
      const beaconGeo = new THREE.CylinderGeometry(0.2, 0.25, 0.35, 12);
      const beaconMesh = new THREE.Mesh(beaconGeo, lightMat);
      beaconMesh.position.y = 1.35;
      buoyRoot.add(beaconMesh);

      // Flag Pole
      const poleGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.8, 8);
      const poleMesh = new THREE.Mesh(poleGeo, metalMat);
      poleMesh.position.y = 2.4;
      buoyRoot.add(poleMesh);

      // --- Waving Flag (Bandeira Náutica) ---
      const flagGroup = new THREE.Group();
      flagGroup.position.set(0, 3.7, 0);

      // Triangular Flag Shape
      const flagShape = new THREE.Shape();
      flagShape.moveTo(0, 0);
      flagShape.lineTo(1.4, -0.35);
      flagShape.lineTo(0, -0.7);
      flagShape.closePath();

      const flagGeo = new THREE.ShapeGeometry(flagShape);
      const flagMesh = new THREE.Mesh(flagGeo, flagMat);
      flagGroup.add(flagMesh);

      buoyRoot.add(flagGroup);
      spotGroup.add(buoyRoot);

      this.buoyMeshes.push(buoyRoot);
      this.flagMeshes.push(flagGroup);
      this.buoyPhysics.push({
        offsetX: 0,
        offsetZ: 0,
        vx: 0,
        vz: 0,
        tiltX: 0,
        tiltZ: 0,
        vTiltX: 0,
        vTiltZ: 0,
        lastHitTime: 0
      });

      // --- 2. Seagulls Overhead (Realistic articulated flock) ---
      const birdCount = 3;
      for (let b = 0; b < birdCount; b++) {
        const bird = this.createSeagullMesh();
        const radius = 7.0 + Math.random() * 8.0;
        const angle = (b / birdCount) * Math.PI * 2 + Math.random() * 0.5;
        const heightOffset = (Math.random() - 0.5) * 4.0;
        const speed = 0.5 + Math.random() * 0.4;
        const flapPhase = Math.random() * Math.PI * 2;
        const flapSpeed = 6.0 + Math.random() * 2.5;

        bird.userData.orbit = {
          spotX: spot.x,
          spotZ: spot.z,
          radius: radius,
          angle: angle,
          baseY: 18 + heightOffset,
          speed: speed,
          flapPhase: flapPhase,
          flapSpeed: flapSpeed
        };

        this.birdItems.push(bird);
        this.scene.add(bird);
      }

      // --- 3. Jumping Fish (1 realistic silver fish per spot) ---
      for (let f = 0; f < 1; f++) {
        const fishMesh = this.createFishMesh();
        fishMesh.position.set(spot.x, -5, spot.z);
        this.scene.add(fishMesh);

        const radius = 4.0;
        const angle = spotIdx * 2.1;

        this.fishItems.push({
          mesh: fishMesh,
          spotX: spot.x,
          spotZ: spot.z,
          radius: radius,
          angle: angle,
          timeOffset: spotIdx * 2.5,
          duration: 0.85, // Fast, natural jump duration
          interval: 5.0,  // Cycle time
          hasSplashedStart: false,
          hasSplashedEnd: false
        });
      }

      this.group.add(spotGroup);
      this.spotGroups.push(spotGroup);
    });
  }

  update(time, boatX, boatZ, isAnchorDropped, nav = null, delta = 0.016) {
    const frameDelta = Math.min(0.05, Math.max(0.001, delta));
    this.spotGroups.forEach((spotGroup, index) => {
      const spot = this.spots[index];
      spotGroup.visible = Math.hypot(boatX - spot.x, boatZ - spot.z) < 260;
    });

    // 1. Animate Buoys bobbing, gentle rocking & physics collision response
    this.buoyMeshes.forEach((mesh, index) => {
      const phys = this.buoyPhysics[index];
      const spot = this.spots[index];

      if (nav && delta > 0) {
        // Current world position of buoy
        const buoyWorldX = spot.x + phys.offsetX;
        const buoyWorldZ = spot.z + phys.offsetZ;
        const buoyRadius = 1.4;

        // Boat hull test points (Bow, Port, Starboard, Center)
        const boatLength = 5.0;
        const boatWidth = 2.5;
        const sinH = Math.sin(nav.heading);
        const cosH = Math.cos(nav.heading);

        const hullPoints = [
          { x: nav.x - sinH * boatLength, z: nav.z - cosH * boatLength, radius: 0.7 }, // Bow
          { x: nav.x - cosH * boatWidth, z: nav.z + sinH * boatWidth, radius: 0.7 },  // Port
          { x: nav.x + cosH * boatWidth, z: nav.z - sinH * boatWidth, radius: 0.7 },  // Starboard
          { x: nav.x, z: nav.z, radius: 1.3 }                                        // Center
        ];

        for (const pt of hullPoints) {
          const dx = buoyWorldX - pt.x;
          const dz = buoyWorldZ - pt.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          const minDist = buoyRadius + pt.radius;

          if (dist < minDist) {
            const penetration = minDist - dist;
            const nx = dist > 0.001 ? dx / dist : 1;
            const nz = dist > 0.001 ? dz / dist : 0;

            const boatSpeed = Math.abs(nav.speed);
            const pushImpulse = Math.max(2.5, boatSpeed * 3.0);

            // Push buoy away from collision point
            phys.offsetX += nx * penetration * 0.75;
            phys.offsetZ += nz * penetration * 0.75;
            phys.vx += nx * pushImpulse;
            phys.vz += nz * pushImpulse;

            // Tilt buoy from impact
            phys.vTiltX += (Math.random() - 0.5) * pushImpulse * 0.6;
            phys.vTiltZ += (Math.random() - 0.5) * pushImpulse * 0.6;

            // Push boat out slightly so boat does not cut through buoy
            nav.x -= nx * penetration * 0.45;
            nav.z -= nz * penetration * 0.45;
            nav.speed *= 0.82; // gentle friction
            nav.driftVelX -= nx * pushImpulse * 0.15;
            nav.driftVelZ -= nz * pushImpulse * 0.15;

            // Trigger splash & sound effect
            if (time - phys.lastHitTime > 0.35 && boatSpeed > 0.15) {
              phys.lastHitTime = time;
              this.audio.playCollisionSoft(Math.min(1.0, boatSpeed / nav.maxSpeed + 0.2));
              this.triggerSplash(buoyWorldX, buoyWorldZ);
            }
            break;
          }
        }

        // Spring-damper physics towards original spot position (0, 0)
        const springK = 10.0;
        const damping = 3.8;

        phys.vx += (-springK * phys.offsetX - damping * phys.vx) * delta;
        phys.vz += (-springK * phys.offsetZ - damping * phys.vz) * delta;
        phys.offsetX += phys.vx * delta;
        phys.offsetZ += phys.vz * delta;

        // Clamp max displacement so buoy doesn't drift away to infinity
        const dispLen = Math.sqrt(phys.offsetX * phys.offsetX + phys.offsetZ * phys.offsetZ);
        const maxDisp = 5.0;
        if (dispLen > maxDisp) {
          phys.offsetX = (phys.offsetX / dispLen) * maxDisp;
          phys.offsetZ = (phys.offsetZ / dispLen) * maxDisp;
          phys.vx *= -0.3;
          phys.vz *= -0.3;
        }

        // Tilt spring physics
        phys.vTiltX += (-16.0 * phys.tiltX - 5.0 * phys.vTiltX) * delta;
        phys.vTiltZ += (-16.0 * phys.tiltZ - 5.0 * phys.vTiltZ) * delta;
        phys.tiltX += phys.vTiltX * delta;
        phys.tiltZ += phys.vTiltZ * delta;
      }

      // Wave bobbing + physical displacement & tilt
      const bobbingY = Math.sin(time * 2.2 + index * 1.3) * 0.25;
      const waveRotZ = Math.cos(time * 1.6 + index * 0.9) * 0.1;
      const waveRotX = Math.sin(time * 1.4 + index * 1.1) * 0.08;

      mesh.position.set(phys.offsetX, bobbingY, phys.offsetZ);
      mesh.rotation.x = waveRotX + phys.tiltX;
      mesh.rotation.z = waveRotZ + phys.tiltZ;
    });

    // 2. Animate Waving Flags in breeze
    this.flagMeshes.forEach((flagGroup, index) => {
      const wave = Math.sin(time * 7.0 + index * 2.0) * 0.25;
      flagGroup.rotation.y = wave;
      flagGroup.rotation.z = Math.cos(time * 4.0 + index) * 0.05;
    });

    // 3. Animate Seagulls circling with realistic flapping & flight dynamics
    this.birdItems.forEach((bird) => {
      const orb = bird.userData.orbit;
      const distanceToFlock = Math.hypot(boatX - orb.spotX, boatZ - orb.spotZ);
      bird.visible = distanceToFlock < 190;
      if (!bird.visible) return;
      orb.angle += orb.speed * frameDelta;

      const curX = orb.spotX + Math.cos(orb.angle) * orb.radius;
      const curZ = orb.spotZ + Math.sin(orb.angle) * orb.radius;
      const curY = orb.baseY + Math.sin(time * 1.8 + orb.flapPhase) * 0.6;

      bird.position.set(curX, curY, curZ);

      // Tangent direction along circle
      const yaw = -orb.angle;
      bird.rotation.set(0, yaw, 0);
      bird.rotation.z = -0.18; // Realistic bank angle into turn

      // Articulated dual-stage wing flapping
      const flap = Math.sin(time * orb.flapSpeed + orb.flapPhase);
      const flapTip = Math.sin(time * orb.flapSpeed + orb.flapPhase - 0.4);

      bird.userData.leftWing.rotation.z = flap * 0.38;
      bird.userData.rightWing.rotation.z = -flap * 0.38;

      bird.userData.leftTip.rotation.z = flapTip * 0.28;
      bird.userData.rightTip.rotation.z = -flapTip * 0.28;
    });

    // 4. Animate Jumping 3D Silver Fish with realistic trajectory & splashes
    this.fishItems.forEach((item) => {
      const fishVisible = Math.hypot(boatX - item.spotX, boatZ - item.spotZ) < 125;
      item.mesh.visible = fishVisible;
      if (!fishVisible) return;
      const cycle = (time + item.timeOffset) % item.interval;

      if (cycle < item.duration) {
        const normTime = cycle / item.duration; // 0.0 to 1.0
        const normTimeNext = Math.min(1.0, normTime + 0.02);

        // Natural low height arc (peak height ~1.2m)
        const jumpY = Math.sin(normTime * Math.PI) * 1.2;
        const jumpYNext = Math.sin(normTimeNext * Math.PI) * 1.2;

        const currentAngle = item.angle + (normTime - 0.5) * 0.45;
        const nextAngle = item.angle + (normTimeNext - 0.5) * 0.45;

        const curX = item.spotX + Math.cos(currentAngle) * item.radius;
        const curZ = item.spotZ + Math.sin(currentAngle) * item.radius;

        const nextX = item.spotX + Math.cos(nextAngle) * item.radius;
        const nextZ = item.spotZ + Math.sin(nextAngle) * item.radius;

        item.mesh.position.set(curX, jumpY, curZ);

        // Direction & Pitch alignment along motion trajectory
        const dirX = nextX - curX;
        const dirY = jumpYNext - jumpY;
        const dirZ = nextZ - curZ;

        const yaw = Math.atan2(dirX, dirZ);
        const horizDist = Math.sqrt(dirX * dirX + dirZ * dirZ);
        const pitch = Math.atan2(dirY, horizDist);

        item.mesh.rotation.set(0, 0, 0);
        item.mesh.rotation.y = yaw;
        item.mesh.rotation.x = -pitch;

        // Tail subtle twitch
        const tailMesh = item.mesh.children[2];
        if (tailMesh) {
          tailMesh.rotation.z = Math.sin(time * 24.0) * 0.25;
        }

        // Trigger Splash on exit from water
        if (normTime > 0.03 && !item.hasSplashedStart) {
          this.triggerSplash(curX, curZ);
          item.hasSplashedStart = true;
        }

        // Trigger Splash on entry to water
        if (normTime > 0.92 && !item.hasSplashedEnd) {
          this.triggerSplash(curX, curZ);
          item.hasSplashedEnd = true;
        }
      } else {
        // Reset state while underwater
        item.mesh.position.y = -5;
        item.hasSplashedStart = false;
        item.hasSplashedEnd = false;
      }
    });

    // 5. Update Splashes and Ripples
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const splash = this.splashes[i];
      splash.age += frameDelta;
      const progress = splash.age / splash.maxAge;

      if (progress >= 1.0) {
        this.scene.remove(splash.mesh);
        this.splashes.splice(i, 1);
      } else {
        // Expand ring ripple
        const scale = 1.0 + progress * 2.5;
        splash.mesh.scale.set(scale, scale, scale);
        splash.mesh.material.opacity = (1.0 - progress) * 0.8;

        // Move droplet particles
        if (splash.droplets) {
          splash.droplets.forEach((drop) => {
            drop.position.x += drop.userData.vx * frameDelta;
            drop.position.y += drop.userData.vy * frameDelta;
            drop.position.z += drop.userData.vz * frameDelta;
            drop.userData.vy -= 9.8 * frameDelta;
          });
        }
      }
    }

    // 6. Proximity Check for Fishing Spots
    let nearSpot = null;
    this.spots.forEach((spot, idx) => {
      const phys = this.buoyPhysics[idx];
      const spotX = spot.x + (phys ? phys.offsetX : 0);
      const spotZ = spot.z + (phys ? phys.offsetZ : 0);
      const dx = boatX - spotX;
      const dz = boatZ - spotZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 22 && !spot.visited) {
        nearSpot = spot;
      }
    });

    if (nearSpot && this.activeSpot !== nearSpot) {
      this.activeSpot = nearSpot;
      this.audio.playFishingChime();
      this.audio.playSeagull();
      this.hud.showBanner('ACHAMOS UM LUGAR DE PESCA! 🐟', 'JOGUE A ÂNCORA! ⚓');
    }

    // Trigger score when anchor is dropped at fishing spot
    if (this.activeSpot && !this.activeSpot.visited && isAnchorDropped) {
      this.activeSpot.visited = true;
      this.visitedCount++;
      this.hud.setScore(this.visitedCount);

      if (this.visitedCount >= this.spots.length) {
        this.audio.playVictory();
        this.hud.showBanner('GRANDE PESCADORA! 🌟', 'VOCÊ ENCONTROU TODOS OS PEIXES!');
      } else {
        this.audio.playVictory();
        this.hud.showBanner('HORA DE PESCAR! 🎣', `PARABÉNS! LUGAR DE PESCA #${this.visitedCount}`);
      }
    }

    // Hide banner when boat moves away
    if (this.activeSpot && !nearSpot && !isAnchorDropped) {
      this.hud.hideBanner();
      this.activeSpot = null;
    }
  }
}
