import React from 'react';
import { RARITY_COLORS } from '../../../../constants/cardPlayers';
import { getTeamProgress, isCardInAlbum, isTeamMilestoneClaimed } from '../../../../constants/collectionConfig';
import CardIllustration from '../../../../components/CardIllustration';

export default function TeamDetailView({
  team,
  myAlbum,
  myCollection,
  claimedRewardsMap,
  getDynamicCard,
  onBack,
  onPrevTeam,
  onNextTeam,
  onClaimReward,
  onInspectCard,
}) {
  const progress = getTeamProgress(team.tag, myAlbum, myCollection);
  const diff = team.difficulty;
  const isClaimed = isTeamMilestoneClaimed(team.tag, 100, claimedRewardsMap);
  const isClaimable = progress.isComplete && !isClaimed;

  return (
    <div className="space-y-6 animate-[fadeIn_0.2s]">
      {/* Barre d'outils de navigation */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1A2234]">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-text-faint hover:text-white transition-colors text-xs font-bold font-rajdhani uppercase tracking-wider cursor-pointer group"
        >
          <span className="transition-transform group-hover:-translate-x-1">‹</span>
          <span>Retour à la collection</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={onPrevTeam}
            className="px-3 py-1 rounded-lg bg-[#141926] hover:bg-[#1E2638] text-white/70 hover:text-white text-xs font-bold transition-all border border-[#222B40] cursor-pointer"
            title="Équipe précédente (Flèche gauche)"
          >
            ‹ Précédente
          </button>
          <button
            onClick={onNextTeam}
            className="px-3 py-1 rounded-lg bg-[#141926] hover:bg-[#1E2638] text-white/70 hover:text-white text-xs font-bold transition-all border border-[#222B40] cursor-pointer"
            title="Équipe suivante (Flèche droite)"
          >
            Suivante ›
          </button>
        </div>
      </div>

      {/* En-tête de l'équipe */}
      <div className="rounded-2xl bg-gradient-to-r from-[#111624] via-[#0E121E] to-[#0A0D15] border border-[#20293D] p-6 sm:p-7 shadow-[0_15px_35px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#141926] border border-white/10 p-3 shadow-xl shrink-0">
              <div
                className="absolute inset-0 rounded-2xl opacity-20 pointer-events-none"
                style={{ background: `radial-gradient(circle, ${diff.color}55 0%, transparent 70%)` }}
              />
              <img
                src={team.logo}
                alt=""
                className="w-full h-full object-contain filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
                onError={(e) => { e.currentTarget.src = '/logo/lol.webp'; }}
              />
            </div>

            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-rajdhani text-2xl sm:text-4xl font-extrabold uppercase tracking-wide text-white m-0">
                  {team.name}
                </h1>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-rajdhani font-black tracking-wider uppercase border"
                  style={{
                    color: diff.color,
                    backgroundColor: `${diff.color}15`,
                    borderColor: `${diff.color}40`,
                  }}
                >
                  {diff.label}
                </span>
              </div>
              <div className="mt-1">
                <span className="text-xs font-mono font-bold text-white/50 uppercase">
                  Ligue : {team.league}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end justify-between gap-3 min-w-[280px]">
            <div className="w-full">
              <div className="flex justify-between md:justify-end items-baseline gap-3 mb-1.5">
                <span className="font-rajdhani font-bold text-xl sm:text-2xl text-white">
                  {progress.ownedCount}{' '}
                  <span className="text-white/40 text-sm">/ {progress.totalCount} Cartes</span>
                </span>
                <span className="font-mono text-sm font-bold" style={{ color: diff.color }}>
                  {progress.percentage}%
                </span>
              </div>

              <div className="w-full md:w-64 bg-black/60 h-2.5 rounded-full overflow-hidden border border-white/10 p-[1px]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${progress.percentage}%`,
                    background: progress.isComplete
                      ? 'linear-gradient(90deg, #10B981, #34D399)'
                      : 'linear-gradient(90deg, #3B82F6, #D4AF37)',
                  }}
                />
              </div>
            </div>

            <div>
              {isClaimed ? (
                <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold">
                  ✓ Réclamé (+{diff.rewardCredits} $)
                </div>
              ) : isClaimable ? (
                <button
                  onClick={(e) => onClaimReward(team.tag, e)}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-black font-rajdhani font-bold text-xs uppercase tracking-wider shadow-lg cursor-pointer transition-all"
                >
                  Réclamer (+{diff.rewardCredits} $)
                </button>
              ) : (
                <div className="text-right text-xs text-white/50 font-mono">
                  +{diff.rewardCredits} $ à 100%
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grille des cartes de l'équipe */}
      <div className="rounded-2xl bg-[#090C14] border border-[#1B2234] p-5 sm:p-7 shadow-[inset_0_0_50px_rgba(0,0,0,0.85)]">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 justify-items-center">
          {team.cards.map((card) => {
            const inAlbum = isCardInAlbum(card.id, myAlbum, myCollection);
            const dynamicCard = getDynamicCard ? getDynamicCard(card.id) : card;
            const rarityColor = RARITY_COLORS[card.rarity] || '#8b9bb4';

            if (inAlbum) {
              return (
                <div
                  key={card.id}
                  onClick={() => onInspectCard(dynamicCard)}
                  className="group relative flex flex-col items-center cursor-pointer transition-all duration-200 hover:-translate-y-2 select-none"
                >
                  <CardIllustration card={dynamicCard} width={140} />
                </div>
              );
            }

            return (
              <div
                key={card.id}
                className="relative rounded-xl border-2 border-dashed bg-gradient-to-b from-[#101422]/90 to-[#0A0D15]/95 flex flex-col items-center justify-between p-4 transition-all duration-200 select-none group"
                style={{
                  width: '140px',
                  height: `${140 * 1.4}px`,
                  borderColor: `${rarityColor}55`,
                  boxShadow: `inset 0 0 25px rgba(0,0,0,0.9), 0 0 15px ${rarityColor}18`,
                }}
              >
                <div className="h-4" />
                <span
                  className="font-rajdhani font-black text-5xl transition-transform duration-200 group-hover:scale-110 drop-shadow-md select-none"
                  style={{ color: `${rarityColor}99` }}
                >
                  ?
                </span>
                <span
                  className="font-rajdhani font-extrabold text-[12px] uppercase tracking-[2px] transition-colors"
                  style={{
                    color: rarityColor,
                    textShadow: `0 0 10px ${rarityColor}66`,
                  }}
                >
                  {card.rarity}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
