export interface CoachProfile {
  id: string;
  name: string;
  nameAr: string;
  tactic: 'POSSESSION' | 'QUICK_COUNTER' | 'LONG_BALL' | 'HIGH_PRESS';
  tacticLabel: string;
  tacticLabelAr: string;
  descriptionAr: string;
  descriptionEn: string;
  accent: string;
  /** Tactical gameplay multipliers consumed live by FootballEngine */
  passSpeedBonus: number;
  longBallBias: number; // 0..1
  forwardRunBonus: number; // meters pushed behind line
  defensiveLineShift: number; // meters push forward (+) / drop (-)
  pressRadiusBonus: number; // meters
  supportSpacing: number; // width/triangle compactness
  preferredStyles: string[];
}

export const COACH_CATALOG: CoachProfile[] = [
  {
    id: 'coach_counter',
    name: 'Carlo Ancelotti',
    nameAr: 'كارلو أنشيلوتي',
    tactic: 'QUICK_COUNTER',
    tacticLabel: 'Quick Counter',
    tacticLabelAr: 'هجوم مرتد سريع',
    descriptionAr: 'انطلاق فوري للمهاجمين خلف المدافعين مع تمريرات بينية وسرعة قصوى عند قطع الكرة.',
    descriptionEn: 'Instant forward bursts behind the defense and direct vertical passes on turnover.',
    accent: '#22d3ee',
    passSpeedBonus: 1.13,
    longBallBias: 0.45,
    forwardRunBonus: 9.0,
    defensiveLineShift: 2.0,
    pressRadiusBonus: 5,
    supportSpacing: 8.5,
    preferredStyles: ['GOAL_POACHER', 'PROLIFIC_WINGER', 'OFFENSIVE_FB', 'PLAYMAKER', 'BOX_TO_BOX'],
  },
  {
    id: 'coach_possession',
    name: 'Pep Guardiola',
    nameAr: 'بيب غوارديولا',
    tactic: 'POSSESSION',
    tacticLabel: 'Possession Game',
    tacticLabelAr: 'استحواذ وتيكي تاكا',
    descriptionAr: 'مثلثات تمرير سريعة وقصيرة واستلام ناعم للكرة مع تحكم كامل بإيقاع الوسط.',
    descriptionEn: 'Crisp short-pass triangles, tight spacing, and calm midfield control.',
    accent: '#34d399',
    passSpeedBonus: 1.19,
    longBallBias: 0.15,
    forwardRunBonus: 4.8,
    defensiveLineShift: 5.5,
    pressRadiusBonus: 6,
    supportSpacing: 6.2,
    preferredStyles: ['PLAYMAKER', 'ANCHOR_MAN', 'BUILD_UP', 'OFFENSIVE_GK', 'HOLE_PLAYER', 'PROLIFIC_WINGER'],
  },
  {
    id: 'coach_longball',
    name: 'Diego Simeone',
    nameAr: 'دييغو سيميوني',
    tactic: 'LONG_BALL',
    tacticLabel: 'Long Ball Counter',
    tacticLabelAr: 'دفاع صلب ومرتدة طويلة',
    descriptionAr: 'تنظيم دفاعي صارم ضد التسديد من بعيد وكرات طويلة خلف خط الدفاع للمهاجمين.',
    descriptionEn: 'Compact block against long shots with fast lofted counters behind the defense.',
    accent: '#f59e0b',
    passSpeedBonus: 1.16,
    longBallBias: 0.82,
    forwardRunBonus: 11.2,
    defensiveLineShift: -2.5,
    pressRadiusBonus: 4,
    supportSpacing: 10.2,
    preferredStyles: ['DESTROYER', 'TARGET_MAN', 'FOX_IN_BOX', 'GOAL_POACHER', 'DEFENSIVE_GK', 'BOX_TO_BOX'],
  },
  {
    id: 'coach_highpress',
    name: 'Jürgen Klopp',
    nameAr: 'يورغن كلوب',
    tactic: 'HIGH_PRESS',
    tacticLabel: 'Gegenpressing',
    tacticLabelAr: 'ضغط عالي وهجوم كاسح',
    descriptionAr: 'ضغط مستمر على حامل الكرة في منطقته مع اندفاع الأظهرة والجناحين للتسديد من بعيد.',
    descriptionEn: 'Relentless front-foot pressing and aggressive attacking waves from midfield.',
    accent: '#fb7185',
    passSpeedBonus: 1.12,
    longBallBias: 0.38,
    forwardRunBonus: 10.0,
    defensiveLineShift: 8.5,
    pressRadiusBonus: 12,
    supportSpacing: 7.4,
    preferredStyles: ['PROLIFIC_WINGER', 'BOX_TO_BOX', 'OFFENSIVE_FB', 'DESTROYER', 'GOAL_POACHER'],
  },
];

export function getCoachById(id: string | undefined): CoachProfile {
  return COACH_CATALOG.find((c) => c.id === id) ?? COACH_CATALOG[0];
}
