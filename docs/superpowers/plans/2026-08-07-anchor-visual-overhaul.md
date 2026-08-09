# Anchor Visual Overhaul Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Overhaul `src/models/Anchor.js` to replace primitive mesh shapes with an authentic, highly detailed 3D naval forged-iron anchor featuring 3D chain links, shackle with bolt, stock stoppers, flared flukes, dark metallic PBR materials, and deck roller bracket.

**Architecture:** Procedurally construct high-fidelity Three.js geometries for the anchor parts (shackle, stock, shank, crown, arms, flukes, hawse roller, and interlocking chain links) with PBR MeshStandardMaterials. Maintain existing interface methods (`setDropped`, `update`).

**Tech Stack:** Three.js, ES Modules, JavaScript WebGL.

---

## Chunk 1: Anchor Model Reconstruction

### Task 1: Rebuild Anchor Model Geometry and Materials in `src/models/Anchor.js`

**Files:**
- Modify: `src/models/Anchor.js:1-90`

- [ ] **Step 1: Write detailed high-fidelity 3D Anchor implementation in `src/models/Anchor.js`**

Implement `buildAnchor()` with:
1. `shackle`: Torus/Cylinder U-shape pin assembly.
2. `stock`: Cylinder with sphere stoppers on ends.
3. `shank`: Main vertical shank with subtle taper.
4. `crown & arms`: Curved tubular arc with central reinforced crown block.
5. `flukes`: Beveled triangular mesh geometry flukes on left and right arms.
6. `chain`: Loop of interlocking 3D torus links extending from shackle down into the water.
7. `hawseRoller`: Bracket on deck for anchor housing.
8. `materials`: `darkIronMaterial` (`#24272c`, `metalness: 0.85`, `roughness: 0.35`), `pinMaterial` (`#3a3f47`), `chainMaterial` (`#1e2023`).

- [ ] **Step 2: Verify execution with local build/check**

Run: `npx vite build` (or check node build script) to ensure no syntax errors.
Expected: Build succeeds with zero errors.

- [ ] **Step 3: Commit changes**

```bash
git add src/models/Anchor.js docs/superpowers/
git commit -m "feat: overhaul anchor graphics with realistic 3D forged iron model and chain"
```
