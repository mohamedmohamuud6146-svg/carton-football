export interface PatchManifest {
  id: string;
  name: string;
  nameAr: string;
  version: string;
  compatibleEngine: string;
  description: string;
  modules: Record<string, string>;
}

export interface RuntimePatchTuning {
  passSpeedMultiplier: number;
  longPassSpeedMultiplier: number;
  shotPowerMultiplier: number;
  longRangeShotBonus: number;
  firstTouchCushion: number;
  aiAttackAggression: number;
  aiShotFrequencyMultiplier: number;
  aiThroughBallRate: number;
  goalWidth5v5: number;
  goalHeight5v5: number;
  goalWidth11v11: number;
  goalHeight11v11: number;
  speechRate: number;
  speechPitch: number;
  goalPitchBoost: number;
  minGapMs: number;
  scoreboardPlacement: 'TOP_ONLY' | 'BOTH';
}

export interface LoadedPatchState {
  manifest: PatchManifest | null;
  loadedModules: Array<{ key: string; path: string; ok: boolean; data?: Record<string, unknown> }>;
  tuning: RuntimePatchTuning;
  source: 'DEFAULT' | 'PUBLIC_PATCH' | 'CUSTOM_LOCAL';
  error?: string;
}

const CUSTOM_PATCH_KEY = 'propitch_custom_patch_v1';

export const DEFAULT_PATCH_TUNING: RuntimePatchTuning = {
  passSpeedMultiplier: 1.18,
  longPassSpeedMultiplier: 1.22,
  shotPowerMultiplier: 1.14,
  longRangeShotBonus: 1.16,
  firstTouchCushion: 0.82,
  aiAttackAggression: 1.28,
  aiShotFrequencyMultiplier: 1.45,
  aiThroughBallRate: 0.58,
  goalWidth5v5: 8.4,
  goalHeight5v5: 3.25,
  goalWidth11v11: 10.6,
  goalHeight11v11: 3.45,
  speechRate: 1.16,
  speechPitch: 1.08,
  goalPitchBoost: 1.24,
  minGapMs: 1450,
  scoreboardPlacement: 'TOP_ONLY',
};

let activePatchState: LoadedPatchState = {
  manifest: null,
  loadedModules: [],
  tuning: { ...DEFAULT_PATCH_TUNING },
  source: 'DEFAULT',
};

export function getActivePatchState(): LoadedPatchState {
  return activePatchState;
}

export function getActivePatchTuning(): RuntimePatchTuning {
  return activePatchState.tuning;
}

function mergeTuning(base: RuntimePatchTuning, moduleKey: string, data: Record<string, unknown>): RuntimePatchTuning {
  const next = { ...base };
  const num = (k: string, fallback: number) =>
    typeof data[k] === 'number' && Number.isFinite(data[k] as number) ? (data[k] as number) : fallback;

  if (moduleKey === 'config') {
    next.passSpeedMultiplier = num('passSpeedMultiplier', next.passSpeedMultiplier);
    next.longPassSpeedMultiplier = num('longPassSpeedMultiplier', next.longPassSpeedMultiplier);
    next.shotPowerMultiplier = num('shotPowerMultiplier', next.shotPowerMultiplier);
    next.longRangeShotBonus = num('longRangeShotBonus', next.longRangeShotBonus);
    next.firstTouchCushion = num('firstTouchCushion', next.firstTouchCushion);
  } else if (moduleKey === 'gameplay') {
    next.aiAttackAggression = num('aiAttackAggression', next.aiAttackAggression);
    next.aiShotFrequencyMultiplier = num('aiShotFrequencyMultiplier', next.aiShotFrequencyMultiplier);
    next.aiThroughBallRate = num('aiThroughBallRate', next.aiThroughBallRate);
  } else if (moduleKey === 'physics') {
    next.goalWidth5v5 = num('goalWidth5v5', next.goalWidth5v5);
    next.goalHeight5v5 = num('goalHeight5v5', next.goalHeight5v5);
    next.goalWidth11v11 = num('goalWidth11v11', next.goalWidth11v11);
    next.goalHeight11v11 = num('goalHeight11v11', next.goalHeight11v11);
  } else if (moduleKey === 'audio') {
    next.speechRate = num('speechRate', next.speechRate);
    next.speechPitch = num('speechPitch', next.speechPitch);
    next.goalPitchBoost = num('goalPitchBoost', next.goalPitchBoost);
    next.minGapMs = num('minGapMs', next.minGapMs);
  } else if (moduleKey === 'ui') {
    if (data.scoreboardPlacement === 'TOP_ONLY' || data.scoreboardPlacement === 'BOTH') {
      next.scoreboardPlacement = data.scoreboardPlacement;
    }
  }
  return next;
}

/** Loads modular patches from /public/patches/manifest.json matching the user's patches layout */
export async function loadRuntimePatches(): Promise<LoadedPatchState> {
  // Check custom user-imported patch override first
  try {
    const customRaw = window.localStorage.getItem(CUSTOM_PATCH_KEY);
    if (customRaw) {
      const parsed = JSON.parse(customRaw) as { manifest?: PatchManifest; tuning?: Partial<RuntimePatchTuning> };
      if (parsed.tuning) {
        activePatchState = {
          manifest: parsed.manifest ?? null,
          loadedModules: Object.entries(parsed.manifest?.modules ?? {}).map(([key, path]) => ({
            key,
            path,
            ok: true,
          })),
          tuning: { ...DEFAULT_PATCH_TUNING, ...parsed.tuning },
          source: 'CUSTOM_LOCAL',
        };
        return activePatchState;
      }
    }
  } catch {
    // ignore corrupt local custom patch
  }

  try {
    const res = await fetch('/patches/manifest.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const manifest = (await res.json()) as PatchManifest;
    const loadedModules: LoadedPatchState['loadedModules'] = [];
    let tuning: RuntimePatchTuning = { ...DEFAULT_PATCH_TUNING };

    for (const [key, relPath] of Object.entries(manifest.modules ?? {})) {
      try {
        const modRes = await fetch(`/patches/${relPath}`, { cache: 'no-store' });
        if (!modRes.ok) {
          loadedModules.push({ key, path: relPath, ok: false });
          continue;
        }
        const data = (await modRes.json()) as Record<string, unknown>;
        tuning = mergeTuning(tuning, key, data);
        loadedModules.push({ key, path: relPath, ok: true, data });
      } catch {
        loadedModules.push({ key, path: relPath, ok: false });
      }
    }

    activePatchState = {
      manifest,
      loadedModules,
      tuning,
      source: 'PUBLIC_PATCH',
    };
    return activePatchState;
  } catch (err) {
    activePatchState = {
      manifest: null,
      loadedModules: [],
      tuning: { ...DEFAULT_PATCH_TUNING },
      source: 'DEFAULT',
      error: err instanceof Error ? err.message : 'Failed to load patches',
    };
    return activePatchState;
  }
}

export function importCustomPatchJson(rawText: string): { ok: boolean; message: string; state: LoadedPatchState } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    const tuningOverride: Partial<RuntimePatchTuning> = {};
    const copyNum = (k: keyof RuntimePatchTuning) => {
      if (typeof parsed[k] === 'number' && Number.isFinite(parsed[k] as number)) {
        (tuningOverride as Record<string, number>)[k] = parsed[k] as number;
      }
    };
    copyNum('passSpeedMultiplier');
    copyNum('longPassSpeedMultiplier');
    copyNum('shotPowerMultiplier');
    copyNum('longRangeShotBonus');
    copyNum('firstTouchCushion');
    copyNum('aiAttackAggression');
    copyNum('aiShotFrequencyMultiplier');
    copyNum('aiThroughBallRate');
    copyNum('goalWidth5v5');
    copyNum('goalHeight5v5');
    copyNum('goalWidth11v11');
    copyNum('goalHeight11v11');

    const manifest: PatchManifest = {
      id: typeof parsed.id === 'string' ? parsed.id : 'custom_user_patch',
      name: typeof parsed.name === 'string' ? parsed.name : 'Custom User Patch',
      nameAr: typeof parsed.nameAr === 'string' ? parsed.nameAr : 'باتش مخصص',
      version: typeof parsed.version === 'string' ? parsed.version : '1.0.0',
      compatibleEngine: 'propitch-3d-threejs',
      description: 'Imported custom JSON patch package.',
      modules:
        parsed.modules && typeof parsed.modules === 'object'
          ? (parsed.modules as Record<string, string>)
          : activePatchState.manifest?.modules ?? {},
    };

    window.localStorage.setItem(CUSTOM_PATCH_KEY, JSON.stringify({ manifest, tuning: tuningOverride }));
    activePatchState = {
      manifest,
      loadedModules: Object.entries(manifest.modules).map(([key, path]) => ({ key, path, ok: true })),
      tuning: { ...DEFAULT_PATCH_TUNING, ...tuningOverride },
      source: 'CUSTOM_LOCAL',
    };
    return { ok: true, message: 'تم تفعيل الباتش المخصص بنجاح', state: activePatchState };
  } catch {
    return { ok: false, message: 'ملف الباتش غير صالح (JSON)', state: activePatchState };
  }
}

export async function clearCustomPatchAndReload(): Promise<LoadedPatchState> {
  try {
    window.localStorage.removeItem(CUSTOM_PATCH_KEY);
  } catch {
    // ignore
  }
  return loadRuntimePatches();
}
