# AUDIO SPECIFICATION

## 1. Engine Architecture
Built on the **Web Audio API** (`AudioContext`, `StereoPannerNode` / `PannerNode`, `GainNode`, `DynamicsCompressorNode`) with zero placeholder silence or dummy stubs.

## 2. Audio Buses
- `master`: Global output compressor + volume control.
- `stadium`: Continuous procedural crowd ambience, swell reactions on near-misses, roar on goals, referee whistles (kickoff, half-time, full-time, goal).
- `sfx`: Spatialized 3D positional match sound effects (distance-attenuated and stereo-panned relative to camera/ball position):
  - Ball kick (soft ground pass, medium lob, heavy power shot)
  - Ball bounce & turf roll
  - Goalpost/crossbar metallic clank
  - Goal net swish impact
  - Header thump
  - Tackle slide / body contact
  - Goalkeeper catch / punch
- `ui`: Button clicks, pause/resume chimes, match start/end fanfare.

## 3. Voice Pooling & Optimization
Active synthesized voices are capped via a voice pool (`MAX_CONCURRENT_SFX = 16`) with cooldown throttling on rapid collisions (e.g., ball rolling/bouncing) to avoid audio clipping on mobile and desktop.
