import React, { useMemo, useState } from 'react';
import { socket } from '../../../../api/socket';
import { TRADE_UP_TIERS } from '../../../../constants/packConfig';
import { CARD_POOL } from '../../../../constants/cardPlayers';
import CardIllustration from '../../../../components/CardIllustration';

export default function TradeUpSection({
  tradeUpBank,
  myCollection,
  myLineup,
  isReady,
}) {
  const [selectedTradeTierId, setSelectedTradeTierId] = useState('commune_to_rare');
  const [tradeAllocations, setTradeAllocations] = useState({});

  const currentTier = useMemo(
    () => TRADE_UP_TIERS.find(t => t.id === selectedTradeTierId) || TRADE_UP_TIERS[0],
    [selectedTradeTierId]
  );

  const bankYears = tradeUpBank?.[currentTier.fromRarity] || 0;

  const eligibleTradeCards = useMemo(() => {
    const lineupIds = Object.values(myLineup || {});
    return CARD_POOL.filter(card => {
      if (card.rarity !== currentTier.fromRarity) return false;
      const contract = myCollection[card.id];
      if (typeof contract !== 'number' || contract <= 0) return false;
      if (lineupIds.includes(card.id)) return false;
      return true;
    }).map(card => ({
      ...card,
      availableYears: myCollection[card.id],
      allocatedYears: tradeAllocations[card.id] || 0,
    }));
  }, [currentTier, myCollection, myLineup, tradeAllocations]);

  const allocatedFromCards = useMemo(
    () => Object.values(tradeAllocations).reduce((sum, v) => sum + (Number(v) || 0), 0),
    [tradeAllocations]
  );

  const totalContributed = bankYears + allocatedFromCards;
  const remainingNeeded = Math.max(0, currentTier.requiredYears - totalContributed);

  const handleStepAllocation = (cardId, availableYears, delta) => {
    setTradeAllocations(prev => {
      const current = prev[cardId] || 0;
      const target = current + delta;
      if (target <= 0) {
        const next = { ...prev };
        delete next[cardId];
        return next;
      }
      if (target > availableYears) return prev;
      return { ...prev, [cardId]: target };
    });
  };

  const handleMaxAllocation = (cardId, availableYears) => {
    setTradeAllocations(prev => ({
      ...prev,
      [cardId]: availableYears,
    }));
  };

  const handleAutoFillTrade = () => {
    let needed = Math.max(0, currentTier.requiredYears - bankYears);
    const newAlloc = {};
    for (const card of eligibleTradeCards) {
      if (needed <= 0) break;
      const take = Math.min(card.availableYears, needed);
      newAlloc[card.id] = take;
      needed -= take;
    }
    setTradeAllocations(newAlloc);
  };

  const handleDepositToGauge = () => {
    if (allocatedFromCards <= 0 || isReady) return;
    socket.emit('deposit-trade-up', {
      rarity: currentTier.fromRarity,
      cardAllocations: tradeAllocations,
    });
    setTradeAllocations({});
  };

  const handleExecuteTradeUp = () => {
    if (allocatedFromCards > 0 || bankYears < currentTier.requiredYears || isReady) return;
    socket.emit('trade-up', {
      tierId: currentTier.id,
      cardAllocations: {},
    });
    setTradeAllocations({});
  };

  return (
    <div className="space-y-8">
      {/* Paliers Trade-Up */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {TRADE_UP_TIERS.map(tier => {
          const isSelected = tier.id === currentTier.id;

          return (
            <button
              key={tier.id}
              onClick={() => {
                setSelectedTradeTierId(tier.id);
                setTradeAllocations({});
              }}
              className={`p-5 rounded-3xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#141A28] border-white text-white shadow-2xl shadow-white/5'
                  : 'bg-[#0B0F19] border-[#1A233A] text-text-faint hover:text-white hover:border-[#2D3958]'
              }`}
            >
              <div className="font-rajdhani font-black text-xl text-white uppercase tracking-wide">
                {tier.fromRarity} → {tier.toRarity}
              </div>
              <div className="text-sm font-mono font-bold mt-2" style={{ color: tier.toColor }}>
                {tier.requiredYears} ans requis
              </div>
            </button>
          );
        })}
      </div>

      {/* Jauge Centrale & Actions */}
      <div className="p-8 rounded-3xl bg-[#0B0F19] border border-[#1A233A] space-y-6 shadow-2xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="w-full lg:w-3/5 space-y-3">
            <div className="flex items-center justify-between text-base font-bold text-white">
              <div className="flex flex-wrap items-center gap-3">
                <span className="uppercase tracking-wider">Jauge {currentTier.toRarity}</span>
                <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-mono font-bold border border-cyan-500/30">
                  Déposé : {bankYears} / {currentTier.requiredYears} ans
                </span>
                {allocatedFromCards > 0 && (
                  <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-mono font-bold border border-amber-500/30 animate-pulse">
                    À déposer : +{allocatedFromCards} ans
                  </span>
                )}
              </div>
              <span className="font-mono text-lg font-black">
                {bankYears} / {currentTier.requiredYears} ans
              </span>
            </div>

            <div className="w-full bg-black/70 h-4 rounded-full overflow-hidden border border-white/10 flex">
              {bankYears > 0 && (
                <div
                  className="h-full bg-cyan-400 transition-all duration-300"
                  style={{ width: `${Math.min(100, (bankYears / currentTier.requiredYears) * 100)}%` }}
                />
              )}
              {allocatedFromCards > 0 && (
                <div
                  className="h-full bg-amber-400/80 border-l border-amber-300 transition-all duration-300"
                  style={{
                    width: `${Math.min(100 - (bankYears / currentTier.requiredYears) * 100, (allocatedFromCards / currentTier.requiredYears) * 100)}%`,
                  }}
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
            {allocatedFromCards > 0 && (
              <button
                onClick={() => setTradeAllocations({})}
                className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Effacer
              </button>
            )}

            <button
              onClick={handleAutoFillTrade}
              disabled={eligibleTradeCards.length === 0 || remainingNeeded <= 0}
              className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Remplissage auto
            </button>

            <button
              onClick={handleDepositToGauge}
              disabled={allocatedFromCards <= 0 || isReady}
              className={`px-5 py-3 rounded-xl font-rajdhani font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                allocatedFromCards > 0 && !isReady
                  ? 'bg-cyan-500 text-black hover:bg-cyan-400 shadow-lg shadow-cyan-500/20 ring-2 ring-cyan-300/50'
                  : 'bg-white/5 text-text-faint/30 cursor-not-allowed'
              }`}
            >
              Ajouter à la jauge (+{allocatedFromCards} ans)
            </button>

            <button
              onClick={handleExecuteTradeUp}
              disabled={allocatedFromCards > 0 || bankYears < currentTier.requiredYears || isReady}
              className={`px-6 py-3 rounded-xl font-rajdhani font-black text-sm uppercase tracking-wider transition-all cursor-pointer ${
                allocatedFromCards === 0 && bankYears >= currentTier.requiredYears && !isReady
                  ? 'bg-emerald-400 text-black hover:bg-emerald-300 shadow-xl shadow-emerald-400/30'
                  : 'bg-white/5 text-text-faint/30 cursor-not-allowed border border-white/5'
              }`}
              title={
                allocatedFromCards > 0
                  ? 'Cliquez d\'abord sur "Ajouter à la jauge" avant de pouvoir échanger'
                  : bankYears < currentTier.requiredYears
                  ? `Il manque ${currentTier.requiredYears - bankYears} ans déposés dans la jauge`
                  : 'Lancer l\'échange'
              }
            >
              Échanger → 1 {currentTier.toRarity}
            </button>
          </div>
        </div>
      </div>

      {/* Grille des Cartes Éligibles */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-rajdhani font-black text-xl text-white uppercase tracking-wide m-0">
            Cartes {currentTier.fromRarity} ({eligibleTradeCards.length})
          </h3>
        </div>

        {eligibleTradeCards.length === 0 ? (
          <div className="p-16 text-center text-text-faint text-base bg-[#0B0F19] rounded-3xl border border-white/5">
            Aucune carte {currentTier.fromRarity} disponible.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {eligibleTradeCards.map(card => {
              const isAllocated = card.allocatedYears > 0;
              return (
                <div
                  key={card.id}
                  className={`flex flex-col items-center p-4 rounded-3xl border transition-all duration-200 select-none ${
                    isAllocated
                      ? 'border-emerald-400 bg-emerald-950/20 shadow-2xl shadow-emerald-500/10'
                      : 'border-[#1A233A] bg-[#0B0F19] hover:border-[#2D3958]'
                  }`}
                >
                  <div className="relative">
                    <CardIllustration card={card} width={150} />
                    {isAllocated && (
                      <div className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-emerald-400 text-black font-mono font-black text-xs shadow-lg">
                        +{card.allocatedYears}
                      </div>
                    )}
                  </div>

                  <div className="w-full mt-4 pt-3 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono font-bold">
                      <span className="text-text-faint">Disponible :</span>
                      <span className="text-white">{card.availableYears} ans</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleStepAllocation(card.id, card.availableYears, -1)}
                        disabled={card.allocatedYears <= 0}
                        className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-20 text-white font-bold text-sm flex items-center justify-center cursor-pointer transition-all"
                      >
                        -
                      </button>

                      <div className="flex-1 text-center font-mono text-sm font-black text-white bg-black/50 py-1 rounded-xl border border-white/5">
                        {card.allocatedYears}
                      </div>

                      <button
                        onClick={() => handleStepAllocation(card.id, card.availableYears, 1)}
                        disabled={card.allocatedYears >= card.availableYears}
                        className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-20 text-white font-bold text-sm flex items-center justify-center cursor-pointer transition-all"
                      >
                        +
                      </button>

                      <button
                        onClick={() => handleMaxAllocation(card.id, card.availableYears)}
                        disabled={card.allocatedYears >= card.availableYears}
                        className="px-2.5 h-8 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 font-mono font-bold text-xs uppercase flex items-center justify-center cursor-pointer transition-all border border-emerald-500/30 disabled:opacity-20"
                      >
                        Max
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
