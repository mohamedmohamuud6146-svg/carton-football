import { useState } from 'react';
import { ArrowLeft, Gamepad2, Radio, Users } from 'lucide-react';
import type { Language } from '../types/game';

interface MultiplayerScreenProps {
  language: Language;
  onStartLocalMP: () => void;
  onStartLanMatch: (role: 'HOST' | 'GUEST', roomCode: string) => void;
  onBack: () => void;
}

export function MultiplayerScreen({
  language,
  onStartLocalMP,
  onStartLanMatch,
  onBack,
}: MultiplayerScreenProps) {
  const isAr = language === 'ar';
  const [roomCode, setRoomCode] = useState('PITCH7');
  const [status, setStatus] = useState('');

  const handleHost = () => {
    const clean = roomCode.trim().toUpperCase() || 'PITCH7';
    setStatus(isAr ? `تم إنشاء الغرفة ${clean} كمضيف` : `Hosting room ${clean}`);
    onStartLanMatch('HOST', clean);
  };

  const handleJoin = () => {
    const clean = roomCode.trim().toUpperCase() || 'PITCH7';
    setStatus(isAr ? `تم الانضمام إلى الغرفة ${clean}` : `Joining room ${clean}`);
    onStartLanMatch('GUEST', clean);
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
          <h2 className="text-lg lg:text-xl font-extrabold flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <span>{isAr ? 'الفرند ماتش واللعب الجماعي' : 'Friend Match & Multiplayer'}</span>
          </h2>
        </div>
      </header>

      <main className="flex-1 p-6 lg:p-10 overflow-y-auto pitch-scroll max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 content-start">
        {/* Mode 1: Local Same-Keyboard 2 Player */}
        <section className="p-6 rounded-2xl bg-[#101824] border border-emerald-400/35 flex flex-col justify-between">
          <div>
            <Gamepad2 className="w-9 h-9 text-emerald-400 mb-4" />
            <h3 className="text-xl font-extrabold text-white mb-2">
              {isAr ? 'مباراة صديق محلية (لاعبين على نفس الجهاز)' : 'Local 2-Player Match (Same Keyboard)'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {isAr
                ? 'العب مباشرة ضد صديقك على نفس لوحة المفاتيح بدون إنترنت أو تأخير.'
                : 'Play head-to-head against a friend on the same keyboard with zero latency.'}
            </p>
            <div className="space-y-2 text-xs bg-[#0b121b] p-4 rounded-xl border border-white/10 mb-5">
              <div>
                <strong className="text-emerald-400">{isAr ? 'اللاعب 1 (المضيف):' : 'Player 1 (Home):'}</strong>{' '}
                <span>WASD + J ({isAr ? 'باص' : 'Pass'}) / L ({isAr ? 'تسديد' : 'Shoot'}) / U ({isAr ? 'بينية' : 'Through'}) / Left Shift</span>
              </div>
              <div>
                <strong className="text-amber-400">{isAr ? 'اللاعب 2 (الضيف):' : 'Player 2 (Away):'}</strong>{' '}
                <span>{isAr ? 'الأسهم' : 'Arrows'} + 1/{','} ({isAr ? 'باص' : 'Pass'}) / Enter/2 ({isAr ? 'تسديد' : 'Shoot'}) / Right Shift</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartLocalMP}
            className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-xl cursor-pointer"
          >
            {isAr ? 'ابدأ فرند ماتش الآن' : 'Start Local 2P Match'}
          </button>
        </section>

        {/* Mode 2: Local Tab / Window Room Sync (BroadcastChannel) */}
        <section className="p-6 rounded-2xl bg-[#101824] border border-sky-400/35 flex flex-col justify-between">
          <div>
            <Radio className="w-9 h-9 text-sky-400 mb-4" />
            <h3 className="text-xl font-extrabold text-white mb-2">
              {isAr ? 'غرفة فرند ماتش محلية (رمز الغرفة)' : 'Local Room Match (Same Browser Sync)'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {isAr
                ? 'افتح اللعبة في نافذتين أو تبويبين بنفس المتصفح وأدخل نفس رمز الغرفة لمزامنة تحكم اللاعب الثاني مباشرة عبر BroadcastChannel.'
                : 'Open the game in two browser tabs/windows with the same room code to sync Player 2 input live via BroadcastChannel.'}
            </p>

            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {isAr ? 'رمز الغرفة' : 'Room Code'}
            </label>
            <input
              type="text"
              maxLength={10}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-2.5 rounded-lg bg-[#0b121b] border border-white/20 text-white font-extrabold tracking-widest uppercase text-center mb-4 focus:outline-none focus:border-sky-400"
            />
            {status && <div className="text-xs font-bold text-sky-300 mb-3 text-center">{status}</div>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleHost}
              className="py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm rounded-xl cursor-pointer"
            >
              {isAr ? 'إنشاء كمضيف' : 'Host Room'}
            </button>
            <button
              type="button"
              onClick={handleJoin}
              className="py-3 border border-sky-400/50 hover:bg-sky-950/60 text-sky-200 font-extrabold text-sm rounded-xl cursor-pointer"
            >
              {isAr ? 'انضمام كضيف' : 'Join Room'}
            </button>
          </div>
        </section>

        {/* Honest Note about External Internet Matchmaking */}
        <div className="md:col-span-2 p-4 rounded-xl bg-[#0e1520] border border-white/10 text-xs text-slate-400">
          {isAr
            ? 'ملاحظة: اللعب الجماعي عبر الإنترنت بين أجهزة مختلفة يتطلب خادم إشارات خارجي (WebSocket/WebRTC) وسيتم تفعيله في مرحلة لاحقة. اللعب المحلي على نفس الجهاز وتزامن الغرف المحلية متاحان ويعملان الآن.'
            : 'Note: Cross-internet matchmaking between separate networks requires a dedicated signaling server and is planned for a future release. Local 2-Player keyboard and local BroadcastChannel room sync are active now.'}
        </div>
      </main>
    </div>
  );
}
