import React, { useMemo, useState } from 'react';
import { PACK_TYPES } from '../../../../constants/packConfig';
import BoosterPackPouch, { PackProbabilitiesPanel } from './BoosterPackPouch';

export default function BoostersSection({
  myEconomy,
  isReady,
  isPackOpening,
  hasStarter,
  bonusPacks,
  onBuyPack,
  onOpenBonusPack,
}) {
  const [expandedProbs, setExpandedProbs] = useState({});

  const toggleProbs = (id) => {
    setExpandedProbs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const boosters = useMemo(
    () => Object.values(PACK_TYPES).filter(p => ['standard', 'elite', 'legendary', 'wanted'].includes(p.id)),
    []
  );

  const starterPack = PACK_TYPES.starter;

  const myBonusPacks = useMemo(
    () => Object.entries(bonusPacks || {}).filter(([, count]) => count > 0),
    [bonusPacks]
  );

  return (
    <div className="space-y-8">
      {/* Starter Pack si non réclamé */}
      {!hasStarter && starterPack && (
        <div className="p-8 rounded-3xl border border-emerald-500/50 bg-[#0C121D] shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <BoosterPackPouch pack={starterPack} />
            <div>
              <h3 className="font-rajdhani font-black text-3xl text-white uppercase tracking-wide">
                {starterPack.name}
              </h3>
              <div className="text-emerald-400 text-sm font-bold mt-1">
                Gratuit • 6 cartes avec contrat À VIE
              </div>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.currentTarget?.blur?.();
              onBuyPack('starter', 0);
            }}
            disabled={isReady || isPackOpening}
            className={`w-full sm:w-auto px-8 py-3.5 rounded-2xl font-rajdhani font-black text-base uppercase tracking-wider transition-all whitespace-nowrap ${
              isReady || isPackOpening
                ? 'bg-emerald-400/30 text-black/50 cursor-not-allowed shadow-none'
                : 'bg-emerald-400 text-black hover:bg-emerald-300 cursor-pointer shadow-lg shadow-emerald-400/20'
            }`}
          >
            Ouvrir le Starter →
          </button>
        </div>
      )}

      {/* Boosters Débloqués en Réserve (Sponsors & Récompenses) */}
      {myBonusPacks.length > 0 && (
        <div className="space-y-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-purple-950/40 border border-purple-500/40 shadow-2xl backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-purple-400 animate-ping" />
              <h3 className="font-rajdhani font-black text-2xl text-white uppercase tracking-wider">
                Boosters Débloqués en Réserve
              </h3>
            </div>
            <span className="text-xs font-mono text-purple-300/80 uppercase font-bold">
              {myBonusPacks.reduce((s, [, c]) => s + c, 0)} disponible(s)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {myBonusPacks.map(([packKey, count]) => {
              const isSkinPack = packKey === 'skin_pack';
              const packDef = isSkinPack
                ? {
                    id: 'skin_pack',
                    name: 'Pack Skin Sponsor',
                    size: 1,
                    badge: 'EXCLUSIF',
                    color: '#c084fc',
                    accentColor: '#e9d5ff',
                  }
                : PACK_TYPES[packKey] || PACK_TYPES.standard;

              return (
                <div
                  key={packKey}
                  className="relative flex flex-col justify-between rounded-3xl bg-[#0d0918] border border-purple-500/30 p-5 shadow-xl group hover:border-purple-400/70 transition-all duration-300"
                >
                  {count > 1 && (
                    <div className="absolute top-3 right-3 z-30 px-3 py-1 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-mono font-black text-sm shadow-lg border border-white/20">
                      x{count}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/40">
                        {isSkinPack ? 'SPONSOR REWARD' : packDef.badge}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-white/50">
                        {isSkinPack ? '1 Skin' : `${packDef.size} Cartes`}
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-center">
                      <BoosterPackPouch pack={packDef} />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-purple-500/20 mt-3 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => toggleProbs(`bonus_${packKey}`)}
                      className="w-full py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white font-rajdhani font-bold text-xs uppercase tracking-wider flex items-center justify-between cursor-pointer border border-white/5 transition-all"
                    >
                      <span>Probabilités</span>
                      <span className="font-mono text-xs">{expandedProbs[`bonus_${packKey}`] ? '▲' : '▼'}</span>
                    </button>

                    {expandedProbs[`bonus_${packKey}`] && (
                      <PackProbabilitiesPanel weights={packDef.weights} compact={true} />
                    )}

                    <button
                      onClick={(e) => {
                        e.currentTarget?.blur?.();
                        onOpenBonusPack(packKey);
                      }}
                      disabled={isReady || isPackOpening}
                      className={`w-full py-3 rounded-xl font-rajdhani font-black text-sm uppercase tracking-wider transition-all ${
                        isReady || isPackOpening
                          ? 'bg-purple-900/30 text-white/40 cursor-not-allowed shadow-none'
                          : 'bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white shadow-lg shadow-purple-500/30 cursor-pointer hover:scale-[1.02]'
                      }`}
                    >
                      Ouvrir le Booster →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Grille des 4 Boosters Disponibles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {boosters.map(pack => {
          const canAfford = myEconomy >= pack.price;

          return (
            <div
              key={pack.id}
              className="flex flex-col justify-between rounded-3xl bg-[#0B0F19] border border-[#1A233A] hover:border-[#38486F] p-6 transition-all duration-300 select-none shadow-2xl group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span
                    className="px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider"
                    style={{
                      backgroundColor: `${pack.color}20`,
                      color: pack.accentColor || pack.color,
                      border: `1px solid ${pack.color}40`,
                    }}
                  >
                    {pack.badge}
                  </span>
                  <span className="text-xs font-mono font-bold text-white/50">
                    {pack.size} Cartes
                  </span>
                </div>

                <div className="py-2 flex items-center justify-center">
                  <BoosterPackPouch pack={pack} />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-3">
                <button
                  type="button"
                  onClick={() => toggleProbs(pack.id)}
                  className="w-full py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white font-rajdhani font-bold text-xs uppercase tracking-wider flex items-center justify-between cursor-pointer border border-white/5 transition-all"
                >
                  <span>Probabilités</span>
                  <span className="font-mono text-xs">{expandedProbs[pack.id] ? '▲' : '▼'}</span>
                </button>

                {expandedProbs[pack.id] && (
                  <PackProbabilitiesPanel weights={pack.weights} />
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="font-mono text-2xl font-black text-emerald-400">
                    {pack.price} $
                  </span>

                  <button
                    onClick={(e) => {
                      e.currentTarget?.blur?.();
                      onBuyPack(pack.id, pack.price);
                    }}
                    disabled={!canAfford || isReady || isPackOpening}
                    className={`px-6 py-3 rounded-xl font-rajdhani font-black text-sm uppercase tracking-wider transition-all ${
                      canAfford && !isReady && !isPackOpening
                        ? 'bg-white text-black hover:bg-emerald-400 hover:shadow-lg cursor-pointer'
                        : 'bg-white/5 text-text-faint/30 cursor-not-allowed border border-white/5'
                    }`}
                  >
                    {canAfford ? 'Acheter' : `Manque ${pack.price - myEconomy} $`}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
