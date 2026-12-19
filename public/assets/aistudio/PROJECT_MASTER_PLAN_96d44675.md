# CARTOON FOOTBALL — PROJECT MASTER PLAN

## 1. Vision & Delivery Strategy
**CARTOON FOOTBALL** is a 3D cartoon football game built with **TypeScript, Babylon.js, React, Vite, Rapier3D Physics, Web Audio API, Electron (Windows EXE), and Capacitor (Android APK)**.

Following **PLAYABLE GAMEPLAY FIRST**:
- **Phase 1 & 2 (Immediate Playable Match)**: Full 3D pitch (5v5 & 11v11), animated articulated 3D cartoon players with expressive faces and kits, independent Rapier3D football physics, goalposts/nets/detection, elevated angled camera, mobile dual-side controls + keyboard support, offline Team/Player/GK AI, procedural Web Audio stadium & match SFX, graphics presets (`LOW`, `MEDIUM`, `HIGH`, `ULTRA`), and packaged Windows `.exe`.
- **Phases 3–15**: Iterative expansion and verification of all **1500 gameplay systems** (`GAMEPLAY-0001` through `GAMEPLAY-1500`), player database, career/tournaments, studio tools, and online multiplayer.

## 2. Technology Stack & Environment Audit
- **Core Engine**: TypeScript 5.7, Babylon.js 7.x (WebGL2 + optional WebGPU), Rapier3D (`@dimforge/rapier3d-compat` fixed-timestep physics), React 19, Vite 6.
- **Audio**: Web Audio API with master/SFX/stadium/UI buses, 3D spatial attenuation, voice pooling.
- **Desktop Packaging**: Electron 34 + `electron-builder` (Windows x64 portable/installer `.exe`).
- **Mobile Packaging**: Capacitor 7 Android project (`capacitor.config.ts`, `@capacitor/android`).
- **Environment Tooling Detected**:
  - Node.js v26.13.1, npm 11.20.0, Git 2.56.1, Python 3.14.11, Java 1.8.0_231.
  - Missing for Android APK compilation: Android SDK (`ANDROID_HOME`), Gradle, JDK 17+.
  - Missing optional creative tools: Blender, Figma MCP server. (Original 3D cartoon meshes and UI components are built procedurally in Babylon.js and React/SVG.)

## 3. Architecture Overview
- `src/engine/` — Babylon.js scene, lighting, shadows, LOD, quality presets, stadium, 5v5/11v11 pitch, goalposts & 3D nets, articulated cartoon player rigs & animation state machine, camera controller.
- `src/physics/` — Rapier3D fixed-timestep world (60 Hz / 120 Hz substeps), independent ball rigid body, Magnus spin/curve, air drag, ground rolling friction, bounce, goalpost/crossbar/net colliders, player capsules, goal-line sensors.
- `src/gameplay/` — Match rules, clock, score, kickoff/reset, celebrations, context-sensitive passing (ground/long/through/lob/one-touch/back/first-time), shooting (normal/power/finesse/curved/chip/header/volley/low), dribbling/skills, tackling/interceptions, player switching.
- `src/ai/` — Offline Team AI (formations, pressing, counterattacks, support runs), Player AI (ball anticipation, space creation, pass/shot selection), Goalkeeper AI (positioning, reaction, diving, catching, parrying, distribution).
- `src/audio/` — Web Audio engine with spatial panning, distance attenuation, bus volume controls, procedural crowd/whistle/kick/post/net/UI synthesis & pooling.
- `src/controls/` — Left virtual analog (adjustable sensitivity, size, position) + right action buttons + keyboard/mouse bindings.
- `src/systems/` — Registry and catalog for all 1500 gameplay systems (`GAMEPLAY-0001`..`GAMEPLAY-1500`).
- `src/ui/` — Minimalist, responsive match HUD, pause menu, quality/camera/controls settings, end-of-match summary.
- `electron/` — Electron main & preload scripts for Windows `.exe`.

## 4. Phase Roadmap & Quality Gates
No phase advances until:
1. Implementation compiles cleanly (`tsc --noEmit` & `vite build`).
2. Automated tests (`vitest run`) pass without skipped assertions.
3. Playable build is verified.
4. `TESTING_REPORT.md`, `BUILD_REPORT.md`, and `GAMEPLAY_SYSTEMS_REGISTRY.md` are updated.
