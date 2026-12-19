# PLAYER AI SPECIFICATION

## 1. Offline-First Deterministic Architecture
All AI (Team, Player, Goalkeeper) executes locally in TypeScript at simulation/AI tick rates with **zero external API or internet dependency**.

## 2. Team AI Layer
- Tracks possession state (`HOME_POSSESSION`, `AWAY_POSSESSION`, `CONTESTED`, `SET_PIECE`).
- Adjusts defensive line and attacking block dynamically along the pitch Z-axis based on ball position.
- Computes formation anchor targets per role (`GK`, `LB`, `CB`, `RB`, `CDM`, `CM`, `CAM`, `LW`, `RW`, `ST`) for both 5v5 and 11v11 pitches.
- Triggers **Pressing** (nearest 1–2 defenders close down ball carrier), **Cover** (remaining defenders protect central lane), and **Counterattack Runs** (wide/forward players sprint into open channels on turnover).

## 3. Outfield Player AI Layer
- **With Ball**:
  1. Evaluates clear shooting lane (distance to goal, angle, GK positioning, defender block cone). Fires normal/finesse/power shot if expected value exceeds threshold.
  2. Evaluates forward/support/through pass options scored by openness, forward progression, and receiver velocity.
  3. Otherwise dribbles toward open space away from nearest pressing opponent.
- **Without Ball**:
  - Nearest teammate to ball presses or tracks ball trajectory (interception).
  - Attacking teammates make diagonal support runs or hold width for pass triangles.
  - Defensive teammates mark nearest unmarked opponent in their zone.

## 4. Goalkeeper AI Layer
- Tracks optimal bisector position on the goal arc between ball and goal center.
- Predicts incoming ball trajectory (`ball.pos + ball.vel * t`) when shot velocity toward goal exceeds threshold.
- Triggers directional dive (`GK_DIVE_LEFT`, `GK_DIVE_RIGHT`), catch, or parry impulse based on shot height, distance, and `goalkeeping` rating.
- Distributes ball to open defender/midfielder shortly after securing a catch.
