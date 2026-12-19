# CARTOON FOOTBALL — BUILD REPORT

## 1. Web / Core Simulation Bundle (PES Mobile Gameplay Update)
- **Command**: `npm run build` (`tsc --noEmit && vite build`)
- **Result**: **SUCCEEDED**
- **Output Directory**: `dist/` (`dist/index.html` + Babylon.js / Rapier3D / React bundle)

## 2. Windows Desktop Executable (Electron)
- **Command**: `$env:CSC_IDENTITY_AUTO_DISCOVERY = "false"; npx electron-builder --win`
- **Result**: **SUCCEEDED**
- **Artifacts Generated**:
  - Single-File Portable EXE: `release/CartoonFootball-0.2.0-win-x64-portable.exe` (82,374,674 bytes)
  - Unpacked Application: `release/win-unpacked/Cartoon Football.exe` (188,784,128 bytes)
- **Launch Verification**:
  - Launched `release/win-unpacked/Cartoon Football.exe` and verified process remained alive (`HasExited=False`).

## 3. Android APK (Capacitor 7)
- **Project Scaffolding & Web Sync**: **SUCCEEDED** (`npx cap sync` updated `android/app/src/main/assets/public`).
- **APK Compilation Status**: **BLOCKED BY MISSING HOST TOOLCHAIN**
  - Missing `ANDROID_HOME` / Android SDK (`platform-tools`, `build-tools`, Android platform SDK).
  - Missing `gradle` on PATH and JDK 17+ (host currently has Java `1.8.0_231`).
