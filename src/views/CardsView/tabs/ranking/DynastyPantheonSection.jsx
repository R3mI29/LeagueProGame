import React, { useMemo } from 'react';
import { EVENTS } from '../../../../constants/seasonConfig';

export default function DynastyPantheonSection({ state, rankings, myId }) {
  const seasonHistory = state?.seasonHistory || [];
  const tournamentHistory = state?.history || [];

  const dynastyLeaderboard = useMemo(() => {
    return [...rankings].sort((a, b) => {
      if (b.dynasty.seasonTitles !== a.dynasty.seasonTitles) {
        return b.dynasty.seasonTitles - a.dynasty.seasonTitles;
      }
      if (b.dynasty.titles !== a.dynasty.titles) {
        return b.dynasty.titles - a.dynasty.titles;
      }
      if (b.dynasty.points !== a.dynasty.points) {
        return b.dynasty.points - a.dynasty.points;
      }
      return a.team.name.localeCompare(b.team.name);
    });
  }, [rankings]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-[fadeIn_0.2s]">
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-2xl border border-white/10 bg-[#0C1018] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.07] bg-white/[0.02]">
            <h3 className="m-0 text-base font-semibold text-white">
              Champions de Saison
            </h3>
          </div>

          {seasonHistory.length === 0 ? (
            <div className="p-6 text-sm text-white/45">
              Aucun champion couronné pour le moment.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {[...seasonHistory].reverse().map((record) => (
                <div
                  key={record.year}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {record.championLogo && (
                      <img
                        src={record.championLogo}
                        alt=""
                        className="w-8 h-8 object-contain shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-white truncate">
                        {record.championName}
                      </div>
                      <div className="text-xs text-white/45">
                        Saison {record.year}
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-amber-300 shrink-0">
                    {record.points} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0C1018] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.07] bg-white/[0.02]">
            <h3 className="m-0 text-base font-semibold text-white">
              Tournois remportés
            </h3>
          </div>

          {tournamentHistory.length === 0 ? (
            <div className="p-6 text-sm text-white/45">
              Aucun tournoi terminé.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-[300px] overflow-y-auto">
              {[...tournamentHistory].reverse().map((h, idx) => {
                const ev = EVENTS.find((e) => e.id === h.eventId);
                return (
                  <div
                    key={`${h.year}-${h.eventId}-${idx}`}
                    className="flex items-center justify-between px-5 py-3 text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {ev?.logo && (
                        <img src={ev.logo} alt="" className="w-5 h-5 object-contain shrink-0" />
                      )}
                      <span className="text-white/45 text-xs shrink-0">An {h.year}</span>
                      <span className="font-medium text-white truncate">
                        {ev?.name || h.eventId}
                      </span>
                    </div>
                    <span className="font-semibold text-amber-300 shrink-0 ml-3">
                      {h.winnerName}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0C1018] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.07] bg-white/[0.02] flex items-center justify-between">
          <h3 className="m-0 text-base font-semibold text-white">
            Bilan historique
          </h3>
          <span className="text-xs text-white/45">Toutes saisons</span>
        </div>

        <div className="divide-y divide-white/[0.06] max-h-[540px] overflow-y-auto">
          {dynastyLeaderboard.map((entry, idx) => {
            const rank = idx + 1;
            const isMyTeam = entry.team.id === myId;
            const d = entry.dynasty;

            return (
              <div
                key={entry.team.id}
                className={`flex items-center justify-between gap-3 px-5 py-3 ${
                  isMyTeam ? 'bg-white/[0.06]' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 text-right font-semibold text-sm shrink-0 ${
                      rank === 1 ? 'text-amber-400' : 'text-white/40'
                    }`}
                  >
                    {rank}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center p-1 shrink-0">
                    <img
                      src={entry.team.logo}
                      alt=""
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
                    <span className="px-2 py-0.5 rounded-md bg-white/15 text-white text-xs font-medium shrink-0">
                      Vous
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-white/55 shrink-0">
                  {d.seasonTitles > 0 && (
                    <span className="text-amber-300 font-medium">
                      {d.seasonTitles} saison{d.seasonTitles > 1 ? 's' : ''}
                    </span>
                  )}
                  {d.titles > 0 && (
                    <span>
                      {d.titles} titre{d.titles > 1 ? 's' : ''}
                    </span>
                  )}
                  <span className="min-w-[56px] text-right text-sm font-bold text-white">
                    {d.points} <span className="text-xs font-normal text-white/40">pts</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
