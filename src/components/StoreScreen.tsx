import { ArrowLeft, Coins, Lock, PackageOpen, Shirt } from 'lucide-react';
import { AWAY_KIT, HOME_KIT } from '../data/players';
import type { SaveData } from '../types/game';

interface StoreScreenProps {
  save: SaveData;
  onOpenPacks: () => void;
  onBack: () => void;
}

const FUTURE_COIN_BUNDLES = [
  { id: 'coins_500', amount: 500, labelAr: 'حزمة البداية', labelEn: 'Starter Pouch', priceTag: 'قريباً' },
  { id: 'coins_2000', amount: 2000, labelAr: 'حزمة النجوم', labelEn: 'Pro Bundle', priceTag: 'قريباً' },
  { id: 'coins_6000', amount: 6000, labelAr: 'حزمة الأبطال', labelEn: 'Champions Vault', priceTag: 'قريباً' },
];

export function StoreScreen({ save, onOpenPacks, onBack }: StoreScreenProps) {
  const isAr = save.settings.language === 'ar';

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
          <h2 className="text-lg lg:text-xl font-extrabold">{isAr ? 'المتجر والكوينز' : 'Store & Coins'}</h2>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-amber-400 tabular-nums px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35">
            <Coins className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>{save.coins.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1 text-sm sm:text-base font-extrabold text-sky-200 tabular-nums px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-300/35">
            <span className="w-4 h-4 rounded-full bg-slate-200 text-[#080d14] text-[10px] font-black flex items-center justify-center">
              G
            </span>
            <span>{(save.gp ?? 0).toLocaleString()}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto pitch-scroll max-w-5xl w-full mx-auto flex flex-col gap-6">
        {/* Coin & GP Balance Card */}
        <section className="p-6 rounded-2xl border border-amber-400/35 bg-[#121a26] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-amber-300 mb-1">
              {isAr ? 'رصيدك الحالي داخل اللعبة' : 'Current In-Game Balance'}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="text-3xl sm:text-4xl font-extrabold text-white tabular-nums flex items-center gap-2" style={{ fontFamily: 'var(--font-score)' }}>
                <Coins className="w-7 h-7 sm:w-8 sm:h-8 text-amber-400" />
                <span>{save.coins.toLocaleString()}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-sky-200 tabular-nums flex items-center gap-2" style={{ fontFamily: 'var(--font-score)' }}>
                <span className="w-6 h-6 rounded-full bg-slate-200 text-[#080d14] text-xs font-black flex items-center justify-center">
                  G
                </span>
                <span>{(save.gp ?? 0).toLocaleString()}</span>
              </div>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {isAr
                ? 'اربح الكوينز و GP من المباريات والمكافأة اليومية أو استخدمها لفتح الباكات وتطوير اللاعبين.'
                : 'Earn Coins & GP from matches, Cup rounds, and the Daily Bonus to open Packs and train players.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPacks}
            className="flex items-center gap-2 px-6 py-3 bg-purple-500 hover:bg-purple-400 text-white font-extrabold text-sm rounded-xl cursor-pointer whitespace-nowrap"
          >
            <PackageOpen className="w-4 h-4" />
            <span>{isAr ? 'الانتقال لفتح الباكات' : 'Go to Pack Opening'}</span>
          </button>
        </section>

        {/* Future Recharge Packages (Honestly marked Coming Soon — no fake real-money purchases!) */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-extrabold text-white">
              {isAr ? 'باقات شحن الكوينز (قريباً)' : 'Coin Recharge Bundles (Coming Soon)'}
            </h3>
            <span className="text-xs text-slate-400">
              {isAr ? 'بوابة الدفع الإلكتروني غير مفعّلة بعد' : 'Payment gateway not integrated yet'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FUTURE_COIN_BUNDLES.map((b) => (
              <div
                key={b.id}
                className="p-5 rounded-2xl bg-[#0e1520] border border-white/10 flex flex-col justify-between gap-4 opacity-85"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Coins className="w-6 h-6 text-amber-400" />
                    <Lock className="w-4 h-4 text-slate-500" />
                  </div>
                  <div className="text-2xl font-extrabold text-white tabular-nums">
                    {b.amount.toLocaleString()} {isAr ? 'كوينز' : 'Coins'}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{isAr ? b.labelAr : b.labelEn}</div>
                </div>
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 rounded-lg bg-slate-800 border border-white/10 text-slate-400 font-bold text-xs cursor-not-allowed"
                >
                  {isAr ? 'الشحن متاح قريباً' : 'Coming Soon'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Kits Showcase */}
        <section className="p-5 rounded-2xl bg-[#0e1520] border border-white/10">
          <h3 className="text-sm font-extrabold text-white mb-3 flex items-center gap-2">
            <Shirt className="w-4 h-4 text-emerald-400" />
            <span>{isAr ? 'أطقم النادي المفعّلة' : 'Active Club Kits'}</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[HOME_KIT, AWAY_KIT].map((k) => (
              <div key={k.shortName} className="flex items-center gap-4 p-3 rounded-xl bg-[#121a26] border border-white/10">
                <div className="w-10 h-10 rounded-lg border border-white/20 shrink-0" style={{ backgroundColor: k.primary }} />
                <div>
                  <div className="text-sm font-bold text-white">{isAr ? k.nameAr : k.name}</div>
                  <div className="text-xs text-slate-400">{k.shortName}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Coin Ledger */}
        <section className="p-5 rounded-2xl bg-[#0e1520] border border-white/10">
          <h3 className="text-sm font-extrabold text-white mb-3">
            {isAr ? 'سجل إنفاق الكوينز' : 'Coin Transaction Ledger'}
          </h3>
          {save.packHistory.length === 0 ? (
            <div className="text-xs text-slate-400">
              {isAr ? 'لا توجد عمليات شراء بعد.' : 'No transactions recorded yet.'}
            </div>
          ) : (
            <div className="divide-y divide-white/10 text-xs">
              {save.packHistory.slice(0, 8).map((rec) => (
                <div key={rec.id} className="flex items-center justify-between py-2.5 tabular-nums">
                  <span className="text-white font-semibold">{rec.packNameAr}</span>
                  <span className="text-slate-300">
                    -{rec.cost} {isAr ? 'كوينز' : 'Coins'}
                    {rec.refundCoins > 0 ? ` (+${rec.refundCoins})` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
