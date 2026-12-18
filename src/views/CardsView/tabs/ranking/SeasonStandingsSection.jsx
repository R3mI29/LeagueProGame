import React from 'react';

export default function SeasonStandingsSection({ rankings, myId }) {
  return (
    <div className="space-y-3 animate-[fadeIn_0.2s]">
      <div className="rounded-2xl border border-white/10 bg-[#0C1018] divide-y divide-white/[0.06] overflow-hidden">
        {rankings.map((entry) => {
          const rank = entry.championshipRank;
          const isMyTeam = entry.team.id === myId;
          const reward = entry.seasonReward;

          return (
            <div
              key={entry.team.id}
              className={`flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 transition-colors ${
                isMyTeam
                  ? 'bg-amber-500/10'
                  : rank === 1
                  ? 'bg-amber-500/[0.04]'
                  : 'hover:bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`w-7 text-right font-bold text-base shrink-0 ${
                    rank === 1
                      ? 'text-amber-400'
                      : rank === 2
                      ? 'text-slate-200'
                      : rank === 3
                      ? 'text-amber-600'
                      : 'text-white/40'
                  }`}
                >
                  {rank}
                </span>

                <div className="w-9 h-9 flex items-center justify-center shrink-0 p-1.5 bg-white/[0.04] rounded-lg border border-white/10">
                  <img
                    src={entry.team.logo}
                    alt={entry.team.name}
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src = '/logo/others/League_of_legend.svg';
                    }}
                  />
                </div>

                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-semibold text-[15px] text-white truncate">
                    {entry.team.name}
                  </span>
                  <span className="text-xs text-white/40 font-medium shrink-0">
                    {entry.team.tag}
                  </span>
                  {isMyTeam && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-xs font-semibold shrink-0">
                      Vous
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                {rank === 1 && (
                  <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-amber-400/10 border border-amber-400/25 text-amber-300 text-xs font-medium">
                    Champion • Pack Skin
                  </span>
                )}
                {rank >= 13 && (
                  <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-sky-400/10 border border-sky-400/25 text-sky-300 text-xs font-medium">
                    Repêchage • Pack Standard
                  </span>
                )}

                {entry.titles > 0 && (
                  <span className="text-xs font-medium text-amber-300/90">
                    {entry.titles} titre{entry.titles > 1 ? 's' : ''}
                  </span>
                )}

                <div className="text-right min-w-[64px]">
                  <span
                    className="font-bold text-lg"
                    style={{ color: rank === 1 ? reward.color : '#FFFFFF' }}
                  >
                    {entry.points}
                  </span>{' '}
                  <span className="text-xs text-white/40 font-medium">pts</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
