# CAMERA SPECIFICATION

## 1. Primary Camera Architecture
- **Elevated Angled Top-Down Broadcast View** modeled after the Mini Football reference:
  - Looks across the pitch width (`+X` / `-X` attack axis or `+Z` / `-Z` configured cleanly—we use `+Z` / `-Z` pitch length with camera elevated on `-X` side looking across the pitch so left-to-right attack feels natural like broadcast/Mini Football!).
  - Wait: let's double-check Mini Football camera orientation! In Mini Football, the player attacks Left-to-Right (`+X` on screen), camera sits elevated on the near touchline (`-Z` side looking toward `+Z`), showing both touchlines and goal mouths cleanly at an angled elevated perspective! Having Home attack Left → Right (`+X`) and Away attack Right → Left (`-X`) makes virtual joystick movement (`Right = +X`, `Up = +Z` into depth) 100% intuitive for mobile & PC players!

## 2. Presets
- `DEFAULT`: Balanced elevated broadcast angle (`height ~17m`, `offsetZ ~-22m`, smooth ball + active player weighted tracking).
- `WIDE`: Higher & farther view (`height ~23m`, `offsetZ ~-29m`) for full tactical visibility.
- `DYNAMIC`: Tighter zoom during attacks near the penalty box + subtle goal-awareness lead.
- `CLOSE`: Lower action-focused follow camera (`height ~12m`, `offsetZ ~-15m`).
- `TACTICAL`: High overhead angle (`height ~29m`, `offsetZ ~-16m`) for formation shape.

## 3. Pitch Adaptation
Camera zoom bounds, horizontal pan limits, and lead weights adapt automatically between **5v5** (`44m × 26m`) and **11v11** (`100m × 64m`).
