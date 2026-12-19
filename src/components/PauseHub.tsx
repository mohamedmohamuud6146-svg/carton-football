import { useState } from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  Film,
  Play,
  RotateCcw,
  ShieldAlert,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { FootballEngine } from '../game/engine';
import type { HighlightType, MatchHighlight, MatchSnapshot } from '../types/game';

interface PauseHubProps {
  snap: MatchSnapshot;
  isAr: boolean;
  engine: FootballEngine | null;
  onResume: () => void;
  onRematch: () => void;
  onExitToMenu: () => void;
}

type PauseTab = 'STATS' | 'TEAM' | 'CLIPS';

const HIGHLIGHT_META: Record<
  HighlightType,
  { ar: string; en: string; color: string; bg: string }
> = {
  GOAL: { ar: 'هدف', en: 'GOAL', color: '#fde047', bg: 'rgba(250, 204, 21, 0.16)' },
  SAVE: { ar: 'تصدي', en: 'SAVE', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
  POST_HIT: { ar: 'عارضة', en: 'POST', color: '#fb923c', bg: 'rgba(251, 146, 60, 0.16)' },
  PENALTY: { ar: 'جزاء', en: 'PEN', color: '#f472b6', bg: 'rgba(244, 114, 182, 0.16)' },
  YELLOW_CARD: { ar: 'صفراء', en: 'YELLOW', color: '#facc15', bg: 'rgba(234, 179, 8, 0.18)' },
  RED_CARD: { ar: 'حمراء', en: 'RED', color: '#f87171', bg: 'rgba(239, 68, 68, 0.22)' },
  OFFSIDE: { ar: 'تسلل', en: 'OFFSIDE', color: '#cbd5e1', bg: 'rgba(148, 163, 184, 0.16)' },
  CORNER: { ar: 'ركنية', en: 'CORNER', color: '#34d399', bg: 'rgba(52, 211, 153, 0.16)' },
};

function StatRow({
  label,
  home,
  away,
  suffix = '',
  homeColor,
  awayColor,
}: {
  label: string;
  home: number;
  away: number;
  suffix?: string;
  homeColor: string;
  awayColor: string;
}) {
  const total = Math.max(1, home + away);
  const homePct = Math.round((home / total) * 100);
  return (
    <div className="py-1.5">
      <div className="flex items-center justify-between text-xs font-extrabold tabular-nums mb-1">
        <span className="text-white w-12 text-start">
          {home}
          {suffix}
        </span>
        <span className="text-blue-200 font-bold text-[11px]">{label}</span>
        <span className="text-white w-12 text-end">
          {away}
          {suffix}
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-slate-900">
        <div style={{ width: `${homePct}%`, backgroundColor: homeColor }} />
        <div style={{ width: `${100 - homePct}%`, backgroundColor: awayColor }} />
      </div>
    </div>
  );
}

/** Mini pitch coordinate map highlighting exact moment location */
function ClipPitchPreview({ clip, snap }: { clip: MatchHighlight; snap: MatchSnapshot }) {
  const halfL = snap.minimap.halfL || 35;
  const halfW = snap.minimap.halfW || 23;
  const px = Math.min(96, Math.max(4, ((clip.x + halfL) / (halfL * 2)) * 100));
  const py = Math.min(94, Math.max(6, ((clip.z + halfW) / (halfW * 2)) * 100));
  const meta = HIGHLIGHT_META[clip.type];

  return (
    <div className="relative w-full h-36 rounded-xl border border-emerald-400/35 overflow-hidden bg-[#0e5a2b]">
      {/* Pitch lines */}
      <div className="absolute inset-2 border border-white/45 rounded-sm" />
      <div className="absolute top-2 bottom-2 left-1/2 w-px bg-white/45" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-white/45" />
      <div className="absolute top-1/4 bottom-1/4 left-2 w-10 border border-white/45 border-l-0" />
      <div className="absolute top-1/4 bottom-1/4 right-2 w-10 border border-white/45 border-r-0" />
      {/* Event marker */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-lg"
        style={{
          left: `${px}%`,
          top: `${py}%`,
          backgroundColor: meta.color,
          boxShadow: `0 0 12px ${meta.color}`,
        }}
      />
    </div>
  );
}

export function PauseHub({ snap, isAr, engine, onResume, onRematch, onExitToMenu }: PauseHubProps) {
  const [tab, setTab] = useState<PauseTab>('STATS');
  const [selectedSubSlot, setSelectedSubSlot] = useState<number | null>(null);
  const [subFeedback, setSubFeedback] = useState('');
  const [clipFilter, setClipFilter] = useState<'ALL' | 'GOAL' | 'SAVE' | 'CARDS'>('ALL');
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [liveTick, setLiveTick] = useState(0);

  void liveTick;
  const totalPoss = Math.max(1, snap.stats.homePossessionTicks + snap.stats.awayPossessionTicks);
  const homePossPct = Math.round((snap.stats.homePossessionTicks / totalPoss) * 100);
  const awayPossPct = 100 - homePossPct;

  const onPitch = engine?.getMatchLineup() ?? [];
  const bench = engine?.getBenchPlayers() ?? [];
  const subsLeft = engine?.getSubsRemaining() ?? snap.subsRemaining ?? 5;

  const allClips = snap.highlights ?? [];
  const filteredClips = allClips.filter((c) => {
    if (clipFilter === 'GOAL') return c.type === 'GOAL';
    if (clipFilter === 'SAVE') return c.type === 'SAVE' || c.type === 'POST_HIT';
    if (clipFilter === 'CARDS') return c.type === 'YELLOW_CARD' || c.type === 'RED_CARD' || c.type === 'PENALTY';
    return true;
  });
  const activeClip =
    filteredClips.find((c) => c.id === selectedClipId) ?? filteredClips[0] ?? null;

  const minuteNow = Math.floor(snap.clockSeconds / 60);

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-auto flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(5, 10, 28, 0.94)' }}
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-cyan-400/35 bg-[#09143f] text-white shadow-2xl overflow-hidden">
        {/* Top Header + Score Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#060d2a] border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold">
              <span
                className="px-2.5 py-0.5 rounded text-xs"
                style={{ backgroundColor: snap.homeKit.primary }}
              >
                {snap.homeKit.shortName}
              </span>
              <span
                className="text-2xl sm:text-3xl text-amber-300 tabular-nums leading-none"
                style={{ fontFamily: 'var(--font-score)' }}
              >
                {snap.scoreHome} - {snap.scoreAway}
              </span>
              <span
                className="px-2.5 py-0.5 rounded text-xs"
                style={{ backgroundColor: snap.awayKit.primary }}
              >
                {snap.awayKit.shortName}
              </span>
            </div>
            <div className="text-xs font-bold text-cyan-300 tabular-nums">
              {minuteNow}&apos;
              {snap.addedMinutes && snap.addedMinutes > 0 ? ` +${snap.addedMinutes}'` : ''}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResume}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#061036] font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAr ? 'استكمال' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={onResume}
              aria-label="Close"
              className="p-2 rounded-xl border border-white/20 hover:bg-white/10 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs: الإحصائيات / الفريق / اللقطات */}
        <div className="grid grid-cols-3 border-b border-white/10 bg-[#071036]">
          {(
            [
              { id: 'STATS', icon: BarChart3, ar: 'الإحصائيات', en: 'Stats' },
              { id: 'TEAM', icon: Users, ar: 'الفريق', en: 'Team' },
              { id: 'CLIPS', icon: Film, ar: `اللقطات (${allClips.length})`, en: `Clips (${allClips.length})` },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setLiveTick((v) => v + 1);
                }}
                className={`flex items-center justify-center gap-2 py-3 text-xs sm:text-sm font-extrabold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-cyan-300 text-cyan-300 bg-[#0d1f61]'
                    : 'border-transparent text-blue-200/75 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{isAr ? item.ar : item.en}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Body */}
        <div className="flex-1 overflow-y-auto pitch-scroll p-4 sm:p-5">
          {tab === 'STATS' && (
            <div className="max-w-xl mx-auto">
              <div className="flex items-center justify-between text-xs font-extrabold mb-3 pb-2 border-b border-white/10">
                <span className="truncate max-w-[40%]">{snap.homeTeamName}</span>
                <span className="text-amber-300">{isAr ? 'إحصائيات المباراة' : 'Match Statistics'}</span>
                <span className="truncate max-w-[40%] text-end">{snap.awayTeamName}</span>
              </div>
              <StatRow
                label={isAr ? 'الاستحواذ' : 'Possession'}
                home={homePossPct}
                away={awayPossPct}
                suffix="%"
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التسديدات' : 'Shots'}
                home={snap.stats.homeShots}
                away={snap.stats.awayShots}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'على المرمى' : 'On Target'}
                home={snap.stats.homeOnTarget}
                away={snap.stats.awayOnTarget}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التمريرات' : 'Passes'}
                home={snap.stats.homePasses}
                away={snap.stats.awayPasses}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التدخلات' : 'Tackles'}
                home={snap.stats.homeTackles}
                away={snap.stats.awayTackles}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'تصديات الحارس' : 'Saves'}
                home={snap.stats.homeSaves}
                away={snap.stats.awaySaves}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'الركنيات' : 'Corners'}
                home={snap.stats.homeCorners}
                away={snap.stats.awayCorners}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'رميات التماس' : 'Throw-ins'}
                home={snap.stats.homeThrowIns}
                away={snap.stats.awayThrowIns}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'الأخطاء' : 'Fouls'}
                home={snap.stats.homeFouls}
                away={snap.stats.awayFouls}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التسلل' : 'Offsides'}
                home={snap.stats.homeOffsides}
                away={snap.stats.awayOffsides}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-white/10 text-xs font-extrabold tabular-nums">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#071036] border border-white/10">
                  <span className="flex items-center gap-1.5 text-yellow-300">
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block" />
                    {snap.stats.homeYellowCards}
                  </span>
                  <span className="text-blue-200 text-[11px]">{isAr ? 'بطاقات' : 'Cards'}</span>
                  <span className="flex items-center gap-1.5 text-rose-400">
                    {snap.stats.homeRedCards}
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-rose-500 inline-block" />
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#071036] border border-white/10">
                  <span className="flex items-center gap-1.5 text-yellow-300">
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block" />
                    {snap.stats.awayYellowCards}
                  </span>
                  <span className="text-blue-200 text-[11px]">{isAr ? 'بطاقات الخصم' : 'Opp Cards'}</span>
                  <span className="flex items-center gap-1.5 text-rose-400">
                    {snap.stats.awayRedCards}
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-rose-500 inline-block" />
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'TEAM' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10 text-xs">
                <div className="font-extrabold text-cyan-300 tabular-nums">
                  {isAr
                    ? `التبديلات المتبقية: ${subsLeft} · التناغم: ${snap.teamChemistry ?? 80}/100`
                    : `Subs left: ${subsLeft} · Chemistry: ${snap.teamChemistry ?? 80}/100`}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      engine?.setTacticalInstructions({ tacticRunsBehind: true, tacticQuickCounter: true });
                      setSubFeedback(isAr ? 'تم تفعيل الانطلاق خلف الدفاع والمرتد السريع' : 'Runs Behind & Counter ON');
                    }}
                    className="px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-bold cursor-pointer"
                  >
                    {isAr ? 'انطلاق + مرتد سريع' : 'Runs + Counter'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      engine?.setTacticalInstructions({ tacticLongShotDefense: true });
                      setSubFeedback(isAr ? 'تم تشديد دفاع التسديد البعيد' : 'Long-Shot Defense ON');
                    }}
                    className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold cursor-pointer"
                  >
                    {isAr ? 'تقفيل التسديد البعيد' : 'Block Long Shots'}
                  </button>
                </div>
              </div>

              {subFeedback && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-950/70 border border-emerald-400/40 text-xs font-bold text-emerald-200 text-center">
                  {subFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="text-xs font-extrabold text-amber-300 mb-0.5">
                    {isAr ? 'التشكيلة داخل الملعب' : 'On Pitch'}
                  </div>
                  {onPitch.map((pl) => {
                    const selected = selectedSubSlot === pl.slotIndex;
                    return (
                      <button
                        key={`${pl.slotIndex}_${pl.id}`}
                        type="button"
                        disabled={pl.sentOff}
                        onClick={() => setSelectedSubSlot(pl.slotIndex)}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl border text-start transition-colors ${
                          pl.sentOff
                            ? 'bg-rose-950/40 border-rose-500/40 opacity-60 cursor-not-allowed'
                            : selected
                            ? 'bg-[#173594] border-amber-300 cursor-pointer'
                            : 'bg-[#071036] border-white/10 hover:border-white/30 cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate flex items-center gap-1.5">
                            <span>
                              {pl.role} · {isAr ? pl.profile.nameAr : pl.profile.name}
                            </span>
                            {pl.sentOff ? (
                              <span className="w-2.5 h-3.5 rounded-[2px] bg-rose-500 inline-block" title="Red Card" />
                            ) : pl.yellowCards > 0 ? (
                              <span className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block" title="Yellow Card" />
                            ) : null}
                          </div>
                          {!pl.sentOff && (
                            <div className="w-24 h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                              <div
                                className={`h-full ${pl.stamina > 60 ? 'bg-emerald-400' : pl.stamina > 35 ? 'bg-amber-400' : 'bg-rose-500'}`}
                                style={{ width: `${pl.stamina}%` }}
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-bold text-blue-200 tabular-nums">
                            {pl.sentOff ? (isAr ? 'طرد' : 'RED') : `${pl.stamina}%`}
                          </span>
                          <span className="text-sm font-extrabold text-amber-300 tabular-nums">{pl.profile.ovr}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="text-xs font-extrabold text-cyan-300 mb-0.5">
                    {isAr ? 'دكة البدلاء' : 'Bench'}
                  </div>
                  {bench.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      disabled={selectedSubSlot === null || subsLeft <= 0}
                      onClick={() => {
                        if (selectedSubSlot === null || !engine) return;
                        const ok = engine.makeSubstitution(selectedSubSlot, b.id);
                        if (ok) {
                          setSubFeedback(isAr ? `تم التبديل: دخول ${b.nameAr}` : `Subbed on: ${b.name}`);
                          setSelectedSubSlot(null);
                          setLiveTick((v) => v + 1);
                        }
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-white/10 bg-[#071036] hover:bg-[#132a78] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer text-start"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          {b.position} · {isAr ? b.nameAr : b.name}
                        </div>
                        <div className="text-[10px] text-emerald-300 font-bold">{b.club}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-extrabold text-cyan-300 tabular-nums">{b.ovr}</span>
                        <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                    </button>
                  ))}
                  {bench.length === 0 && (
                    <div className="text-xs text-blue-200/70 py-6 text-center">
                      {isAr ? 'لا يوجد بدلاء متاحون.' : 'No bench players available.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'CLIPS' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'ALL', ar: 'الكل', en: 'All' },
                    { id: 'GOAL', ar: 'الأهداف', en: 'Goals' },
                    { id: 'SAVE', ar: 'التصديات والعارضة', en: 'Saves & Post' },
                    { id: 'CARDS', ar: 'البطاقات والجزاء', en: 'Cards & Pen' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setClipFilter(f.id)}
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border cursor-pointer ${
                      clipFilter === f.id
                        ? 'bg-cyan-400 text-[#061036] border-cyan-300'
                        : 'bg-[#071036] text-blue-200 border-white/15 hover:border-white/35'
                    }`}
                  >
                    {isAr ? f.ar : f.en}
                  </button>
                ))}
              </div>

              {filteredClips.length === 0 ? (
                <div className="py-12 text-center text-blue-200/75 flex flex-col items-center gap-2">
                  <Film className="w-8 h-8 opacity-40" />
                  <div className="text-sm font-bold">
                    {isAr ? 'لا توجد لقطات مسجلة في هذه الفئة بعد' : 'No highlights recorded yet'}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pitch-scroll">
                    {filteredClips.map((c) => {
                      const meta = HIGHLIGHT_META[c.type];
                      const selected = activeClip?.id === c.id;
                      const teamColor = c.team === 'home' ? snap.homeKit.primary : snap.awayKit.primary;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedClipId(c.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-start cursor-pointer ${
                            selected
                              ? 'bg-[#122977] border-cyan-300'
                              : 'bg-[#071036] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0"
                              style={{ backgroundColor: meta.bg, color: meta.color }}
                            >
                              {isAr ? meta.ar : meta.en}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold truncate">
                                {isAr ? c.playerNameAr : c.playerName}
                              </div>
                              <div className="text-[10px] text-blue-200/80 truncate">
                                {isAr ? c.detailAr : c.detail}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: teamColor }} />
                            <span className="text-xs font-extrabold text-amber-300 tabular-nums">{c.minute}&apos;</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeClip && (
                    <div className="p-4 rounded-xl bg-[#071036] border border-white/15 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {activeClip.type === 'GOAL' ? (
                            <Trophy className="w-4 h-4 text-amber-300" />
                          ) : activeClip.type === 'RED_CARD' || activeClip.type === 'YELLOW_CARD' ? (
                            <ShieldAlert className="w-4 h-4 text-yellow-400" />
                          ) : (
                            <Film className="w-4 h-4 text-cyan-300" />
                          )}
                          <span className="text-sm font-extrabold">
                            {isAr ? activeClip.detailAr : activeClip.detail}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-amber-300 tabular-nums">
                          {activeClip.minute}&apos;
                        </span>
                      </div>
                      <ClipPitchPreview clip={activeClip} snap={snap} />
                      <div className="flex items-center justify-between text-xs font-bold text-blue-200">
                        <span>{isAr ? activeClip.playerNameAr : activeClip.playerName}</span>
                        <span>
                          {activeClip.team === 'home' ? snap.homeTeamName : snap.awayTeamName}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Quick Actions */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-[#060d2a] border-t border-white/10">
          <button
            type="button"
            onClick={onRematch}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/20 hover:bg-white/10 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة المباراة' : 'Restart Match'}</span>
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="px-4 py-2 rounded-xl border border-rose-400/50 hover:bg-rose-950/60 text-rose-200 text-xs font-bold cursor-pointer"
          >
            {isAr ? 'القائمة الرئيسية' : 'Exit to Menu'}
          </button>
        </div>
      </div>
    </div>
  );
}
