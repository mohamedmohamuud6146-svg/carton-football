import { useRef, useState } from 'react';
import { Camera, FastForward, Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import type { FootballEngine } from '../game/engine';
import type { Language, MatchSnapshot } from '../types/game';
import { Minimap } from './Minimap';
import { PauseHub } from './PauseHub';
import { PlayerCard } from './PlayerCard';

interface MatchHUDProps {
  snap: MatchSnapshot;
  language: Language;
  engine: FootballEngine | null;
  onExitToMenu: () => void;
  onRematch: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MatchHUD({ snap, language, engine, onExitToMenu, onRematch }: MatchHUDProps) {
  const isAr = language === 'ar';
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const lastSprintTapRef = useRef<number>(0);
  const [stickKnob, setStickKnob] = useState({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el || !engine) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.4;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setStickKnob({ x: kx, y: ky });
    engine.setVirtualInput({
      moveX: kx / maxR,
      moveZ: ky / maxR,
    });
  };

  const resetStick = () => {
    stickPointerId.current = null;
    setStickKnob({ x: 0, y: 0 });
    engine?.setVirtualInput({ moveX: 0, moveZ: 0 });
  };

  const handleSprintDown = () => {
    const now = performance.now();
    // Double-tap Sprint while attacking triggers a Skill Move!
    if (snap.activePlayerHasBall && now - lastSprintTapRef.current < 320) {
      engine?.triggerSkill();
    }
    lastSprintTapRef.current = now;
    engine?.setVirtualInput({ sprint: true });
  };

  const totalPoss = Math.max(1, snap.stats.homePossessionTicks + snap.stats.awayPossessionTicks);
  const homePossPct = Math.round((snap.stats.homePossessionTicks / totalPoss) * 100);
  const awayPossPct = 100 - homePossPct;

  const isAttacking =
    snap.activePlayerHasBall || snap.inThrowInHuman || snap.inCornerHuman || snap.hasTeamPossession;
  const isIntro = snap.phase === 'INTRO_CINEMATIC';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top Minimal Broadcast Score Bug + Controls */}
      <div className="w-full flex items-start justify-between px-3 sm:px-5 pt-2.5 sm:pt-3 safe-pad-x safe-pad-t gap-2">
        {/* Compact Top-Left Score Bug */}
        <div
          className="pointer-events-auto flex items-center rounded-md overflow-hidden border border-white/20 shadow-lg text-white shrink-0"
          style={{ backgroundColor: 'rgba(6, 12, 34, 0.90)' }}
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1" style={{ backgroundColor: snap.homeKit.primary }}>
            <span className="text-[11px] font-extrabold tracking-wide">{snap.homeKit.shortName}</span>
            <span className="text-base sm:text-lg font-extrabold tabular-nums leading-none" style={{ fontFamily: 'var(--font-score)' }}>
              {snap.scoreHome}
            </span>
          </div>
          <div className="px-2 py-1 text-center border-x border-white/15 bg-[#060d2b]">
            <div className="text-xs sm:text-sm font-extrabold tabular-nums leading-none text-cyan-300" style={{ fontFamily: 'var(--font-score)' }}>
              {formatClock(snap.clockSeconds)}
            </div>
            <div className="text-[8px] font-bold text-blue-200/80 leading-none mt-0.5 tabular-nums">
              {snap.half === 1 ? '1H' : '2H'}
              {snap.addedMinutes && snap.addedMinutes > 0 ? ` +${snap.addedMinutes}'` : ''}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1" style={{ backgroundColor: snap.awayKit.primary }}>
            <span className="text-base sm:text-lg font-extrabold tabular-nums leading-none" style={{ fontFamily: 'var(--font-score)' }}>
              {snap.scoreAway}
            </span>
            <span className="text-[11px] font-extrabold tracking-wide">{snap.awayKit.shortName}</span>
          </div>
        </div>

        {/* Clean Gameplay Screen: No written commentary, tactics, chemistry, speed, or event text! */}
        <div className="flex-1" />

        {/* Top-Right Compact Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          {isIntro && (
            <button
              type="button"
              onClick={() => engine?.skipIntro()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-cyan-300/70 text-[11px] font-extrabold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'rgba(6, 14, 42, 0.90)' }}
            >
              <span>{isAr ? 'تخطي' : 'Skip'}</span>
              <FastForward className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => engine?.cycleCamera()}
            title={isAr ? 'تغيير زاوية الكاميرا' : 'Switch Camera'}
            className="p-2 rounded-md border border-white/20 text-slate-100 hover:bg-white/10 cursor-pointer"
            style={{ backgroundColor: 'rgba(6, 12, 34, 0.85)' }}
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => engine?.togglePause()}
            title={isAr ? 'إيقاف مؤقت' : 'Pause'}
            className="p-2 rounded-md border border-white/20 text-slate-100 hover:bg-white/10 cursor-pointer"
            style={{ backgroundColor: 'rgba(6, 12, 34, 0.85)' }}
          >
            {snap.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* INTRO_CINEMATIC Broadcast Matchday Title Overlay */}
      {isIntro && (
        <div className="w-full px-4 pb-6 sm:pb-10 flex flex-col items-center justify-end">
          <div
            className="w-full max-w-2xl rounded-2xl overflow-hidden border border-cyan-300/50 shadow-2xl"
            style={{ background: 'linear-gradient(90deg, rgba(11,25,87,0.94) 0%, rgba(18,37,120,0.96) 50%, rgba(11,25,87,0.94) 100%)' }}
          >
            <div className="px-4 py-1.5 bg-[#060d2b] text-center text-[10px] sm:text-xs font-extrabold tracking-widest text-cyan-300 uppercase">
              {isAr ? 'مباراة اليوم · بث مباشر' : 'MATCHDAY LIVE · WALKOUT'}
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-3 text-white">
              <div className="flex-1 text-center font-extrabold text-sm sm:text-xl truncate">
                {snap.homeTeamName}
              </div>
              <div
                className="px-3.5 py-1 rounded-lg bg-amber-400 text-[#07113b] font-extrabold text-lg sm:text-2xl tabular-nums shrink-0"
                style={{ fontFamily: 'var(--font-score)' }}
              >
                VS
              </div>
              <div className="flex-1 text-center font-extrabold text-sm sm:text-xl truncate">
                {snap.awayTeamName}
              </div>
            </div>
            <div className="w-full h-1 bg-[#060d2b]">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all"
                style={{ width: `${Math.round(snap.introProgress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Center Goal Celebration Banner + Scorer PlayerCard */}
      {snap.phase === 'GOAL_CELEBRATION' && (
        <div className="flex flex-wrap items-center justify-center gap-4 px-4 anim-goal-banner">
          {snap.lastScorerPlayer && (
            <div className="shadow-2xl scale-95 sm:scale-100">
              <PlayerCard
                player={snap.lastScorerPlayer}
                isAr={isAr}
                kitColor={(snap.lastScorerTeam === 'away' ? snap.awayKit : snap.homeKit).primary}
                accentColor={(snap.lastScorerTeam === 'away' ? snap.awayKit : snap.homeKit).accent}
                size="sm"
              />
            </div>
          )}
          <div
            className="px-7 sm:px-11 py-4 sm:py-5 rounded-2xl border-2 border-cyan-300 text-center shadow-2xl"
            style={{ backgroundColor: 'rgba(6, 14, 42, 0.94)' }}
          >
            <div
              className="text-4xl sm:text-6xl font-extrabold text-amber-300 tracking-wide leading-none"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isAr ? 'هدف!' : 'GOAL!'}
            </div>
            <div className="text-base sm:text-lg font-extrabold text-white mt-2">{snap.lastScorerName}</div>
            <div className="text-xs sm:text-sm font-bold text-cyan-200 mt-1 tabular-nums">
              {snap.homeKit.shortName} {snap.scoreHome} - {snap.scoreAway} {snap.awayKit.shortName}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Controls & Broadcast Scoreboard Ribbon (Hidden during intro walkout) */}
      {!isIntro && (
        <div className="w-full flex items-end justify-between px-3 sm:px-5 pb-3 sm:pb-4 safe-pad-x safe-pad-b gap-2 sm:gap-4" dir="ltr">
          {/* Left: Virtual 360 Analog Stick + Active Player Strip */}
          <div className="pointer-events-auto flex flex-col items-start gap-1.5 shrink-0">
            <div
              ref={stickRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                stickPointerId.current = e.pointerId;
                updateStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (stickPointerId.current === e.pointerId) {
                  updateStick(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (stickPointerId.current === e.pointerId) resetStick();
              }}
              onPointerCancel={resetStick}
              className="touch-control-area relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-white/30 flex items-center justify-center"
              style={{ backgroundColor: 'rgba(8, 18, 52, 0.45)' }}
            >
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-cyan-300 shadow-lg pointer-events-none"
                style={{
                  backgroundColor: 'rgba(34, 211, 238, 0.34)',
                  transform: `translate(${stickKnob.x}px, ${stickKnob.y}px)`,
                }}
              />
            </div>

            <div
              className="px-2.5 py-1 rounded-md border border-white/20 min-w-[120px] sm:min-w-[140px]"
              style={{ backgroundColor: 'rgba(6, 12, 34, 0.88)' }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-white">
                <span className="truncate max-w-[96px]">{snap.activePlayerName}</span>
                <span className="text-cyan-300 tabular-nums">#{snap.activePlayerNumber}</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div
                  className={`h-full transition-all ${snap.activePlayerStamina > 45 ? 'bg-cyan-400' : 'bg-amber-400'}`}
                  style={{ width: `${snap.activePlayerStamina}%` }}
                />
              </div>
              {snap.isLocalMP && snap.awayActiveName && (
                <div className="text-[10px] font-bold text-amber-300 mt-0.5 truncate">
                  P2: {snap.awayActiveName}
                </div>
              )}
            </div>
          </div>

          {/* Center: Power Bar + Radar + Sleek Broadcast Bottom Ribbon */}
          <div className="hidden md:flex flex-col items-center gap-1.5 min-w-0 flex-1 max-w-xl">
            {snap.chargeType !== 'NONE' && (
              <div
                className="w-48 px-3 py-1 rounded-md border border-white/20"
                style={{ backgroundColor: 'rgba(6, 12, 34, 0.90)' }}
              >
                <div className="flex items-center justify-between text-[10px] font-extrabold text-white mb-0.5 tabular-nums">
                  <span>
                    {snap.inCornerHuman && snap.chargeType === 'CROSS'
                      ? isAr
                        ? 'قوة الركنية'
                        : 'CORNER POWER'
                      : snap.chargeType === 'SHOT'
                      ? isAr
                        ? 'قوة التسديدة'
                        : 'SHOT POWER'
                      : snap.chargeType === 'THROW'
                      ? isAr
                        ? 'قوة الرمية'
                        : 'THROW POWER'
                      : snap.chargeType === 'THROUGH'
                      ? isAr
                        ? 'تمريرة بينية'
                        : 'THROUGH'
                      : snap.chargeType === 'CROSS'
                      ? isAr
                        ? 'قوة العرضية'
                        : 'CROSS POWER'
                      : isAr
                      ? 'قوة الباص'
                      : 'PASS POWER'}
                  </span>
                  <span>{Math.round(snap.chargePower * 100)}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.round(snap.chargePower * 100)}%`,
                      background:
                        snap.chargePower > 0.85
                          ? '#ef4444'
                          : snap.chargePower > 0.55
                          ? '#facc15'
                          : '#22d3ee',
                    }}
                  />
                </div>
              </div>
            )}

            <Minimap data={snap.minimap} />
          </div>

          {/* Right: Streamlined 4-Button Action Cluster (double-tap SPRINT for skills!) */}
          <div className="pointer-events-auto touch-control-area relative w-40 h-32 sm:w-48 sm:h-40 shrink-0">
            {/* 1. SPRINT (top right — double-tap when dribbling triggers Skill Move!) */}
            <button
              type="button"
              onPointerDown={handleSprintDown}
              onPointerUp={() => engine?.setVirtualInput({ sprint: false })}
              onPointerCancel={() => engine?.setVirtualInput({ sprint: false })}
              onPointerLeave={() => engine?.setVirtualInput({ sprint: false })}
              className="absolute right-0 top-0 w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-full border-2 border-amber-300/85 text-[10px] sm:text-[11px] font-extrabold text-amber-200 flex flex-col items-center justify-center active:scale-95 cursor-pointer leading-tight"
              style={{ backgroundColor: 'rgba(11, 21, 56, 0.80)' }}
            >
              <span>{isAr ? 'جري' : 'SPRINT'}</span>
              {snap.activePlayerHasBall && (
                <span className="text-[8px] text-cyan-300">{isAr ? '×2 مهارة' : '×2 skill'}</span>
              )}
            </button>

            {/* 2. THROUGH / SWITCH (top left) */}
            <button
              type="button"
              onPointerDown={() =>
                isAttacking
                  ? engine?.setVirtualInput({ throughHeld: true })
                  : engine?.triggerSwitch()
              }
              onPointerUp={() => engine?.setVirtualInput({ throughHeld: false })}
              onPointerCancel={() => engine?.setVirtualInput({ throughHeld: false })}
              className="absolute right-[70px] sm:right-22 top-2 w-13 h-13 sm:w-16 sm:h-16 rounded-full border-2 border-sky-300/85 text-[10px] sm:text-[11px] font-extrabold text-sky-200 flex items-center justify-center active:scale-95 cursor-pointer"
              style={{ backgroundColor: 'rgba(10, 26, 62, 0.82)' }}
            >
              {isAttacking ? (isAr ? 'بينية' : 'THRU') : isAr ? 'تبديل' : 'SWITCH'}
            </button>

            {/* 3. SHOOT / SLIDE (bottom right — primary) */}
            <button
              type="button"
              onPointerDown={() =>
                isAttacking
                  ? engine?.setVirtualInput({ shootHeld: true })
                  : engine?.triggerSlide()
              }
              onPointerUp={() => engine?.setVirtualInput({ shootHeld: false })}
              onPointerCancel={() => engine?.setVirtualInput({ shootHeld: false })}
              onPointerLeave={() => engine?.setVirtualInput({ shootHeld: false })}
              className="absolute right-0 bottom-0 w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-rose-400 text-[11px] sm:text-xs font-extrabold text-white flex flex-col items-center justify-center active:scale-95 cursor-pointer shadow-lg"
              style={{
                backgroundColor:
                  snap.chargeType === 'SHOT'
                    ? 'rgba(239, 68, 68, 0.94)'
                    : 'rgba(185, 28, 28, 0.84)',
              }}
            >
              <span>{isAttacking ? (isAr ? 'تسديد' : 'SHOOT') : isAr ? 'انزلاق' : 'SLIDE'}</span>
              {snap.chargeType === 'SHOT' && (
                <span className="text-[10px] tabular-nums">{Math.round(snap.chargePower * 100)}%</span>
              )}
            </button>

            {/* 4. PASS / PRESS (bottom left) */}
            <button
              type="button"
              onPointerDown={() =>
                isAttacking
                  ? engine?.setVirtualInput({ passHeld: true })
                  : engine?.setVirtualInput({ pressHeld: true })
              }
              onPointerUp={() =>
                engine?.setVirtualInput({ passHeld: false, pressHeld: false })
              }
              onPointerCancel={() =>
                engine?.setVirtualInput({ passHeld: false, pressHeld: false })
              }
              onPointerLeave={() =>
                engine?.setVirtualInput({ passHeld: false, pressHeld: false })
              }
              className="absolute right-[78px] sm:right-24 bottom-0 w-15 h-15 sm:w-[68px] sm:h-[68px] rounded-full border-2 border-cyan-400 text-[11px] sm:text-xs font-extrabold text-white flex items-center justify-center active:scale-95 cursor-pointer shadow-lg"
              style={{ backgroundColor: 'rgba(8, 145, 178, 0.84)' }}
            >
              {isAttacking ? (isAr ? 'باص' : 'PASS') : isAr ? 'ضغط' : 'PRESS'}
            </button>
          </div>
        </div>
      )}

      {/* Half-Time Overlay */}
      {snap.phase === 'HALFTIME' && (
        <div className="fixed inset-0 z-20 pointer-events-auto flex items-center justify-center p-6" style={{ backgroundColor: 'rgba(6, 11, 28, 0.88)' }}>
          <div className="w-full max-w-md p-6 rounded-2xl border border-cyan-300/35 bg-[#0b1749] text-center">
            <div className="text-xs font-bold text-cyan-300 mb-1">{isAr ? 'نهاية الشوط الأول' : 'HALF-TIME'}</div>
            <div className="text-4xl font-extrabold text-white tabular-nums my-3" style={{ fontFamily: 'var(--font-score)' }}>
              {snap.homeKit.shortName} {snap.scoreHome} - {snap.scoreAway} {snap.awayKit.shortName}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs text-blue-100 my-4 tabular-nums">
              <div>{homePossPct}%</div>
              <div className="text-blue-300 font-bold">{isAr ? 'الاستحواذ' : 'Possession'}</div>
              <div>{awayPossPct}%</div>
              <div>{snap.stats.homeShots}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'التسديدات' : 'Shots'}</div>
              <div>{snap.stats.awayShots}</div>
              <div>{snap.stats.homePasses}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'التمريرات' : 'Passes'}</div>
              <div>{snap.stats.awayPasses}</div>
            </div>
            <button
              type="button"
              onClick={() => engine?.startSecondHalf()}
              className="w-full py-3 bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#07113b] font-extrabold text-sm rounded-xl cursor-pointer"
            >
              {isAr ? 'ابدأ الشوط الثاني' : 'Start Second Half'}
            </button>
          </div>
        </div>
      )}

      {/* Full-Time Match Report Overlay */}
      {snap.phase === 'FULLTIME' && (
        <div className="fixed inset-0 z-20 pointer-events-auto flex items-center justify-center p-6" style={{ backgroundColor: 'rgba(6, 11, 28, 0.92)' }}>
          <div className="w-full max-w-md p-6 rounded-2xl border border-amber-300/35 bg-[#0b1749] text-center">
            <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <div className="text-xs font-extrabold text-amber-300">
              {snap.scoreHome > snap.scoreAway
                ? isAr
                  ? 'انتصار مستحق!'
                  : 'VICTORY!'
                : snap.scoreHome === snap.scoreAway
                ? isAr
                  ? 'تعادل'
                  : 'DRAW'
                : isAr
                ? 'نهاية المباراة'
                : 'FULL-TIME'}
            </div>
            <div className="text-5xl font-extrabold text-white tabular-nums my-3" style={{ fontFamily: 'var(--font-score)' }}>
              {snap.scoreHome} - {snap.scoreAway}
            </div>
            <div className="text-sm font-extrabold text-cyan-300 mb-4 tabular-nums">
              +{snap.coinsAwarded} {isAr ? 'كوينز مكافأة المباراة' : 'Coins Awarded'}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs text-blue-100 mb-6 tabular-nums border-y border-white/10 py-3">
              <div>{homePossPct}%</div>
              <div className="text-blue-300 font-bold">{isAr ? 'الاستحواذ' : 'Possession'}</div>
              <div>{awayPossPct}%</div>
              <div>{snap.stats.homeShots}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'التسديدات' : 'Shots'}</div>
              <div>{snap.stats.awayShots}</div>
              <div>{snap.stats.homeThrowIns}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'رميات التماس' : 'Throw-ins'}</div>
              <div>{snap.stats.awayThrowIns}</div>
              <div>{snap.stats.homeOffsides}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'تسلل' : 'Offsides'}</div>
              <div>{snap.stats.awayOffsides}</div>
              <div>{snap.stats.homeFouls}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'الأخطاء' : 'Fouls'}</div>
              <div>{snap.stats.awayFouls}</div>
              <div>{snap.stats.homeYellowCards}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'بطاقات صفراء' : 'Yellow Cards'}</div>
              <div>{snap.stats.awayYellowCards}</div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onRematch}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#07113b] font-extrabold text-sm rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'إعادة المباراة' : 'Rematch'}</span>
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="flex-1 py-3 border border-white/25 hover:bg-white/10 text-white font-bold text-sm rounded-xl cursor-pointer"
              >
                {isAr ? 'القائمة الرئيسية' : 'Main Menu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Full-Screen Pause Hub (Stats / Team / Highlights Clips) */}
      {snap.paused && snap.phase !== 'FULLTIME' && (
        <PauseHub
          snap={snap}
          isAr={isAr}
          engine={engine}
          onResume={() => engine?.togglePause()}
          onRematch={onRematch}
          onExitToMenu={onExitToMenu}
        />
      )}
    </div>
  );
}
