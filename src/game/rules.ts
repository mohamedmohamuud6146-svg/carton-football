import type { PlayerAIPersonality, PlayerProfile, TeamSide } from '../types/game';

/** Build each player's individual AI personality from their real playing style & attributes */
export function buildPlayerPersonality(p: PlayerProfile): PlayerAIPersonality {
  const pas = p.attrs.pas / 100;
  const sho = p.attrs.sho / 100;
  const def = p.attrs.def / 100;
  const dri = p.attrs.dri / 100;
  const pos = p.attrs.pos / 100;

  const base: PlayerAIPersonality = {
    riskTaking: 0.45,
    passBias: 0.55,
    shootRange: 19 + sho * 9,
    pressTendency: 0.5,
    runFrequency: 0.5,
    composure: 0.45 + (p.attrs.pos * 0.35 + p.attrs.dri * 0.2) / 100,
    sweeperRadius: 2.5,
    widthBias: 0.35,
  };

  switch (p.style) {
    case 'PLAYMAKER':
      return { ...base, passBias: 0.82, riskTaking: 0.78, runFrequency: 0.58, shootRange: 24 + sho * 6 };
    case 'GOAL_POACHER':
      return { ...base, passBias: 0.30, riskTaking: 0.72, runFrequency: 0.92, shootRange: 22 + sho * 6 };
    case 'FOX_IN_BOX':
      return { ...base, passBias: 0.25, riskTaking: 0.65, runFrequency: 0.76, shootRange: 18 + sho * 5 };
    case 'TARGET_MAN':
      return { ...base, passBias: 0.62, riskTaking: 0.40, runFrequency: 0.48, shootRange: 19 + sho * 5 };
    case 'PROLIFIC_WINGER':
      return { ...base, passBias: 0.46, riskTaking: 0.68, runFrequency: 0.88, widthBias: 0.86 };
    case 'BOX_TO_BOX':
      return { ...base, passBias: 0.62, pressTendency: 0.74, runFrequency: 0.76 };
    case 'ANCHOR_MAN':
      return { ...base, passBias: 0.78, riskTaking: 0.22, pressTendency: 0.56, runFrequency: 0.25 };
    case 'DESTROYER':
      return { ...base, passBias: 0.58, pressTendency: 0.90, riskTaking: 0.28, runFrequency: 0.32 };
    case 'OFFENSIVE_FB':
      return { ...base, passBias: 0.62, runFrequency: 0.78, widthBias: 0.82, pressTendency: 0.65 };
    case 'BUILD_UP':
      return { ...base, passBias: 0.84, riskTaking: 0.25, pressTendency: 0.48 + def * 0.2, runFrequency: 0.22 };
    case 'OFFENSIVE_GK':
      return { ...base, sweeperRadius: 9.5, passBias: 0.85, composure: 0.75 + pos * 0.2 };
    case 'DEFENSIVE_GK':
      return { ...base, sweeperRadius: 3.5, passBias: 0.68, composure: 0.72 + pos * 0.2 };
    default:
      return { ...base, passBias: 0.48 + pas * 0.25 - dri * 0.1 };
  }
}

export interface OffsideSnapshot {
  passerTeam: TeamSide;
  ballX: number;
  source: 'OPEN_PLAY' | 'THROW_IN' | 'GOAL_KICK' | 'CORNER';
  offsideLineX: number;
  flaggedPlayerIds: Set<string>;
}

export interface RuleActor {
  id: string;
  team: TeamSide;
  x: number;
  z: number;
  isGK: boolean;
}

/**
 * Full Laws of the Game Offside Snapshot Evaluator
 * - Exempts throw-ins, goal kicks, and corners
 * - Exempts players inside their own half
 * - Compares attacking player strictly to BOTH ball and second-last opponent (including GK)
 */
export function captureOffsideSnapshot(
  passerTeam: TeamSide,
  passerId: string,
  ballX: number,
  source: OffsideSnapshot['source'],
  actors: RuleActor[],
): OffsideSnapshot {
  const flaggedPlayerIds = new Set<string>();
  const attackDir = passerTeam === 'home' ? 1 : -1;

  // Offside exemptions per Law 11
  if (source === 'THROW_IN' || source === 'GOAL_KICK' || source === 'CORNER') {
    return {
      passerTeam,
      ballX,
      source,
      offsideLineX: attackDir > 0 ? 999 : -999,
      flaggedPlayerIds,
    };
  }

  // Sort opponents by closeness to their own goal line (second-last opponent sets offside line)
  const opps = actors.filter((a) => a.team !== passerTeam);
  opps.sort((a, b) => (attackDir > 0 ? b.x - a.x : a.x - b.x));
  const secondLastOppX = opps[1]?.x ?? (attackDir > 0 ? 999 : -999);

  // Line is the further forward of ball & second-last opponent (never inside attacker's own half)
  const offsideLineX =
    attackDir > 0 ? Math.max(0, ballX, secondLastOppX) : Math.min(0, ballX, secondLastOppX);

  for (const mate of actors) {
    if (mate.team !== passerTeam || mate.id === passerId || mate.isGK) continue;
    // Must be in opponents' half (strictly past halfway line 0)
    const inOppHalf = attackDir > 0 ? mate.x > 0.2 : mate.x < -0.2;
    const aheadOfLine = attackDir > 0 ? mate.x > offsideLineX + 0.35 : mate.x < offsideLineX - 0.35;
    if (inOppHalf && aheadOfLine) {
      flaggedPlayerIds.add(mate.id);
    }
  }

  return {
    passerTeam,
    ballX,
    source,
    offsideLineX,
    flaggedPlayerIds,
  };
}
