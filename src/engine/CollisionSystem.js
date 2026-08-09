/**
 * CollisionSystem - Physics collision detection & response for boat vs world obstacles
 * Uses circular colliders for islands, rocks, and structures.
 * Tests 3 hull points (bow, port, starboard) against each collider.
 */
export class CollisionSystem {
  constructor(audioSynthesizer) {
    this.audio = audioSynthesizer;
    this.colliders = [];
    this.lastCollisionTime = 0;
    this.collisionCooldown = 0.25; // minimum seconds between collision sounds
    this.screenShake = { intensity: 0, decay: 6.0 };
    this.scrapeTimer = 0;
  }

  /**
   * Set world colliders (called once after Islands are built)
   * @param {Array<{x: number, z: number, radius: number, type: string}>} colliders
   */
  setColliders(colliders) {
    this.colliders = colliders;
  }

  /**
   * Check boat position against all colliders and apply physics response
   * Called every frame after Navigation.update()
   */
  update(nav, delta, elapsedTime) {
    // Decay screen shake smoothly
    if (this.screenShake.intensity > 0.0005) {
      this.screenShake.intensity *= Math.max(0, 1 - delta * this.screenShake.decay);
    } else {
      this.screenShake.intensity = 0;
    }

    this.scrapeTimer = Math.max(0, this.scrapeTimer - delta);

    // Boat collision hull dimensions (half extents)
    const boatLength = 5.0;  // bow to center
    const boatWidth = 2.5;   // beam half-width

    // Direction vectors from heading
    const sinH = Math.sin(nav.heading);
    const cosH = Math.cos(nav.heading);

    // 3 hull test points in world space
    const testPoints = [
      // Bow (front tip) — furthest forward
      { x: nav.x - sinH * boatLength, z: nav.z - cosH * boatLength },
      // Port (left side)
      { x: nav.x - cosH * boatWidth, z: nav.z + sinH * boatWidth },
      // Starboard (right side)
      { x: nav.x + cosH * boatWidth, z: nav.z - sinH * boatWidth }
    ];

    let collisionHandled = false;

    for (const col of this.colliders) {
      if (collisionHandled) break;

      // Quick broad-phase: skip colliders that are clearly too far
      const cdx = nav.x - col.x;
      const cdz = nav.z - col.z;
      const centerDist = Math.sqrt(cdx * cdx + cdz * cdz);

      if (centerDist > col.radius + boatLength + 12) continue;

      // === FULL BODY COLLISION (center of boat inside collider) ===
      if (centerDist < col.radius) {
        const speed = Math.abs(nav.speed);
        const intensity = Math.min(1, speed / nav.maxSpeed);

        // Normal pointing from collider center → boat
        const nx = centerDist > 0.01 ? cdx / centerDist : 1;
        const nz = centerDist > 0.01 ? cdz / centerDist : 0;

        // Push boat completely outside the collider
        nav.x = col.x + nx * (col.radius + 1.5);
        nav.z = col.z + nz * (col.radius + 1.5);

        // Bounce: reverse speed with energy loss
        if (speed > 0.5) {
          nav.speed *= -0.35;
        } else {
          nav.speed = 0;
        }

        // Lateral drift push away from obstacle
        nav.driftVelX += nx * intensity * 8;
        nav.driftVelZ += nz * intensity * 8;

        // Screen shake proportional to impact force
        this.screenShake.intensity = Math.max(
          this.screenShake.intensity,
          intensity * 0.12
        );

        // Play impact audio (with cooldown to prevent spam)
        this._playCollisionAudio(intensity, elapsedTime);

        collisionHandled = true;
        continue;
      }

      // === GRAZING / SCRAPING (hull point inside collider) ===
      for (const pt of testPoints) {
        const dx = pt.x - col.x;
        const dz = pt.z - col.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < col.radius) {
          const penetration = col.radius - dist;
          const speed = Math.abs(nav.speed);
          const intensity = Math.min(1, speed / nav.maxSpeed);

          // Normal outward from collider
          const nx = dist > 0.01 ? dx / dist : 1;
          const nz = dist > 0.01 ? dz / dist : 0;

          // Push boat out from this contact point
          nav.x += nx * (penetration + 0.8);
          nav.z += nz * (penetration + 0.8);

          // Reduce speed (friction from scraping)
          nav.speed *= 0.7;

          // Light drift away
          nav.driftVelX += nx * intensity * 4;
          nav.driftVelZ += nz * intensity * 4;

          // Light screen shake
          this.screenShake.intensity = Math.max(
            this.screenShake.intensity,
            intensity * 0.06
          );

          // Scraping sound with its own timer
          if (this.scrapeTimer <= 0 && speed > 0.3) {
            this.scrapeTimer = 0.4;
            if (elapsedTime - this.lastCollisionTime > this.collisionCooldown) {
              this.lastCollisionTime = elapsedTime;
              this.audio.playCollisionSoft(intensity * 0.6);
            }
          }

          collisionHandled = true;
          break;
        }
      }
    }
  }

  /**
   * Internal: play appropriate collision sounds based on impact intensity
   */
  _playCollisionAudio(intensity, elapsedTime) {
    if (elapsedTime - this.lastCollisionTime < this.collisionCooldown) return;
    this.lastCollisionTime = elapsedTime;

    if (intensity > 0.35) {
      this.audio.playCollisionHard(intensity);
    } else {
      this.audio.playCollisionSoft(intensity);
    }

    if (intensity > 0.15) {
      this.audio.playSplash(intensity);
    }

    if (intensity > 0.5) {
      setTimeout(() => this.audio.playWoodCreak(), 150);
    }
  }

  /**
   * Returns camera offset for screen shake effect
   * @returns {{x: number, y: number, z: number}}
   */
  getScreenShake() {
    if (this.screenShake.intensity < 0.001) {
      return { x: 0, y: 0, z: 0 };
    }
    const i = this.screenShake.intensity;
    return {
      x: (Math.random() - 0.5) * i * 2,
      y: (Math.random() - 0.5) * i * 2,
      z: (Math.random() - 0.5) * i
    };
  }
}
