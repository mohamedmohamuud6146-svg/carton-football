import { useState } from 'react';
import { ArrowLeft, Coins, FastForward, PackageOpen, Sparkles } from 'lucide-react';
import { HOME_KIT, PACK_CATALOG } from '../data/players';
import type { PackDefinition, PlayerProfile, SaveData } from '../types/game';
import { openPackAtomic } from '../utils/storage';
import { PlayerCard } from './PlayerCard';

interface PacksScreenProps {
  save: SaveData;
  onSaveChange: (next: SaveData) => void;
  onBack: () => void;
}

export function PacksScreen({ save, onSaveChange, onBack }: PacksScreenProps) {
  const isAr = save.settings.language === 'ar';
  const [busy, setBusy] = useState(false);
  const [revealList, setRevealList] = useState<Array<{ player: PlayerProfile; isDuplicate: boolean; refund: number }> | null>(null);
  const [revealIndex, setRevealIndex] = useState(0);
  const [errorText, setErrorText] = useState('');

  const handleOpenPack = (pack: PackDefinition) => {
    if (busy) return;
    setErrorText('');
    setBusy(true);
    const res = openPackAtomic(save, pack);
    if (!res.ok) {
      setErrorText(isAr ? 'رصيد الكوينز غير كافٍ لشراء هذا الباك.' : 'Not enough coins for this pack.');
      setBusy(false);
      return;
    }
    onSaveChange(res.nextSave);
    setRevealList(res.pulled);
    setRevealIndex(0);
    setBusy(false);
  };

  const closeReveal = () => {
    setRevealList(null);
    setRevealIndex(0);
  };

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
          <h2 className="text-lg lg:text-xl font-extrabold">{isAr ? 'فتح الباكات' : 'Pack Opening'}</h2>
        </div>

        <div className="flex items-center gap-1.5 text-base font-extrabold text-amber-400 tabular-nums">
          <Coins className="w-5 h-5" />
          <span>{save.coins.toLocaleString()}</span>
        </div>
      </header>

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto pitch-scroll max-w-6xl w-full mx-auto">
        {errorText && (
          <div className="mb-5 p-3 rounded-lg bg-red-950/80 border border-red-400/50 text-sm font-semibold text-red-200">
            {errorText}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {PACK_CATALOG.map((pack) => {
            const canAfford = save.coins >= pack.cost;
            return (
              <div
                key={pack.id}
                className="flex flex-col justify-between p-6 rounded-2xl bg-[#101824] border border-white/12 hover:border-white/25 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center border border-white/15"
                      style={{ backgroundColor: `${pack.accent}22` }}
                    >
                      <PackageOpen className="w-6 h-6" style={{ color: pack.accent }} />
                    </div>
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      {pack.cardCount} {isAr ? 'بطاقات' : 'Cards'}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-white mb-1">{isAr ? pack.nameAr : pack.name}</h3>
                  <p className="text-xs text-slate-300 mb-5 leading-relaxed">
                    {isAr ? pack.descriptionAr : pack.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold mb-6 pt-3 border-t border-white/10 tabular-nums">
                    <div className="text-amber-300">LEGEND {pack.odds.LEGEND}%</div>
                    <div className="text-emerald-300">EPIC {pack.odds.EPIC}%</div>
                    <div className="text-sky-300">ELITE {pack.odds.ELITE}%</div>
                    <div className="text-slate-300">STD {pack.odds.STANDARD}%</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford || busy}
                  onClick={() => handleOpenPack(pack)}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-extrabold text-sm text-slate-950 transition-transform active:scale-95 cursor-pointer disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed"
                  style={canAfford ? { backgroundColor: pack.accent } : undefined}
                >
                  <Coins className="w-4 h-4" />
                  <span className="tabular-nums">{pack.cost.toLocaleString()}</span>
                  <span>·</span>
                  <span>{isAr ? 'افتح الباك' : 'Open Pack'}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Pack History */}
        <section className="p-5 rounded-xl bg-[#0e1520] border border-white/10">
          <h3 className="text-sm font-bold text-slate-200 mb-3">
            {isAr ? 'سجل الباكات المفتوحة مؤخراً' : 'Recent Pack History'}
          </h3>
          {save.packHistory.length === 0 ? (
            <div className="text-xs text-slate-400">
              {isAr ? 'لم تفتح أي باك بعد — جرب فتح باك الآن!' : 'No packs opened yet.'}
            </div>
          ) : (
            <div className="divide-y divide-white/10 text-xs">
              {save.packHistory.slice(0, 8).map((rec) => (
                <div key={rec.id} className="flex items-center justify-between py-2.5 tabular-nums">
                  <span className="font-semibold text-white">{rec.packNameAr}</span>
                  <span className="text-slate-400">
                    -{rec.cost} {isAr ? 'كوينز' : 'coins'}
                    {rec.refundCoins > 0 ? ` · +${rec.refundCoins} ${isAr ? 'تعويض مكرر' : 'refund'}` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Full-Screen Pack Reveal Modal */}
      {revealList && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#060a10] p-6">
          <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm mb-5">
            <Sparkles className="w-4 h-4" />
            <span>
              {revealIndex + 1} / {revealList.length}
            </span>
          </div>

          <div key={revealList[revealIndex].player.id + revealIndex} className="anim-card-reveal flex flex-col items-center gap-4">
            <PlayerCard
              player={revealList[revealIndex].player}
              isAr={isAr}
              kitColor={HOME_KIT.primary}
              accentColor={HOME_KIT.accent}
              size="lg"
            />
            {revealList[revealIndex].isDuplicate ? (
              <div className="text-sm font-extrabold text-amber-300">
                {isAr
                  ? `لاعب مكرر · تم استرداد +${revealList[revealIndex].refund} كوينز`
                  : `Duplicate · +${revealList[revealIndex].refund} coins refunded`}
              </div>
            ) : (
              <div className="text-sm font-extrabold text-emerald-300">
                {isAr ? 'تم ضم اللاعب إلى ناديك!' : 'Signed to your club!'}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 mt-7">
            {revealIndex < revealList.length - 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setRevealIndex((i) => i + 1)}
                  className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-lg cursor-pointer"
                >
                  {isAr ? 'البطاقة التالية' : 'Next Card'}
                </button>
                <button
                  type="button"
                  onClick={closeReveal}
                  className="flex items-center gap-1.5 px-4 py-2.5 border border-white/20 text-slate-200 font-bold text-sm rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <FastForward className="w-4 h-4" />
                  <span>{isAr ? 'تخطي' : 'Skip'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={closeReveal}
                className="px-8 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm rounded-lg cursor-pointer"
              >
                {isAr ? 'متابعة' : 'Continue'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
