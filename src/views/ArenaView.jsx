import React from 'react';
import { socket } from '../api/socket';
import { ORDERED_ROLES } from '../constants/roles';
import { getCardByIdFromPool } from '../constants/cardPlayers';
import CardIllustration from '../components/CardIllustration';
import SynergyGauges from '../components/SynergyGauges';
import TeamSkinFrame from '../components/TeamSkinFrame';
import TournamentArenaBackground from '../components/arena/ArenaBackgrounds';
import { getTournamentArenaConfig } from '../components/arena/arenaConfig';
import { getSynergy } from '../constants/synergy';
import { getEquippedSkinId } from '../constants/teamSkins';
import { EVENTS } from '../constants/seasonConfig';

function getMatchTitle(id) {
  if (id.includes('gf')) return 'GRANDE FINALE';
  if (id.includes('sw')) return 'SWISS STAGE';
  if (id.includes('qf')) return 'QUART DE FINALE';
  if (id.includes('sf')) return 'DEMI-FINALE';
  if (id.includes('f-')) return 'GRANDE FINALE';
  if (id.match(/m1|m2/)) return "MATCH D'OUVERTURE";
  if (id.includes('winner')) return 'MATCH DES GAGNANTS';
  if (id.includes('loser')) return 'MATCH ÉLIMINATOIRE';
  if (id.includes('decider')) return 'MATCH DÉCISIF';
  return 'AFFRONTEMENT OFFICIEL';
}

export default function ArenaView({ match, matchReady, dismissMatch, state, event, isSpectator = false }) {
  const currentEvent = event || (state?.eventIndex !== undefined ? EVENTS[state.eventIndex] : null) || EVENTS[0];
  const theme = getTournamentArenaConfig(currentEvent);

  const isReady = match.ready.includes(socket.id);
  const isFinished = match.status === 'finished';
  const isSimulating = match.status === 'simulating_events' || match.status === 'simulating_result';

  const handleSkip = () => socket.emit('skip-match', match.id);
  const handleReady = () => matchReady(match.id);

  const getPersistentBuffs = (teamSide, role = null) => {
    let total = 0;
    if (match.games) {
      match.games.forEach(game => {
        game.events?.forEach(ev => {
          if (ev.persistentBO && ev.side === teamSide) {
            if (role && ev.targetRoles?.includes(role)) total += ev.ratingDelta;
            else if (!role) {
              const multiplier = ev.targetRoles ? ev.targetRoles.length : 5;
              total += ev.ratingDelta * multiplier;
            }
          }
        });
      });
    }
    return total;
  };

  const getPlayerBuff = (teamSide, role) => {
    let buff = getPersistentBuffs(teamSide, role);
    if (isSimulating && match.currentEvents) {
      buff += match.currentEvents.reduce((acc, ev) => {
        if (ev.side === teamSide && ev.targetRoles?.includes(role)) return acc + (ev.ratingDelta || 0);
        return acc;
      }, 0);
    }
    return buff;
  };

  const getTeamAvg = (team, teamSide) => {
    const baseAvg = team.roster.reduce((a, b) => a + (b.rating || b.overall || 0), 0) / 5;
    let totalBuffsForTeam = getPersistentBuffs(teamSide);
    if (isSimulating && match.currentEvents) {
      totalBuffsForTeam += match.currentEvents
        .filter(e => e.side === teamSide)
        .reduce((acc, ev) => {
          const multiplier = ev.targetRoles ? ev.targetRoles.length : 5;
          return acc + ev.ratingDelta * multiplier;
        }, 0);
    }
    return Math.round(baseAvg + totalBuffsForTeam / 5 + getSynergy(team.roster, team).bonus);
  };

  const renderRoster = (team, teamSide) => {
    const cardWidth = 130;

    const renderCardItem = (role) => {
      const p = team.roster.find(pro => pro.role === role);
      if (!p) return null;
      const baseCard = getCardByIdFromPool(p.id);
      const dynamicCard = baseCard ? { ...baseCard, rating: p.rating, overall: p.rating } : null;
      const buff = getPlayerBuff(teamSide, role);

      return (
        <div
          key={role}
          className="relative flex flex-col items-center group transition-transform duration-200 hover:-translate-y-1"
        >
          <div className="relative">
            {dynamicCard ? (
              <CardIllustration card={dynamicCard} width={cardWidth} />
            ) : (
              <div className="w-[130px] h-[182px] flex items-center justify-center bg-bg-card rounded-xl border border-white/10 text-white font-rajdhani font-bold text-sm text-center p-3 shadow-lg">
                {p.name}
              </div>
            )}

            {buff > 0 && (
              <div className="absolute -top-3 -right-3 bg-[#00e676] text-black font-rajdhani font-black px-2.5 py-0.5 rounded-xl text-xs sm:text-sm shadow-[0_0_14px_rgba(0,230,118,0.75)] animate-[skillPopIn_0.3s_forwards] z-[999] border border-black/20">
                +{buff}
              </div>
            )}
            {buff < 0 && (
              <div className="absolute -top-3 -right-3 bg-[#f74242] text-white font-rajdhani font-black px-2.5 py-0.5 rounded-xl text-xs sm:text-sm shadow-[0_0_14px_rgba(247,66,66,0.75)] animate-[skillPopIn_0.3s_forwards] z-[999] border border-white/20">
                {buff}
              </div>
            )}
          </div>
        </div>
      );
    };

    const topRowRoles = ORDERED_ROLES.slice(0, 3);
    const bottomRowRoles = ORDERED_ROLES.slice(3, 5);

    return (
      <div className="flex flex-col items-center gap-4 w-full mt-2">
        <div className="flex justify-center gap-3 sm:gap-4 xl:gap-5 w-full">
          {topRowRoles.map(role => renderCardItem(role))}
        </div>
        <div className="flex justify-center gap-6 sm:gap-7 xl:gap-8 w-full">
          {bottomRowRoles.map(role => renderCardItem(role))}
        </div>
      </div>
    );
  };

  const renderTeamPanel = (team, side) => {
    const synergy = getSynergy(team.roster, team);
    const rawAvg = team.roster.reduce((a, b) => a + (b.rating || b.overall || 0), 0) / 5;
    const avg = getTeamAvg(team, side);

    return (
      <TeamSkinFrame
        skinId={getEquippedSkinId(state, team.id)}
        className="w-[360px] sm:w-[480px] lg:w-[520px] xl:w-[560px] shrink-0 p-5 sm:p-6 lg:p-7 flex flex-col justify-between rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-md border border-white/15"
      >
        <div className="flex flex-col items-center gap-2 mb-3 text-center">
          {team.logo ? (
            <img
              src={team.logo}
              className="w-[58px] h-[58px] object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]"
              style={{ filter: 'var(--sk-logo-filter, none)' }}
              alt={`logo ${side}`}
            />
          ) : (
            <div className="w-[58px] h-[58px] bg-border rounded-xl" />
          )}

          <div className="flex flex-col items-center leading-tight gap-1">
            <span
              className="text-[24px] sm:text-[28px] font-black uppercase tracking-wide"
              style={{ fontFamily: "'Rajdhani', sans-serif" }}
            >
              {team.name}
            </span>

            <div className="flex items-center justify-center gap-2">
              <span className="text-xs font-rajdhani font-bold tracking-widest uppercase text-[color:var(--sk-muted,#8b9bb4)]">
                MOYENNE :
              </span>
              <span className={`text-base font-rajdhani font-black ${avg > rawAvg ? 'text-[color:var(--sk-good,#00e676)] drop-shadow-[0_0_8px_rgba(0,230,118,0.5)]' : 'text-white'}`}>
                {avg}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
            <SynergyGauges synergy={synergy} compact />
          </div>
        </div>

        {renderRoster(team, side)}
      </TeamSkinFrame>
    );
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center font-sans overflow-x-auto p-2 sm:p-4 lg:p-6 transition-colors duration-700">
      <TournamentArenaBackground type={theme.type} />

      <div className="relative z-10 w-full flex flex-col items-center">
        <div className="flex flex-col items-center gap-2.5 mb-5 animate-[fadeIn_0.4s]">
          <div className={`flex items-center gap-2.5 px-4 py-1.5 rounded-full text-xs font-rajdhani font-bold tracking-[2px] uppercase backdrop-blur-md ${theme.badgeClass}`}>
            {theme.logo && <img src={theme.logo} alt="" className="w-5 h-5 object-contain" />}
            <span>{theme.name}</span>
            <span className="opacity-50">•</span>
            <span>SAISON {state?.year || 1}</span>
          </div>

          <h1 className={`font-rajdhani text-[24px] sm:text-[38px] uppercase font-black m-0 leading-tight text-center ${theme.titleColor}`}>
            CONFRONTATION PROTOCOLE
          </h1>

          <div className="flex items-center gap-3">
            <span className="w-8 h-[1px] bg-current opacity-40" />
            <p className={`font-rajdhani text-[17px] tracking-[4px] uppercase m-0 font-bold ${theme.accentText}`}>
              {getMatchTitle(match.id)} {isSpectator && <span className="text-accent-pink ml-2">• MODE SPECTATEUR</span>}
            </p>
            <span className="w-8 h-[1px] bg-current opacity-40" />
          </div>
        </div>

        {/* Scène principale : Équipe A - Console centrale - Équipe B */}
        <div className="w-full max-w-full overflow-x-auto pb-6">
          <div className="flex w-max max-w-[1580px] gap-4 sm:gap-6 lg:gap-8 items-stretch mt-3 justify-start lg:justify-center mx-auto px-4">
            {renderTeamPanel(match.teamA, 'A')}

            <div className="text-center w-[240px] sm:w-[280px] lg:w-[320px] shrink-0 flex flex-col justify-center px-2 relative">
              {isSimulating && !isSpectator && (
                <div className="mb-5">
                  <button
                    className={`bg-transparent border-2 text-xs font-rajdhani font-bold uppercase tracking-wider py-2 px-5 rounded-lg whitespace-nowrap transition-all hover:scale-105 shadow-md ${theme.skipBtnClass}`}
                    onClick={handleSkip}
                  >
                    PASSER L'ANIMATION ⏭
                  </button>
                </div>
              )}

              <div
                className={`font-rajdhani text-[76px] sm:text-[88px] transition-all duration-300 uppercase font-black tracking-wider leading-none select-none ${isSimulating ? 'animate-pulse-fast' : ''}`}
                style={{
                  color: theme.scoreColor,
                  textShadow: theme.scoreGlow,
                }}
              >
                {match.scoreA} - {match.scoreB}
              </div>

              <div className="mt-[28px] min-h-[140px] flex flex-col justify-center items-center">
                {match.status === 'pending' && !isSpectator && (
                  <button
                    className={`w-full font-rajdhani font-black text-base uppercase tracking-wider py-3.5 px-7 rounded-xl transition-all shadow-lg ${
                      isReady
                        ? 'bg-transparent border-2 border-slate-400/40 opacity-50 cursor-not-allowed ' + (theme.isLight ? 'text-[#25092C]' : 'text-slate-100')
                        : `${theme.btnPrimaryClass} hover:-translate-y-0.5 active:scale-95`
                    }`}
                    onClick={handleReady}
                    disabled={isReady}
                  >
                    {isReady ? 'SYSTÈME ARMÉ...' : 'ARMER LA SÉQUENCE'}
                  </button>
                )}

                {match.status === 'pending' && isSpectator && (
                  <div className={`font-rajdhani text-[18px] tracking-[2px] uppercase animate-pulse-fast font-bold ${theme.accentText}`}>
                    EN ATTENTE DES JOUEURS...
                  </div>
                )}

                {match.status === 'simulating_events' && (
                  <div className="w-full">
                    {match.currentEvents?.filter(ev => ev.label).length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {match.currentEvents.filter(ev => ev.label).map((ev, index) => {
                          const eventColor = ev.side === 'A' ? '#38BDF8' : ev.side === 'B' ? '#F43F5E' : (theme.isLight ? '#25092C' : '#94A3B8');
                          return (
                            <div
                              key={`${match.currentEvents.length}-${index}`}
                              className={`w-full flex flex-col gap-2.5 p-3.5 sm:p-4 rounded-xl backdrop-blur-md animate-[skillPopIn_0.4s_forwards] border shadow-lg ${theme.eventCardClass}`}
                            >
                              <div
                                className="font-sans text-sm font-bold text-center leading-relaxed"
                                style={{ color: eventColor }}
                              >
                                {ev.label}
                              </div>
                              {ev.image && (
                                <div className="w-full rounded-lg bg-black/50 overflow-hidden flex justify-center border border-white/10 shadow-inner">
                                  <img src={ev.image} alt="Illustration" className="w-full h-auto max-h-[170px] object-cover" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <div className={`font-rajdhani text-[16px] tracking-[2px] uppercase animate-pulse-fast font-bold ${theme.accentText}`}>
                          LANCEMENT DE LA PARTIE...
                        </div>
                        <div className={`text-xs italic ${theme.isLight ? 'text-[#25092C]/70' : 'text-text-muted'}`}>
                          Les équipes entrent dans la Faille
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {match.status === 'simulating_result' && (
                  <div className={`font-rajdhani text-[20px] tracking-[2px] uppercase animate-pulse-fast font-bold ${theme.accentText}`}>
                    CALCUL DE L'ISSUE...
                  </div>
                )}

                {isFinished && (
                  <div className="w-full animate-[fadeIn_0.5s]">
                    <div
                      className={`text-[24px] mb-3 uppercase font-bold ${theme.accentText}`}
                      style={{ fontFamily: "'Rajdhani', sans-serif" }}
                    >
                      VICTOIRE DE<br />
                      <span className={`text-[32px] font-black ${theme.isLight ? 'text-[#25092C]' : 'text-white'}`}>
                        {match.winner.name}
                      </span>
                    </div>
                    {match.giantSlayerReward && (
                      <div className="mb-3 px-3 py-2 rounded-xl bg-amber-400/15 border border-amber-400/50 text-amber-300 text-xs font-mono font-bold">
                        🎯 CHASSEUR DE GÉANTS : +{match.giantSlayerReward.amount} $ (vs #{match.giantSlayerReward.loserRank})
                      </div>
                    )}
                    <button
                      className={`w-full font-rajdhani font-black text-base uppercase tracking-wider py-3.5 px-7 rounded-xl hover:-translate-y-0.5 transition-all shadow-lg ${theme.btnWinnerClass}`}
                      onClick={() => dismissMatch(match.id)}
                    >
                      {isSpectator ? 'Quitter le mode spectateur' : 'Poursuivre'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {renderTeamPanel(match.teamB, 'B')}
          </div>
        </div>
      </div>
    </div>
  );
}
