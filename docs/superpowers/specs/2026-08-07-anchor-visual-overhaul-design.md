# Design Specification: Anchor Visual Overhaul (Âncora de Ferro Forjado Naval 3D)

Date: 2026-08-07

## Overview
Overhaul the simple, primitive-based anchor visual model in `src/models/Anchor.js` into an authentic, highly detailed 3D naval anchor made of forged dark iron with 3D chain links, shackle, stock stoppers, flared triangular flukes, and deck mounting roller bracket.

## Design Details

### 1. Geometry & Components
- **Shackle (Manilha)**: U-shaped metal clevis with a transverse locking pin at the top ring.
- **Stock (Cepo)**: Horizontal stabilizer bar with prominent spherical stoppers at both ends.
- **Shank (Haste Central)**: Tapered central shank connecting shackle to crown with defined bevels.
- **Crown & Arms (Coroa e Braços)**: Thickened central crown hub with elegant sweeping arms.
- **Flukes (Pás)**: Triangular flared flukes with bevels and sharp tips.
- **Anchor Chain (Corrente 3D)**: Interlocking 3D torus chain links alternated at 90 degrees going from the shackle to the deck roller and into the sea when lowered.
- **Deck Hawse Roller (Rolete de Proa)**: Metallic roller mount bracket attached to the boat hull deck.

### 2. Materials & PBR Shading
- `darkIronMaterial`: Forged dark iron finish (`#22252a`), `metalness: 0.85`, `roughness: 0.35`.
- `chainMaterial`: Dark metallic link finish (`#1e2023`), `metalness: 0.80`, `roughness: 0.40`.
- `accentMaterial`: Metallic pin accents (`#40444b`).

### 3. Integration & Animation
- Replaces primitive shapes in `src/models/Anchor.js`.
- Maintains smooth dropping animation (`setDropped(isDropped)` & `update(delta)`).
