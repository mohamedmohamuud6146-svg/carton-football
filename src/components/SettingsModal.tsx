import { useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, FolderOpen, RefreshCw, RotateCcw, Upload, Volume2, VolumeX } from 'lucide-react';
import {
  clearCustomPatchAndReload,
  getActivePatchState,
  importCustomPatchJson,
  loadRuntimePatches,
  type LoadedPatchState,
} from '../services/patchLoader';
import type {
  AimGuideMode,
  CameraPreset,
  DifficultyLevel,
  GameSettings,
  MatchTempo,
  PassAssist,
  WeatherMode,
} from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onPatchesChanged?: () => void;
  onBack: () => void;
}

export function SettingsModal({ settings, onUpdate, onPatchesChanged, onBack }: SettingsModalProps) {
  const isAr = settings.language === 'ar';
  const [patchState, setPatchState] = useState<LoadedPatchState>(() => getActivePatchState());
  const [patchMsg, setPatchMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleReloadPatches = async () => {
    const next = await loadRuntimePatches();
    setPatchState(next);
    setPatchMsg(isAr ? 'تم إعادة تحميل ملفات الباتش' : 'Patches reloaded');
    onPatchesChanged?.();
  };

  const handleResetPatches = async () => {
    const next = await clearCustomPatchAndReload();
    setPatchState(next);
    setPatchMsg(isAr ? 'تمت استعادة الباتش الافتراضي' : 'Default patch restored');
    onPatchesChanged?.();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importCustomPatchJson(text);
      setPatchState(res.state);
      setPatchMsg(res.message);
      if (res.ok) onPatchesChanged?.();
    } catch {
      setPatchMsg(isAr ? 'تعذر قراءة الملف' : 'Failed to read file');
    } finally {
      e.target.value = '';
    }
  };

  const row = (label: string, children: React.ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b border-white/10">
      <div className="text-sm font-bold text-slate-200">{label}</div>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );

  const segBtn = (active: boolean, text: string, onClick: () => void) => (
    <button
      key={text}
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 text-xs font-bold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
        active
          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
          : 'bg-slate-900 border-white/15 text-slate-300 hover:text-white'
      }`}
    >
      {text}
    </button>
  );

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#080e16]/96 text-slate-100">
      <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-white/15 rounded-md hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAr ? 'رجوع' : 'Back'}</span>
          </button>
          <h2 className="text-lg lg:text-xl font-extrabold">{isAr ? 'الإعدادات والتحكم' : 'Settings & Controls'}</h2>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pitch-scroll p-6">
        <div className="max-w-3xl mx-auto">
          {row(
            isAr ? 'لغة الواجهة' : 'Language',
            <>
              {segBtn(settings.language === 'ar', 'العربية (RTL)', () => onUpdate({ language: 'ar' }))}
              {segBtn(settings.language === 'en', 'English (LTR)', () => onUpdate({ language: 'en' }))}
            </>,
          )}

          {row(
            isAr ? 'مستوى صعوبة الذكاء الاصطناعي' : 'AI Difficulty',
            <>
              {(['BEGINNER', 'EASY', 'NORMAL', 'HARD', 'PRO'] as DifficultyLevel[]).map((d) =>
                segBtn(settings.difficulty === d, d, () => onUpdate({ difficulty: d })),
              )}
            </>,
          )}

          {row(
            isAr ? 'إيقاع وسرعة المباراة' : 'Match Tempo',
            <>
              {([
                ['SLOW', isAr ? 'واقعي هادئ' : 'Slow'],
                ['BALANCED', isAr ? 'متوازن' : 'Balanced'],
                ['FAST', isAr ? 'سريع' : 'Fast'],
              ] as Array<[MatchTempo, string]>).map(([k, l]) =>
                segBtn(settings.tempo === k, l, () => onUpdate({ tempo: k })),
              )}
            </>,
          )}

          {row(
            isAr ? 'أجواء وإضاءة الملعب' : 'Stadium Weather & Time',
            <>
              {([
                ['DAY', isAr ? 'نهاري' : 'Day'],
                ['SUNSET', isAr ? 'غروب' : 'Sunset'],
                ['NIGHT', isAr ? 'ليلي كشافات' : 'Night Floodlights'],
              ] as Array<[WeatherMode, string]>).map(([k, l]) =>
                segBtn(settings.weather === k, l, () => onUpdate({ weather: k })),
              )}
            </>,
          )}

          {row(
            isAr ? 'زاوية الكاميرا' : 'Broadcast Camera',
            <>
              {(['BROADCAST', 'WIDE', 'DYNAMIC', 'CLOSE', 'TACTICAL'] as CameraPreset[]).map((c) =>
                segBtn(settings.camera === c, c, () => onUpdate({ camera: c })),
              )}
            </>,
          )}

          {row(
            isAr ? 'مساعدة التمرير الاتجاهي' : 'Directional Pass Assist',
            <>
              {(['MANUAL', 'BALANCED', 'ASSISTED'] as PassAssist[]).map((pa) =>
                segBtn(settings.passAssist === pa, pa, () => onUpdate({ passAssist: pa })),
              )}
            </>,
          )}

          {row(
            isAr ? 'خطوط التوجيه للتمرير والتسديد' : 'Pass & Shot Aim Guides',
            <>
              {([
                ['ALWAYS', isAr ? 'دائماً' : 'Always'],
                ['ON_HOLD', isAr ? 'عند الضغط فقط' : 'On Hold'],
                ['OFF', isAr ? 'إيقاف' : 'Off'],
              ] as Array<[AimGuideMode, string]>).map(([k, l]) =>
                segBtn(settings.aimGuides === k, l, () => onUpdate({ aimGuides: k })),
              )}
            </>,
          )}

          {row(
            isAr ? 'مدة المباراة الحقيقية' : 'Match Length',
            <>
              {[2, 3, 4, 5].map((m) =>
                segBtn(settings.matchMinutes === m, `${m} ${isAr ? 'د' : 'min'}`, () => onUpdate({ matchMinutes: m })),
              )}
            </>,
          )}

          {row(
            isAr ? 'صوت الملعب والمؤثرات' : 'Stadium Audio',
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 bg-slate-900 text-xs font-bold cursor-pointer"
              >
                {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                <span>{settings.soundEnabled ? (isAr ? 'مفعل' : 'On') : isAr ? 'صامت' : 'Muted'}</span>
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.soundVolume}
                onChange={(e) => onUpdate({ soundVolume: parseFloat(e.target.value) })}
                className="w-28 accent-emerald-400 cursor-pointer"
              />
            </div>,
          )}

          {row(
            isAr ? 'التعليق العربي الصوتي' : 'Arabic Audio Commentary',
            <>
              {segBtn(settings.commentaryEnabled, isAr ? 'مفعل' : 'On', () => onUpdate({ commentaryEnabled: true }))}
              {segBtn(!settings.commentaryEnabled, isAr ? 'إيقاف' : 'Off', () => onUpdate({ commentaryEnabled: false }))}
            </>,
          )}

          {row(
            isAr ? 'إظهار خط التسلل التكتيكي (VAR)' : 'Offside Tactical Line (VAR)',
            <>
              {segBtn(settings.showOffsideLine, isAr ? 'إظهار' : 'Show', () => onUpdate({ showOffsideLine: true }))}
              {segBtn(!settings.showOffsideLine, isAr ? 'إخفاء' : 'Hide', () => onUpdate({ showOffsideLine: false }))}
            </>,
          )}

          {/* Controls Summary */}
          <div className="mt-7 p-5 rounded-xl bg-slate-900/80 border border-white/10">
            <h3 className="text-sm font-extrabold text-white mb-3">
              {isAr ? 'دليل التحكم (لوحة المفاتيح واللمس)' : 'Controls Reference (Keyboard & Touch)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
              <div><strong className="text-emerald-400">WASD / Arrows</strong> — {isAr ? 'حركة اللاعب / توجيه التمرير ورمية التماس' : 'Move / Aim Pass & Throw-in'}</div>
              <div><strong className="text-emerald-400">Shift</strong> — {isAr ? 'جري سريع (Sprint)' : 'Sprint'}</div>
              <div><strong className="text-emerald-400">J / X</strong> — {isAr ? 'باص أرضي (يبدل للمستلم تلقائياً)' : 'Pass (auto-switches receiver)'}</div>
              <div><strong className="text-emerald-400">L / Space / F</strong> — {isAr ? 'تسديد مشحون بالقوة (اضغط مطولاً)' : 'Hold to Charge Shot Power'}</div>
              <div><strong className="text-emerald-400">U / E</strong> — {isAr ? 'تمريرة بينية في المساحة' : 'Through Pass'}</div>
              <div><strong className="text-emerald-400">I / Q</strong> — {isAr ? 'عرضية / كرة مرفوعة' : 'Cross / Lobbed Pass'}</div>
              <div><strong className="text-emerald-400">K</strong> — {isAr ? 'مهارة ومراوغة سريعة' : 'Skill Move Burst'}</div>
              <div><strong className="text-emerald-400">Tab / C</strong> — {isAr ? 'تبديل اللاعب دفاعياً' : 'Switch Player'}</div>
            </div>
          </div>

          {/* Modular Patch Manager matching /public/patches/ */}
          <div className="mt-5 p-5 rounded-xl bg-slate-900/80 border border-cyan-400/25">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-cyan-300" />
                <h3 className="text-sm font-extrabold text-white">
                  {isAr ? 'إدارة ملفات الباتش (Patches)' : 'Patch Modules Manager'}
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
                {patchState.source === 'CUSTOM_LOCAL'
                  ? isAr
                    ? 'باتش مخصص'
                    : 'CUSTOM LOCAL'
                  : patchState.source === 'PUBLIC_PATCH'
                  ? isAr
                    ? `نشط v${patchState.manifest?.version ?? '1.0'}`
                    : `ACTIVE v${patchState.manifest?.version ?? '1.0'}`
                  : isAr
                  ? 'افتراضي'
                  : 'DEFAULT'}
              </span>
            </div>

            {patchState.manifest && (
              <div className="text-xs text-slate-300 mb-3">
                <strong className="text-white">
                  {isAr ? patchState.manifest.nameAr : patchState.manifest.name}
                </strong>{' '}
                — {patchState.manifest.description}
              </div>
            )}

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-4">
              {['audio', 'config', 'data', 'engine', 'gameplay', 'physics', 'services', 'types', 'ui'].map((modKey) => {
                const mod = patchState.loadedModules.find((m) => m.key === modKey);
                const ok = mod ? mod.ok : false;
                return (
                  <div
                    key={modKey}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${
                      ok
                        ? 'border-emerald-400/40 bg-emerald-950/35 text-emerald-200'
                        : 'border-white/10 bg-slate-950/60 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${ok ? 'text-emerald-400' : 'text-slate-600'}`} />
                    <span className="truncate">{modKey}</span>
                  </div>
                );
              })}
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${
                  patchState.manifest
                    ? 'border-cyan-400/40 bg-cyan-950/35 text-cyan-200'
                    : 'border-white/10 bg-slate-950/60 text-slate-400'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${patchState.manifest ? 'text-cyan-400' : 'text-slate-600'}`} />
                <span className="truncate">manifest</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReloadPatches}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-xs font-bold text-cyan-200 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة تحميل الباتش' : 'Reload Patches'}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-xs font-bold text-emerald-200 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isAr ? 'استيراد باتش JSON' : 'Import JSON Patch'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetPatches}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'استعادة الافتراضي' : 'Reset Default'}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
            {patchMsg && <div className="text-xs font-bold text-cyan-300 mt-2">{patchMsg}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}
