import { useState } from 'react';
import {
  Coins,
  Gift,
  Globe,
  PackageOpen,
  Play,
  Settings,
  Shield,
  Trophy,
  Users,
  Check,
} from 'lucide-react';
import { HOME_KIT, getEffectivePlayer, getPlayerById } from '../data/players';
import type { AppScreen, GameSettings, MatchMode, SaveData } from '../types/game';
import { claimDailyBonus, getTodayKey } from '../utils/storage';
import { PlayerCard } from './PlayerCard';

interface MainMenuProps {
  save: SaveData;
  onNavigate: (screen: AppScreen) => void;
  onOpenMatchHub: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onSaveChange: (next: SaveData) => void;
}

export function MainMenu({
  save,
  onNavigate,
  onOpenMatchHub,
  onUpdateSettings,
  onSaveChange,
}: MainMenuProps) {
  const isAr = save.settings.language === 'ar';
  const mode = save.settings.mode;
  const activeIds = mode === '11v11' ? save.lineup11Ids : save.lineup5Ids;

  const lineupPlayers = activeIds
    .map((id) => getEffectivePlayer(getPlayerById(id), save.playerLevels[id] ?? 1))
    .sort((a, b) => b.ovr - a.ovr);

  const teamOvr = Math.round(
    lineupPlayers.reduce((sum, pl) => sum + pl.ovr, 0) / Math.max(1, lineupPlayers.length),
  );
  const featuredStars = lineupPlayers.slice(0, 3);

  const dailyClaimed = save.lastDailyClaimDate === getTodayKey();
  const [dailyNotice, setDailyNotice] = useState('');

  const handleClaimDaily = () => {
    const res = claimDailyBonus(save);
    if (!res.ok) return;
    onSaveChange(res.nextSave);
    setDailyNotice(isAr ? '+500 كوينز · +15,000 GP' : '+500 Coins · +15,000 GP');
    window.setTimeout(() => setDailyNotice(''), 2800);
  };

  const weatherLabels = {
    DAY: isAr ? 'نهاري' : 'Day',
    SUNSET: isAr ? 'غروب' : 'Sunset',
    NIGHT: isAr ? 'ليلي' : 'Night',
  };

  const navTabs: Array<{ label: string; screen?: AppScreen; active?: boolean }> = [
    { label: isAr ? 'الرئيسية' : 'Home', active: true },
    { label: isAr ? 'المتجر' : 'Shop', screen: 'STORE' },
    { label: isAr ? 'الباكات' : 'Packs', screen: 'PACKS' },
    { label: isAr ? 'فريقي' : 'Squad', screen: 'SQUAD' },
    { label: isAr ? 'الكأس' : 'Cup', screen: 'CUP' },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between text-white overflow-y-auto pitch-scroll"
      style={{
        background:
          'radial-gradient(ellipse at 20% 0%, rgba(37, 99, 235, 0.36) 0%, transparent 48%), radial-gradient(ellipse at 85% 95%, rgba(236, 72, 153, 0.22) 0%, transparent 44%), linear-gradient(180deg, #0b1957 0%, #07103b 52%, #040924 100%)',
      }}
    >
      {/* Top Broadcast Currency & Utility Header */}
      <header className="w-full flex items-center justify-between gap-2 px-4 sm:px-6 lg:px-10 py-2.5 sm:py-3.5 safe-pad-x safe-pad-t border-b border-white/15 bg-[#081344]">
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <div
            className="text-lg sm:text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            PRO PITCH <span className="text-cyan-300">3D</span>
          </div>

          {/* Coins + GP Readout */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40">
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span>{save.coins.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-sky-200 tabular-nums whitespace-nowrap px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-300/35">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-[#081344] text-[10px] font-black flex items-center justify-center shrink-0">
                G
              </span>
              <span>{(save.gp ?? 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Daily Bonus Claim Button */}
          <button
            type="button"
            onClick={handleClaimDaily}
            disabled={dailyClaimed}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold rounded-full border transition-colors whitespace-nowrap ${
              dailyClaimed
                ? 'border-white/15 bg-white/5 text-slate-400 cursor-default'
                : 'border-amber-300 bg-amber-400 hover:bg-amber-300 text-[#081344] cursor-pointer'
            }`}
          >
            {dailyClaimed ? <Check className="w-3.5 h-3.5" /> : <Gift className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">
              {dailyClaimed
                ? isAr
                  ? 'تم الاستلام'
                  : 'Claimed'
                : isAr
                ? 'المكافأة اليومية'
                : 'Daily Bonus'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ language: isAr ? 'en' : 'ar' })}
            className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-white border border-white/25 rounded-full hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isAr ? 'EN' : 'AR'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('SETTINGS')}
            title={isAr ? 'الإعدادات' : 'Settings'}
            className="p-1.5 sm:p-2 text-white border border-white/25 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-3 sm:py-5 safe-pad-x flex flex-col justify-center gap-3.5 sm:gap-5">
        {/* Sleek Top Pill Tab Strip */}
        <nav className="flex items-center gap-1.5 p-1 rounded-full bg-[#0e1f68] border border-white/15 overflow-x-auto no-scrollbar max-w-2xl mx-auto w-full">
          {navTabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => (tab.screen ? onNavigate(tab.screen) : undefined)}
              className={`flex-1 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                tab.active
                  ? 'bg-white text-[#09154c] shadow-sm'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {dailyNotice && (
          <div className="mx-auto px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs font-extrabold tabular-nums">
            {dailyNotice}
          </div>
        )}

        {/* Featured Matchday Showtime Banner */}
        <section
          className="relative overflow-hidden rounded-3xl border border-cyan-300/35 px-5 sm:px-7 lg:px-9 py-4 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 shadow-2xl"
          style={{
            background:
              'linear-gradient(115deg, #102578 0%, #1c329c 45%, #371b75 100%)',
          }}
        >
          {/* Decorative crisp corner accents */}
          <div
            className="absolute -end-16 -top-16 w-64 h-64 rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(34,211,238,0.28) 0%, transparent 70%)',
            }}
          />

          <div className="relative z-10 max-w-lg flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-cyan-300">
              <span>{isAr ? HOME_KIT.nameAr : HOME_KIT.name}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 tabular-nums">OVR {teamOvr}</span>
              <span aria-hidden="true">·</span>
              <span>{mode}</span>
              <span aria-hidden="true">·</span>
              <span>{weatherLabels[save.settings.weather]}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
              {isAr ? 'موسم النجوم — انطلاقة جديدة' : 'Matchday Showtime'}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed hidden sm:block">
              {isAr
                ? 'فيزياء كرة حقيقية مع انحناء Magnus، ذكاء هجومي ودفاعي متكامل، مهارات مراوغة، ودخول سينمائي للفريقين.'
                : 'Realistic Magnus ball physics, coordinated press-and-cover AI, diagonal runs, 4 skill moves, and a broadcast walkout intro.'}
            </p>

            {/* Compact Mode, Weather & Launch Row */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="flex items-center p-0.5 bg-[#081242] border border-white/15 rounded-xl">
                {(['5v5', '11v11'] as MatchMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateSettings({ mode: m })}
                    className={`px-3 py-1 text-xs font-extrabold rounded-lg transition-colors cursor-pointer ${
                      mode === m ? 'bg-cyan-400 text-[#07113b]' : 'text-blue-200 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="flex items-center p-0.5 bg-[#081242] border border-white/15 rounded-xl">
                {(['DAY', 'SUNSET', 'NIGHT'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onUpdateSettings({ weather: w })}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      save.settings.weather === w ? 'bg-white text-[#07113b]' : 'text-blue-200 hover:text-white'
                    }`}
                  >
                    {weatherLabels[w]}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onOpenMatchHub}
                className="flex items-center justify-center gap-2 px-6 py-2 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-[#051034] font-extrabold text-sm rounded-xl transition-transform active:scale-95 cursor-pointer shadow-lg whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-[#051034]" />
                <span>{isAr ? 'العب الآن' : 'Kick Off'}</span>
              </button>
            </div>
          </div>

          {/* Fanned Top 3 Club Star Cards */}
          <div className="relative z-10 hidden sm:flex items-center justify-center lg:justify-end -space-x-5 rtl:space-x-reverse pe-2 shrink-0">
            {featuredStars.map((star, idx) => (
              <div
                key={star.id}
                style={{
                  transform:
                    idx === 0
                      ? 'rotate(-6deg) translateY(6px)'
                      : idx === 1
                      ? 'translateY(-6px) scale(1.06)'
                      : 'rotate(6deg) translateY(6px)',
                  zIndex: idx === 1 ? 10 : 5 - idx,
                }}
              >
                <PlayerCard
                  player={star}
                  isAr={isAr}
                  kitColor={HOME_KIT.primary}
                  accentColor={HOME_KIT.accent}
                  size="sm"
                />
              </div>
            ))}
          </div>
        </section>

        {/* 5 Bold Vibrant Square Action Tiles */}
        <section className="grid grid-cols-5 gap-2 sm:gap-4 max-w-4xl mx-auto w-full">
          <button
            type="button"
            onClick={onOpenMatchHub}
            className="group flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <div
              className="w-full aspect-square max-w-[110px] rounded-2xl sm:rounded-3xl flex items-center justify-center border-2 border-white/25 shadow-lg transition-transform group-hover:scale-105 group-active:scale-95"
              style={{ background: 'linear-gradient(145deg, #2dd4bf 0%, #0891b2 100%)' }}
            >
              <Play className="w-7 h-7 sm:w-10 sm:h-10 text-white fill-white" />
            </div>
            <span className="text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
              {isAr ? 'المباراة' : 'Match'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('SQUAD')}
            className="group flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <div
              className="w-full aspect-square max-w-[110px] rounded-2xl sm:rounded-3xl flex items-center justify-center border-2 border-white/25 shadow-lg transition-transform group-hover:scale-105 group-active:scale-95"
              style={{ background: 'linear-gradient(145deg, #fb7185 0%, #be123c 100%)' }}
            >
              <Shield className="w-7 h-7 sm:w-10 sm:h-10 text-white" />
            </div>
            <span className="text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
              {isAr ? 'فريقي' : 'My Team'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('PACKS')}
            className="group relative flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <div
              className="w-full aspect-square max-w-[110px] rounded-2xl sm:rounded-3xl flex items-center justify-center border-2 border-white/25 shadow-lg transition-transform group-hover:scale-105 group-active:scale-95"
              style={{ background: 'linear-gradient(145deg, #e879f9 0%, #9333ea 100%)' }}
            >
              <PackageOpen className="w-7 h-7 sm:w-10 sm:h-10 text-white" />
            </div>
            <span className="text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
              {isAr ? 'الباكات' : 'Packs'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('CUP')}
            className="group flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <div
              className="w-full aspect-square max-w-[110px] rounded-2xl sm:rounded-3xl flex items-center justify-center border-2 border-white/25 shadow-lg transition-transform group-hover:scale-105 group-active:scale-95"
              style={{ background: 'linear-gradient(145deg, #a3e635 0%, #16a34a 100%)' }}
            >
              <Trophy className="w-7 h-7 sm:w-10 sm:h-10 text-white" />
            </div>
            <span className="text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
              {isAr ? 'الكأس' : 'Cup'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('MULTIPLAYER')}
            className="group flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <div
              className="w-full aspect-square max-w-[110px] rounded-2xl sm:rounded-3xl flex items-center justify-center border-2 border-white/25 shadow-lg transition-transform group-hover:scale-105 group-active:scale-95"
              style={{ background: 'linear-gradient(145deg, #facc15 0%, #d97706 100%)' }}
            >
              <Users className="w-7 h-7 sm:w-10 sm:h-10 text-white" />
            </div>
            <span className="text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
              {isAr ? 'فرند ماتش' : 'Friends'}
            </span>
          </button>
        </section>
      </main>

      {/* Compact Record Footer */}
      <footer className="w-full px-4 sm:px-6 lg:px-10 py-2.5 safe-pad-x safe-pad-b border-t border-white/10 bg-[#060e33] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-blue-200/80">
        <div className="flex items-center gap-2.5 tabular-nums">
          <span>
            {isAr ? 'السجل:' : 'Record:'} {save.wins}W-{save.draws}D-{save.losses}L
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? 'الأهداف:' : 'Goals:'} {save.goalsScored}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? 'الكأس:' : 'Cups:'} {save.cup.titles}
          </span>
        </div>
        <div className="hidden sm:block">
          {isAr
            ? '4 أزرار لمس ذكية + دبل-تاب جري للمهارات'
            : '4 smart touch buttons + double-tap Sprint for skill moves'}
        </div>
      </footer>
    </div>
  );
}
