import React from 'react';
import CardIllustration from '../CardIllustration';

// Particules déterministes (évite les recalculs aléatoires à chaque render)
const DUST_PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 13) % 97) + 1.5,
  delay: 1.5 + ((i * 19) % 50) / 10,
  duration: 4 + ((i * 23) % 60) / 10,
  size: 2 + ((i * 11) % 30) / 10,
}));

export default function WantedWalkoutCinematic({
  card,
  themeColor,
  hadVideoTransition,
  isMobileDevice,
  roleName,
  roleImage,
  teamInfo,
  teamsDisplay,
}) {
  const marqueeBase = `${card?.baseName} • ${teamsDisplay || card?.teamTag || ''} • `;
  const marqueeText = marqueeBase.repeat(20);

  return (
    <div className="fixed inset-0 z-40 bg-[#020308] flex items-center justify-center pointer-events-none overflow-hidden animate-[cinematicFadeOutFix_20s_both]">
      {!hadVideoTransition && (
        <>
          <div className="absolute inset-0 flex items-center justify-center z-50">
            <div
              className="w-[100px] h-[100px] rounded-full bg-black border-[4px] animate-[eclipseGrow_1.5s_ease-in_forwards]"
              style={{ borderColor: themeColor }}
            />
          </div>
          <div className="absolute inset-0 z-50 bg-white animate-[silentFlash_0.8s_1.3s_both]" />
        </>
      )}

      <div className={`absolute inset-0 z-30 ${hadVideoTransition ? 'animate-[fadeIn_0.5s_0.1s_both]' : 'animate-[fadeIn_1s_1.5s_both]'}`}>
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] opacity-0 ${hadVideoTransition ? 'animate-[divineLight_1.5s_0.1s_forwards]' : 'animate-[divineLight_2s_1.5s_forwards]'}`}
          style={{ background: `radial-gradient(ellipse at top, ${themeColor} 0%, transparent 70%)`, mixBlendMode: 'screen' }}
        />

        {/* Bandes défilantes broadcast */}
        <div className={`absolute top-[8%] left-0 w-[300vw] whitespace-nowrap z-10 opacity-0 ${hadVideoTransition ? 'animate-[fadeIn_1.5s_0.2s_forwards]' : 'animate-[fadeIn_2s_1.5s_forwards]'}`} style={{ mixBlendMode: 'screen' }}>
          <span
            className="font-msi text-[100px] md:text-[130px] uppercase tracking-[15px] inline-block animate-[marqueeLeft_40s_linear_infinite]"
            style={{ WebkitTextStroke: `2px ${themeColor}`, color: 'transparent', opacity: 0.15 }}
          >
            {marqueeText}
          </span>
        </div>
        <div className={`absolute bottom-[8%] left-0 w-[300vw] whitespace-nowrap z-10 opacity-0 ${hadVideoTransition ? 'animate-[fadeIn_1.5s_0.2s_forwards]' : 'animate-[fadeIn_2s_1.5s_forwards]'}`} style={{ mixBlendMode: 'screen' }}>
          <span
            className="font-msi text-[100px] md:text-[130px] uppercase tracking-[15px] inline-block animate-[marqueeRight_40s_linear_infinite]"
            style={{ WebkitTextStroke: `2px ${themeColor}`, color: 'transparent', opacity: 0.15 }}
          >
            {marqueeText}
          </span>
        </div>

        {/* Particules lumineuses */}
        {DUST_PARTICLES.map((p) => (
          <div
            key={p.id}
            className="absolute bottom-0 rounded-full bg-white blur-[1px]"
            style={{
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              boxShadow: `0 0 5px ${themeColor}`,
              animation: `dustFloat ${p.duration}s ease-in-out infinite forwards`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}

        {/* Carte centrale */}
        <div className={`absolute inset-0 z-30 flex flex-col items-center justify-center ${hadVideoTransition ? 'animate-[majesticRise_1.6s_0.2s_ease-out_both]' : 'animate-[majesticRise_2s_1.5s_ease-out_both]'}`}>
          <div className={`${hadVideoTransition ? 'animate-[majesticFloat_6s_1.8s_ease-in-out_infinite]' : 'animate-[majesticFloat_6s_3.5s_ease-in-out_infinite]'}`}>
            <CardIllustration card={card} width={isMobileDevice ? 260 : 380} />
          </div>

          {card.variant && (
            <div className={`absolute -bottom-20 opacity-0 ${hadVideoTransition ? 'animate-[metallicShine_5s_1.6s_infinite_forwards]' : 'animate-[metallicShine_5s_3s_infinite_forwards]'}`}>
              <div
                className="px-6 sm:px-10 py-2 sm:py-3 rounded-full border border-white/10 bg-[#05060A]/80 backdrop-blur-md"
                style={{
                  boxShadow: '0 10px 20px rgba(0,0,0,0.8)',
                  background: `linear-gradient(120deg, transparent 0%, ${themeColor}15 30%, ${themeColor}40 50%, transparent 70%)`,
                  backgroundSize: '200% 100%',
                }}
              >
                <span className="font-rajdhani text-lg sm:text-2xl font-bold uppercase tracking-[4px] sm:tracking-[8px] text-white">
                  {card.variant}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Panneaux latéraux desktop */}
        <div className="absolute inset-0 z-40 p-6 md:p-10 lg:p-24 hidden md:flex justify-between items-center pointer-events-none">
          <div className={`flex flex-col gap-4 lg:gap-6 ${hadVideoTransition ? 'animate-[slideGlassPanel_1s_1.0s_both]' : 'animate-[slideGlassPanel_1s_2.5s_both]'}`}>
            <div
              className="flex items-center gap-4 lg:gap-6 p-4 lg:p-6 rounded-2xl bg-[#000000]/40 border-l-[4px] border-white/5 shadow-[0_20px_40px_rgba(0,0,0,0.5)]"
              style={{ borderLeftColor: themeColor }}
            >
              <img src={roleImage} alt="Role" className="h-[36px] lg:h-[50px] object-contain drop-shadow-[0_0_5px_rgba(255,255,255,0.4)]" onError={(e) => { e.target.style.display = 'none'; }} />
              <div className="flex flex-col">
                <span className="text-white/50 font-rajdhani text-xs lg:text-sm uppercase tracking-[4px]">Rôle Officiel</span>
                <span className="font-msi text-xl lg:text-3xl text-white uppercase tracking-wider">{roleName}</span>
              </div>
            </div>

            <div
              className="flex items-center gap-4 lg:gap-6 p-4 lg:p-6 rounded-2xl bg-[#000000]/40 border-l-[4px] border-white/5 shadow-[0_20px_40px_rgba(0,0,0,0.5)]"
              style={{ borderLeftColor: themeColor }}
            >
              <img
                src={teamInfo.logo}
                alt={teamInfo.name || teamInfo.tag || 'Club'}
                className="h-[36px] lg:h-[50px] object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
              />
              <div className="flex flex-col">
                <span className="text-white/50 font-rajdhani text-xs lg:text-sm uppercase tracking-[4px]">Franchise</span>
                <span className="font-msi text-xl lg:text-3xl text-white uppercase tracking-wider">{teamsDisplay}</span>
              </div>
            </div>
          </div>

          <div className={`${hadVideoTransition ? 'animate-[slideGlassPanelRight_1s_1.2s_both]' : 'animate-[slideGlassPanelRight_1s_3s_both]'} flex flex-col items-center`}>
            <span className="text-white/50 font-rajdhani text-sm lg:text-lg uppercase tracking-[8px] mb-2">Overall</span>
            <div
              className="font-msi leading-none text-[100px] lg:text-[180px]"
              style={{
                color: '#FFF',
                background: `linear-gradient(180deg, #FFFFFF 0%, ${themeColor} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.8))',
              }}
            >
              {card.rating}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
