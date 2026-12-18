import React from 'react';
import CardIllustration from '../../../../components/CardIllustration';

export function CollectionInfoModal({ onClose }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-[fadeIn_0.15s]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl border border-white/15 bg-gradient-to-b from-[#111524] to-[#0A0D15] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-rajdhani text-xl font-bold uppercase tracking-wide text-white m-0">
            Guide de la Collection
          </h3>
          <button
            onClick={onClose}
            className="text-text-faint hover:text-white text-base font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 text-xs leading-relaxed text-text-faint">
          <div>
            <h4 className="font-rajdhani font-bold text-sm text-[#D4AF37] uppercase m-0 mb-1">
              1. Rangement Automatique & Gratuit
            </h4>
            <p className="m-0">
              Chaque nouvelle carte obtenue rejoint <strong>automatiquement</strong> votre collection permanente sans déduire aucune année de contrat.
            </p>
          </div>

          <div>
            <h4 className="font-rajdhani font-bold text-sm text-emerald-400 uppercase m-0 mb-1">
              2. Conservation Définitive
            </h4>
            <p className="m-0">
              Une carte découverte reste <strong>scellée pour toujours</strong> dans l'album, même si ses contrats actifs expirent.
            </p>
          </div>

          <div>
            <h4 className="font-rajdhani font-bold text-sm text-[#38BDF8] uppercase m-0 mb-1">
              3. Récompense de Finition (100%)
            </h4>
            <p className="m-0">
              Réunissez tous les joueurs d'une franchise pour débloquer sa récompense (jusqu'à 1 200 $ pour les plus grandes équipes), calculée selon le nombre de cartes et leur rareté.
            </p>
          </div>

          <div>
            <h4 className="font-rajdhani font-bold text-sm text-[#4CE0D2] uppercase m-0 mb-1">
              4. Cartes Multi-Équipes
            </h4>
            <p className="m-0">
              Une carte représentant plusieurs équipes s'enregistre simultanément dans toutes ses franchises associées.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-rajdhani font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
        >
          Fermer
        </button>
      </div>
    </div>
  );
}

export function CardInspectModal({ card, onClose }) {
  if (!card) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-[fadeIn_0.15s]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative rounded-2xl border border-white/15 bg-[#0E121E] p-6 shadow-2xl flex flex-col items-center gap-4 max-w-xs"
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-text-faint hover:text-white text-base font-bold cursor-pointer"
        >
          ✕
        </button>

        <CardIllustration card={card} width={180} />

        <div className="text-center w-full">
          <div className="text-xs font-semibold text-emerald-400">
            Inscrite à vie dans votre collection
          </div>
        </div>
      </div>
    </div>
  );
}
