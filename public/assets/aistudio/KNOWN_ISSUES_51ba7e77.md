# KNOWN ISSUES

## Environment / Toolchain Constraints
1. **Android APK Compilation Blocked on Current Host**:
   - Missing `ANDROID_HOME` / Android SDK, `gradle`, `adb`, and JDK 17+ (host currently has Java 1.8.0_231).
   - Capacitor Android configuration and build scripts are scaffolded, and the web bundle compiles cleanly for Capacitor (`dist/`), while final `.apk` binary assembly requires installing Android SDK + JDK 17+.
2. **Blender & Figma MCP Not Installed**:
   - Original 3D cartoon meshes (players, expressive faces, kits, stadium, goalposts, nets) are constructed procedurally via Babylon.js geometry and materials rather than imported `.glb` exports from Blender.

## Gameplay & Engine Notes (Tracked for Next Phases)
- Full 1500-system catalog (`GAMEPLAY-0001`..`GAMEPLAY-1500`) is registered and tracked; Phase 2 delivers core playable match systems as `COMPLETED` while remaining advanced systems progress through `PLANNED` / `IN_PROGRESS` / `BACKLOG` across Phases 3–15.
