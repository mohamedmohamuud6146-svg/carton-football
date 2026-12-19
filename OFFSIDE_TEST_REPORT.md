# Offside Law 11 Evaluator — Specification & Logic Verification

Module: `src/game/rules.ts` (`captureOffsideSnapshot`)

## Rules Enforced
1. **Second-Last Opponent Line:** Opponents are sorted by closeness to their own goal line. `secondLastOppX` sets the defensive reference line (including goalkeeper).
2. **Ball Position Override:** If the ball is closer to the goal line than the second-last opponent, the ball position becomes the effective offside line (`Math.max(0, ballX, secondLastOppX)` when attacking `+X`).
3. **Own-Half Exemption:** Attackers in their own half (`x <= 0.2` attacking `+X` or `x >= -0.2` attacking `-X`) are never flagged offside.
4. **Set-Piece Exemptions:** `source === 'THROW_IN' | 'GOAL_KICK' | 'CORNER'` immediately returns an empty `flaggedPlayerIds` set.
5. **Pass-Moment Snapshot:** `engine.ts` captures the snapshot at the exact instant `executePass` releases the ball — players running past the line *after* the pass is kicked are NOT flagged.
6. **Optional Visual Line:** When `settings.showOffsideLine` is enabled in Settings, a sky-blue tactical line renders across the pitch at `offsideLineX` during passes and offside calls.

## Automated Unit Test Status
- Static TypeScript verification and build compilation are run via `compile_applet` and `lint_applet`.
- No dedicated Jest/Vitest runner is currently configured in `package.json`; manual scenario review covers open-play passes, own-half runs, throw-ins, corners, and goal kicks.
