import React, { useMemo } from 'react';
import { PLACEMENT_CONFIG, getSeedingPot } from '../../../../constants/rankingConfig';

const POTS = [1, 2, 3, 4];

export default function PowerRankingSection({ rankings, myId }) {
  const sortedByPower = useMemo(
    () => [...rankings].sort((a, b) => a.powerRank - b.powerRank),
    [rankings]
  );

  return (
    <div className="space-y-4 animate-[fadeIn_0.2s]">
      <p className="text-sm text-white/55 m-0">
        Les chapeaux déterminent le tirage au sort des tournois. Un outsider (Chapeau 2 à 4) qui bat le #1 remporte +75 $.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {POTS.map((potNumber) => {
          const potInfo = getSeedingPot((potNumber - 1) * 4 + 1);
          const teamsInPot = sortedByPower.filter((entry) => entry.seeding.pot === potNumber);

          return (
            <div
              key={potNumber}
              className="rounded-2xl border border-white/10 bg-[#0C1018] overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.07] bg-white/[0.02]">
                <span className="font-semibold text-base" style={{ color: potInfo.color }}>
                  {potInfo.label}
                </span>
                <span className="text-xs text-white/45 font-medium">
                  {potInfo.matchupLabel}
                </span>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {teamsInPot.map((entry) => {
                  const isMyTeam = entry.team.id === myId;
                  const recent = (entry.placements || []).slice(-3).reverse();
                  const bounty = entry.seeding.bountyOnHead;

                  return (
                    <div
                      key={entry.team.id}
                      className={`flex items-center justify-between gap-3 px-5 py-3 ${
                        isMyTeam ? 'bg-sky-500/10' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-right font-semibold text-sm text-white/45 shrink-0">
                          {entry.powerRank}
                        </span>

                        <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center p-1 shrink-0">
                          <img
                            src={entry.team.logo}
                            alt={entry.team.name}
                            className="max-w-full max-h-full object-contain"
                            onError={(e) => {
                              e.currentTarget.src = '/logo/others/League_of_legend.svg';
                            }}
                          />
                        </div>

                        <span className="font-semibold text-sm text-white truncate">
                          {entry.team.name}
                        </span>

                        {isMyTeam && (
                          <span className="px-2 py-0.5 rounded-md bg-sky-400/20 text-sky-300 text-xs font-semibold shrink-0">
                            Vous
                          </span>
                        )}

                        {bounty > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-400/15 text-amber-300 text-xs font-medium shrink-0">
                            +{bounty} $
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {recent.length > 0 && (
                          <div className="hidden sm:flex items-center gap-1">
                            {recent.map((p, idx) => {
                              const cfg = PLACEMENT_CONFIG[p] || PLACEMENT_CONFIG['N/A'];
                              return (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded text-[11px] font-medium"
                                  style={{
                                    backgroundColor: cfg.bg,
                                    color: cfg.color,
                                  }}
                                >
                                  {cfg.label}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        <span className="w-9 text-right font-bold text-base text-white/90">
                          {entry.prScore}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
