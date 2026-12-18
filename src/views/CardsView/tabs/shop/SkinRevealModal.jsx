import React from 'react';
import { SKINS, SKIN_BY_ID } from '../../../../constants/teamSkins';
import { RarityStar } from './BoosterPackPouch';

export default function SkinRevealModal({ data, onClose, onEquip, myTeam }) {
  if (!data) return null;
  const isCompensation = data.compensation;
  const skin = SKIN_BY_ID[data.skinId] || SKINS.find(s => s.id === data.skinId);

  const teamLogo = myTeam?.logo ? (myTeam.logo.startsWith('/') ? myTeam.logo : `/${myTeam.logo}`) : null;
  const teamName = myTeam?.name || 'Votre Équipe';
  const teamTag = myTeam?.tag || 'TAG';

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-[fadeIn_0.25s_ease-out]">
      <div className="relative w-full max-w-md rounded-3xl bg-[#0D0B18] border border-purple-500/50 p-8 shadow-[0_0_80px_rgba(168,85,247,0.35)] flex flex-col items-center text-center space-y-6">
        <div className="absolute -top-24 w-72 h-72 rounded-full bg-purple-600/30 blur-3xl pointer-events-none" />

        {skin && (
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono font-bold text-white/80 uppercase">
              <RarityStar rarity={skin.rarity} size={18} glow={true} />
              <span>Skin {skin.rarity}</span>
            </div>
            <h3 className="font-rajdhani font-black text-3xl sm:text-4xl uppercase tracking-wider text-white pt-2 drop-shadow-md">
              {skin.name}
            </h3>
          </div>
        )}

        {skin && (
          <div
            className="w-full max-w-xs p-6 rounded-2xl flex flex-col items-center justify-center space-y-3 relative overflow-hidden transition-all shadow-2xl"
            style={skin.frame || { background: '#111827', borderColor: '#374151' }}
          >
            {teamLogo ? (
              <img
                src={teamLogo}
                alt={teamName}
                className="w-20 h-20 object-contain filter drop-shadow-[0_0_14px_rgba(255,255,255,0.6)]"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-white/10 border border-white/20 flex items-center justify-center font-rajdhani font-black text-2xl text-white">
                {teamTag}
              </div>
            )}
            <div className="text-center">
              <div className="font-rajdhani font-black text-xl text-white uppercase tracking-wider drop-shadow">
                {teamName}
              </div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-white/70 font-bold">
                [{teamTag}]
              </div>
            </div>
          </div>
        )}

        {isCompensation ? (
          <div className="space-y-3 w-full">
            <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 space-y-1">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                Doublon déjà possédé
              </div>
              <div className="text-xs text-white/80">
                Vous possédez déjà ce skin. Compensation financière accordée :
              </div>
              <div className="font-mono text-3xl font-black text-emerald-400 pt-1">
                +{data.credits} 💲
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3.5 rounded-2xl bg-white text-black font-rajdhani font-black text-base uppercase tracking-wider hover:bg-emerald-400 transition-all cursor-pointer shadow-lg"
            >
              Récupérer la Récompense
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => {
                if (skin) onEquip(skin.id);
                onClose();
              }}
              className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-rajdhani font-black text-base uppercase tracking-wider cursor-pointer shadow-lg shadow-purple-500/30 transition-all hover:scale-[1.02]"
            >
              Équiper Maintenant
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-rajdhani font-black text-base uppercase tracking-wider cursor-pointer transition-all"
            >
              Fermer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
