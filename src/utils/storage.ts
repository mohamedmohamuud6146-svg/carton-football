import {
  DEFAULT_LINEUP_11,
  DEFAULT_LINEUP_5,
  DEFAULT_OWNED_IDS,
  PLAYER_DATABASE,
  getPlayerById,
} from '../data/players';
import {
  DEFAULT_SETTINGS,
  type GameSettings,
  type PackDefinition,
  type PackOpeningRecord,
  type PlayerProfile,
  type Rarity,
  type SaveData,
} from '../types/game';

const STORAGE_KEY = 'propitch_3d_save_v1';

export function createDefaultSave(): SaveData {
  return {
    coins: 2500,
    gp: 48000,
    lastDailyClaimDate: '',
    ownedPlayerIds: [...DEFAULT_OWNED_IDS],
    lineup11Ids: [...DEFAULT_LINEUP_11],
    lineup5Ids: [...DEFAULT_LINEUP_5],
    playerLevels: {},
    matchesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsScored: 0,
    packHistory: [],
    cup: { round: 1, wins: 0, titles: 0, eliminated: false },
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const def = createDefaultSave();
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : def.coins,
      gp: typeof parsed.gp === 'number' && Number.isFinite(parsed.gp) ? Math.max(0, Math.floor(parsed.gp)) : def.gp,
      lastDailyClaimDate: typeof parsed.lastDailyClaimDate === 'string' ? parsed.lastDailyClaimDate : '',
      ownedPlayerIds: Array.isArray(parsed.ownedPlayerIds) && parsed.ownedPlayerIds.length > 0 ? Array.from(new Set(parsed.ownedPlayerIds)) : def.ownedPlayerIds,
      lineup11Ids: Array.isArray(parsed.lineup11Ids) && parsed.lineup11Ids.length === 11 ? parsed.lineup11Ids : def.lineup11Ids,
      lineup5Ids: Array.isArray(parsed.lineup5Ids) && parsed.lineup5Ids.length === 5 ? parsed.lineup5Ids : def.lineup5Ids,
      playerLevels: parsed.playerLevels && typeof parsed.playerLevels === 'object' ? parsed.playerLevels : {},
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      draws: typeof parsed.draws === 'number' ? parsed.draws : 0,
      losses: typeof parsed.losses === 'number' ? parsed.losses : 0,
      goalsScored: typeof parsed.goalsScored === 'number' ? parsed.goalsScored : 0,
      packHistory: Array.isArray(parsed.packHistory) ? parsed.packHistory.slice(0, 20) : [],
      cup: parsed.cup && typeof parsed.cup === 'object'
        ? {
            round: ([1, 2, 3, 4].includes(parsed.cup.round) ? parsed.cup.round : 1) as 1 | 2 | 3 | 4,
            wins: typeof parsed.cup.wins === 'number' ? parsed.cup.wins : 0,
            titles: typeof parsed.cup.titles === 'number' ? parsed.cup.titles : 0,
            eliminated: Boolean(parsed.cup.eliminated),
          }
        : def.cup,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      } as GameSettings,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}

function rollRarity(odds: Record<Rarity, number>): Rarity {
  const r = Math.random() * 100;
  let acc = 0;
  const order: Rarity[] = ['LEGEND', 'EPIC', 'ELITE', 'STANDARD'];
  for (const key of order) {
    acc += odds[key];
    if (r <= acc) return key;
  }
  return 'STANDARD';
}

export interface OpenPackResult {
  ok: boolean;
  reason?: 'INSUFFICIENT_COINS';
  nextSave: SaveData;
  pulled: Array<{ player: PlayerProfile; isDuplicate: boolean; refund: number }>;
  totalRefund: number;
}

const DUPLICATE_REFUND: Record<Rarity, number> = {
  STANDARD: 120,
  ELITE: 260,
  EPIC: 480,
  LEGEND: 850,
};

/** Atomic pack opening — single transaction guard prevents double charge/reward */
export function openPackAtomic(save: SaveData, pack: PackDefinition): OpenPackResult {
  if (save.coins < pack.cost) {
    return { ok: false, reason: 'INSUFFICIENT_COINS', nextSave: save, pulled: [], totalRefund: 0 };
  }

  const ownedSet = new Set(save.ownedPlayerIds);
  const pulled: Array<{ player: PlayerProfile; isDuplicate: boolean; refund: number }> = [];
  let totalRefund = 0;

  for (let i = 0; i < pack.cardCount; i++) {
    const rarity = rollRarity(pack.odds);
    const pool = PLAYER_DATABASE.filter((p) => p.rarity === rarity);
    const chosenPool = pool.length > 0 ? pool : PLAYER_DATABASE;
    const player = chosenPool[Math.floor(Math.random() * chosenPool.length)];
    const isDuplicate = ownedSet.has(player.id);
    const refund = isDuplicate ? DUPLICATE_REFUND[player.rarity] : 0;
    if (!isDuplicate) {
      ownedSet.add(player.id);
    } else {
      totalRefund += refund;
    }
    pulled.push({ player, isDuplicate, refund });
  }

  const record: PackOpeningRecord = {
    id: `pk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    packId: pack.id,
    packNameAr: pack.nameAr,
    timestamp: Date.now(),
    cost: pack.cost,
    playerIds: pulled.map((p) => p.player.id),
    refundCoins: totalRefund,
  };

  const nextSave: SaveData = {
    ...save,
    coins: save.coins - pack.cost + totalRefund,
    ownedPlayerIds: Array.from(ownedSet),
    packHistory: [record, ...save.packHistory].slice(0, 20),
  };
  persistSave(nextSave);
  return { ok: true, nextSave, pulled, totalRefund };
}

export function trainPlayer(save: SaveData, playerId: string): { ok: boolean; cost: number; nextSave: SaveData } {
  const currentLevel = save.playerLevels[playerId] ?? 1;
  if (currentLevel >= 9) return { ok: false, cost: 0, nextSave: save };
  const player = getPlayerById(playerId);
  const cost = 180 + (currentLevel - 1) * 140 + (player.rarity === 'LEGEND' ? 120 : 0);
  if (save.coins < cost) return { ok: false, cost, nextSave: save };
  const nextSave: SaveData = {
    ...save,
    coins: save.coins - cost,
    playerLevels: { ...save.playerLevels, [playerId]: currentLevel + 1 },
  };
  persistSave(nextSave);
  return { ok: true, cost, nextSave };
}

export function advanceCup(save: SaveData, won: boolean): { nextSave: SaveData; bonusCoins: number; champion: boolean } {
  const prev = save.cup;
  if (!won) {
    const nextSave: SaveData = {
      ...save,
      cup: { ...prev, eliminated: true },
    };
    persistSave(nextSave);
    return { nextSave, bonusCoins: 0, champion: false };
  }
  const champion = prev.round >= 3;
  const bonusCoins = prev.round === 1 ? 300 : prev.round === 2 ? 600 : 1500;
  const nextSave: SaveData = {
    ...save,
    coins: save.coins + bonusCoins,
    cup: {
      round: champion ? 4 : ((prev.round + 1) as 1 | 2 | 3 | 4),
      wins: prev.wins + 1,
      titles: champion ? prev.titles + 1 : prev.titles,
      eliminated: false,
    },
  };
  persistSave(nextSave);
  return { nextSave, bonusCoins, champion };
}

export function resetCup(save: SaveData): SaveData {
  const nextSave: SaveData = {
    ...save,
    cup: { ...save.cup, round: 1, eliminated: false },
  };
  persistSave(nextSave);
  return nextSave;
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function claimDailyBonus(save: SaveData): { ok: boolean; coinsAdded: number; gpAdded: number; nextSave: SaveData } {
  const today = getTodayKey();
  if (save.lastDailyClaimDate === today) {
    return { ok: false, coinsAdded: 0, gpAdded: 0, nextSave: save };
  }
  const coinsAdded = 500;
  const gpAdded = 15000;
  const nextSave: SaveData = {
    ...save,
    coins: save.coins + coinsAdded,
    gp: save.gp + gpAdded,
    lastDailyClaimDate: today,
  };
  persistSave(nextSave);
  return { ok: true, coinsAdded, gpAdded, nextSave };
}
