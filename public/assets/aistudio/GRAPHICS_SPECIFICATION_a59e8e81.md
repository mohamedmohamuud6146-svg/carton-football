# GRAPHICS SPECIFICATION

## 1. Visual Identity
- **Style**: Premium 3D Cartoon Football inspired by Mini Football proportions (athletic, clean cartoon proportions—never distorted/bobblehead—expressive faces, vibrant kits with jersey numbers, detailed stadium bowls, floodlights, striped lush grass pitch, 3D goal nets).
- **Renderer**: Babylon.js WebGL2 (with WebGPU option where supported), PBR/cartoon-calibrated materials, directional stadium sun/floodlight + hemispheric fill lighting, real-time shadows.

## 2. Scalable Graphics Presets
| Preset | Hardware Scaling | Shadows | Anti-Aliasing | Crowd & Stadium Detail | Target FPS |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `LOW` | `1.35` (lower internal res) | Off | Off (FXAA off) | Simplified stands, reduced draw | 60 FPS (Low Android) |
| `MEDIUM` | `1.10` | `512px` PCF | FXAA | Standard stadium + crowd blocks | 60 FPS (Mid Android) |
| `HIGH` | `1.00` (native) | `1024px` PCFSoft | MSAA 2x + FXAA | Full stadium, animated floodlights, grass stripes | 60 FPS (High Android / PC) |
| `ULTRA` | `0.85` (supersampled) | `2048px` PCFSoft | MSAA 4x + Glow/Bloom | Full detail, specular pitch sheen, maximum draw | 60+ FPS (High-end PC) |
