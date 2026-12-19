# BALL PHYSICS SPECIFICATION

## 1. Fixed-Timestep Simulation
- Simulation runs via **Rapier3D** (`@dimforge/rapier3d-compat`) decoupled from render frame rate using an accumulator at fixed `dt = 1 / 60` seconds (clamped max frame delta `0.05s` to avoid spiral of death).
- Gravity: `g = -9.81 m/s²` on Y-axis.

## 2. Ball Rigid Body Properties
- **Shape**: Sphere collider, radius `R = 0.11m` (standard size 5 football).
- **Mass / Density**: `0.43 kg`.
- **Restitution**: `0.72` (realistic turf bounce).
- **Linear Damping (Air Drag)**: `0.18` in air; additional turf rolling resistance when `y <= R + 0.03` and `|vy| < 0.4`.
- **Angular Damping**: `0.65`.
- **Continuous Collision Detection (CCD)**: Enabled on the ball body so high-velocity power shots (`>30 m/s`) never tunnel through goalposts, crossbars, nets, or goalkeepers.

## 3. Aerodynamics & Spin (Magnus Effect)
- Angular velocity vector $\vec{\omega}$ generates lateral Magnus acceleration:
  $$\vec{F}_{\text{magnus}} = k_M (\vec{\omega} \times \vec{v})$$
- Finesse and curved shots apply vertical axis spin ($\omega_y$); topspin/dipping shots apply lateral axis spin ($\omega_x, \omega_z$).

## 4. Colliders & Goal Detection
- **Pitch Ground**: Flat rigid collider at `y = 0` with turf friction `0.62`.
- **Goalposts & Crossbars**: Static cylinder/capsule colliders with high restitution (`0.84`) for authentic metallic rebound + post-hit audio trigger.
- **Goal Nets**: Multi-panel damped cloth/mesh colliders behind the goal line with low restitution (`0.08`) and high damping (`0.85`) so the ball visibly settles inside the net without bouncing straight back out.
- **Goal Sensor**: Trigger volume behind the goal line (`|z| > halfLength + R` and `|x| < goalHalfWidth` and `y < goalHeight`) for exact 3D goal detection.
