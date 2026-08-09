import * as THREE from 'three';

/**
 * Lightweight procedural archipelago with defined ridges, beaches, cliffs and
 * instanced vegetation. The detail comes from silhouette and vertex colour,
 * so it stays inexpensive on the Galaxy Tab A7 Lite.
 */
export class Islands {
  constructor(scene, { tabletProfile = false } = {}) {
    this.scene = scene;
    this.tabletProfile = tabletProfile;
    this.colliders = [];
    this.islandsGroup = new THREE.Group();
    this.scene.add(this.islandsGroup);
    this.createIslands();
  }

  hash(x, y, seed) {
    const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return value - Math.floor(value);
  }

  smoothNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = this.hash(ix, iy, seed);
    const b = this.hash(ix + 1, iy, seed);
    const c = this.hash(ix, iy + 1, seed);
    const d = this.hash(ix + 1, iy + 1, seed);
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(a, b, ux),
      THREE.MathUtils.lerp(c, d, ux),
      uy
    );
  }

  fbm(x, y, seed) {
    let value = 0;
    let amplitude = 0.55;
    let frequency = 1;
    for (let octave = 0; octave < 4; octave++) {
      value += this.smoothNoise(x * frequency, y * frequency, seed + octave * 13) * amplitude;
      frequency *= 2.03;
      amplitude *= 0.48;
    }
    return value / 1.03;
  }

  terrainHeight(nx, nz, config) {
    const radial = Math.sqrt(nx * nx + nz * nz);
    const edge = Math.pow(Math.max(0, 1 - Math.pow(radial, 1.72)), 1.15);
    if (edge <= 0) return -2.3;

    const broad = this.fbm(nx * 2.2 + 4, nz * 2.2 - 2, config.seed);
    const detail = this.fbm(nx * 6.0 - 7, nz * 6.0 + 5, config.seed + 29);
    const ridge = 1 - Math.abs(detail * 2 - 1);

    let peaks = 0;
    for (const peak of config.peaks) {
      const dx = (nx - peak.x) / peak.w;
      const dz = (nz - peak.z) / peak.d;
      peaks += Math.exp(-(dx * dx + dz * dz) * 1.8) * peak.h;
    }

    const mountain = 0.12 + broad * 0.24 + ridge * 0.17 + peaks * 0.58;
    return -1.8 + config.height * edge * mountain;
  }

  createTerrain(config) {
    const segmentsX = this.tabletProfile ? config.segments - 10 : config.segments;
    const segmentsZ = Math.round(segmentsX * config.depth / config.width);
    const geometry = new THREE.PlaneGeometry(config.width, config.depth, segmentsX, segmentsZ);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const nx = x / (config.width * 0.5);
      const nz = z / (config.depth * 0.5);
      positions.setY(i, this.terrainHeight(nx, nz, config));
    }
    geometry.computeVertexNormals();

    const colors = [];
    const normal = geometry.attributes.normal;
    const sand = new THREE.Color(0xd8bc82);
    const grass = new THREE.Color(0x477b35);
    const forest = new THREE.Color(0x244c2d);
    const rock = new THREE.Color(0x62645e);
    const highRock = new THREE.Color(0x85837a);
    const sunGrass = new THREE.Color(0x6f9a46);
    const color = new THREE.Color();

    for (let i = 0; i < positions.count; i++) {
      const y = positions.getY(i);
      const slope = normal.getY(i);
      if (y < 1.3) {
        color.copy(sand);
      } else if (slope < 0.64) {
        const rockMix = THREE.MathUtils.clamp((y - 8) / 35, 0, 1);
        color.copy(rock).lerp(highRock, rockMix);
      } else if (y < config.height * 0.34) {
        color.copy(grass).lerp(forest, THREE.MathUtils.clamp(y / 35, 0, 0.7));
      } else {
        color.copy(forest).lerp(highRock, THREE.MathUtils.clamp((y - 28) / 38, 0, 0.62));
      }

      const x = positions.getX(i);
      const z = positions.getZ(i);
      const light = 0.88 + this.hash(x * 0.08, z * 0.08, config.seed + 91) * 0.17;
      color.multiplyScalar(light);
      if (normal.getX(i) < -0.25 && slope > 0.68) color.lerp(sunGrass, 0.12);
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.93,
      metalness: 0,
      flatShading: false
    });
    return new THREE.Mesh(geometry, material);
  }

  addVegetation(group, terrain, config) {
    const positions = terrain.geometry.attributes.position;
    const normals = terrain.geometry.attributes.normal;
    const candidates = [];
    const step = Math.max(7, Math.floor(positions.count / (this.tabletProfile ? 75 : 115)));

    for (let i = config.seed % step; i < positions.count; i += step) {
      const y = positions.getY(i);
      if (y < 3.5 || y > config.height * 0.52 || normals.getY(i) < 0.72) continue;
      if (this.hash(positions.getX(i), positions.getZ(i), config.seed) < 0.28) continue;
      candidates.push({ x: positions.getX(i), y, z: positions.getZ(i), scale: 0.75 + this.hash(i, y, config.seed + 4) * 1.1 });
    }

    if (!candidates.length) return;
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.25, 1.7, 5);
    const crownGeo = new THREE.ConeGeometry(1.05, 3.3, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4d3824, roughness: 1 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x1f542f, roughness: 0.95 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, candidates.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, candidates.length);
    const dummy = new THREE.Object3D();

    candidates.forEach((tree, index) => {
      dummy.position.set(tree.x, tree.y + 0.75 * tree.scale, tree.z);
      dummy.rotation.y = this.hash(index, config.seed, 8) * Math.PI * 2;
      dummy.scale.set(tree.scale, tree.scale, tree.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(index, dummy.matrix);

      dummy.position.y = tree.y + 2.25 * tree.scale;
      dummy.updateMatrix();
      crowns.setMatrixAt(index, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    group.add(trunks, crowns);
  }

  createIsland(config) {
    const group = new THREE.Group();
    const terrain = this.createTerrain(config);
    group.add(terrain);
    this.addVegetation(group, terrain, config);
    group.position.set(config.x, -1.1, config.z);
    group.rotation.y = config.rotation;
    this.islandsGroup.add(group);
  }

  createIslands() {
    const configs = [
      {
        x: -270, z: -210, width: 310, depth: 205, height: 78, segments: 66, seed: 17, rotation: 0.28,
        peaks: [{ x: -0.42, z: -0.1, w: 0.28, d: 0.45, h: 0.9 }, { x: -0.02, z: 0.08, w: 0.34, d: 0.42, h: 1.0 }, { x: 0.40, z: -0.12, w: 0.30, d: 0.38, h: 0.78 }]
      },
      {
        x: 290, z: -230, width: 265, depth: 185, height: 70, segments: 60, seed: 43, rotation: -0.24,
        peaks: [{ x: -0.34, z: 0.04, w: 0.30, d: 0.44, h: 0.72 }, { x: 0.12, z: -0.12, w: 0.32, d: 0.35, h: 1.08 }, { x: 0.48, z: 0.12, w: 0.24, d: 0.34, h: 0.66 }]
      },
      {
        x: 0, z: -385, width: 150, depth: 112, height: 47, segments: 44, seed: 71, rotation: 0.08,
        peaks: [{ x: -0.28, z: 0.02, w: 0.34, d: 0.42, h: 0.76 }, { x: 0.24, z: -0.08, w: 0.32, d: 0.38, h: 0.92 }]
      }
    ];

    configs.forEach((config) => this.createIsland(config));
    this.colliders = [
      { x: -270, z: -210, radius: 145, type: 'island' },
      { x: 290, z: -230, radius: 158, type: 'island' },
      { x: 0, z: -385, radius: 86, type: 'island' }
    ];
  }
}
