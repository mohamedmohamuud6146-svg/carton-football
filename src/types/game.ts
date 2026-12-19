export type Language = 'ar' | 'en';
export type MatchMode = '5v5' | '11v11';
export type WeatherMode = 'DAY' | 'SUNSET' | 'NIGHT';
export type DifficultyLevel = 'BEGINNER' | 'EASY' | 'NORMAL' | 'HARD' | 'PRO';
export type MatchTempo = 'SLOW' | 'BALANCED' | 'FAST';
export type CameraPreset = 'BROADCAST' | 'WIDE' | 'DYNAMIC' | 'CLOSE' | 'TACTICAL';
export type PassAssist = 'MANUAL' | 'BALANCED' | 'ASSISTED';
export type AimGuideMode = 'ALWAYS' | 'ON_HOLD' | 'OFF';
export type AppScreen =
  | 'MENU'
  | 'MATCH_HUB'
  | 'MATCH'
  | 'SQUAD'
  | 'PACKS'
  | 'STORE'
  | 'CUP'
  | 'MULTIPLAYER'
  | 'SETTINGS';

export type Position = 'GK' | 'CB' | 'LB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';
export type Rarity = 'STANDARD' | 'ELITE' | 'EPIC' | 'LEGEND';
export type PlayingStyle =
  | 'GOAL_POACHER'
  | 'FOX_IN_BOX'
  | 'TARGET_MAN'
  | 'HOLE_PLAYER'
  | 'PLAYMAKER'
  | 'BOX_TO_BOX'
  | 'ANCHOR_MAN'
  | 'PROLIFIC_WINGER'
  | 'OFFENSIVE_FB'
  | 'BUILD_UP'
  | 'DESTROYER'
  | 'OFFENSIVE_GK'
  | 'DEFENSIVE_GK';

export type PlayerSkill =
  | 'ONE_TOUCH_PASS'
  | 'THROUGH_PASSING'
  | 'WEIGHTED_PASS'
  | 'PINPOINT_CROSS'
  | 'LONG_RANGE_SHOT'
  | 'FIRST_TIME_SHOT'
  | 'RISING_SHOT'
  | 'DIPPING_SHOT'
  | 'CHIP_SHOT'
  | 'OUTSIDE_CURLER'
  | 'DOUBLE_TOUCH'
  | 'MARSEILLE_TURN'
  | 'STEP_OVER'
  | 'DRAG_BACK'
  | 'LONG_THROW'
  | 'INTERCEPTION'
  | 'SLIDING_TACKLE'
  | 'AERIAL_SUPERIORITY'
  | 'GK_REFLEXES'
  | 'GK_1V1_SAVER';

export interface PlayerAttributes {
  pac: number;
  acc: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
  sta: number;
  cur: number;
  pos: number;
}

/** Dedicated individual AI personality driving on-pitch behavior */
export interface PlayerAIPersonality {
  riskTaking: number; // 0..1 willingness for through-balls & long shots
  passBias: number; // 0..1 pass vs dribble preference
  shootRange: number; // meters from goal willing to shoot
  pressTendency: number; // 0..1 aggressive closing down
  runFrequency: number; // 0..1 making forward runs calling for ball
  composure: number; // 0..1 resistance to pressure mistakes
  sweeperRadius: number; // GK meters off line
  widthBias: number; // 0..1 hugs touchline vs stays central
}

export interface PlayerProfile {
  id: string;
  name: string;
  nameAr: string;
  shirtName: string;
  number: number;
  position: Position;
  ovr: number;
  rarity: Rarity;
  style: PlayingStyle;
  preferredFoot: 'R' | 'L';
  heightCm: number;
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'fade' | 'curly' | 'buzz' | 'swept';
  bootColor: string;
  club: string;
  attrs: PlayerAttributes;
  skills: PlayerSkill[];
  level: number;
}

export interface FormationSlot {
  role: Position;
  nx: number;
  nz: number;
}

export type FormationId = '4-3-3' | '4-4-2' | '3-5-2' | '1-2-1' | '2-2' | '1-1-2';

export interface TeamKit {
  name: string;
  nameAr: string;
  shortName: string;
  primary: string;
  secondary: string;
  shorts: string;
  socks: string;
  gkPrimary: string;
  gkSecondary: string;
  accent: string;
}

export interface PitchSpec {
  mode: MatchMode;
  length: number;
  width: number;
  halfL: number;
  halfW: number;
  goalWidth: number;
  goalHeight: number;
  goalDepth: number;
  penAreaLength: number;
  penAreaWidth: number;
  goalAreaLength: number;
  goalAreaWidth: number;
  penaltySpot: number;
  centerRadius: number;
  cornerRadius: number;
  runoffX: number;
  runoffZ: number;
}

/** Realistic proportional football size: diameter 0.36m — crisp & readable yet natural next to boots */
export const BALL_RADIUS = 0.18;
export const BALL_MASS = 0.43;
export const PLAYER_BASE_HEIGHT = 1.85;

/** Enlarged stadium pitches giving every player true positional room */
export const PITCH_PRESETS: Record<MatchMode, PitchSpec> = {
  '5v5': {
    mode: '5v5',
    length: 70,
    width: 46,
    halfL: 35,
    halfW: 23,
    goalWidth: 8.4,
    goalHeight: 3.25,
    goalDepth: 3.0,
    penAreaLength: 12,
    penAreaWidth: 23.5,
    goalAreaLength: 5.0,
    goalAreaWidth: 12.2,
    penaltySpot: 9.0,
    centerRadius: 6.8,
    cornerRadius: 1.1,
    runoffX: 8,
    runoffZ: 7,
  },
  '11v11': {
    mode: '11v11',
    length: 120,
    width: 78,
    halfL: 60,
    halfW: 39,
    goalWidth: 10.6,
    goalHeight: 3.45,
    goalDepth: 3.6,
    penAreaLength: 18.5,
    penAreaWidth: 44,
    goalAreaLength: 6.5,
    goalAreaWidth: 20.5,
    penaltySpot: 12,
    centerRadius: 9.8,
    cornerRadius: 1.4,
    runoffX: 10,
    runoffZ: 9,
  },
};

export const FORMATIONS_11: Record<'4-3-3' | '4-4-2' | '3-5-2', FormationSlot[]> = {
  '4-3-3': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.66, nz: -0.72 },
    { role: 'CB', nx: -0.74, nz: -0.25 },
    { role: 'CB', nx: -0.74, nz: 0.25 },
    { role: 'RB', nx: -0.66, nz: 0.72 },
    { role: 'CDM', nx: -0.47, nz: 0 },
    { role: 'CM', nx: -0.34, nz: -0.38 },
    { role: 'CM', nx: -0.34, nz: 0.38 },
    { role: 'LW', nx: -0.14, nz: -0.68 },
    { role: 'ST', nx: -0.09, nz: 0 },
    { role: 'RW', nx: -0.14, nz: 0.68 },
  ],
  '4-4-2': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.68, nz: -0.72 },
    { role: 'CB', nx: -0.74, nz: -0.24 },
    { role: 'CB', nx: -0.74, nz: 0.24 },
    { role: 'RB', nx: -0.68, nz: 0.72 },
    { role: 'LW', nx: -0.38, nz: -0.70 },
    { role: 'CM', nx: -0.42, nz: -0.22 },
    { role: 'CM', nx: -0.42, nz: 0.22 },
    { role: 'RW', nx: -0.38, nz: 0.70 },
    { role: 'ST', nx: -0.10, nz: -0.23 },
    { role: 'ST', nx: -0.10, nz: 0.23 },
  ],
  '3-5-2': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'CB', nx: -0.74, nz: -0.44 },
    { role: 'CB', nx: -0.76, nz: 0 },
    { role: 'CB', nx: -0.74, nz: 0.44 },
    { role: 'LB', nx: -0.42, nz: -0.76 },
    { role: 'CDM', nx: -0.48, nz: -0.18 },
    { role: 'CAM', nx: -0.28, nz: 0 },
    { role: 'CDM', nx: -0.48, nz: 0.18 },
    { role: 'RB', nx: -0.42, nz: 0.76 },
    { role: 'ST', nx: -0.09, nz: -0.23 },
    { role: 'ST', nx: -0.09, nz: 0.23 },
  ],
};

export const FORMATIONS_5: Record<'1-2-1' | '2-2' | '1-1-2', FormationSlot[]> = {
  '1-2-1': [
    { role: 'GK', nx: -0.90, nz: 0 },
    { role: 'CB', nx: -0.62, nz: 0 },
    { role: 'CM', nx: -0.36, nz: -0.52 },
    { role: 'CM', nx: -0.36, nz: 0.52 },
    { role: 'ST', nx: -0.12, nz: 0 },
  ],
  '2-2': [
    { role: 'GK', nx: -0.90, nz: 0 },
    { role: 'CB', nx: -0.60, nz: -0.36 },
    { role: 'CB', nx: -0.60, nz: 0.36 },
    { role: 'ST', nx: -0.16, nz: -0.38 },
    { role: 'ST', nx: -0.16, nz: 0.38 },
  ],
  '1-1-2': [
    { role: 'GK', nx: -0.90, nz: 0 },
    { role: 'CB', nx: -0.66, nz: 0 },
    { role: 'CAM', nx: -0.38, nz: 0 },
    { role: 'LW', nx: -0.14, nz: -0.46 },
    { role: 'RW', nx: -0.14, nz: 0.46 },
  ],
};

export const TEMPO_MULTIPLIERS: Record<MatchTempo, number> = {
  SLOW: 0.84,
  BALANCED: 0.96,
  FAST: 1.12,
};

export type MatchContextType = 'FRIENDLY' | 'CUP' | 'LOCAL_MP' | 'REMOTE_LAN';

export interface GameSettings {
  language: Language;
  mode: MatchMode;
  weather: WeatherMode;
  difficulty: DifficultyLevel;
  tempo: MatchTempo;
  camera: CameraPreset;
  passAssist: PassAssist;
  aimGuides: AimGuideMode;
  matchMinutes: number;
  soundEnabled: boolean;
  soundVolume: number;
  commentaryEnabled: boolean;
  showOffsideLine: boolean;
  formation11: '4-3-3' | '4-4-2' | '3-5-2';
  formation5: '1-2-1' | '2-2' | '1-1-2';
  coachId: string;
  tacticRunsBehind: boolean;
  tacticQuickCounter: boolean;
  tacticLongShotDefense: boolean;
  homeTeamId?: string;
  awayTeamId?: string;
  homeUseClubSquad?: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'ar',
  mode: '5v5',
  weather: 'NIGHT',
  difficulty: 'NORMAL',
  tempo: 'BALANCED',
  camera: 'BROADCAST',
  passAssist: 'BALANCED',
  aimGuides: 'ALWAYS',
  matchMinutes: 3,
  soundEnabled: true,
  soundVolume: 0.72,
  commentaryEnabled: true,
  showOffsideLine: false,
  formation11: '4-3-3',
  formation5: '1-2-1',
  coachId: 'coach_counter',
  tacticRunsBehind: true,
  tacticQuickCounter: true,
  tacticLongShotDefense: true,
  homeTeamId: 'team_real_madrid',
  awayTeamId: 'team_barcelona',
  homeUseClubSquad: false,
};

export type MatchPhase =
  | 'MENU_SHOWCASE'
  | 'INTRO_CINEMATIC'
  | 'KICKOFF'
  | 'PLAYING'
  | 'THROW_IN'
  | 'CORNER'
  | 'GOAL_KICK'
  | 'FREE_KICK'
  | 'PENALTY'
  | 'OFFSIDE'
  | 'GOAL_CELEBRATION'
  | 'HALFTIME'
  | 'FULLTIME';

export type TeamSide = 'home' | 'away';

export interface MinimapSnapshot {
  halfL: number;
  halfW: number;
  ballX: number;
  ballZ: number;
  players: Array<{
    x: number;
    z: number;
    team: TeamSide;
    active: boolean;
    hasBall: boolean;
    isGK: boolean;
  }>;
}

export type HighlightType =
  | 'GOAL'
  | 'SAVE'
  | 'POST_HIT'
  | 'PENALTY'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'OFFSIDE'
  | 'CORNER';

export interface MatchHighlight {
  id: string;
  type: HighlightType;
  minute: number;
  team: TeamSide;
  playerName: string;
  playerNameAr: string;
  x: number;
  z: number;
  detail: string;
  detailAr: string;
}

export interface MatchStats {
  homeScore: number;
  awayScore: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homePasses: number;
  awayPasses: number;
  homePossessionTicks: number;
  awayPossessionTicks: number;
  homeSaves: number;
  awaySaves: number;
  homeTackles: number;
  awayTackles: number;
  homeCorners: number;
  awayCorners: number;
  homeThrowIns: number;
  awayThrowIns: number;
  homeFouls: number;
  awayFouls: number;
  homeOffsides: number;
  awayOffsides: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}

export interface MatchSnapshot {
  phase: MatchPhase;
  half: 1 | 2;
  clockSeconds: number;
  scoreHome: number;
  scoreAway: number;
  paused: boolean;
  activePlayerName: string;
  activePlayerNumber: number;
  activePlayerStamina: number;
  activePlayerHasBall: boolean;
  activePlayerRole: Position;
  hasTeamPossession: boolean;
  setPieceTeam: TeamSide | null;
  lastEventText: string;
  commentaryText: string;
  lastScorerName: string;
  lastScorerTeam: TeamSide | null;
  lastScorerPlayer?: PlayerProfile | null;
  chargeType: 'NONE' | 'SHOT' | 'PASS' | 'THROUGH' | 'CROSS' | 'THROW';
  chargePower: number;
  inThrowIn: boolean;
  inThrowInHuman: boolean;
  inCorner?: boolean;
  inCornerHuman?: boolean;
  stats: MatchStats;
  homeKit: TeamKit;
  awayKit: TeamKit;
  minimap: MinimapSnapshot;
  speedKmh: number;
  lastShotKmh: number;
  coinsAwarded: number;
  isLocalMP: boolean;
  awayActiveName: string;
  activeSkillLabel: string;
  introProgress: number;
  homeTeamName: string;
  awayTeamName: string;
  coachName?: string;
  coachTacticLabel?: string;
  teamChemistry?: number;
  subsRemaining?: number;
  counterAttackActive?: boolean;
  addedMinutes?: number;
  highlights?: MatchHighlight[];
  activePlayerScreenX?: number;
  activePlayerScreenY?: number;
}

export interface PackDefinition {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  cost: number;
  cardCount: number;
  odds: Record<Rarity, number>;
  accent: string;
}

export interface PackOpeningRecord {
  id: string;
  packId: string;
  packNameAr: string;
  timestamp: number;
  cost: number;
  playerIds: string[];
  refundCoins: number;
}

export interface CupProgress {
  round: 1 | 2 | 3 | 4; // 1: QF, 2: SF, 3: Final, 4: Champion
  wins: number;
  titles: number;
  eliminated: boolean;
}

export interface SaveData {
  coins: number;
  gp: number;
  lastDailyClaimDate: string;
  ownedPlayerIds: string[];
  lineup11Ids: string[];
  lineup5Ids: string[];
  playerLevels: Record<string, number>;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsScored: number;
  packHistory: PackOpeningRecord[];
  cup: CupProgress;
  settings: GameSettings;
}

export interface VirtualInputState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  passHeld: boolean;
  throughHeld: boolean;
  shootHeld: boolean;
  crossHeld: boolean;
  pressHeld: boolean;
  skillQueued: boolean;
  slideQueued: boolean;
  switchQueued: boolean;
}
