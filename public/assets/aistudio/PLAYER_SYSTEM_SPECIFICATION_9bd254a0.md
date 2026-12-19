# PLAYER SYSTEM SPECIFICATION

## 1. Player Attributes & Gameplay Impact
Every outfield player and goalkeeper has concrete attributes (1–99) that directly govern simulation values:
- **Speed (`pace`)**: Scales maximum sprint velocity (`5.8 + (pace / 100) * 3.4` m/s), ensuring a `95` pace player visibly outruns a `65` pace player.
- **Acceleration (`acceleration`)**: Governs force ramp-up from rest to top speed.
- **Agility (`agility`)**: Controls angular turn rate (`rad/s`), dribble change-of-direction sharpness, and recovery time after tackles.
- **Passing (`passing`)**: Controls pass target accuracy, pass velocity envelope, and through-ball lead precision.
- **Shooting (`shooting`)**: Scales shot exit speed, shot dispersion cone, curve potential, and volley/header accuracy.
- **Dribbling (`dribbling`)**: Controls ball tether distance during close control, sprint-dribble touch frequency, and skill-move effectiveness.
- **Defending (`defending`)**: Scales standing/sliding tackle reach, interception radius, and clean-dispossession probability.
- **Physical (`physical`)**: Governs duel shoulder-to-shoulder resistance, stamina drain resistance, and jump height.
- **Goalkeeping (`goalkeeping`)**: Scales GK reaction latency, dive impulse velocity, catch vs. parry probability, and distribution range.

## 2. Locomotion States
- `IDLE`, `WALK`, `JOG`, `RUN`, `SPRINT`, `STRAFE_LEFT`, `STRAFE_RIGHT`, `BACKPEDAL`
- `PASS_KICK`, `SHOOT_KICK`, `CHIP_KICK`, `HEADER`, `VOLLEY`
- `STANDING_TACKLE`, `SLIDING_TACKLE`, `FALLING`, `RECOVERING`, `CELEBRATE`
- `GK_READY`, `GK_DIVE_LEFT`, `GK_DIVE_RIGHT`, `GK_CATCH`, `GK_PUNCH`

## 3. Pitch Configurations
- **5v5 Pitch**: `44m × 26m`, Goals `4.2m × 2.1m`, compact diamond/box formations (`1-2-1-1`, `1-1-2-1`), faster transitions.
- **11v11 Pitch**: `100m × 64m`, Goals `7.32m × 2.44m`, standard formations (`4-3-3`, `4-4-2`, `4-2-3-1`), full tactical spacing.
