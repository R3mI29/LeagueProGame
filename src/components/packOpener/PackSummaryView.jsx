import React from 'react';
import { getCardByIdFromPool } from '../../constants/cardPlayers';
import CardIllustration from '../CardIllustration';

export default function PackSummaryView({ sortedCardIds, isMobileDevice, onClose }) {
  return (
    <div className="flex flex-col items-center animate-[fadeIn_0.4s] w-full max-w-[1200px] px-4 py-8 overflow-y-auto max-h-[92vh]">
      <div className="text-[22px] sm:text-[26px] text-[#FFB020] mb-6 sm:mb-10 font-rajdhani font-bold tracking-[2px] text-center">
        RÉCAPITULATIF DU PACK
      </div>
      <div className="flex gap-3 sm:gap-5 flex-wrap justify-center">
        {sortedCardIds.map((item, index) => {
          const card = getCardByIdFromPool(item.id || item);
          return (
            <div key={index} className="flex flex-col items-center gap-2.5 animate-[fadeIn_0.4s]" style={{ animationDelay: `${index * 0.1}s` }}>
              {card && <CardIllustration card={card} width={130} />}
            </div>
          );
        })}
      </div>
      <button
        onClick={onClose}
        className="mt-8 sm:mt-14 bg-[#4CE0D2] text-[#0A0E14] py-3.5 px-7 rounded text-[15px] font-bold font-rajdhani tracking-wider transition-transform active:scale-95 shadow-[0_4px_15px_rgba(76,224,210,0.3)] cursor-pointer"
      >
        AJOUTER À LA COLLECTION
      </button>
      <div className="mt-3 text-white/40 text-xs font-rajdhani uppercase tracking-widest text-center">
        {isMobileDevice ? 'Touchez le bouton pour valider' : 'Appuyez sur ESPACE ou cliquez pour valider'}
      </div>
    </div>
  );
}
