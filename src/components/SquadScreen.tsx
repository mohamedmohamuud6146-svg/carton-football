import { useState } from 'react';
import { ArrowLeft, ArrowUpCircle, Coins, RefreshCw, Shield } from 'lucide-react';
import { COACH_CATALOG, getCoachById } from '../data/coaches';
import { HOME_KIT, getEffectivePlayer, getPlayerById } from '../data/players';
import { FORMATIONS_11, FORMATIONS_5, type GameSettings, type Rarity, type SaveData } from '../types/game';
import { computeTeamChemistry, getPesDetailedStats } from '../utils/chemistry';
import { trainPlayer } from '../utils/storage';
import { PlayerCard } from './PlayerCard';

interface SquadScreenProps {
  save: SaveData;
  onSaveChange: (next: SaveData) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onBack: () => void;
}

const RARITY_BORDER: Record<Rarity, string> = {
  STANDARD: 'border-slate-400/40 bg-[#0b1749]',
  ELITE: 'border-sky-400/55 bg-[#0b1e5c]',
  EPIC: 'border-emerald-400/60 bg-[#092953]',
  LEGEND: 'border-amber-400/75 bg-[#201f4d]',
};

const RARITY_TEXT: Record<Rarity, string> = {
  STANDARD: 'text-slate-300',
  ELITE: 'text-sky-300',
  EPIC: 'text-emerald-300',
  LEGEND: 'text-amber-300',
};

export function SquadScreen({ save, onSaveChange, onUpdateSettings, onBack }: SquadScreenProps) {
  const isAr = save.settings.language === 'ar';
  const is11 = save.settings.mode === '11v11';
  const activeIds = is11 ? save.lineup11Ids : save.lineup5Ids;
  const formationSlots = is11 ? FORMATIONS_11[save.settings.formation11] : FORMATIONS_5[save.settings.formation5];

  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [message, setMessage] = useState<string>('');

  const activePlayers = activeIds.map((id) =>
    getEffectivePlayer(getPlayerById(id), save.playerLevels[id] ?? 1),
  );
  const chemReport = computeTeamChemistry(activePlayers, formationSlots, save.settings.coachId);
  // Collective Strength scaled smoothly to dramatic eFootball rating including Team Chemistry lift
  const avgOvr =
    activePlayers.reduce((sum, pl) => sum + pl.ovr, 0) / Math.max(1, activePlayers.length) +
    chemReport.ovrBonus * 0.85;
  const collectiveStrength = Math.round(avgOvr * 34.5 + activePlayers.length * 12 + chemReport.score * 0.8);

  const selectedPlayerId = activeIds[selectedSlot] ?? activeIds[0];
  const selectedPlayer = getEffectivePlayer(getPlayerById(selectedPlayerId), save.playerLevels[selectedPlayerId] ?? 1);
  const pesStats = getPesDetailedStats(selectedPlayer, chemReport.ovrBonus);

  const reserves = save.ownedPlayerIds
    .filter((id) => !activeIds.includes(id))
    .map((id) => getEffectivePlayer(getPlayerById(id), save.playerLevels[id] ?? 1))
    .sort((a, b) => b.ovr - a.ovr);

  const handleSwap = (reserveId: string) => {
    const nextLineup = [...activeIds];
    nextLineup[selectedSlot] = reserveId;
    const nextSave: SaveData = is11
      ? { ...save, lineup11Ids: nextLineup }
      : { ...save, lineup5Ids: nextLineup };
    onSaveChange(nextSave);
    setMessage(isAr ? 'تم تبديل اللاعب في التشكيلة' : 'Player swapped into lineup');
  };

  const handleTrain = () => {
    const res = trainPlayer(save, selectedPlayer.id);
    if (!res.ok) {
      setMessage(
        selectedPlayer.level >= 9
          ? isAr
            ? 'اللاعب وصل للحد الأقصى'
            : 'Max level reached'
          : isAr
          ? 'الكوينز غير كافية للتطوير'
          : 'Not enough coins to train',
      );
      return;
    }
    onSaveChange(res.nextSave);
    setMessage(isAr ? 'تم تطوير اللاعب (+1 OVR)' : 'Player upgraded (+1 OVR)');
  };

  const trainCost =
    180 + (selectedPlayer.level - 1) * 140 + (selectedPlayer.rarity === 'LEGEND' ? 120 : 0);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col text-white"
      style={{
        background: 'linear-gradient(180deg, #0b1957 0%, #060e38 100%)',
      }}
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 safe-pad-x safe-pad-t border-b border-white/15 bg-[#081344]">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold border border-white/25 rounded-full hover:bg-white/10 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAr ? 'رجوع' : 'Back'}</span>
          </button>
          <h2 className="text-base sm:text-xl font-extrabold whitespace-nowrap">
            {isAr ? 'التشكيلة وخطة اللعب' : 'Game Plan'}
          </h2>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center p-0.5 bg-[#050c2d] border border-white/15 rounded-full">
            {(is11 ? (['4-3-3', '4-4-2', '3-5-2'] as const) : (['1-2-1', '2-2', '1-1-2'] as const)).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() =>
                  onUpdateSettings(
                    is11
                      ? { formation11: f as '4-3-3' | '4-4-2' | '3-5-2' }
                      : { formation5: f as '1-2-1' | '2-2' | '1-1-2' },
                  )
                }
                className={`px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-extrabold rounded-full cursor-pointer whitespace-nowrap ${
                  (is11 ? save.settings.formation11 : save.settings.formation5) === f
                    ? 'bg-cyan-400 text-[#07113b]'
                    : 'text-blue-200 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-1 text-sm font-extrabold text-amber-300 tabular-nums px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35">
            <Coins className="w-4 h-4" />
            <span>{save.coins.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* Main Content Split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-5 safe-pad-x safe-pad-b overflow-y-auto pitch-scroll">
        {/* Royal-Blue Tactical Pitch with Mini PlayerCard Portraits */}
        <section
          className="lg:col-span-7 relative min-h-[380px] sm:min-h-[440px] lg:min-h-0 rounded-2xl border-2 border-cyan-400/35 overflow-hidden shadow-2xl"
          style={{
            background:
              'linear-gradient(180deg, #1b319c 0%, #14257a 50%, #0f1e68 100%)',
          }}
        >
          {/* Neon magenta/cyan broadcast pitch markings */}
          <div className="absolute inset-3 border-2 border-fuchsia-400/35 rounded-sm pointer-events-none" />
          <div className="absolute left-3 right-3 top-1/2 h-0.5 bg-fuchsia-400/30 pointer-events-none" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-2 border-cyan-300/30 pointer-events-none" />
          <div className="absolute left-1/2 -translate-x-1/2 bottom-3 w-48 h-16 border-2 border-b-0 border-fuchsia-400/35 pointer-events-none" />
          <div className="absolute left-1/2 -translate-x-1/2 top-3 w-48 h-16 border-2 border-t-0 border-fuchsia-400/35 pointer-events-none" />

          {/* Floating Formation Tag */}
          <div className="absolute top-3 start-4 px-2.5 py-1 rounded-full bg-[#071038]/85 border border-cyan-300/35 text-[11px] font-extrabold text-cyan-300 pointer-events-none">
            {is11 ? save.settings.formation11 : save.settings.formation5} · {save.settings.mode}
          </div>

          {formationSlots.map((slot, idx) => {
            const pid = activeIds[idx] ?? activeIds[0];
            const pl = getEffectivePlayer(getPlayerById(pid), save.playerLevels[pid] ?? 1);
            const bottomPct = Math.max(10, Math.min(86, 11 + (slot.nx + 0.95) * 84));
            const leftPct = Math.max(12, Math.min(88, 50 + slot.nz * 50));
            const selected = idx === selectedSlot;

            return (
              <div
                key={`${slot.role}_${idx}`}
                style={{ left: `${leftPct}%`, bottom: `${bottomPct}%` }}
                className="absolute -translate-x-1/2 translate-y-1/2"
              >
                <PlayerCard
                  player={pl}
                  isAr={isAr}
                  kitColor={HOME_KIT.primary}
                  accentColor={HOME_KIT.accent}
                  size="xs"
                  selected={selected}
                  onClick={() => {
                    setSelectedSlot(idx);
                    setMessage('');
                  }}
                />
              </div>
            );
          })}
        </section>

        {/* Right Column: Collective Strength + Selected Player Details & Reserves */}
        <section className="lg:col-span-5 flex flex-col gap-3.5">
          {/* Big Golden Collective Strength + PES Team Chemistry Card */}
          <div className="px-5 py-3.5 rounded-2xl border border-amber-400/45 bg-[#0b1749] flex flex-col gap-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold text-blue-200">
                  {isAr ? 'القوة الجماعية للفريق' : 'Collective Strength'}
                </div>
                <div className="text-xs text-cyan-300 font-bold mt-0.5">
                  {isAr ? `متوسط التقييم: ${Math.round(avgOvr)} OVR` : `Avg Rating: ${Math.round(avgOvr)} OVR`}
                </div>
              </div>
              <div
                className="text-4xl sm:text-5xl font-extrabold text-amber-300 tabular-nums leading-none"
                style={{ fontFamily: 'var(--font-score)' }}
              >
                {collectiveStrength}
              </div>
            </div>
            {/* Team Chemistry / Playstyle Synergy Bar (PES-style) */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-[11px] font-extrabold mb-1">
                <span className="text-emerald-300">
                  {isAr ? 'تناغم الفريق (Chemistry)' : 'Team Chemistry'}
                </span>
                <span className="text-white tabular-nums">
                  {chemReport.score}/100 · {isAr ? chemReport.labelAr : chemReport.labelEn}
                </span>
              </div>
              <div className="w-full h-2 bg-[#060e33] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${chemReport.score}%`,
                    background:
                      chemReport.score >= 90
                        ? 'linear-gradient(90deg, #10b981, #22d3ee)'
                        : chemReport.score >= 78
                        ? '#38bdf8'
                        : '#f59e0b',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Coach / Manager Tactics Selector + Tactical Instructions */}
          <div className="p-3.5 rounded-2xl border border-cyan-400/35 bg-[#0b1749]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-cyan-300">
                {isAr ? 'المدرب والتكتيك الفني' : 'Manager & Team Playstyle'}
              </span>
              <span className="text-[10px] font-bold text-blue-200">
                {isAr
                  ? getCoachById(save.settings.coachId).tacticLabelAr
                  : getCoachById(save.settings.coachId).tacticLabel}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {COACH_CATALOG.map((c) => {
                const active = save.settings.coachId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ coachId: c.id });
                      setMessage(isAr ? `تم تفعيل خطة: ${c.tacticLabelAr}` : `Tactic active: ${c.tacticLabel}`);
                    }}
                    className={`p-2 rounded-xl border text-start transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#132a78] border-cyan-300 shadow'
                        : 'bg-[#08123b] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold text-white truncate">
                      {isAr ? c.nameAr : c.name}
                    </div>
                    <div className="text-[9px] font-bold mt-0.5 truncate" style={{ color: c.accent }}>
                      {isAr ? c.tacticLabelAr : c.tacticLabel}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="text-[10px] text-blue-200/85 mt-2 leading-relaxed">
              {isAr
                ? getCoachById(save.settings.coachId).descriptionAr
                : getCoachById(save.settings.coachId).descriptionEn}
            </div>

            {/* Individual Tactical Instructions */}
            <div className="mt-3 pt-2.5 border-t border-white/10">
              <div className="text-[10px] font-extrabold text-blue-200 mb-1.5">
                {isAr ? 'تعليمات تكتيكية متقدمة:' : 'Tactical Instructions:'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['tacticRunsBehind', isAr ? 'انطلاق خلف الدفاع' : 'Runs Behind'],
                    ['tacticQuickCounter', isAr ? 'مرتدة سريعة' : 'Quick Counter'],
                    ['tacticLongShotDefense', isAr ? 'دفاع التسديد البعيد' : 'Block Long Shots'],
                  ] as const
                ).map(([key, label]) => {
                  const enabled = save.settings[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onUpdateSettings({ [key]: !enabled })}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-extrabold transition-colors cursor-pointer leading-tight ${
                        enabled
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-[#08123b] border-white/10 text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Player Card & Upgrade */}
          <div className={`p-4 rounded-2xl border ${RARITY_BORDER[selectedPlayer.rarity]}`}>
            <div className="flex items-center gap-3.5 mb-3">
              <PlayerCard
                player={selectedPlayer}
                isAr={isAr}
                kitColor={HOME_KIT.primary}
                accentColor={HOME_KIT.accent}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <div className={`text-[11px] font-extrabold ${RARITY_TEXT[selectedPlayer.rarity]}`}>
                  {selectedPlayer.rarity} · {selectedPlayer.position} · #{selectedPlayer.number}
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-white truncate">
                  {isAr ? selectedPlayer.nameAr : selectedPlayer.name}
                </h3>
                <div className="text-[11px] text-blue-200 mt-0.5">
                  {selectedPlayer.club} · LV.{selectedPlayer.level}/9 · {selectedPlayer.heightCm} cm
                </div>
                <div className="text-[11px] font-bold text-cyan-300 mt-1 flex items-center gap-2 flex-wrap">
                  <span>{selectedPlayer.style.replaceAll('_', ' ')}</span>
                  {chemReport.ovrBonus > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] tabular-nums">
                      +{chemReport.ovrBonus} {isAr ? 'تناغم' : 'CHEM'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* PES / eFootball-style Detailed Player Ratings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 mb-3 text-[11px] max-h-44 overflow-y-auto pitch-scroll pe-1">
              {pesStats.map((st) => (
                <div key={st.key} className="flex items-center justify-between gap-2 py-0.5 border-b border-white/5">
                  <span className="font-bold text-blue-100/90 truncate">{isAr ? st.labelAr : st.labelEn}</span>
                  <span
                    className={`font-extrabold tabular-nums px-1.5 rounded text-[11px] ${
                      st.value >= 90
                        ? 'text-cyan-300 bg-cyan-500/15'
                        : st.value >= 80
                        ? 'text-emerald-300 bg-emerald-500/15'
                        : st.value >= 70
                        ? 'text-amber-300 bg-amber-500/15'
                        : 'text-slate-300'
                    }`}
                  >
                    {st.value}
                  </span>
                </div>
              ))}
            </div>

            {selectedPlayer.skills.length > 0 && (
              <div className="text-[10px] text-blue-100/80 mb-3 flex items-center gap-1.5 flex-wrap">
                <Shield className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>{selectedPlayer.skills.map((s) => s.replaceAll('_', ' ')).join(' · ')}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleTrain}
              disabled={selectedPlayer.level >= 9 || save.coins < trainCost}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 text-[#07113b] font-extrabold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowUpCircle className="w-4 h-4" />
              <span>
                {selectedPlayer.level >= 9
                  ? isAr
                    ? 'وصل للحد الأقصى'
                    : 'Max Level'
                  : isAr
                  ? `تطوير +1 OVR (${trainCost} كوينز)`
                  : `Train +1 OVR (${trainCost} coins)`}
              </span>
            </button>
            {message && <div className="text-xs font-bold text-cyan-300 mt-1.5 text-center">{message}</div>}
          </div>

          {/* Reserves List for Swapping */}
          <div className="flex-1 p-4 rounded-2xl bg-[#0b1749] border border-white/15">
            <div className="text-xs font-extrabold text-blue-200 mb-2.5 flex items-center justify-between">
              <span>{isAr ? 'البدلاء المتاحون للتبديل' : 'Reserves (tap to swap)'}</span>
              <span className="tabular-nums">{reserves.length}</span>
            </div>
            <div className="flex flex-col gap-2 max-h-44 overflow-y-auto pitch-scroll">
              {reserves.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSwap(r.id)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#102063] hover:bg-[#162b80] border border-white/10 transition-colors cursor-pointer text-start"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      {isAr ? r.nameAr : r.name}
                    </div>
                    <div className={`text-[10px] font-bold ${RARITY_TEXT[r.rarity]}`}>
                      {r.position} · {r.rarity}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-amber-300 tabular-nums">{r.ovr}</span>
                    <RefreshCw className="w-3.5 h-3.5 text-cyan-300" />
                  </div>
                </button>
              ))}
              {reserves.length === 0 && (
                <div className="text-xs text-blue-200/70 py-4 text-center">
                  {isAr ? 'افتح باكات لضم لاعبين جدد.' : 'Open packs to add new players.'}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
