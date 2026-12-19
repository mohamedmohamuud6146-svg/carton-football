# ANIMATION SPECIFICATION

## 1. Articulated Cartoon Character Rig
Each player is built from original hierarchical Babylon.js `TransformNode` joints:
- `root` → `hips` → `torso` → `neck` → `head` (with cartoon hair/style, expressive eyes, eyebrows, mouth, ears)
- `torso` → `leftShoulder` → `leftUpperArm` → `leftForearm` → `leftHand`
- `torso` → `rightShoulder` → `rightUpperArm` → `rightForearm` → `rightHand`
- `hips` → `leftHip` → `leftThigh` → `leftShin` → `leftBoot`
- `hips` → `rightHip` → `rightThigh` → `rightShin` → `rightBoot`

## 2. Procedural Animation Blending & State Machine
- Smooth exponential damping (`lerp` / `slerp` with blend speed `12–18 rad/s`) blends every joint target angle between states, preventing frozen limbs, teleporting poses, or snapping.
- **Stride Coupling**: Leg swing frequency and amplitude scale directly with actual horizontal physics velocity (`speed / maxSpeed`), eliminating foot sliding.
- **Action Overlays**: Kick windup/follow-through (`PASS_KICK`, `SHOOT_KICK`, `CHIP_KICK`), `SLIDING_TACKLE`, `HEADER` jump, `GK_DIVE`, and `CELEBRATE` flip/fist-pump blend cleanly over locomotion and return smoothly to run/idle.
- **Expressive Faces**: Eye/brow/mouth poses react to sprinting effort, tackling, conceding, and goal celebrations.
