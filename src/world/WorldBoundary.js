import * as THREE from 'three';
import { getWaveHeight } from '../engine/Navigation.js';

/**
 * Nautical play-area boundary. Repeated buoys are instanced so the complete
 * perimeter costs only a handful of draw calls on a weak tablet.
 */
export class WorldBoundary {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.bounds = {
      minX: -510,
      maxX: 510,
      minZ: -570,
      maxZ: 320,
      cornerRadius: 140,
      warningDist: 40
    };
    this.points = [];
    this.floatPoints = [];
    this.warningActive = false;
    this.lastVisualUpdate = -1;
    this.dummy = new THREE.Object3D();
    this.buildBoundaryGraphics();
    this.scene.add(this.group);
  }

  getPerimeterPoints(spacing = 46) {
    const { minX, maxX, minZ, maxZ, cornerRadius: r } = this.bounds;
    const points = [];
    const left = minX + r;
    const right = maxX - r;
    const top = minZ + r;
    const bottom = maxZ - r;

    const addSegment = (p1, p2) => {
      const steps = Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.z - p1.z) / spacing));
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        points.push({ x: THREE.MathUtils.lerp(p1.x, p2.x, t), z: THREE.MathUtils.lerp(p1.z, p2.z, t) });
      }
    };
    const addArc = (cx, cz, start, end) => {
      const steps = Math.max(2, Math.round(Math.abs(end - start) * r / spacing));
      for (let i = 0; i < steps; i++) {
        const angle = THREE.MathUtils.lerp(start, end, i / steps);
        points.push({ x: cx + Math.cos(angle) * r, z: cz + Math.sin(angle) * r });
      }
    };

    addSegment({ x: left, z: minZ }, { x: right, z: minZ });
    addArc(right, top, -Math.PI / 2, 0);
    addSegment({ x: maxX, z: top }, { x: maxX, z: bottom });
    addArc(right, bottom, 0, Math.PI / 2);
    addSegment({ x: right, z: maxZ }, { x: left, z: maxZ });
    addArc(left, bottom, Math.PI / 2, Math.PI);
    addSegment({ x: minX, z: bottom }, { x: minX, z: top });
    addArc(left, top, Math.PI, Math.PI * 1.5);
    return points;
  }

  buildBoundaryGraphics() {
    this.points = this.getPerimeterPoints();
    const count = this.points.length;
    const yellow = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.5 });
    const stripe = new THREE.MeshStandardMaterial({ color: 0xf6f4ea, roughness: 0.4 });
    const glow = new THREE.MeshStandardMaterial({ color: 0x48e5c2, emissive: 0x0a94a6, emissiveIntensity: 0.45 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xff7b00, roughness: 0.5 });

    this.baseInstances = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.7, 1.4, 8), yellow, count);
    this.stripeInstances = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.59, 0.59, 0.28, 8), stripe, count);
    this.topInstances = new THREE.InstancedMesh(new THREE.ConeGeometry(0.45, 0.8, 8), yellow, count);
    this.beaconInstances = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 7, 6), glow, count);

    const ropePositions = [];
    this.points.forEach((point, index) => {
      const next = this.points[(index + 1) % count];
      ropePositions.push(point.x, 0.12, point.z);
      for (let f = 1; f <= 2; f++) {
        const t = f / 3;
        this.floatPoints.push({
          x: THREE.MathUtils.lerp(point.x, next.x, t),
          z: THREE.MathUtils.lerp(point.z, next.z, t),
          phase: index * 0.37 + f
        });
      }
    });

    const ropeGeometry = new THREE.BufferGeometry();
    ropeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ropePositions, 3));
    this.rope = new THREE.LineLoop(ropeGeometry, new THREE.LineBasicMaterial({ color: 0xf4a900, transparent: true, opacity: 0.5 }));
    this.floatInstances = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.22, 6, 5),
      orange,
      this.floatPoints.length
    );

    for (const mesh of [this.baseInstances, this.stripeInstances, this.topInstances, this.beaconInstances, this.floatInstances]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.group.add(this.rope);
    this.updateVisuals(0);
  }

  setInstance(mesh, index, x, y, z, rotX = 0, rotZ = 0) {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(rotX, 0, rotZ);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(index, this.dummy.matrix);
  }

  updateVisuals(time) {
    this.points.forEach((point, index) => {
      const height = getWaveHeight(point.x, point.z, time);
      const rotZ = Math.sin(time * 1.35 + index * 0.41) * 0.07;
      const rotX = Math.cos(time * 1.15 + index * 0.37) * 0.05;
      this.setInstance(this.baseInstances, index, point.x, height + 0.4, point.z, rotX, rotZ);
      this.setInstance(this.stripeInstances, index, point.x, height + 0.7, point.z, rotX, rotZ);
      this.setInstance(this.topInstances, index, point.x, height + 1.4, point.z, rotX, rotZ);
      this.setInstance(this.beaconInstances, index, point.x, height + 1.95, point.z, rotX, rotZ);
    });
    this.floatPoints.forEach((point, index) => {
      const height = getWaveHeight(point.x, point.z, time) + 0.08;
      this.setInstance(this.floatInstances, index, point.x, height, point.z, 0, Math.sin(time + point.phase) * 0.08);
    });

    for (const mesh of [this.baseInstances, this.stripeInstances, this.topInstances, this.beaconInstances, this.floatInstances]) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  getSignedDistance(x, z) {
    const { minX, maxX, minZ, maxZ, cornerRadius: r } = this.bounds;
    const cx = THREE.MathUtils.clamp(x, minX + r, maxX - r);
    const cz = THREE.MathUtils.clamp(z, minZ + r, maxZ - r);
    return Math.hypot(x - cx, z - cz) - r;
  }

  getInwardNormal(x, z) {
    const { minX, maxX, minZ, maxZ, cornerRadius: r } = this.bounds;
    const cx = THREE.MathUtils.clamp(x, minX + r, maxX - r);
    const cz = THREE.MathUtils.clamp(z, minZ + r, maxZ - r);
    const dx = cx - x;
    const dz = cz - z;
    const length = Math.hypot(dx, dz);
    return length > 0.001 ? { nx: dx / length, nz: dz / length } : { nx: 0, nz: 1 };
  }

  update(nav, delta, elapsedTime, hud) {
    if (elapsedTime - this.lastVisualUpdate > 1 / 20) {
      this.updateVisuals(elapsedTime);
      this.lastVisualUpdate = elapsedTime;
    }

    const distance = this.getSignedDistance(nav.x, nav.z);
    if (distance > -this.bounds.warningDist) {
      const factor = Math.min(1, (distance + this.bounds.warningDist) / this.bounds.warningDist);
      const { nx, nz } = this.getInwardNormal(nav.x, nav.z);
      if (nav.speed > 1.5) nav.speed *= Math.max(0.5, 1 - factor * 2.2 * delta);
      nav.driftVelX += nx * factor * 14 * delta;
      nav.driftVelZ += nz * factor * 14 * delta;

      if (distance > 15) {
        nav.x += nx * (distance - 15) * 0.5;
        nav.z += nz * (distance - 15) * 0.5;
        nav.speed *= 0.2;
      }
      if (!this.warningActive && hud) {
        hud.showBanner('ÁREA LIMITE ⚓', 'Vamos voltar para a área de pesca!');
        this.warningActive = true;
      }
    } else if (this.warningActive && hud) {
      hud.hideBanner();
      this.warningActive = false;
    }
  }
}
