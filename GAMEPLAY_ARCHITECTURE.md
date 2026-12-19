# Gameplay Architecture

## Engine Stack
- **UI & State Shell:** React 19 + TypeScript + Tailwind CSS v4 (RTL Arabic default, English toggle).
- **3D Rendering:** Three.js (`WebGLRenderer`, ACES filmic tone mapping, `PMREMGenerator` room environment, instanced stadium crowd, dynamic goal net deformation).
- **Simulation Core:** Fixed-timestep (`1/60s`) decoupled class `FootballEngine` (`src/game/engine.ts`) with zero React re-renders inside the physics tick. React receives throttled `MatchSnapshot` updates (`~12 Hz`).
- **Persistence:** `localStorage` (`src/utils/storage.ts`) storing coins, owned roster, lineups, player upgrade levels, Cup bracket progress, pack history, and settings.

## Key Modules
- `src/types/game.ts` — Shared types, `BALL_RADIUS = 0.18`, enlarged `PITCH_PRESETS` (`5v5`: `70×46m`, `11v11`: `120×78m`), formations, and settings defaults.
- `src/data/players.ts` — Full squad database, attributes, rarity tiers, playing styles, skills, kits, and pack catalog.
- `src/game/models.ts` — Sculpted articulated player rig (`buildPlayerRig`) and stadium builder (`buildStadium`).
- `src/game/rules.ts` — Individual `buildPlayerPersonality` mapping and Law 11 `captureOffsideSnapshot` evaluator.
- `src/game/commentary.ts` — `ArabicCommentator` using browser Web Speech API (`ar-EG` / `en-GB`) with broadcast subtitle fallback.
- `src/game/textures.ts` — Procedural PBR turf, jersey, face, stitched ball, net, sky, and overhead power bar canvas textures.
- `src/game/sound.ts` — Procedural Web Audio synthesizer (kicks, bounces, post clang, net swish, whistles, crowd excitement).
- `src/components/PlayerCard.tsx` — Tiered collectible card with procedural SVG portrait matching each player's 3D DNA.
