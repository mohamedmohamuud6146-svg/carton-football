import { useCallback, useEffect, useRef, useState } from 'react';
import { CupScreen } from './components/CupScreen';
import { GameCanvas } from './components/GameCanvas';
import { MainMenu } from './components/MainMenu';
import { MatchHUD } from './components/MatchHUD';
import { MatchHubScreen } from './components/MatchHubScreen';
import { MultiplayerScreen } from './components/MultiplayerScreen';
import { PacksScreen } from './components/PacksScreen';
import { SettingsModal } from './components/SettingsModal';
import { SquadScreen } from './components/SquadScreen';
import { StoreScreen } from './components/StoreScreen';
import type { FootballEngine } from './game/engine';
import { loadRuntimePatches } from './services/patchLoader';
import type {
  AppScreen,
  DifficultyLevel,
  GameSettings,
  MatchContextType,
  MatchMode,
  MatchSnapshot,
  MatchStats,
  SaveData,
} from './types/game';
import { advanceCup, loadSave, persistSave, resetCup } from './utils/storage';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<AppScreen>('MENU');
  const [snapshot, setSnapshot] = useState<MatchSnapshot | null>(null);
  const matchContextRef = useRef<MatchContextType>('FRIENDLY');
  const engineRef = useRef<FootballEngine | null>(null);

  // Sync RTL / LTR direction with selected language
  useEffect(() => {
    const lang = save.settings.language;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [save.settings.language]);

  // Load modular patches from /public/patches/manifest.json on boot
  useEffect(() => {
    void loadRuntimePatches().then(() => {
      engineRef.current?.applyPatchTuning();
    });
  }, []);

  const handleSaveChange = useCallback((next: SaveData) => {
    setSave(next);
    persistSave(next);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, ...patch },
      };
      persistSave(next);
      return next;
    });
  }, []);

  const handleEngineReady = useCallback((engine: FootballEngine) => {
    engineRef.current = engine;
  }, []);

  const handleMatchFinish = useCallback(
    (result: { homeScore: number; awayScore: number; coinsAwarded: number; stats: MatchStats }) => {
      setSave((prev) => {
        const won = result.homeScore > result.awayScore;
        const draw = result.homeScore === result.awayScore;
        let next: SaveData = {
          ...prev,
          coins: prev.coins + result.coinsAwarded,
          gp: (prev.gp ?? 0) + (won ? 4500 : draw ? 2500 : 1200) + result.homeScore * 400,
          matchesPlayed: prev.matchesPlayed + 1,
          wins: prev.wins + (won ? 1 : 0),
          draws: prev.draws + (draw ? 1 : 0),
          losses: prev.losses + (!won && !draw ? 1 : 0),
          goalsScored: prev.goalsScored + result.homeScore,
        };
        if (matchContextRef.current === 'CUP') {
          next = advanceCup(next, won).nextSave;
        } else {
          persistSave(next);
        }
        return next;
      });
    },
    [],
  );

  const launchMatch = useCallback(
    (mode: MatchMode, context: MatchContextType, difficultyOverride?: DifficultyLevel) => {
      matchContextRef.current = context;
      setScreen('MATCH');
      engineRef.current?.startNewMatch(mode, context, difficultyOverride);
    },
    [],
  );

  const handleStartCupMatch = useCallback(
    (difficulty: DifficultyLevel) => {
      engineRef.current?.configureLanMatch(null);
      launchMatch(save.settings.mode, 'CUP', difficulty);
    },
    [launchMatch, save.settings.mode],
  );

  const handleResetCup = useCallback(() => {
    setSave((prev) => resetCup(prev));
  }, []);

  const handleStartLocalMP = useCallback(() => {
    engineRef.current?.configureLanMatch(null);
    launchMatch(save.settings.mode, 'LOCAL_MP');
  }, [launchMatch, save.settings.mode]);

  const handleStartLanMatch = useCallback(
    (role: 'HOST' | 'GUEST', roomCode: string) => {
      engineRef.current?.configureLanMatch(role, roomCode);
      launchMatch(save.settings.mode, 'REMOTE_LAN');
    },
    [launchMatch, save.settings.mode],
  );

  const handleExitToMenu = useCallback(() => {
    engineRef.current?.configureLanMatch(null);
    engineRef.current?.returnToMenu();
    setScreen(matchContextRef.current === 'CUP' ? 'CUP' : 'MENU');
  }, []);

  const handleRematch = useCallback(() => {
    engineRef.current?.startNewMatch(save.settings.mode, matchContextRef.current);
  }, [save.settings.mode]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070b11]">
      {/* 3D Stadium Viewport — Completely hidden while in separated menus */}
      <div className={screen === 'MATCH' ? 'block fixed inset-0 z-0' : 'hidden'}>
        <GameCanvas
          save={save}
          onEngineReady={handleEngineReady}
          onSnapshot={setSnapshot}
          onMatchFinish={handleMatchFinish}
        />
      </div>

      {screen === 'MENU' && (
        <MainMenu
          save={save}
          onNavigate={setScreen}
          onOpenMatchHub={() => setScreen('MATCH_HUB')}
          onUpdateSettings={handleUpdateSettings}
          onSaveChange={handleSaveChange}
        />
      )}

      {screen === 'MATCH_HUB' && (
        <MatchHubScreen
          settings={save.settings}
          onUpdateSettings={handleUpdateSettings}
          onStartFriendly={(m, d) => {
            engineRef.current?.configureLanMatch(null);
            launchMatch(m, 'FRIENDLY', d);
          }}
          onOpenCup={() => setScreen('CUP')}
          onStartLocalMP={handleStartLocalMP}
          onStartLanMatch={handleStartLanMatch}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'MATCH' && snapshot && (
        <MatchHUD
          snap={snapshot}
          language={save.settings.language}
          engine={engineRef.current}
          onExitToMenu={handleExitToMenu}
          onRematch={handleRematch}
        />
      )}

      {screen === 'SQUAD' && (
        <SquadScreen
          save={save}
          onSaveChange={handleSaveChange}
          onUpdateSettings={handleUpdateSettings}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'PACKS' && (
        <PacksScreen
          save={save}
          onSaveChange={handleSaveChange}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'STORE' && (
        <StoreScreen
          save={save}
          onOpenPacks={() => setScreen('PACKS')}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'CUP' && (
        <CupScreen
          save={save}
          onStartCupMatch={handleStartCupMatch}
          onResetCup={handleResetCup}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'MULTIPLAYER' && (
        <MultiplayerScreen
          language={save.settings.language}
          onStartLocalMP={handleStartLocalMP}
          onStartLanMatch={handleStartLanMatch}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'SETTINGS' && (
        <SettingsModal
          settings={save.settings}
          onUpdate={handleUpdateSettings}
          onPatchesChanged={() => engineRef.current?.applyPatchTuning()}
          onBack={() => setScreen('MENU')}
        />
      )}
    </div>
  );
}
