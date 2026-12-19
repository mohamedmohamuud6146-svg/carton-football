import { getCoachById } from '../data/coaches';
import type { FormationSlot, PlayerProfile, Position } from '../types/game';

export interface ChemistryReport {
  score: number; // 0..100 eFootball-style Team Playstyle Proficiency / Chemistry
  ovrBonus: number; // 0..3 bonus applied to players on pitch
  labelAr: string;
  labelEn: string;
  linksMatched: number;
  linksTotal: number;
  playerChemistry: number[]; // per slot 0..100
}

export interface PesDetailedStat {
  key: string;
  labelAr: string;
  labelEn: string;
  value: number;
}

const POSITION_GROUPS: Record<Position, string> = {
  GK: 'GK',
  CB: 'DEF',
  LB: 'FB',
  RB: 'FB',
  CDM: 'MID',
  CM: 'MID',
  CAM: 'ATT_MID',
  LW: 'WING',
  RW: 'WING',
  ST: 'FWD',
};

/** Computes eFootball/PES-style Team Chemistry (0..100) based on positions, club links & coach style fit */
export function computeTeamChemistry(
  players: PlayerProfile[],
  slots: FormationSlot[],
  coachId: string,
): ChemistryReport {
  const coach = getCoachById(coachId);
  if (players.length === 0) {
    return {
      score: 50,
      ovrBonus: 0,
      labelAr: 'متوسط',
      labelEn: 'Average',
      linksMatched: 0,
      linksTotal: 0,
      playerChemistry: [],
    };
  }

  let total = 0;
  let linksMatched = 0;
  const playerChemistry: number[] = [];

  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    const slot = slots[i];
    let chem = 68;

    // 1. Exact position or same position group match
    if (slot) {
      if (p.position === slot.role) {
        chem += 16;
      } else if (POSITION_GROUPS[p.position] === POSITION_GROUPS[slot.role]) {
        chem += 8;
      } else {
        chem -= 10;
      }
    }

    // 2. Coach playing style affinity
    if (coach.preferredStyles.includes(p.style)) {
      chem += 10;
    }

    // 3. Club / Legends synergy link with teammates
    const clubMates = players.filter((other, j) => j !== i && other.club === p.club).length;
    if (clubMates >= 2) {
      chem += 6;
      linksMatched++;
    } else if (clubMates === 1) {
      chem += 3;
      linksMatched++;
    }

    // 4. Rarity leadership lift (Legends link smoothly with everyone)
    if (p.rarity === 'LEGEND') chem += 4;

    const clamped = Math.max(45, Math.min(100, chem));
    playerChemistry.push(clamped);
    total += clamped;
  }

  const score = Math.round(total / players.length);
  const ovrBonus = score >= 95 ? 3 : score >= 88 ? 2 : score >= 78 ? 1 : 0;
  const labelAr =
    score >= 95 ? 'تناغم أسطوري (+3 OVR)' : score >= 88 ? 'تناغم ممتاز (+2 OVR)' : score >= 78 ? 'تناغم جيد (+1 OVR)' : 'تناغم متوسط';
  const labelEn =
    score >= 95 ? 'Elite Chemistry (+3)' : score >= 88 ? 'High Chemistry (+2)' : score >= 78 ? 'Good Chemistry (+1)' : 'Developing';

  return {
    score,
    ovrBonus,
    labelAr,
    labelEn,
    linksMatched,
    linksTotal: players.length,
    playerChemistry,
  };
}

/** Derives authentic PES/eFootball-style detailed ratings from player attributes + chemistry boost */
export function getPesDetailedStats(player: PlayerProfile, chemBoost = 0): PesDetailedStat[] {
  const c = (n: number) => Math.max(40, Math.min(99, Math.round(n + chemBoost)));
  const a = player.attrs;
  return [
    { key: 'off_aware', labelAr: 'الوعي الهجومي', labelEn: 'Offensive Awareness', value: c(a.pos) },
    { key: 'ball_ctrl', labelAr: 'التحكم بالكرة', labelEn: 'Ball Control', value: c(a.dri * 0.65 + a.pas * 0.35) },
    { key: 'dribbling', labelAr: 'المراوغة', labelEn: 'Dribbling', value: c(a.dri) },
    { key: 'tight_pos', labelAr: 'الحفاظ بالضغط', labelEn: 'Tight Possession', value: c(a.dri * 0.7 + a.acc * 0.3) },
    { key: 'low_pass', labelAr: 'التمرير الأرضي', labelEn: 'Low Pass', value: c(a.pas) },
    { key: 'loft_pass', labelAr: 'الكرات الطويلة', labelEn: 'Lofted Pass', value: c(a.pas * 0.6 + a.cur * 0.4) },
    { key: 'finishing', labelAr: 'الإنهاء', labelEn: 'Finishing', value: c(a.sho) },
    { key: 'shot_pow', labelAr: 'قوة التسديد', labelEn: 'Kicking Power', value: c(a.sho * 0.55 + a.phy * 0.45) },
    { key: 'curl', labelAr: 'اللف / الكيرف', labelEn: 'Curl', value: c(a.cur) },
    { key: 'speed', labelAr: 'السرعة القصوى', labelEn: 'Speed', value: c(a.pac) },
    { key: 'accel', labelAr: 'التسارع', labelEn: 'Acceleration', value: c(a.acc) },
    { key: 'def_eng', labelAr: 'الوعي الدفاعي', labelEn: 'Defensive Awareness', value: c(a.def) },
    { key: 'tackling', labelAr: 'الافتكاك', labelEn: 'Tackling', value: c(a.def * 0.7 + a.phy * 0.3) },
    { key: 'phys', labelAr: 'الالتحام البدني', labelEn: 'Physical Contact', value: c(a.phy) },
    { key: 'stamina', labelAr: 'التحمل', labelEn: 'Stamina', value: c(a.sta) },
  ];
}
