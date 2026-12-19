# MOBILE CONTROLS SPECIFICATION

## 1. Dual-Zone Touch & Desktop Hybrid Input
- **Left Side — Virtual Analog Stick**:
  - Full 360° directional vector `(dx, dz)` normalized with smooth deadzone (`0.08`) and sprint outer-ring detection.
  - User-configurable **Sensitivity** (`0.6x`–`1.6x`), **Stick Size** (`90px`–`160px`), and **Position Offset** (X/Y screen margin).
  - Supports both floating-on-touch and anchored modes.
- **Right Side — Context-Sensitive Action Buttons**:
  - **PASS** (tap: Ground Pass / context One-Touch; hold: Long / Driven Pass; without ball: Call Press / Secondary Contain).
  - **THROUGH** (Through Pass into teammate run space; without ball: Intercept / Track).
  - **SHOOT** (tap: Normal/Low Shot; hold: Power/Curved/Chip Shot based on angle & movement; without ball: **SLIDE TACKLE**).
  - **SPRINT** (hold for sprint burst & sprint-dribble).
  - **SKILL** (feint / step-over / body turn with ball; **STANDING TACKLE** without ball).
  - **SWITCH** (switches control to optimal teammate closest to ball trajectory; automatic switch on pass reception).
- **Desktop Keyboard & Mouse Support** (seamless alongside touch):
  - Move: `WASD` or `Arrow Keys`
  - Sprint: `Shift`
  - Pass: `J` / `Space` / `K`
  - Through Pass: `U` / `W`-through (`E`)
  - Shoot / Tackle: `L` / `Enter` / `F`
  - Skill / Standing Tackle: `I` / `Q`
  - Switch Player: `Tab` / `C`
  - Pause: `Escape`
