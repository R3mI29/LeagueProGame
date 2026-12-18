import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { socket } from '../../../api/socket';
import {
  getAllCollectionTeams,
  getTeamProgress,
  getOverallCollectionStats,
  isTeamMilestoneClaimed,
  getClaimableTeamMilestones,
} from '../../../constants/collectionConfig';
import TeamDetailView from './collection/TeamDetailView';
import { CollectionInfoModal, CardInspectModal } from './collection/CollectionModals';

const LEAGUES = ['Toutes', 'LCK', 'LPL', 'LEC', 'LCS'];
const EMPTY_REWARDS_MAP = {};

export default function CollectionTab({
  state,
  myId,
  myCollection = {},
  myAlbum = {},
  myEconomy = 0,
  getDynamicCard,
}) {
  const [selectedTeamTag, setSelectedTeamTag] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLeague, setSelectedLeague] = useState('Toutes');
  const [inspectedCard, setInspectedCard] = useState(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [toast, setToast] = useState(null);

  const allTeams = useMemo(() => getAllCollectionTeams(), []);
  const overallStats = useMemo(
    () => getOverallCollectionStats(myAlbum, state, myId, myCollection),
    [myAlbum, state, myId, myCollection]
  );
  const claimedRewardsMap = state?.collectionRewardsClaimed?.[myId] || EMPTY_REWARDS_MAP;

  useEffect(() => {
    const onRewardClaimed = (data) => {
      setToast({
        type: 'success',
        text: `+${data.rewardAmount} $ ajoutés !`,
      });
      setTimeout(() => setToast(null), 3000);
    };

    const onRewardError = (data) => {
      setToast({ type: 'error', text: data.message });
      setTimeout(() => setToast(null), 3500);
    };

    socket.on('collection-reward-claimed', onRewardClaimed);
    socket.on('collection-reward-error', onRewardError);

    return () => {
      socket.off('collection-reward-claimed', onRewardClaimed);
      socket.off('collection-reward-error', onRewardError);
    };
  }, []);

  const selectedTeam = useMemo(() => {
    if (!selectedTeamTag) return null;
    return allTeams.find((t) => t.tag === selectedTeamTag) || null;
  }, [selectedTeamTag, allTeams]);

  const currentTeamIndex = useMemo(() => {
    if (!selectedTeamTag) return -1;
    return allTeams.findIndex((t) => t.tag === selectedTeamTag);
  }, [selectedTeamTag, allTeams]);

  const handlePrevTeam = useCallback(() => {
    if (currentTeamIndex > 0) {
      setSelectedTeamTag(allTeams[currentTeamIndex - 1].tag);
    } else {
      setSelectedTeamTag(allTeams[allTeams.length - 1].tag);
    }
  }, [allTeams, currentTeamIndex]);

  const handleNextTeam = useCallback(() => {
    if (currentTeamIndex !== -1 && currentTeamIndex < allTeams.length - 1) {
      setSelectedTeamTag(allTeams[currentTeamIndex + 1].tag);
    } else {
      setSelectedTeamTag(allTeams[0].tag);
    }
  }, [allTeams, currentTeamIndex]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedTeamTag) return;
      if (inspectedCard || showInfoModal) return;
      if (e.key === 'ArrowLeft') handlePrevTeam();
      else if (e.key === 'ArrowRight') handleNextTeam();
      else if (e.key === 'Escape') setSelectedTeamTag(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTeamTag, inspectedCard, showInfoModal, handlePrevTeam, handleNextTeam]);

  const sortedAndFilteredTeams = useMemo(() => {
    return allTeams
      .filter((team) => {
        if (selectedLeague !== 'Toutes' && team.league !== selectedLeague) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const matchName = team.name.toLowerCase().includes(q);
          const matchTag = team.tag.toLowerCase().includes(q);
          const matchPlayer = team.cards.some((c) => c.baseName.toLowerCase().includes(q));
          if (!matchName && !matchTag && !matchPlayer) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const claimableA = getClaimableTeamMilestones(a.tag, myAlbum, claimedRewardsMap, myCollection).length > 0 ? 1 : 0;
        const claimableB = getClaimableTeamMilestones(b.tag, myAlbum, claimedRewardsMap, myCollection).length > 0 ? 1 : 0;
        if (claimableB !== claimableA) return claimableB - claimableA;

        const progA = getTeamProgress(a.tag, myAlbum, myCollection);
        const progB = getTeamProgress(b.tag, myAlbum, myCollection);
        if (progB.percentage !== progA.percentage) return progB.percentage - progA.percentage;
        return b.cardCount - a.cardCount;
      });
  }, [allTeams, selectedLeague, searchQuery, myAlbum, claimedRewardsMap, myCollection]);

  const handleClaimTeamReward = (teamTag, e) => {
    if (e) e.stopPropagation();
    socket.emit('claim-collection-reward', { teamTag, percent: 100 });
  };

  return (
    <div className="text-white select-none">
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl border text-xs font-bold shadow-2xl backdrop-blur-md transition-all animate-[bounceIn_0.2s] ${
            toast.type === 'success'
              ? 'bg-[#0B1A12]/95 border-emerald-500/60 text-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.3)]'
              : 'bg-[#1C0D11]/95 border-rose-500/60 text-rose-300 shadow-[0_0_25px_rgba(244,63,94,0.3)]'
          }`}
        >
          {toast.text}
        </div>
      )}

      {selectedTeam ? (
        <TeamDetailView
          team={selectedTeam}
          myAlbum={myAlbum}
          myCollection={myCollection}
          claimedRewardsMap={claimedRewardsMap}
          getDynamicCard={getDynamicCard}
          onBack={() => setSelectedTeamTag(null)}
          onPrevTeam={handlePrevTeam}
          onNextTeam={handleNextTeam}
          onClaimReward={handleClaimTeamReward}
          onInspectCard={setInspectedCard}
        />
      ) : (
        <div className="space-y-6">
          {/* En-tête */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#1A2234]">
            <div className="flex items-center gap-3">
              <h2 className="font-rajdhani text-3xl font-extrabold tracking-wide text-white m-0">
                COLLECTION
              </h2>

              <button
                onClick={() => setShowInfoModal(true)}
                className="w-7 h-7 rounded-full bg-[#141926] hover:bg-[#1E2638] border border-[#2B354C] hover:border-[#D4AF37] text-xs font-bold text-white/80 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-sm"
                title="Comment fonctionne la collection ?"
              >
                ?
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-text-faint">
              <div>
                Cartes : <span className="text-white font-bold font-mono text-sm">{overallStats.uniqueOwnedCount}</span>
                <span className="text-white/40 font-mono"> / {overallStats.totalCards}</span>
              </div>
              <div className="h-3 w-[1px] bg-[#222B40]" />
              <div>
                Équipes : <span className="text-white font-bold font-mono text-sm">{overallStats.completedTeams}</span>
                <span className="text-white/40 font-mono"> / {overallStats.totalTeams}</span>
              </div>
              <div className="h-3 w-[1px] bg-[#222B40]" />
              <div className="text-emerald-400 font-mono font-bold">
                $ {myEconomy}
              </div>
            </div>
          </div>

          {/* Filtres de ligues & recherche */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {LEAGUES.map((league) => (
                <button
                  key={league}
                  onClick={() => setSelectedLeague(league)}
                  className={`px-3 py-1.5 rounded-xl font-rajdhani font-bold text-xs uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap border ${
                    selectedLeague === league
                      ? 'bg-[#182030] text-white border-white/30 shadow-sm'
                      : 'bg-transparent text-text-faint border-transparent hover:text-white'
                  }`}
                >
                  {league}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une franchise..."
                className="w-full bg-[#0E121C] border border-[#1E2538] focus:border-[#D4AF37] rounded-lg px-3 py-1.5 text-xs text-white placeholder-text-faint/50 outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint hover:text-white text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Grille des Équipes */}
          {sortedAndFilteredTeams.length === 0 ? (
            <div className="p-16 text-center text-text-faint text-sm bg-[#0E121C] rounded-2xl border border-white/5">
              Aucune franchise ne correspond aux filtres.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-5">
              {sortedAndFilteredTeams.map((team) => {
                const progress = getTeamProgress(team.tag, myAlbum, myCollection);
                const diff = team.difficulty;
                const claimableMilestones = getClaimableTeamMilestones(team.tag, myAlbum, claimedRewardsMap, myCollection);
                const hasClaimableReward = claimableMilestones.length > 0;
                const isFullyClaimed = isTeamMilestoneClaimed(team.tag, 100, claimedRewardsMap);

                return (
                  <div
                    key={team.tag}
                    onClick={() => setSelectedTeamTag(team.tag)}
                    className={`group relative flex flex-col items-center justify-between rounded-2xl bg-gradient-to-b from-[#111624] via-[#0E121E] to-[#0A0D15] border p-4 sm:p-5 transition-all duration-200 cursor-pointer hover:-translate-y-1.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.7)] select-none min-h-[200px] ${
                      hasClaimableReward
                        ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)] ring-1 ring-amber-400/50'
                        : progress.isComplete
                        ? 'border-emerald-500/40 hover:border-emerald-400'
                        : 'border-[#1C2436] hover:border-[#303D58]'
                    }`}
                  >
                    <div className="w-full flex justify-end items-center h-4">
                      {isFullyClaimed ? <span className="text-emerald-400 text-xs font-bold">✓</span> : null}
                    </div>

                    <div className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 my-2">
                      <div
                        className="absolute inset-0 rounded-full opacity-10 pointer-events-none group-hover:opacity-25 transition-opacity"
                        style={{ background: `radial-gradient(circle, ${diff.color} 0%, transparent 70%)` }}
                      />
                      <img
                        src={team.logo}
                        alt=""
                        className="max-h-full max-w-full object-contain filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => { e.currentTarget.src = '/logo/lol.webp'; }}
                      />
                    </div>

                    <div className="w-full text-center my-1">
                      <div className="font-rajdhani text-sm sm:text-base font-bold text-white uppercase truncate tracking-wide group-hover:text-[#D4AF37] transition-colors">
                        {team.name}
                      </div>
                    </div>

                    <div className="w-full mt-2">
                      <div className="flex justify-between items-center text-[11px] font-mono font-semibold text-text-faint mb-1">
                        <span>{progress.ownedCount}/{progress.totalCount}</span>
                        <span>{progress.percentage}%</span>
                      </div>
                      <div className="w-full bg-black/60 h-1.5 rounded-full overflow-hidden border border-white/5">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${progress.percentage}%`,
                            background: progress.isComplete
                              ? '#10B981'
                              : 'linear-gradient(90deg, #3B82F6, #D4AF37)',
                          }}
                        />
                      </div>
                    </div>

                    <div className="w-full pt-2.5 mt-2 border-t border-white/10 flex items-center justify-center text-xs">
                      {hasClaimableReward ? (
                        <button
                          onClick={(e) => handleClaimTeamReward(team.tag, e)}
                          className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-rajdhani font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          Réclamer (+{diff.rewardCredits} $)
                        </button>
                      ) : isFullyClaimed ? (
                        <span className="text-emerald-400/80 font-mono text-xs">✓ Complétée</span>
                      ) : (
                        <span className="font-mono text-white/50 text-xs">+{diff.rewardCredits} $</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {showInfoModal && <CollectionInfoModal onClose={() => setShowInfoModal(false)} />}
      <CardInspectModal card={inspectedCard} onClose={() => setInspectedCard(null)} />
    </div>
  );
}
