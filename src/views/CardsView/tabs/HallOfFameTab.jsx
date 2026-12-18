import { useMemo, useState } from 'react';
import { calculateFullRankings } from '../../../constants/rankingConfig';
import SeasonStandingsSection from './ranking/SeasonStandingsSection';
import PowerRankingSection from './ranking/PowerRankingSection';
import DynastyPantheonSection from './ranking/DynastyPantheonSection';

export default function HallOfFameTab({
  state = {},
  myId = '',
  sortedLeaderboard = [],
  seasonScores = {},
}) {
  const [subTab, setSubTab] = useState('season');

  const currentYear = state?.year || 1;
  const participants = useMemo(
    () => state?.participants || sortedLeaderboard || [],
    [state?.participants, sortedLeaderboard]
  );

  const fullRankings = useMemo(
    () => calculateFullRankings(participants, seasonScores, state?.recentPlacements, state),
    [participants, seasonScores, state]
  );

  const myEntry = useMemo(
    () => fullRankings.find((r) => r.team.id === myId) || null,
    [fullRankings, myId]
  );

  const tabs = [
    { id: 'season', label: `Saison ${currentYear}` },
    { id: 'power', label: 'Power Ranking' },
    { id: 'dynasty', label: 'Palmarès' },
  ];

  return (
    <div className="w-full space-y-6 animate-[fadeIn_0.2s] text-white select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 bg-[#0E121C] p-1 rounded-xl border border-white/10 self-start">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                subTab === tab.id
                  ? 'bg-white text-black'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {myEntry && (
          <div className="flex items-center gap-4 text-sm text-white/65">
            <span>
              Votre rang : <strong className="text-white">#{myEntry.championshipRank}</strong> ({myEntry.points} pts)
            </span>
            <span className="text-white/20">•</span>
            <span>
              Tirage : <strong className="text-white">{myEntry.seeding.label}</strong>
            </span>
          </div>
        )}
      </div>

      {subTab === 'season' && (
        <SeasonStandingsSection
          rankings={fullRankings}
          myId={myId}
        />
      )}

      {subTab === 'power' && (
        <PowerRankingSection
          rankings={fullRankings}
          myId={myId}
        />
      )}

      {subTab === 'dynasty' && (
        <DynastyPantheonSection
          state={state}
          rankings={fullRankings}
          myId={myId}
        />
      )}
    </div>
  );
}
