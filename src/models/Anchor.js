import * as THREE from 'three';

/**
 * Anchor - Realistic 3D Naval Anchor resting on the bow deck floor
 * Includes coiled chain on deck when stowed, and extends into the sea when dropped.
 */
export class Anchor {
  constructor() {
    this.group = new THREE.Group();

    // High quality PBR Materials
    this.darkIronMaterial = new THREE.MeshStandardMaterial({
      color: 0x22252a,
      roughness: 0.35,
      metalness: 0.85,
    });

    this.accentMaterial = new THREE.MeshStandardMaterial({
      color: 0x3d4148,
      roughness: 0.4,
      metalness: 0.8,
    });

    this.chainMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      roughness: 0.45,
      metalness: 0.75,
    });

    // Resting deck position (starboard side bow deck floor in clear view)
    this.stowedPos = new THREE.Vector3(0.52, -0.12, -2.4);
    this.stowedRot = new THREE.Euler(Math.PI * 0.48, 0.25, -0.65);

    // Dropped sea position (underwater in front of bow)
    this.droppedPos = new THREE.Vector3(0.15, -5.2, -4.6);
    this.droppedRot = new THREE.Euler(0, 0, 0.1);

    this.dropProgress = 0; // 0 = stowed on deck, 1 = dropped in sea
    this.targetProgress = 0;

    this.buildDeckCoiledChain();
    this.buildAnchorMesh();
    this.buildDroppedChainMesh();

    // Scale up anchor slightly to be clearly visible on deck
    this.anchorMesh.scale.set(1.35, 1.35, 1.35);

    // Set initial position
    this.updateMeshPositions();
  }

  buildDeckCoiledChain() {
    this.coiledChainGroup = new THREE.Group();
    // Position coiled chain on the bow deck floor near anchor
    this.coiledChainGroup.position.set(0.60, -0.15, -2.2);

    const linkGeo = new THREE.TorusGeometry(0.038, 0.010, 8, 14);
    const numCoilLinks = 28;

    // Spiral coil pattern on deck floor
    for (let i = 0; i < numCoilLinks; i++) {
      const angle = i * 0.45;
      const radius = 0.06 + (i * 0.007);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = Math.floor(i / 10) * 0.012; // Slight stacking layers

      const link = new THREE.Mesh(linkGeo, this.chainMaterial);
      link.position.set(x, y, z);
      link.rotation.x = Math.PI / 2; // Flat on deck floor
      link.rotation.z = angle + (i % 2 === 0 ? 0 : 0.6);
      this.coiledChainGroup.add(link);
    }

    this.group.add(this.coiledChainGroup);
  }

  buildAnchorMesh() {
    this.anchorMesh = new THREE.Group();

    // 1. Shank (Haste Central)
    const shankGeo = new THREE.CylinderGeometry(0.024, 0.035, 0.52, 16);
    const shank = new THREE.Mesh(shankGeo, this.darkIronMaterial);
    shank.position.y = 0;
    this.anchorMesh.add(shank);

    // 2. Shackle (Manilha superior)
    const shackleGroup = new THREE.Group();
    shackleGroup.position.y = 0.27;
    const ringGeo = new THREE.TorusGeometry(0.052, 0.013, 12, 24, Math.PI * 1.3);
    const ring = new THREE.Mesh(ringGeo, this.darkIronMaterial);
    ring.rotation.z = Math.PI * 0.15;
    shackleGroup.add(ring);

    const pinGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.12, 12);
    pinGeo.rotateZ(Math.PI / 2);
    const pin = new THREE.Mesh(pinGeo, this.accentMaterial);
    pin.position.y = -0.02;
    shackleGroup.add(pin);
    this.anchorMesh.add(shackleGroup);

    // 3. Stock Bar (Cepo Transversal com travas nas pontas)
    const stockGroup = new THREE.Group();
    stockGroup.position.y = 0.19;
    const stockGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.38, 14);
    stockGeo.rotateZ(Math.PI / 2);
    const stockBar = new THREE.Mesh(stockGeo, this.darkIronMaterial);
    stockGroup.add(stockBar);

    const stopperGeo = new THREE.SphereGeometry(0.028, 12, 12);
    const leftStopper = new THREE.Mesh(stopperGeo, this.darkIronMaterial);
    leftStopper.position.set(-0.19, 0, 0);
    stockGroup.add(leftStopper);

    const rightStopper = new THREE.Mesh(stopperGeo, this.darkIronMaterial);
    rightStopper.position.set(0.19, 0, 0);
    stockGroup.add(rightStopper);
    this.anchorMesh.add(stockGroup);

    // 4. Crown & Arms (Coroa e Braços Curvos)
    const crownBaseGeo = new THREE.BoxGeometry(0.10, 0.08, 0.08);
    const crownBase = new THREE.Mesh(crownBaseGeo, this.darkIronMaterial);
    crownBase.position.y = -0.26;
    this.anchorMesh.add(crownBase);

    const armCurveGeo = new THREE.TorusGeometry(0.22, 0.024, 12, 28, Math.PI * 0.95);
    const arms = new THREE.Mesh(armCurveGeo, this.darkIronMaterial);
    arms.position.y = -0.24;
    arms.rotation.z = Math.PI * 1.025;
    this.anchorMesh.add(arms);

    // 5. Flukes (Pás triangulares da âncora)
    const flukeShape = new THREE.Shape();
    flukeShape.moveTo(0, 0);
    flukeShape.lineTo(0.065, -0.045);
    flukeShape.lineTo(0.10, 0.09);
    flukeShape.lineTo(0, 0.13);
    flukeShape.lineTo(-0.10, 0.09);
    flukeShape.lineTo(-0.065, -0.045);
    flukeShape.closePath();

    const extrudeSettings = {
      depth: 0.016,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.006
    };

    const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, extrudeSettings);
    flukeGeo.center();

    const flukeLeft = new THREE.Mesh(flukeGeo, this.darkIronMaterial);
    flukeLeft.position.set(-0.22, -0.21, 0);
    flukeLeft.rotation.z = -0.45;
    this.anchorMesh.add(flukeLeft);

    const flukeRight = new THREE.Mesh(flukeGeo, this.darkIronMaterial);
    flukeRight.position.set(0.22, -0.21, 0);
    flukeRight.rotation.z = 0.45;
    this.anchorMesh.add(flukeRight);

    this.group.add(this.anchorMesh);
  }

  buildDroppedChainMesh() {
    // Chain line going from bow hawse down into the sea when anchor is dropped
    this.droppedChainGroup = new THREE.Group();
    this.droppedChainGroup.position.set(0.15, 0.12, -4.5);

    const linkGeo = new THREE.TorusGeometry(0.036, 0.009, 8, 16);
    const linkCount = 45;

    for (let i = 0; i < linkCount; i++) {
      const link = new THREE.Mesh(linkGeo, this.chainMaterial);
      link.position.y = -i * 0.052;
      if (i % 2 === 1) link.rotation.y = Math.PI / 2;
      this.droppedChainGroup.add(link);
    }

    this.droppedChainGroup.visible = false;
    this.group.add(this.droppedChainGroup);
  }

  setDropped(isDropped) {
    this.targetProgress = isDropped ? 1 : 0;
  }

  updateMeshPositions() {
    const p = this.dropProgress;

    // Interpolate anchor position from deck stowed -> dropped in ocean
    this.anchorMesh.position.lerpVectors(this.stowedPos, this.droppedPos, p);

    // Interpolate rotation
    this.anchorMesh.rotation.x = THREE.MathUtils.lerp(this.stowedRot.x, this.droppedRot.x, p);
    this.anchorMesh.rotation.y = THREE.MathUtils.lerp(this.stowedRot.y, this.droppedRot.y, p);
    this.anchorMesh.rotation.z = THREE.MathUtils.lerp(this.stowedRot.z, this.droppedRot.z, p);

    // Coiled chain on deck scales down/fades out as anchor drops
    const coilScale = Math.max(0.001, 1 - p * 0.95);
    this.coiledChainGroup.scale.set(coilScale, coilScale, coilScale);

    // Dropped vertical chain extends down into ocean as anchor drops
    this.droppedChainGroup.visible = p > 0.05;
    this.droppedChainGroup.scale.set(1, Math.min(1, p * 1.1), 1);
  }

  update(delta) {
    if (Math.abs(this.dropProgress - this.targetProgress) > 0.001) {
      this.dropProgress += (this.targetProgress - this.dropProgress) * Math.min(1, delta * 3.5);
      this.updateMeshPositions();
    }
  }
}


