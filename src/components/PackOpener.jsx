import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  RARITY_ORDER,
  getCardByIdFromPool,
  getCardTeamTags,
  getCardTeamDisplay,
} from '../constants/cardPlayers';
import { getTeamInfo } from '../constants/teams';
import CardIllustration from './CardIllustration';
import ScreenShatterReveal from './packOpener/ScreenShatterReveal';
import WantedWalkoutCinematic from './packOpener/WantedWalkoutCinematic';
import PackSummaryView from './packOpener/PackSummaryView';
import './packOpener/packOpenerKeyframes.css';

const ROLE_IMAGE_MAP = {
  Top: 'Top.webp',
  Jungle: 'Jungle.webp',
  Mid: 'Midlane.webp',
  ADC: 'Botlane.webp',
  Support: 'Support.webp',
};

const RARITY_GLOW_COLORS = {
  Commune: 'rgba(139, 155, 180, 0.3)',
  Rare: 'rgba(0, 229, 255, 0.5)',
  'Épique': 'rgba(255, 51, 102, 0.6)',
  'Légendaire': 'rgba(255, 215, 0, 0.8)',
  'Légende de club': 'rgba(245, 158, 11, 0.9)',
  WANTED: 'rgba(255, 255, 255, 1)',
};

const WALKOUT_RARITIES = ['Épique', 'Légendaire', 'WANTED', 'Légende de club', 'SECRET'];

function getRoleImage(role) {
  return `/roles/${ROLE_IMAGE_MAP[role] || 'Midlane.webp'}`;
}

function getLeagueImage(league) {
  return `/leagues/${league.toLowerCase()}.webp`;
}

export default function PackOpener({ cardIds, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const [revealStep, setRevealStep] = useState(0);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [isCracking, setIsCracking] = useState(false);
  const [videoWatched, setVideoWatched] = useState(false);
  const [hadVideoTransition, setHadVideoTransition] = useState(false);
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const videoRef = useRef(null);
  const summaryReadyTimeRef = useRef(0);

  const sortedCardIds = useMemo(() => {
    if (!Array.isArray(cardIds)) return [];
    return [...cardIds].sort((itemA, itemB) => {
      const cardA = getCardByIdFromPool(itemA?.id || itemA);
      const cardB = getCardByIdFromPool(itemB?.id || itemB);
      if (!cardA || !cardB) return 0;
      const rarityA = RARITY_ORDER[cardA.rarity] ?? 0;
      const rarityB = RARITY_ORDER[cardB.rarity] ?? 0;
      if (rarityA !== rarityB) return rarityA - rarityB;
      const ratingA = Number(cardA.overall || cardA.rating || 0);
      const ratingB = Number(cardB.overall || cardB.rating || 0);
      return ratingA - ratingB;
    });
  }, [cardIds]);

  const showSummary = currentIndex >= sortedCardIds.length;
  const currentItem = !showSummary ? sortedCardIds[currentIndex] : null;
  const currentCardId = currentItem?.id || currentItem;
  const currentCard = getCardByIdFromPool(currentCardId);

  const cardVideo = currentCard?.video || null;
  const hasVideo = Boolean(cardVideo);
  const isWalkout = Boolean(hasVideo || (currentCard && WALKOUT_RARITIES.includes(currentCard.rarity)));
  const finalStep = currentCard?.rarity === 'WANTED' ? 6 : 5;
  const effectiveRevealStep = !isWalkout ? finalStep : revealStep;

  useEffect(() => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }, []);

  useEffect(() => {
    if (showSummary) {
      summaryReadyTimeRef.current = Date.now() + 400;
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }
  }, [showSummary]);

  useEffect(() => {
    const checkMobile = () => {
      const isTouch = typeof window !== 'undefined' && (
        'ontouchstart' in window ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
        window.matchMedia('(max-width: 768px)').matches ||
        window.matchMedia('(pointer: coarse)').matches
      );
      setIsMobileDevice(Boolean(isTouch));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const playCardVideo = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.volume = 1;
    v.muted = false;
    v.play().catch(() => {
      if (videoRef.current) {
        videoRef.current.muted = true;
        videoRef.current.play();
      }
    });
  }, []);

  const finishVideo = useCallback((wasPlayed = false) => {
    setIsPlayingVideo(false);
    setIsCracking(false);
    setVideoWatched(true);
    if (wasPlayed) {
      setHadVideoTransition(true);
    }
    setRevealStep(currentCard?.videoTiming === 'start' ? 1 : (currentCard?.rarity === 'WANTED' ? 5 : finalStep));
  }, [currentCard, finalStep]);

  const advanceToNextCard = useCallback(() => {
    setCurrentIndex(prev => prev + 1);
    setRevealStep(0);
    setVideoWatched(false);
    setIsPlayingVideo(false);
    setIsCracking(false);
    setHadVideoTransition(false);
  }, []);

  const handleSkip = useCallback(() => {
    if (isPlayingVideo) {
      finishVideo(true);
      return;
    }

    if (isCracking) {
      setIsCracking(false);
      setIsPlayingVideo(true);
      playCardVideo();
      return;
    }

    if (hasVideo && !videoWatched) {
      setRevealStep(4);
      setIsCracking(true);
      return;
    }

    if (effectiveRevealStep < finalStep) {
      setRevealStep(finalStep);
    }
  }, [isPlayingVideo, isCracking, hasVideo, videoWatched, effectiveRevealStep, finalStep, finishVideo, playCardVideo]);

  // Sécurité : si la vidéo ne se charge pas ou plante, on passe directement
  useEffect(() => {
    if (!isPlayingVideo) return;
    const timeout = setTimeout(() => {
      if (videoRef.current && (videoRef.current.error || videoRef.current.readyState === 0)) {
        finishVideo(false);
      }
    }, 1200);
    return () => clearTimeout(timeout);
  }, [isPlayingVideo, finishVideo]);

  useEffect(() => {
    if (isPlayingVideo && videoRef.current) {
      videoRef.current.volume = 1;
      videoRef.current.muted = false;
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {
          if (videoRef.current) {
            videoRef.current.muted = true;
            videoRef.current.play();
          }
        });
      }
    }
  }, [isPlayingVideo]);

  // Progression automatique des étapes de walkout
  useEffect(() => {
    if (showSummary || isClosing || !currentCard || !isWalkout || isPlayingVideo || isCracking) return;
    if (effectiveRevealStep >= finalStep) return;

    if (effectiveRevealStep === 0 && hasVideo && !videoWatched && currentCard.videoTiming === 'start') {
      const timer = setTimeout(() => setIsPlayingVideo(true), 0);
      return () => clearTimeout(timer);
    }

    if (effectiveRevealStep === 4 && hasVideo && !videoWatched && currentCard.videoTiming !== 'start') {
      const timer = setTimeout(() => setIsCracking(true), 0);
      return () => clearTimeout(timer);
    }

    if (effectiveRevealStep === 4 && hasVideo && !videoWatched) return;

    const delay = (effectiveRevealStep === 5 && currentCard.rarity === 'WANTED') ? 20000 : 1300;
    const timer = setTimeout(() => {
      setRevealStep(prev => prev + 1);
    }, delay);

    return () => clearTimeout(timer);
  }, [effectiveRevealStep, showSummary, isClosing, currentCard, isWalkout, finalStep, isPlayingVideo, isCracking, videoWatched, hasVideo]);

  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    onClose();
  }, [isClosing, onClose]);

  const isAnimationRunning = isCracking || isPlayingVideo || (hasVideo && !videoWatched) || effectiveRevealStep < finalStep;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat || isClosing) return;

        if (showSummary) {
          if (Date.now() >= summaryReadyTimeRef.current) {
            handleClose();
          }
          return;
        }

        if (isAnimationRunning) {
          handleSkip();
        } else {
          advanceToNextCard();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [showSummary, isClosing, isAnimationRunning, handleSkip, handleClose, advanceToNextCard]);

  if (!cardIds || cardIds.length === 0 || isClosing) return null;

  const handleNext = () => {
    if (showSummary) return;

    if (!isMobileDevice && isAnimationRunning) return;
    if (isMobileDevice && isAnimationRunning) {
      handleSkip();
      return;
    }

    if (effectiveRevealStep >= finalStep) {
      advanceToNextCard();
    }
  };

  const natCode = currentCard?.nationality || 'kr';
  const roleName = currentCard?.role || 'Mid';
  const leagueName = currentCard?.league || 'LCK';
  const cardTeamTags = getCardTeamTags(currentCard);
  const primaryTag = cardTeamTags.length > 0 ? cardTeamTags[0] : currentCard?.teamTag;
  const teamInfo = getTeamInfo(primaryTag) || { tag: 'T1', logo: '/equipes/t1.webp' };
  const teamsDisplay = getCardTeamDisplay(currentCard) || currentCard?.teamTag || '';
  const themeColor = currentCard?.themeColor || '#D4AF37';
  const glowColor = effectiveRevealStep >= finalStep
    ? (RARITY_GLOW_COLORS[currentCard?.rarity] || 'rgba(255, 255, 255, 0.05)')
    : 'rgba(255, 255, 255, 0.05)';

  return (
    <div
      onClick={showSummary ? undefined : handleNext}
      className={`fixed inset-0 bg-[#050508]/98 backdrop-blur-xl z-[10000] flex flex-col items-center justify-center font-sans overflow-hidden ${
        showSummary || isAnimationRunning ? 'cursor-default' : 'cursor-pointer'
      }`}
      style={{ '--theme-color': themeColor }}
    >
      {/* Lecteur vidéo walkout */}
      {(isCracking || isPlayingVideo) && cardVideo && (
        <div
          className={`fixed inset-0 bg-black flex items-center justify-center select-none ${
            isPlayingVideo ? 'z-[9999] cursor-pointer pointer-events-auto' : 'z-[9990] pointer-events-none'
          }`}
          onClick={isPlayingVideo ? () => { if (isMobileDevice) finishVideo(true); } : undefined}
        >
          <video
            ref={videoRef}
            src={cardVideo}
            playsInline
            className="w-full h-full object-contain pointer-events-none"
            onEnded={() => finishVideo(true)}
            onError={() => finishVideo(false)}
          />
          {isPlayingVideo && (
            <div className="absolute bottom-8 right-8 z-50 flex items-center gap-3 pointer-events-auto">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  finishVideo(true);
                }}
                className="text-white/70 hover:text-white font-rajdhani text-xs tracking-[2px] uppercase bg-black/70 hover:bg-black/90 px-4 py-2 rounded-full border border-white/15 hover:border-white/30 backdrop-blur-md cursor-pointer transition-all"
              >
                {isMobileDevice ? 'Passer la vidéo (Touchez) ⏭' : 'Passer la vidéo (ESPACE ou Clic) ⏭'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bouton Passer dédié mobile */}
      {isMobileDevice && !showSummary && isAnimationRunning && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="fixed top-4 right-4 z-[10005] bg-black/85 hover:bg-black text-[#D4AF37] border border-[#D4AF37]/60 px-4 py-2 rounded-full font-rajdhani text-xs font-bold tracking-widest uppercase shadow-[0_0_15px_rgba(212,175,55,0.3)] backdrop-blur-md flex items-center gap-2 pointer-events-auto cursor-pointer"
        >
          <span>⏭</span>
          <span>Passer</span>
        </button>
      )}

      {showSummary ? (
        <PackSummaryView
          sortedCardIds={sortedCardIds}
          isMobileDevice={isMobileDevice}
          onClose={handleClose}
        />
      ) : isCracking ? (
        <ScreenShatterReveal
          onStartVideo={playCardVideo}
          onShatterComplete={() => {
            setIsCracking(false);
            setIsPlayingVideo(true);
          }}
        >
          <div className="relative flex flex-col items-center justify-center w-full h-full select-none">
            <div className="absolute top-10 text-lg text-text-muted font-rajdhani tracking-[2px] font-bold z-50">
              CARTE {currentIndex + 1} / {sortedCardIds.length}
            </div>
            <div
              className="absolute w-[600px] h-[600px] rounded-full blur-[150px] -z-10 transition-colors duration-500"
              style={{ backgroundColor: glowColor }}
            />
            <div className="relative flex items-center justify-center w-full h-[500px] px-6">
              <img
                src={teamInfo.logo}
                alt={teamInfo.name || teamInfo.tag || 'Club'}
                className="w-[300px] max-h-[300px] object-contain drop-shadow-[0_0_30px_rgba(255,255,255,0.2)] animate-[popInStay_0.4s_ease-out_both]"
              />
            </div>
            <div className="absolute bottom-10 text-white/30 text-xs sm:text-sm font-rajdhani tracking-widest uppercase z-50 text-center px-4">
              {isMobileDevice
                ? "Touchez l'écran ou « Passer » pour passer l'animation"
                : "Appuyez sur ESPACE pour passer l'animation"}
            </div>
          </div>
        </ScreenShatterReveal>
      ) : (
        <div className="relative flex flex-col items-center justify-center w-full h-full">
          <div className="absolute top-10 text-lg text-text-muted font-rajdhani tracking-[2px] font-bold z-50">
            CARTE {currentIndex + 1} / {sortedCardIds.length}
          </div>

          <div
            className="absolute w-[600px] h-[600px] rounded-full blur-[150px] -z-10 transition-colors duration-500"
            style={{ backgroundColor: glowColor }}
          />

          <div className="relative flex flex-col items-center justify-center w-full h-[500px]">
            {/* Étapes 1 à 4 : Indices */}
            {effectiveRevealStep >= 1 && effectiveRevealStep < 5 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                {effectiveRevealStep === 1 && (
                  <img
                    src={`https://flagcdn.com/w320/${natCode.toLowerCase()}.png`}
                    alt="Country"
                    className="w-[300px] object-cover rounded-xl shadow-[0_0_30px_rgba(255,255,255,0.1)] animate-[popAndFade_1.2s_both]"
                  />
                )}
                {effectiveRevealStep === 2 && (
                  <img
                    src={getLeagueImage(leagueName)}
                    alt={leagueName}
                    className="w-[280px] object-contain drop-shadow-[0_0_30px_rgba(255,255,255,0.2)] animate-[popAndFade_1.2s_both]"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
                {effectiveRevealStep === 3 && (
                  <img
                    src={getRoleImage(roleName)}
                    alt={roleName}
                    className="h-[250px] object-contain drop-shadow-[0_0_30px_rgba(255,255,255,0.3)] animate-[popAndFade_1.2s_both]"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
                {effectiveRevealStep === 4 && (
                  <div className="flex items-center justify-center animate-[popAndFade_1.2s_both] px-4">
                    <img
                      src={teamInfo.logo}
                      alt={teamInfo.name || teamInfo.tag || 'Club'}
                      className="w-[300px] max-h-[300px] object-contain drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Étape 5 : Cinématique WANTED */}
            {effectiveRevealStep === 5 && currentCard?.rarity === 'WANTED' && (
              <WantedWalkoutCinematic
                card={currentCard}
                themeColor={themeColor}
                hadVideoTransition={hadVideoTransition}
                isMobileDevice={isMobileDevice}
                roleName={roleName}
                roleImage={getRoleImage(roleName)}
                teamInfo={teamInfo}
                teamsDisplay={teamsDisplay}
              />
            )}

            {/* Révélation finale de la carte (key forcée par index pour rejouer l'animation smooth sur chaque Commune/Rare) */}
            {effectiveRevealStep >= finalStep && currentCard && (
              <div
                key={`card-reveal-${currentIndex}-${currentCard.id}`}
                className={`flex flex-col items-center gap-6 z-50 ${
                  currentCard.rarity === 'WANTED'
                    ? 'animate-[wantedCardDrop_0.6s_ease-out_forwards]'
                    : (currentCard.rarity === 'Légendaire' || currentCard.rarity === 'Légende de club')
                    ? 'animate-[legendaryBoom_0.8s_ease-out_forwards]'
                    : 'animate-[popUpStat_0.45s_cubic-bezier(0.22,1,0.36,1)_forwards]'
                }`}
              >
                <CardIllustration card={currentCard} width={280} />

                <div className="px-6 py-2.5 rounded-full font-rajdhani font-bold text-xl shadow-[0_10px_30px_rgba(0,0,0,0.8)] tracking-widest bg-[#11141E] text-[#D4AF37] border-2 border-[#D4AF37] animate-[fadeIn_1s_ease-in] flex items-center justify-center gap-2">
                  {currentItem?.contractAdded === 'LIFETIME' ? (
                    <>
                      <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                        <path d="M18.6 6.62c-1.44 0-2.8.56-3.77 1.53L12 10.98l-2.83-2.83A5.32 5.32 0 0 0 5.4 6.62C2.42 6.62 0 9.04 0 12.02s2.42 5.4 5.4 5.4c1.44 0 2.8-.56 3.77-1.53L12 13.06l2.83 2.83c.97.97 2.33 1.53 3.77 1.53 2.98 0 5.4-2.42 5.4-5.4s-2.42-5.4-5.4-5.4zm-13.2 8.8c-1.87 0-3.4-1.53-3.4-3.4s1.53-3.4 3.4-3.4c.91 0 1.77.35 2.41.99l2.45 2.41-2.45 2.41c-.64.64-1.5.99-2.41.99zm13.2 0c-.91 0-1.77-.35-2.41-.99l-2.45-2.41 2.45-2.41c.64-.64 1.5-.99 2.41-.99 1.87 0 3.4 1.53 3.4 3.4s-1.53 3.4-3.4 3.4z" />
                      </svg>
                      <span>CONTRAT À VIE</span>
                    </>
                  ) : `+ ${currentItem?.contractAdded || 1} ANS DE CONTRAT`}
                </div>
              </div>
            )}
          </div>

          <div className="absolute bottom-10 text-white/30 text-xs sm:text-sm font-rajdhani tracking-widest uppercase z-50 text-center px-4">
            {isAnimationRunning
              ? (isMobileDevice
                  ? "Touchez l'écran ou « Passer » pour passer l'animation"
                  : "Appuyez sur ESPACE pour passer l'animation")
              : (isMobileDevice
                  ? "Touchez l'écran pour continuer"
                  : 'Cliquez ou appuyez sur ESPACE pour continuer')}
          </div>
        </div>
      )}
    </div>
  );
}
