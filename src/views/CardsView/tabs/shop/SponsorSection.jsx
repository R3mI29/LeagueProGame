import React, { useMemo, useState } from 'react';
import { socket } from '../../../../api/socket';
import { SPONSOR_CONTRACTS } from '../../../../constants/sponsorContracts';

export default function SponsorSection({
  activeContract,
  offeringsData,
  eventIndex,
  isReady,
}) {
  const [showConfirmAbandon, setShowConfirmAbandon] = useState(false);

  const offeringsList = useMemo(() => {
    if (offeringsData?.contractIds && Array.isArray(offeringsData.contractIds)) {
      return offeringsData.contractIds
        .map(id => SPONSOR_CONTRACTS.find(c => c.id === id))
        .filter(Boolean);
    }
    return SPONSOR_CONTRACTS.slice(0, 3);
  }, [offeringsData]);

  const remainingTournamentsUntilRefresh = useMemo(() => {
    const currentEvent = eventIndex || 0;
    const refreshEvent = offeringsData?.refreshAtEvent ?? (currentEvent + 3);
    return Math.max(1, refreshEvent - currentEvent);
  }, [offeringsData, eventIndex]);

  const handleSignContract = (contractId) => {
    if (isReady) return;
    socket.emit('sign-sponsor-contract', contractId);
  };

  const handleAbandonContract = () => {
    if (isReady || !activeContract) return;
    socket.emit('abandon-sponsor-contract');
    setShowConfirmAbandon(false);
  };

  return (
    <div className="space-y-8">
      {activeContract ? (
        <div className="p-8 sm:p-12 rounded-3xl bg-[#0C101C] border border-[#232F4C] shadow-2xl space-y-8 animate-[fadeIn_0.3s]">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/10">
            <div className="flex items-center gap-8">
              <img
                src={activeContract.logo}
                alt={activeContract.brandName}
                className="h-20 sm:h-24 w-auto max-w-[240px] object-contain filter drop-shadow-xl"
              />
              <div>
                <span className="px-3 py-1 rounded-full bg-amber-400 text-black text-xs font-black uppercase tracking-wider inline-block mb-2">
                  Contrat Actif
                </span>
                <h2 className="font-rajdhani font-black text-3xl sm:text-4xl text-white uppercase tracking-wide m-0">
                  {activeContract.title}
                </h2>
              </div>
            </div>

            <div className="bg-[#13192B] border border-[#2A3758] px-6 py-3 rounded-2xl">
              <span className="font-mono text-lg font-black text-amber-400">
                {activeContract.remainingEvents} tournoi{activeContract.remainingEvents > 1 ? 's' : ''} restant{activeContract.remainingEvents > 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="p-8 rounded-2xl bg-[#111726] border border-white/5 space-y-2">
            <div className="text-xs font-mono uppercase tracking-widest text-text-faint font-bold">
              Mission
            </div>
            <p className="text-xl sm:text-2xl text-white font-bold leading-relaxed m-0">
              {activeContract.conditionText}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-500/40 space-y-1">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                Récompense
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-black text-white">
                {activeContract.reward?.description || `+${activeContract.reward?.credits} 💲`}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-red-950/20 border border-red-500/40 space-y-1">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-red-400">
                Pénalité échec
              </div>
              <div className="font-mono text-3xl font-black text-red-400">
                -{activeContract.malus} 💲
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end border-t border-white/5">
            {!showConfirmAbandon ? (
              <button
                onClick={() => setShowConfirmAbandon(true)}
                disabled={isReady}
                className="px-6 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-rajdhani font-bold text-sm uppercase cursor-pointer transition-all"
              >
                Résilier le contrat
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm text-red-400 font-mono font-bold">
                  Confirmer (-{activeContract.malus} 💲) ?
                </span>
                <button
                  onClick={handleAbandonContract}
                  className="px-5 py-2.5 rounded-xl bg-red-500 text-white font-rajdhani font-bold text-sm uppercase cursor-pointer"
                >
                  Oui, résilier
                </button>
                <button
                  onClick={() => setShowConfirmAbandon(false)}
                  className="px-5 py-2.5 rounded-xl bg-white/10 text-white text-sm font-bold cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0B0F19] border border-[#1A233A]">
            <h3 className="font-rajdhani font-black text-xl text-white uppercase tracking-wide m-0">
              Offres de Sponsoring
            </h3>
            <div className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white/80">
              Renouvellement dans : <strong className="text-amber-400">{remainingTournamentsUntilRefresh}</strong> tournoi{remainingTournamentsUntilRefresh > 1 ? 's' : ''}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {offeringsList.map(contract => (
              <div
                key={contract.id}
                className="flex flex-col justify-between p-8 rounded-3xl bg-[#0B0F19] border border-[#1A233A] hover:border-[#38486F] transition-all duration-300 shadow-2xl space-y-6"
              >
                <div>
                  <div className="h-16 flex items-center mb-4">
                    <img
                      src={contract.logo}
                      alt={contract.brandName}
                      className="h-14 w-auto max-w-[180px] object-contain filter drop-shadow"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="font-rajdhani font-black text-2xl text-white uppercase tracking-wide m-0">
                      {contract.title}
                    </h4>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold uppercase ${
                        contract.difficulty === 'easy'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : contract.difficulty === 'medium'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {contract.difficulty === 'easy' ? 'Facile' : contract.difficulty === 'medium' ? 'Moyen' : 'Difficile'}
                    </span>
                  </div>

                  <p className="text-white/90 text-sm leading-relaxed font-medium min-h-[48px]">
                    {contract.conditionText}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 space-y-4">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-emerald-400 font-bold text-sm">
                      {contract.reward?.description || `+${contract.reward?.credits} 💲`}
                    </span>
                    <span className="text-red-400 font-bold text-sm">
                      -{contract.malus} 💲
                    </span>
                  </div>

                  <button
                    onClick={() => handleSignContract(contract.id)}
                    disabled={isReady}
                    className="w-full py-3.5 rounded-xl bg-white text-black hover:bg-emerald-400 font-rajdhani font-black text-sm uppercase tracking-wider transition-all cursor-pointer shadow-md"
                  >
                    Signer le contrat
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
