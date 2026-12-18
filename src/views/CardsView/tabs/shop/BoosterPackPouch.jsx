import React from 'react';
import { RARITY_STAR_ICONS, calculatePackProbabilities } from '../../../../constants/packConfig';
import { RARITY_COLORS } from '../../../../constants/cardPlayers';

const BOOSTER_THEMES = {
  starter: {
    patternBg: "url('/assets/booster/grey_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(6,78,59,0.80) 0%, rgba(2,44,34,0.90) 50%, rgba(1,20,14,0.96) 100%)',
    accent: '#10b981',
    border: 'rgba(16, 185, 129, 0.6)',
    glow: 'rgba(16, 185, 129, 0.45)',
    primaryRarity: 'Commune',
    foilText: 'STARTER PACK',
  },
  standard: {
    patternBg: "url('/assets/booster/grey_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(30,41,59,0.78) 0%, rgba(15,23,42,0.88) 50%, rgba(2,6,23,0.95) 100%)',
    accent: '#94a3b8',
    border: 'rgba(148, 163, 184, 0.5)',
    glow: 'rgba(148, 163, 184, 0.35)',
    primaryRarity: 'Commune',
    foilText: 'STANDARD BOOSTER',
  },
  elite: {
    patternBg: "url('/assets/booster/blue_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(7,89,133,0.72) 0%, rgba(12,74,110,0.85) 50%, rgba(3,30,51,0.94) 100%)',
    accent: '#00e5ff',
    border: 'rgba(0, 229, 255, 0.75)',
    glow: 'rgba(0, 229, 255, 0.5)',
    primaryRarity: 'Rare',
    foilText: 'ÉLITE BOOSTER',
  },
  legendary: {
    patternBg: "url('/assets/booster/yellow_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(145,68,16,0.55) 0%, rgba(95,38,4,0.70) 50%, rgba(42,16,2,0.84) 100%)',
    accent: '#fbbf24',
    border: 'rgba(251, 191, 36, 0.8)',
    glow: 'rgba(251, 191, 36, 0.55)',
    primaryRarity: 'Légendaire',
    foilText: 'LÉGENDE BOOSTER',
  },
  wanted: {
    patternBg: "url('/assets/booster/wanted_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(145,22,60,0.62) 0%, rgba(88,8,30,0.76) 50%, rgba(32,2,8,0.88) 100%)',
    accent: '#f43f5e',
    border: 'rgba(244, 63, 94, 0.85)',
    glow: 'rgba(244, 63, 94, 0.65)',
    primaryRarity: 'WANTED',
    foilText: 'WANTED SUPRÊME',
  },
  skin_pack: {
    patternBg: "url('/assets/booster/blue_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(88,28,135,0.78) 0%, rgba(59,7,100,0.88) 50%, rgba(20,2,40,0.96) 100%)',
    accent: '#c084fc',
    border: 'rgba(192, 132, 252, 0.85)',
    glow: 'rgba(192, 132, 252, 0.65)',
    primaryRarity: 'Épique',
    foilText: 'BOOSTER DE SKIN',
  },
  all_stars: {
    patternBg: "url('/assets/booster/blue_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(88,28,135,0.78) 0%, rgba(59,7,100,0.88) 50%, rgba(20,2,40,0.96) 100%)',
    accent: '#a855f7',
    border: 'rgba(168, 85, 247, 0.85)',
    glow: 'rgba(168, 85, 247, 0.65)',
    primaryRarity: 'Légendaire',
    foilText: 'ALL-STARS BOOSTER',
  },
  jumbo: {
    patternBg: "url('/assets/booster/yellow_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(5,150,105,0.75) 0%, rgba(4,120,87,0.88) 50%, rgba(2,44,34,0.95) 100%)',
    accent: '#34d399',
    border: 'rgba(52, 211, 153, 0.8)',
    glow: 'rgba(52, 211, 153, 0.55)',
    primaryRarity: 'Rare',
    foilText: 'JUMBO BOOSTER',
  },
  lck_pack: {
    patternBg: "url('/assets/booster/blue_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(30,58,138,0.78) 0%, rgba(23,37,84,0.88) 50%, rgba(10,15,35,0.96) 100%)',
    accent: '#3b82f6',
    border: 'rgba(59, 130, 246, 0.85)',
    glow: 'rgba(59, 130, 246, 0.65)',
    primaryRarity: 'Rare',
    foilText: 'LCK EXCLUSIVE',
  },
  lpl_pack: {
    patternBg: "url('/assets/booster/white stars_red_background.jpg')",
    overlay: 'linear-gradient(180deg, rgba(153,27,27,0.78) 0%, rgba(127,29,29,0.88) 50%, rgba(40,10,10,0.96) 100%)',
    accent: '#ef4444',
    border: 'rgba(239, 68, 68, 0.85)',
    glow: 'rgba(239, 68, 68, 0.65)',
    primaryRarity: 'Rare',
    foilText: 'LPL EXCLUSIVE',
  },
  lec_pack: {
    patternBg: "url('/assets/booster/blue_stars.jpg')",
    overlay: 'linear-gradient(180deg, rgba(6,95,70,0.78) 0%, rgba(4,120,87,0.88) 50%, rgba(2,44,34,0.96) 100%)',
    accent: '#10b981',
    border: 'rgba(16, 185, 129, 0.85)',
    glow: 'rgba(16, 185, 129, 0.65)',
    primaryRarity: 'Rare',
    foilText: 'LEC EXCLUSIVE',
  },
};

const RARITY_GLOW_FILTERS = {
  'Commune': 'drop-shadow(0 0 8px rgba(148, 163, 184, 0.6))',
  'Rare': 'drop-shadow(0 0 12px rgba(0, 229, 255, 0.8))',
  'Épique': 'drop-shadow(0 0 14px rgba(255, 51, 102, 0.85))',
  'Légendaire': 'drop-shadow(0 0 16px rgba(255, 215, 0, 0.9))',
  'WANTED': 'drop-shadow(0 0 18px rgba(255, 255, 255, 0.95)) drop-shadow(0 0 25px rgba(244, 63, 94, 0.7))',
};

const ORDERED_PROB_RARITIES = ['Commune', 'Rare', 'Épique', 'Légendaire', 'WANTED', 'Légende de club'];

export function RarityStar({ rarity, size = 32, glow = true, className = '' }) {
  const starSrc = RARITY_STAR_ICONS[rarity];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {starSrc ? (
        <img
          src={starSrc}
          alt={rarity}
          className="w-full h-full object-contain select-none transition-transform duration-200"
          style={{
            filter: glow ? (RARITY_GLOW_FILTERS[rarity] || 'drop-shadow(0 2px 6px rgba(0,0,0,0.8))') : 'none',
          }}
        />
      ) : (
        <span className="text-xs font-mono font-bold text-white/50">★</span>
      )}
    </div>
  );
}

export function PackProbabilitiesPanel({ weights, compact = false }) {
  if (!weights) return null;
  const probs = calculatePackProbabilities(weights);

  return (
    <div className={compact ? 'space-y-2 py-1 animate-[fadeIn_0.15s]' : 'space-y-3 pt-1 animate-[fadeIn_0.15s]'}>
      <div className={`grid grid-cols-2 ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {Object.entries(probs).map(([rarity, pct]) => {
          if (pct <= 0) return null;
          return (
            <div
              key={rarity}
              className={`flex items-center justify-between bg-black/50 border border-white/5 ${
                compact ? 'gap-1.5 px-2.5 py-1 rounded-lg' : 'gap-2 px-3 py-1.5 rounded-xl'
              }`}
            >
              <RarityStar rarity={rarity} size={compact ? 18 : 20} glow={true} />
              <span className="text-xs font-mono text-white/90 font-bold">{pct}%</span>
            </div>
          );
        })}
      </div>

      <div className={`flex w-full rounded-full overflow-hidden bg-black/80 ${compact ? 'h-1.5' : 'h-2'}`}>
        {ORDERED_PROB_RARITIES.map((rarity) => {
          const pct = probs[rarity];
          if (!pct || pct <= 0) return null;
          return (
            <div
              key={rarity}
              style={{
                width: `${pct}%`,
                backgroundColor: RARITY_COLORS[rarity] || '#F59E0B',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function BoosterPackPouch({ pack }) {
  const packId = pack?.id || 'standard';
  const theme = BOOSTER_THEMES[packId] || BOOSTER_THEMES.standard;
  const packTitle = (pack?.name || 'BOOSTER').replace('Pack ', '');
  const packCardCount = packId === 'skin_pack' ? '1 SKIN' : `${pack?.size || 5} CARTES`;

  return (
    <div
      className="relative w-full max-w-[240px] aspect-[5/7.8] mx-auto rounded-2xl flex flex-col justify-between overflow-hidden transition-all duration-300 group-hover:scale-105 group-hover:-translate-y-2 select-none shadow-2xl"
      style={{
        boxShadow: `0 20px 45px rgba(0,0,0,0.9), 0 0 35px ${theme.glow}, inset 0 0 25px rgba(255,255,255,0.08)`,
        border: `1.5px solid ${theme.border}`,
      }}
    >
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
        style={{ backgroundImage: theme.patternBg }}
      />
      <div
        className="absolute inset-0"
        style={{ background: theme.overlay }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-40 mix-blend-overlay"
        style={{
          background: 'linear-gradient(115deg, transparent 15%, rgba(255,255,255,0.3) 45%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0.3) 55%, transparent 80%)',
        }}
      />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-between p-5 text-center">
        <div className="flex flex-col items-center space-y-1 pt-1">
          <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-white/90 font-black">
            {theme.foilText}
          </div>
          <div
            className="h-0.5 w-12 mx-auto rounded-full"
            style={{ backgroundColor: theme.accent }}
          />
        </div>

        <div className="relative my-3 flex items-center justify-center">
          <div
            className="absolute w-24 h-24 rounded-full blur-2xl opacity-60 pointer-events-none"
            style={{ backgroundColor: theme.accent }}
          />
          <img
            src={pack?.logo || '/logo/others/League_of_legend.svg'}
            alt={pack?.name || 'League of Legends'}
            className="relative z-10 w-24 h-24 object-contain filter drop-shadow-[0_0_16px_rgba(255,255,255,0.45)] transition-transform duration-300 group-hover:scale-110"
          />
        </div>

        <div className="space-y-1.5 pb-1">
          <div
            className="font-rajdhani font-black text-2xl uppercase tracking-wider text-white leading-tight drop-shadow-lg"
            style={{ textShadow: `0 2px 12px ${theme.glow}` }}
          >
            {packTitle}
          </div>
          <div
            className="inline-block px-3 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-widest text-black uppercase shadow"
            style={{ backgroundColor: theme.accent }}
          >
            {packCardCount}
          </div>
        </div>
      </div>
    </div>
  );
}
