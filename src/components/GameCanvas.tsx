import { useEffect, useRef } from 'react';
import { FootballEngine } from '../game/engine';
import type { MatchSnapshot, MatchStats, SaveData } from '../types/game';

interface GameCanvasProps {
  save: SaveData;
  onEngineReady: (engine: FootballEngine) => void;
  onSnapshot: (snap: MatchSnapshot) => void;
  onMatchFinish: (result: { homeScore: number; awayScore: number; coinsAwarded: number; stats: MatchStats }) => void;
}

export function GameCanvas({ save, onEngineReady, onSnapshot, onMatchFinish }: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);
  const onSnapshotRef = useRef(onSnapshot);
  const onMatchFinishRef = useRef(onMatchFinish);
  const onEngineReadyRef = useRef(onEngineReady);
  const initialSaveRef = useRef(save);

  onSnapshotRef.current = onSnapshot;
  onMatchFinishRef.current = onMatchFinish;
  onEngineReadyRef.current = onEngineReady;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new FootballEngine(
      el,
      initialSaveRef.current,
      (snap) => onSnapshotRef.current(snap),
      (res) => onMatchFinishRef.current(res),
    );
    engineRef.current = engine;
    onEngineReadyRef.current(engine);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.updateSave(save);
    }
  }, [save]);

  return <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" aria-label="3D Stadium Viewport" />;
}
