import React, { useEffect, useState } from 'react';
import { socket } from '../../../api/socket';
import BoostersSection from './shop/BoostersSection';
import TradeUpSection from './shop/TradeUpSection';
import SponsorSection from './shop/SponsorSection';
import SkinRevealModal from './shop/SkinRevealModal';

export { RarityStar } from './shop/BoosterPackPouch';

const SHOP_SUBTABS = [
  { id: 'boosters', label: 'Boosters' },
  { id: 'tradeup', label: 'Trade-Up' },
  { id: 'sponsors', label: 'Sponsors' },
];

export default function ShopTab({
  state = {},
  myId = '',
  myEconomy = 0,
  isReady = false,
  hasStarter = true,
  myCollection = {},
  myLineup = {},
}) {
  const [subTab, setSubTab] = useState('boosters');
  const [openedSkinData, setOpenedSkinData] = useState(null);

  useEffect(() => {
    const handleSkinOpened = (data) => setOpenedSkinData(data);
    socket.on('skin-pack-opened', handleSkinOpened);
    return () => {
      socket.off('skin-pack-opened', handleSkinOpened);
    };
  }, []);

  const isPackOpening = Boolean(
    (state.lastOpenedPack?.[myId] && state.lastOpenedPack[myId].length > 0) ||
    (state.pendingPackResults?.[myId] && state.pendingPackResults[myId].length > 0)
  );

  const handleBuyPack = (packId, price) => {
    if (isReady || isPackOpening || myEconomy < price) return;
    socket.emit('buy-pack', packId);
  };

  const handleOpenBonusPack = (packKey) => {
    if (isReady || isPackOpening) return;
    socket.emit('open-bonus-pack', packKey);
  };

  const handleEquipSkin = (skinId) => {
    socket.emit('equip-skin', skinId);
  };

  return (
    <div className="space-y-8 animate-[fadeIn_0.2s]">
      {/* Navigation principale & Trésorerie */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#1E2538]">
        <div className="flex items-center gap-2 bg-[#0C0F17] p-1.5 rounded-2xl border border-[#1A2234]">
          {SHOP_SUBTABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`px-6 py-2.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all cursor-pointer ${
                subTab === tab.id
                  ? 'bg-white text-black shadow-lg shadow-white/10'
                  : 'text-text-faint hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 bg-[#0F1422] border border-[#222C44] px-6 py-2.5 rounded-2xl">
          <span className="text-text-faint text-xs font-bold uppercase tracking-wider">Trésorerie</span>
          <span className="font-mono text-xl font-black text-emerald-400">
            💲 {myEconomy.toLocaleString('fr-FR')}
          </span>
        </div>
      </div>

      {subTab === 'boosters' && (
        <BoostersSection
          myEconomy={myEconomy}
          isReady={isReady}
          isPackOpening={isPackOpening}
          hasStarter={hasStarter}
          bonusPacks={state.bonusPacks?.[myId]}
          onBuyPack={handleBuyPack}
          onOpenBonusPack={handleOpenBonusPack}
        />
      )}

      {subTab === 'tradeup' && (
        <TradeUpSection
          tradeUpBank={state.tradeUpBank?.[myId]}
          myCollection={myCollection}
          myLineup={myLineup}
          isReady={isReady}
        />
      )}

      {subTab === 'sponsors' && (
        <SponsorSection
          activeContract={state.activeContracts?.[myId] || null}
          offeringsData={state.sponsorOfferings?.[myId] || null}
          eventIndex={state.eventIndex}
          isReady={isReady}
        />
      )}

      {openedSkinData && (
        <SkinRevealModal
          data={openedSkinData}
          onClose={() => setOpenedSkinData(null)}
          onEquip={handleEquipSkin}
          myTeam={state.participants?.find(p => p.id === myId)}
        />
      )}
    </div>
  );
}
