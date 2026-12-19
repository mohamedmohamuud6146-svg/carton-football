import type { PlayerProfile, Rarity } from '../types/game';

interface PlayerCardProps {
  player: PlayerProfile;
  isAr: boolean;
  kitColor?: string;
  accentColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
}

const CARD_THEME: Record<
  Rarity,
  { border: string; bg: string; badge: string; text: string; glow: string }
> = {
  STANDARD: {
    border: 'border-slate-500/60',
    bg: 'linear-gradient(160deg, #273240 0%, #141c26 60%, #0e141c 100%)',
    badge: '#94a3b8',
    text: 'text-slate-300',
    glow: 'rgba(148, 163, 184, 0.14)',
  },
  ELITE: {
    border: 'border-sky-400/75',
    bg: 'linear-gradient(160deg, #103a62 0%, #0b223b 55%, #071525 100%)',
    badge: '#38bdf8',
    text: 'text-sky-300',
    glow: 'rgba(56, 189, 248, 0.25)',
  },
  EPIC: {
    border: 'border-emerald-400/80',
    bg: 'linear-gradient(160deg, #0d4a3b 0%, #092b24 55%, #061814 100%)',
    badge: '#34d399',
    text: 'text-emerald-300',
    glow: 'rgba(52, 211, 153, 0.28)',
  },
  LEGEND: {
    border: 'border-amber-400',
    bg: 'linear-gradient(160deg, #5c3f0e 0%, #2d1f0a 52%, #151008 100%)',
    badge: '#fbbf24',
    text: 'text-amber-300',
    glow: 'rgba(251, 191, 36, 0.36)',
  },
};

/** Procedural athlete bust portrait matched directly to the player's 3D DNA */
function AthletePortrait({
  player,
  kitColor,
  accentColor,
}: {
  player: PlayerProfile;
  kitColor: string;
  accentColor: string;
}) {
  const skin = player.skinTone;
  const hair = player.hairColor;
  const isGK = player.position === 'GK';
  const jersey = isGK ? '#eab308' : kitColor;

  return (
    <svg viewBox="0 0 120 112" className="w-full h-full block" aria-hidden="true">
      {/* Shoulders & Jersey */}
      <path
        d="M14 112 C18 82, 34 74, 48 72 L72 72 C86 74, 102 82, 106 112 Z"
        fill={jersey}
      />
      <path d="M46 72 L60 88 L74 72 Z" fill={accentColor} opacity={0.92} />
      <text
        x="60"
        y="102"
        textAnchor="middle"
        fill="#f8fafc"
        fontSize="15"
        fontWeight="900"
        fontFamily="Barlow Condensed, Oswald, sans-serif"
        opacity={0.9}
      >
        {player.number}
      </text>

      {/* Neck */}
      <rect x="50" y="59" width="20" height="17" rx="6" fill={skin} />

      {/* Ears */}
      <ellipse cx="36" cy="44" rx="4.5" ry="7" fill={skin} />
      <ellipse cx="84" cy="44" rx="4.5" ry="7" fill={skin} />

      {/* Head / Face contour */}
      <path
        d="M38 35 C38 18, 82 18, 82 35 L81 49 C80 61, 69 68, 60 68 C51 68, 40 61, 39 49 Z"
        fill={skin}
      />

      {/* Hair styles matching 3D rig */}
      {player.hairStyle === 'curly' ? (
        <g fill={hair}>
          <circle cx="44" cy="24" r="9" />
          <circle cx="56" cy="18" r="10" />
          <circle cx="69" cy="20" r="10" />
          <circle cx="79" cy="28" r="8" />
          <circle cx="39" cy="31" r="7" />
        </g>
      ) : player.hairStyle === 'swept' ? (
        <path
          d="M37 35 C36 16, 62 11, 82 22 C84 26, 83 34, 81 36 C77 25, 45 25, 39 36 Z"
          fill={hair}
        />
      ) : player.hairStyle === 'fade' ? (
        <path
          d="M38 34 C38 17, 82 17, 82 34 L79 27 C70 23, 50 23, 41 27 Z"
          fill={hair}
        />
      ) : player.hairStyle === 'buzz' ? (
        <path
          d="M39 34 C40 20, 80 20, 81 34 C74 26, 46 26, 39 34 Z"
          fill={hair}
          opacity={0.78}
        />
      ) : (
        <path
          d="M37 37 C37 16, 83 16, 83 37 C81 26, 70 24, 60 25 C50 24, 39 26, 37 37 Z"
          fill={hair}
        />
      )}

      {/* Brows & Eyes */}
      <path d="M46 39 Q51 37 55 39" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M65 39 Q69 37 74 39" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="51" cy="44" r="2.2" fill="#111827" />
      <circle cx="69" cy="44" r="2.2" fill="#111827" />

      {/* Nose & Confident Expression */}
      <path d="M60 44 L58.5 52 L61.5 52" stroke="#1f2937" strokeWidth="1.2" opacity={0.35} fill="none" />
      <path d="M53 58 Q60 62 67 58" stroke="#3f2720" strokeWidth="1.9" fill="none" strokeLinecap="round" opacity={0.55} />
    </svg>
  );
}

export function PlayerCard({
  player,
  isAr,
  kitColor = '#0f2d5e',
  accentColor = '#e8c56b',
  size = 'md',
  selected = false,
  onClick,
}: PlayerCardProps) {
  const theme = CARD_THEME[player.rarity];
  const dimClass =
    size === 'lg'
      ? 'w-64 p-4'
      : size === 'sm'
      ? 'w-32 p-2'
      : size === 'xs'
      ? 'w-[72px] sm:w-[82px] p-1'
      : 'w-44 p-3';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${dimClass} relative rounded-xl ${size === 'xs' ? 'border' : 'rounded-2xl border-2'} text-start transition-transform overflow-hidden shrink-0 ${theme.border} ${
        selected ? 'scale-[1.06] ring-2 ring-cyan-300 z-10' : 'hover:scale-[1.03]'
      } ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
      style={{
        background: theme.bg,
        boxShadow: `0 10px 22px -6px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.22), 0 0 18px ${theme.glow}`,
      }}
    >
      {/* Top Rating & Portrait Row */}
      <div className="flex items-start justify-between gap-0.5">
        <div className="flex flex-col leading-none z-10">
          <span
            className={`${size === 'lg' ? 'text-5xl' : size === 'sm' ? 'text-2xl' : size === 'xs' ? 'text-base sm:text-lg' : 'text-4xl'} font-extrabold text-white tabular-nums`}
            style={{ fontFamily: 'var(--font-score)' }}
          >
            {player.ovr}
          </span>
          <span className={`${size === 'xs' ? 'text-[8px]' : 'text-[11px]'} font-extrabold mt-0.5 ${theme.text}`}>
            {player.position}
          </span>
          {size !== 'xs' && (
            <span className="text-[10px] font-bold text-slate-300 mt-1">LV.{player.level}</span>
          )}
        </div>

        <div className={`${size === 'lg' ? 'w-36 h-32' : size === 'sm' ? 'w-16 h-16' : size === 'xs' ? 'w-10 h-10 sm:w-11 sm:h-11' : 'w-24 h-22'} -me-1`}>
          <AthletePortrait player={player} kitColor={kitColor} accentColor={accentColor} />
        </div>
      </div>

      {/* Nameplate */}
      <div className={`${size === 'xs' ? 'mt-0.5 pt-0.5' : 'mt-1 pt-1.5'} border-t border-white/15`}>
        <div className={`font-extrabold text-white truncate ${size === 'lg' ? 'text-lg' : size === 'sm' ? 'text-[11px]' : size === 'xs' ? 'text-[9px] text-center' : 'text-sm'}`}>
          {size === 'xs' ? (isAr ? player.nameAr.split(' ')[0] : player.shirtName) : isAr ? player.nameAr : player.name}
        </div>
        {size !== 'xs' && (
          <div className="text-[10px] font-bold tracking-wider uppercase opacity-85" style={{ color: theme.badge }}>
            {player.rarity}
          </div>
        )}
      </div>

      {/* Stats Grid (hidden on sm/xs cards) */}
      {size !== 'sm' && size !== 'xs' && (
        <div className="mt-2 pt-2 border-t border-white/12 grid grid-cols-3 gap-x-2 gap-y-1 text-[10px] tabular-nums">
          <div className="flex justify-between gap-1">
            <span className="text-slate-400">PAC</span>
            <span className="font-extrabold text-white">{player.attrs.pac}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="text-slate-400">SHO</span>
            <span className="font-extrabold text-white">{player.attrs.sho}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="text-slate-400">PAS</span>
            <span className="font-extrabold text-white">{player.attrs.pas}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="text-slate-400">DRI</span>
            <span className="font-extrabold text-white">{player.attrs.dri}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="text-slate-400">DEF</span>
            <span className="font-extrabold text-white">{player.attrs.def}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="text-slate-400">PHY</span>
            <span className="font-extrabold text-white">{player.attrs.phy}</span>
          </div>
        </div>
      )}
    </button>
  );
}
