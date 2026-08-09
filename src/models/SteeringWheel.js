import * as THREE from 'three';

/**
 * SteeringWheel - High detail 3D Wooden & Polished Brass Ship's Wheel matching IMAGEM PRINCIPAL JOGO.png
 */
export class SteeringWheel {
  constructor() {
    this.group = new THREE.Group();

    // Deep rich varnished walnut wood material
    this.woodMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x3d1d0a,
      roughness: 0.30,
      metalness: 0.12,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08
    });

    this.darkWoodMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x241004,
      roughness: 0.40,
      metalness: 0.08,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15
    });

    // Highly polished brass hub & fasteners
    this.brassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf3ca52,
      roughness: 0.12,
      metalness: 0.95,
      clearcoat: 0.95,
      clearcoatRoughness: 0.04
    });

    this.buildWheel();
  }

  buildWheel() {
    const wheelRoot = new THREE.Group();

    // 1. Central Brass Hub & Cap Dome
    const hubGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.10, 32);
    hubGeo.rotateX(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, this.brassMaterial);
    wheelRoot.add(hub);

    const capGeo = new THREE.SphereGeometry(0.08, 24, 24);
    const cap = new THREE.Mesh(capGeo, this.brassMaterial);
    cap.position.z = 0.055;
    wheelRoot.add(cap);

    // Brass bolt heads on hub center
    for (let b = 0; b < 6; b++) {
      const bAngle = (b / 6) * Math.PI * 2;
      const boltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12);
      boltGeo.rotateX(Math.PI / 2);
      const bolt = new THREE.Mesh(boltGeo, this.brassMaterial);
      bolt.position.set(Math.cos(bAngle) * 0.11, Math.sin(bAngle) * 0.11, 0.05);
      wheelRoot.add(bolt);
    }

    // 2. Main Wooden Outer Rim
    const mainRingGeo = new THREE.TorusGeometry(0.46, 0.048, 16, 48);
    const mainRing = new THREE.Mesh(mainRingGeo, this.woodMaterial);
    wheelRoot.add(mainRing);

    // Inner turned dark accent ring
    const innerRingGeo = new THREE.TorusGeometry(0.37, 0.024, 14, 40);
    const innerRing = new THREE.Mesh(innerRingGeo, this.darkWoodMaterial);
    wheelRoot.add(innerRing);

    // Brass accent ring around central hub
    const brassRingGeo = new THREE.TorusGeometry(0.22, 0.016, 12, 32);
    const brassRing = new THREE.Mesh(brassRingGeo, this.brassMaterial);
    wheelRoot.add(brassRing);

    // 3. 8 Turned Wooden Spokes with Ergonomic Handles & Brass Tips
    const numSpokes = 8;
    for (let i = 0; i < numSpokes; i++) {
      const angle = (i / numSpokes) * Math.PI * 2;
      const spokeGroup = new THREE.Group();
      spokeGroup.rotation.z = angle;

      // Inner spoke shaft
      const shaftGeo = new THREE.CylinderGeometry(0.025, 0.028, 0.48, 14);
      const shaft = new THREE.Mesh(shaftGeo, this.woodMaterial);
      shaft.position.y = 0.24;
      spokeGroup.add(shaft);

      // Ergonomic handle grip extending beyond main outer rim
      const handleGeo = new THREE.CylinderGeometry(0.022, 0.038, 0.22, 14);
      const handle = new THREE.Mesh(handleGeo, this.woodMaterial);
      handle.position.y = 0.57;
      spokeGroup.add(handle);

      // Polished Brass End Knob on handle tip
      const knobGeo = new THREE.SphereGeometry(0.036, 16, 16);
      const knob = new THREE.Mesh(knobGeo, this.brassMaterial);
      knob.position.y = 0.69;
      spokeGroup.add(knob);

      wheelRoot.add(spokeGroup);
    }

    // Position wheel in lower center camera view (mounted on pedestal)
    wheelRoot.position.set(0, -0.20, -0.92);
    wheelRoot.rotation.x = 0.26; // Slightly tilted back towards helm operator
    this.group.add(wheelRoot);
    this.wheelRoot = wheelRoot;
  }

  setAngle(steeringAngle) {
    this.wheelRoot.rotation.z = steeringAngle * Math.PI * 2.5;
  }
}
