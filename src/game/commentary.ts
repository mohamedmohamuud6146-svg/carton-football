import { getActivePatchTuning } from '../services/patchLoader';

export type CommentaryEvent =
  | 'KICKOFF'
  | 'PASS'
  | 'LONG_PASS'
  | 'ATTACK_RUN'
  | 'SKILL_MOVE'
  | 'SHOT'
  | 'LONG_SHOT'
  | 'GOAL_HOME'
  | 'GOAL_AWAY'
  | 'BIG_SAVE'
  | 'POST_HIT'
  | 'ACROBATIC'
  | 'POWER_SHOT'
  | 'OFFSIDE'
  | 'THROW_IN'
  | 'FOUL'
  | 'YELLOW_CARD'
  | 'PENALTY'
  | 'CORNER'
  | 'AI_DANGER'
  | 'HALFTIME'
  | 'FULLTIME';

/** Original energetic Khaleeji-style Arabic broadcast commentary covering every match moment */
const AR_LINES: Record<CommentaryEvent, string[]> = {
  KICKOFF: [
    'يا سلام يا سلام! صافرة البداية تنطلق والأجواء نارية الليلة!',
    'بسم الله على بركة الله، موقعة كروية من العيار الثقيل تنطلق الآن!',
  ],
  PASS: [
    'تمريرة سريعة ومتقنة، الكرة تمشي كالسحر!',
    'يا عيني على اللمسة الواحدة والسرعة في التحضير!',
    'نقلة ذكية تفتح المساحات في وسط الميدان!',
  ],
  LONG_PASS: [
    'كرة طويلة عابرة للقارات خلف خط الدفاع!!',
    'يا الله على الرؤية! باص طويل ولا أروع نحو المساحة!',
    'إرسال طويل دقيق، والانطلاقة مستمرة على الطرف!',
  ],
  ATTACK_RUN: [
    'انطلاقة صاروخية!! المساحات مفتوحة والهجمة تتصاعد!',
    'يا ساتر على السرعة! يضرب خط الدفاع من العمق!',
  ],
  SKILL_MOVE: [
    'أوووه! مهارة خيالية يمر بها من المدافع بكل أناقة!',
    'يا فنان يا فنان! مراوغة تدرس في أكاديميات كرة القدم!',
    'كسر الكاحل بحركة استعراضية تشعل المدرجات!',
  ],
  SHOT: [
    'يسدد!! الكرة تتجه نحو المرمى!',
    'فرصة خطيرة وتصويبة سريعة في منطقة الجزاء!',
  ],
  LONG_SHOT: [
    'من بعيييد يطلق قذيفة صاروخية!! يا مجنون!!',
    'جرب حظه من خارج المنطقة، تسديدة تزمجر في السماء!',
    'مدفعية بعيدة المدى! الكرة تنخفض بسرعة نحو الزاوية!',
  ],
  GOAL_HOME: [
    'جووووووول!! جوووووول!! الله الله يا كورة القدم!! هدف يزلزل الكون!!',
    'في الشبااااك!! يا ربااااه ما هذا الجمال وما هذه الروعة!!',
    'ولّعت الدنيا!! هدف عالمي يحفر في الذاكرة!!',
  ],
  GOAL_AWAY: [
    'جوووول للخصم! يا ساتر على المرتدة القاتلة، الشباك تهتز!',
    'هدف مباغت للخصم! لا بد من الرد السريع الآن!',
  ],
  BIG_SAVE: [
    'يا الله يا الله!! تصدّي خيالي من الحارس! طار لها مثل الصقر!!',
    'قفاز من ذهب!! أنقذ فريقه من هدف محقق مئة بالمئة!',
    'تمركز عالمي من الحارس! أبعد الصاروخ بكل ثبات وبراعة!!',
  ],
  POST_HIT: [
    'لااااا في القائم!! العارضة تمنعنا من هدف تاريخي!!',
    'يا حرااام! صوت القائم يرن في أرجاء الملعب!',
  ],
  ACROBATIC: [
    'يا مجنون يا فنان!! مقصية بهلوانية خيالية في الهواء!!',
    'إنهاء أكروباتي مذهل لا يفعله إلا الأساطير!',
  ],
  POWER_SHOT: [
    'صاروخ أرض جو!! يا على القوة، الشباك كادت تتمزق!',
    'قذيفة مدوية بسرعة البرق نحو المرمى!!',
  ],
  OFFSIDE: [
    'الراية مرفوعة! تسلل واضح على المهاجم!',
    'توقيت الانطلاقة سبق الكرة، الحكم يحتسب تسلل.',
  ],
  THROW_IN: [
    'الكرة تغادر الخط الجانبي، رمية تماس الآن.',
    'تخرج خارج الميدان، رمية تماس لتجديد البناء الهجومي.',
  ],
  FOUL: [
    'صافرة الحكم! خطأ وتدخل قوي لإيقاف الهجمة!',
    'مخالفة واضحة، وركلة حرة خطيرة في الطريق.',
  ],
  YELLOW_CARD: [
    'البطاقة الصفراء تخرج من جيب الحكم بعد تدخل متهور!',
  ],
  PENALTY: [
    'ركلة جزاء!! ركلة جزاء!! أعصاب من حديد في لحظة الحسم!',
  ],
  CORNER: [
    'ضربة ركنية خطيرة لك!! وجّهها جيداً داخل منطقة الست ياردات!',
    'ركنية عالية في طريقها إلى المرمى، الكل يصعد للرأسية الآن!',
    'فرصة ذهبية من الضربة الركنية!! نفذها بدقة نحو القائم البعيد!',
  ],
  AI_DANGER: [
    'انتبه! الخصم يضغط بقوة ويقترب من منطقة الجزاء!',
    'هجمة خطيرة للخصم، التغطية الدفاعية مطلوبة الآن!',
  ],
  HALFTIME: [
    'صافرة نهاية الشوط الأول! شوط مثير وننتظر عودة الإثارة في الثاني!',
  ],
  FULLTIME: [
    'صافرة النهاية!! يا لها من ملحمة كروية لا تنسى أبداً!!',
  ],
};

const EN_LINES: Record<CommentaryEvent, string[]> = {
  KICKOFF: ['And we are underway under the stadium lights!'],
  PASS: ['Crisp one-touch passing moves it sharply!'],
  LONG_PASS: ['Sublime long ball launched right behind the defense!'],
  ATTACK_RUN: ['Electric counter-attacking burst into open space!'],
  SKILL_MOVE: ['OUTRAGEOUS skill move leaves the defender standing!'],
  SHOT: ['Drives it toward goal!'],
  LONG_SHOT: ['From WAY downtown — a blistering long-range rocket!'],
  GOAL_HOME: ['WHAT A GOAL!! Unstoppable strike into the back of the net!'],
  GOAL_AWAY: ['Goal for the visitors — clinical finishing on the attack!'],
  BIG_SAVE: ['INCREDIBLE SAVE by the goalkeeper! Reflexes of steel!'],
  POST_HIT: ['OFF THE WOODWORK!! So close to a stunner!'],
  ACROBATIC: ['OH MY WORD! Acrobatic bicycle kick attempt!'],
  POWER_SHOT: ['THUNDERBOLT!! Pure venom on that strike!'],
  OFFSIDE: ['Flag is up! Called back for offside!'],
  THROW_IN: ['Out over the touchline — throw-in coming up.'],
  FOUL: ['Whistle blows for a foul after a heavy challenge.'],
  YELLOW_CARD: ['Yellow card shown — reckless tackle!'],
  PENALTY: ['PENALTY KICK! Huge moment right in front of goal!'],
  CORNER: ['Corner kick awarded — attackers pack the six-yard box!'],
  AI_DANGER: ['Danger! The opposition pushes hard into the final third!'],
  HALFTIME: ['Half-time whistle! Catch your breath for the second half.'],
  FULLTIME: ['Full-time whistle! What an unforgettable match!'],
};

const HIGH_PRIORITY_EVENTS = new Set<CommentaryEvent>([
  'GOAL_HOME',
  'GOAL_AWAY',
  'PENALTY',
  'POST_HIT',
  'BIG_SAVE',
  'ACROBATIC',
  'FULLTIME',
  'HALFTIME',
]);

export class ArabicCommentator {
  private enabled = true;
  private language: 'ar' | 'en' = 'ar';
  private lastSpokenAt = 0;
  private currentText = '';
  private cachedVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickVoice();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.cachedVoice = null;
        this.pickVoice();
      });
    }
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    if (this.language === 'ar') {
      this.cachedVoice =
        voices.find((v) => v.lang.toLowerCase() === 'ar-sa') ??
        voices.find((v) => v.lang.toLowerCase() === 'ar-eg') ??
        voices.find((v) => v.lang.toLowerCase() === 'ar-ae') ??
        voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ??
        null;
    } else {
      this.cachedVoice =
        voices.find((v) => v.lang.toLowerCase() === 'en-gb') ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
        null;
    }
    return this.cachedVoice;
  }

  public configure(enabled: boolean, language: 'ar' | 'en'): void {
    const langChanged = this.language !== language;
    this.enabled = enabled;
    this.language = language;
    if (langChanged) {
      this.cachedVoice = null;
      this.pickVoice();
    }
  }

  public unlock(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
        this.pickVoice();
      } catch {
        // ignore
      }
    }
  }

  public getText(): string {
    return this.currentText;
  }

  public say(event: CommentaryEvent, extraName?: string): string {
    const bank = this.language === 'ar' ? AR_LINES[event] : EN_LINES[event];
    const base = bank[Math.floor(Math.random() * bank.length)];
    const line = extraName ? `${base} — ${extraName}` : base;

    const tuning = getActivePatchTuning();
    const now = performance.now();
    const isPriority = HIGH_PRIORITY_EVENTS.has(event);
    const minGap = isPriority ? 140 : Math.max(950, tuning.minGapMs);

    if (!isPriority && now - this.lastSpokenAt < minGap) {
      return this.currentText;
    }

    this.currentText = line;
    if (!this.enabled) return line;
    this.lastSpokenAt = now;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
        if (isPriority) {
          window.speechSynthesis.cancel();
        } else if (window.speechSynthesis.speaking) {
          return line;
        }
        const utter = new SpeechSynthesisUtterance(line);
        utter.lang = this.language === 'ar' ? 'ar-SA' : 'en-GB';
        utter.volume = 1.0;
        utter.rate = this.language === 'ar' ? Math.min(1.22, Math.max(0.95, tuning.speechRate + 0.04)) : 1.06;
        utter.pitch = event.startsWith('GOAL')
          ? Math.min(1.32, tuning.goalPitchBoost + 0.06)
          : event === 'LONG_SHOT' || event === 'ACROBATIC' || event === 'BIG_SAVE' || event === 'CORNER'
          ? tuning.speechPitch + 0.09
          : tuning.speechPitch;
        const voice = this.cachedVoice ?? this.pickVoice();
        if (voice) utter.voice = voice;
        window.speechSynthesis.speak(utter);
      } catch {
        // Fallback smoothly to broadcast subtitle
      }
    }
    return line;
  }

  public clear(): void {
    this.currentText = '';
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
  }
}
