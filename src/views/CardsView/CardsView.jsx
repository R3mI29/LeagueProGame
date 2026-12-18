import { useState } from 'react';
import { socket } from '../../api/socket';
import { ORDERED_ROLES } from '../../constants/roles';
import { getCardByIdFromPool } from '../../constants/cardPlayers';

import RosterTab from './tabs/RosterTab';
import CollectionTab from './tabs/CollectionTab';
import ShopTab from './tabs/ShopTab';
import HallOfFameTab from './tabs/HallOfFameTab';
import SkinsTab from './tabs/SkinsTab';
import { getOverallCollectionStats } from '../../constants/collectionConfig';

export default function CardsView({ state, setLineupCard, toggleLineupReady }) {
  const myId = socket.id;
  const [activeTab, setActiveTab] = useState('roster');

  const getDynamicCard = (cardId) => {
    const card = getCardByIdFromPool(cardId);
    if (!card) return null;
    const dynamicCard = { ...card };

    if (dynamicCard.id.toLowerCase().includes('caliste') && dynamicCard.rarity === 'WANTED') {
      const played = state.cardStats?.[myId]?.[dynamicCard.id] || 0;
      if (dynamicCard.overall !== undefined) dynamicCard.overall += played;
      if (dynamicCard.rating !== undefined) dynamicCard.rating += played;
    }
    return dynamicCard;
  };

  const myCollection = state.cardCollections?.[myId] || {};
  const myAlbum = state.collectionAlbum?.[myId] || {};
  const myLineup = state.activeLineups?.[myId] || {};
  const myEconomy = state.economy?.[myId] || 0;
  const isReady = state.readyPlayers.includes(myId);
  const lineupComplete = ORDERED_ROLES.every((role) => myLineup[role]);
  const hasStarter = state.starterPackClaimed?.[myId];

  const teamPower =
    ORDERED_ROLES.reduce((total, role) => {
      const card = getDynamicCard(myLineup[role]);
      return total + (card ? card.overall || card.rating || 80 : 0);
    }, 0) / 5;

  const sortedLeaderboard = [...(state.participants || [])].sort((a, b) => {
    const ptsA = state.seasonScores?.[a.id]?.points || 0;
    const ptsB = state.seasonScores?.[b.id]?.points || 0;
    if (ptsB !== ptsA) return ptsB - ptsA;
    const titlesA = state.seasonScores?.[a.id]?.titles || 0;
    const titlesB = state.seasonScores?.[b.id]?.titles || 0;
    return titlesB - titlesA;
  });

  const handleToggleReady = () => {
    if (!isReady) setActiveTab('roster');
    toggleLineupReady();
  };

  const collectionStats = getOverallCollectionStats(myAlbum, state, myId, myCollection);
  const collectionBadge = collectionStats.unclaimedCount > 0 ? collectionStats.unclaimedCount : null;

  const tabs = [
    { id: 'roster', label: 'Équipe' },
    { id: 'collection', label: 'Collection', badge: collectionBadge },
    { id: 'shop', label: 'Boutique' },
    { id: 'skins', label: 'Casier' },
    { id: 'halloffame', label: 'Classement' },
  ];

  return (
    <div className="min-h-screen bg-[#080A10] text-[#F0F2F5] font-sans py-6 sm:py-9 px-3 sm:px-6 w-full max-w-full overflow-x-hidden">
      <div className="max-w-[1240px] mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-4 sm:pb-5 mb-6 sm:mb-8 w-full">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl sm:text-3xl m-0 font-bold tracking-tight text-white">
              Circuit <span className="text-[#D4AF37]">Pro</span>
            </h1>
            <span className="text-white/45 text-sm font-medium">
              Année {state.year || 1}
            </span>
          </div>

          <div className="flex gap-1 sm:gap-2 overflow-x-auto max-w-full pb-1 md:pb-0 w-full md:w-auto scrollbar-none">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  if (!isReady || tab.id === 'roster') setActiveTab(tab.id);
                }}
                disabled={isReady && tab.id !== 'roster'}
                className={`bg-transparent pb-2.5 px-3 sm:px-4 text-sm font-semibold transition-colors border-b-2 shrink-0 whitespace-nowrap flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'text-white border-[#D4AF37]'
                    : 'text-white/50 hover:text-white/80 border-transparent'
                } ${isReady && tab.id !== 'roster' ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-black text-xs font-bold leading-none">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {state.lastRankingRewards?.[myId] && (
          <div className="mb-6 px-4 py-3.5 rounded-xl border border-emerald-500/35 bg-emerald-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-white/90 m-0">
              <span className="font-semibold text-emerald-300">
                Fin de Saison {state.lastRankingRewards[myId].year} (#{state.lastRankingRewards[myId].rank})
              </span>{' '}
              — {state.lastRankingRewards[myId].rewardLabel}
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('shop')}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-black font-semibold text-xs cursor-pointer shrink-0"
            >
              Voir la boutique
            </button>
          </div>
        )}

        {state.lastZeusBonuses?.[myId]?.bonus > 0 && (
          <div className="mb-6 px-4 py-3.5 rounded-xl border border-amber-500/35 bg-amber-950/20 flex items-center justify-between">
            <p className="text-sm text-white/90 m-0">
              <span className="font-semibold text-amber-300">Bonus Zeus (+20%)</span> — +{state.lastZeusBonuses[myId].bonus} $ ajoutés à vos gains ({state.lastZeusBonuses[myId].total} $ au total).
            </p>
          </div>
        )}

        {activeTab === 'roster' && (
          <RosterTab
            myId={myId}
            isReady={isReady}
            myLineup={myLineup}
            myCollection={myCollection}
            myEconomy={myEconomy}
            getDynamicCard={getDynamicCard}
            setLineupCard={setLineupCard}
            setActiveTab={setActiveTab}
            toggleLineupReady={handleToggleReady}
            lineupComplete={lineupComplete}
            teamPower={teamPower}
            state={state}
          />
        )}

        {activeTab === 'collection' && (
          <CollectionTab
            state={state}
            myId={myId}
            myCollection={myCollection}
            myAlbum={myAlbum}
            myEconomy={myEconomy}
            getDynamicCard={getDynamicCard}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'skins' && <SkinsTab state={state} myId={myId} />}

        {activeTab === 'shop' && (
          <ShopTab
            state={state}
            myId={myId}
            myEconomy={myEconomy}
            isReady={isReady}
            hasStarter={hasStarter}
            myCollection={myCollection}
            myLineup={myLineup}
          />
        )}

        {activeTab === 'halloffame' && (
          <HallOfFameTab
            state={state}
            myId={myId}
            sortedLeaderboard={sortedLeaderboard}
            seasonScores={state.seasonScores}
          />
        )}
      </div>
    </div>
  );
}
