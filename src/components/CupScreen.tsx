import { ArrowLeft, Coins, Play, RotateCcw, Trophy } from 'lucide-react';
import type { DifficultyLevel, SaveData } from '../types/game';

interface CupScreenProps {
  save: SaveData;
  onStartCupMatch: (difficulty: DifficultyLevel) => void;
  onResetCup: () => void;
  onBack: () => void;
}

const ROUNDS: Array<{
  round: 1 | 2 | 3;
  nameAr: string;
  nameEn: string;
  opponentAr: string;
  opponentEn: string;
  difficulty: DifficultyLevel;
  reward: number;
}> = [
  {
    round: 1,
    nameAr: 'ربع النهائي',
    nameEn: 'Quarter-Final',
    opponentAr: 'أتلتيكو بورتو',
    opponentEn: 'Atletico Porto',
    difficulty: 'NORMAL',
    reward: 300,
  },
  {
    round: 2,
    nameAr: 'نصف النهائي',
    nameEn: 'Semi-Final',
    opponentAr: 'ريال ماريديا',
    opponentEn: 'Real Maridia',
    difficulty: 'HARD',
    reward: 600,
  },
  {
    round: 3,
    nameAr: 'النهائي الكبير',
    nameEn: 'Grand Final',
    opponentAr: 'نجوم العالم XI',
    opponentEn: 'World Stars XI',
    difficulty: 'PRO',
    reward: 1500,
  },
];

export function CupScreen({ save, onStartCupMatch, onResetCup, onBack }: CupScreenProps) {
  const isAr = save.settings.language === 'ar';
  const cup = save.cup;
  const activeRound = ROUNDS.find((r) => r.round === cup.round) ?? ROUNDS[0];
  const isChampion = cup.round === 4 && !cup.eliminated;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080d14] text-slate-100">
      <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#0b121b]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-white/15 rounded-md hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAr ? 'الرئيسية' : 'Back'}</span>
          </button>
          <h2 className="text-lg lg:text-xl font-extrabold flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>{isAr ? 'تحدي الكأس' : 'Cup Tournament'}</span>
          </h2>
        </div>

        <div className="text-xs font-bold text-amber-300 tabular-nums">
          {isAr ? `الألقاب المحققة: ${cup.titles}` : `Titles Won: ${cup.titles}`}
        </div>
      </header>

      <main className="flex-1 p-6 lg:p-10 overflow-y-auto pitch-scroll max-w-4xl w-full mx-auto flex flex-col gap-6">
        {/* Bracket Progress */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ROUNDS.map((r) => {
            const cleared = cup.round > r.round && !cup.eliminated;
            const current = cup.round === r.round && !cup.eliminated;
            return (
              <div
                key={r.round}
                className={`p-5 rounded-2xl border transition-colors ${
                  cleared
                    ? 'bg-emerald-950/50 border-emerald-400/60'
                    : current
                    ? 'bg-[#131e2c] border-amber-400'
                    : 'bg-[#0e1520] border-white/10 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-2">
                  <span className={cleared ? 'text-emerald-300' : current ? 'text-amber-300' : 'text-slate-400'}>
                    {isAr ? r.nameAr : r.nameEn}
                  </span>
                  <span className="text-slate-400">{r.difficulty}</span>
                </div>
                <div className="text-lg font-extrabold text-white mb-2">
                  {isAr ? r.opponentAr : r.opponentEn}
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 tabular-nums">
                  <Coins className="w-3.5 h-3.5" />
                  <span>+{r.reward} {isAr ? 'كوينز' : 'Coins'}</span>
                </div>
                <div className="mt-3 text-[11px] font-bold">
                  {cleared ? (
                    <span className="text-emerald-400">{isAr ? 'تم الفوز ✓' : 'Won ✓'}</span>
                  ) : current ? (
                    <span className="text-amber-300">{isAr ? 'المباراة القادمة' : 'Next Match'}</span>
                  ) : (
                    <span className="text-slate-500">{isAr ? 'مغلق' : 'Locked'}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Status Action Banner */}
        <div className="p-6 rounded-2xl bg-[#101824] border border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4">
          {isChampion ? (
            <>
              <div>
                <div className="text-2xl font-extrabold text-amber-400">
                  {isAr ? 'أنت بطل الكأس!' : 'Cup Champion!'}
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  {isAr ? 'أنهيت جميع الأدوار وحصلت على الجائزة الكبرى. يمكنك بدء بطولة جديدة.' : 'You won every round and lifted the trophy.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onResetCup}
                className="flex items-center gap-2 px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm rounded-xl cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'بطولة جديدة' : 'New Cup Run'}</span>
              </button>
            </>
          ) : cup.eliminated ? (
            <>
              <div>
                <div className="text-xl font-extrabold text-rose-300">
                  {isAr ? 'خرجت من البطولة' : 'Eliminated from the Cup'}
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  {isAr ? 'لا بأس! عد المحاولة من ربع النهائي بمستوى أقوى.' : 'Try again from the Quarter-Final.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onResetCup}
                className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-xl cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'إعادة البطولة' : 'Restart Cup'}</span>
              </button>
            </>
          ) : (
            <>
              <div>
                <div className="text-xs font-bold text-amber-300">{isAr ? activeRound.nameAr : activeRound.nameEn}</div>
                <div className="text-2xl font-extrabold text-white mt-0.5">
                  {isAr ? `ضد ${activeRound.opponentAr}` : `vs ${activeRound.opponentEn}`}
                </div>
                <div className="text-xs text-slate-300 mt-1">
                  {isAr ? `المستوى: ${activeRound.difficulty} · المكافأة: +${activeRound.reward} كوينز` : `Difficulty: ${activeRound.difficulty} · Reward: +${activeRound.reward}`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartCupMatch(activeRound.difficulty)}
                className="flex items-center gap-2 px-7 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-xl cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>{isAr ? 'خض المباراة الآن' : 'Play Cup Match'}</span>
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
