import { useMemo, useState } from 'react';
import { TEAMS_DB } from '../constants/teams';
import { savePlayerSessionToken } from '../api/playerSession';
import { getSaveEventInfo } from '../utils/saveFormatters';

export default function TakeoverView({ state, socket }) {
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [customizeIdentity, setCustomizeIdentity] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [selectedLogo, setSelectedLogo] = useState('');
  const [logoSearch, setLogoSearch] = useState('');
  const [error, setError] = useState('');
  const [submittingId, setSubmittingId] = useState(null);

  const { savedPlayerTeams, aiTeams } = useMemo(() => {
    const players = [];
    const ais = [];
    (state.participants || []).forEach((p) => {
      if (!p.id.startsWith('bot-') && !p.isPermanentBot && p.isBot) {
        players.push(p);
      } else if (p.id.startsWith('bot-') || p.isPermanentBot || p.isBot) {
        ais.push(p);
      }
    });
    return { savedPlayerTeams: players, aiTeams: ais };
  }, [state.participants]);

  const usedLogos = (state.participants || [])
    .filter((p) => p.id !== selectedSlotId)
    .map((p) => p.logo)
    .filter(Boolean);
  const availableLogos = useMemo(() => {
    const base = TEAMS_DB.filter((t) => !usedLogos.includes(t.logo));
    const q = logoSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((t) => t.name.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q));
  }, [usedLogos, logoSearch]);

  const handleQuickReclaim = (team) => {
    if (submittingId) return;
    setError('');
    setSubmittingId(team.id);
    socket.emit('takeover-bot', team.id, team.name, team.tag, team.logo, (response) => {
      setSubmittingId(null);
      if (!response?.ok) {
        setError(response?.error || 'Impossible de reprendre cette équipe.');
        return;
      }
      savePlayerSessionToken(response.playerToken, state.activeSaveId || null);
    });
  };

  const handleSelectForCustomization = (team, defaultCustomize = true) => {
    setSelectedSlotId(team.id);
    setNewName(team.name || '');
    setNewTag(team.tag || '');
    setSelectedLogo(team.logo || '');
    setCustomizeIdentity(defaultCustomize);
    setError('');
  };

  const handleConfirmCustomTakeover = () => {
    if (!selectedSlotId) return;
    const cleanName = newName.trim();
    const cleanTag = newTag.trim().toUpperCase();
    if (!cleanName) return setError("Entrez un nom d'équipe.");
    if (cleanTag.length < 2 || cleanTag.length > 4) return setError('Le TAG doit contenir entre 2 et 4 caractères.');
    if (!selectedLogo) return setError('Choisissez un logo.');

    setSubmittingId(selectedSlotId);
    setError('');
    socket.emit('takeover-bot', selectedSlotId, cleanName, cleanTag, selectedLogo, (response) => {
      setSubmittingId(null);
      if (!response?.ok) {
        setError(response?.error || 'Impossible de rejoindre avec cette équipe.');
        return;
      }
      savePlayerSessionToken(response.playerToken, state.activeSaveId || null);
    });
  };

  const ev = getSaveEventInfo(state.eventIndex);

  return (
    <div className="min-h-screen bg-[#070910] text-white font-sans p-4 sm:p-8">
      <div className="max-w-[960px] mx-auto space-y-6">
        <div className="pb-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h1 className="m-0 text-2xl font-bold text-white">
            Rejoindre la partie
          </h1>
          <span className="text-sm text-white/50">
            {state.activeSaveLabel || `Saison ${state.year || 1}`} • Année {state.year || 1} • {ev.name}
          </span>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {savedPlayerTeams.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#0C1018] p-6 space-y-4">
            <h2 className="m-0 text-base font-semibold text-white">
              Reprendre votre équipe
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedPlayerTeams.map((team) => {
                const credits = state.economy?.[team.id] ?? 0;
                const pts = state.seasonScores?.[team.id]?.points ?? 0;

                return (
                  <div
                    key={team.id}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-2 shrink-0">
                        {team.logo && (
                          <img src={team.logo} alt="" className="w-full h-full object-contain" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-base text-white truncate">
                          {team.name}
                        </div>
                        <div className="text-xs text-white/50 mt-0.5">
                          {team.tag} • {credits} $ • {pts} pts
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickReclaim(team)}
                      disabled={Boolean(submittingId)}
                      className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-black font-semibold text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {submittingId === team.id ? '…' : 'Reprendre'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-[#0C1018] p-6 space-y-5">
          <h2 className="m-0 text-base font-semibold text-white">
            Remplacer une équipe IA
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[260px] overflow-y-auto">
            {aiTeams.map((bot) => {
              const isSelected = selectedSlotId === bot.id;
              const pts = state.seasonScores?.[bot.id]?.points ?? 0;

              return (
                <button
                  type="button"
                  key={bot.id}
                  onClick={() => handleSelectForCustomization(bot, true)}
                  className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-amber-400/10'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-white/[0.04] flex items-center justify-center p-1.5 shrink-0">
                    {bot.logo && (
                      <img src={bot.logo} alt="" className="w-full h-full object-contain" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-white truncate">
                      {bot.name}
                    </div>
                    <div className="text-xs text-white/45">
                      {bot.tag} • {pts} pts
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedSlotId && customizeIdentity && (
            <div className="pt-5 border-t border-white/10 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-sm font-medium text-white/70">
                  Personnaliser l'équipe
                </span>
                <input
                  type="text"
                  value={logoSearch}
                  onChange={(e) => setLogoSearch(e.target.value)}
                  placeholder="Rechercher un logo..."
                  className="sm:w-56 rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 max-h-[160px] overflow-y-auto p-2.5 rounded-xl bg-black/30 border border-white/10">
                {availableLogos.map((team) => (
                  <button
                    type="button"
                    key={team.name}
                    onClick={() => {
                      setSelectedLogo(team.logo);
                      setNewName(team.name);
                      setNewTag(team.tag);
                    }}
                    className={`aspect-square p-2 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      selectedLogo === team.logo
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/[0.06] bg-white/[0.02] hover:border-white/25'
                    }`}
                    title={team.name}
                  >
                    <img src={team.logo} alt={team.name} className="max-w-full max-h-full object-contain" />
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Nom de l'équipe"
                  value={newName}
                  maxLength={40}
                  onChange={(e) => setNewName(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-white/15 bg-black/40 text-white text-sm font-medium outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="TAG"
                  value={newTag}
                  maxLength={4}
                  onChange={(e) => setNewTag(e.target.value.toUpperCase())}
                  className="sm:w-28 px-3 py-2.5 rounded-xl border border-white/15 bg-black/40 text-amber-400 text-sm font-bold text-center uppercase outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handleConfirmCustomTakeover}
                  disabled={Boolean(submittingId)}
                  className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-sm cursor-pointer transition-colors disabled:opacity-50"
                >
                  {submittingId ? '…' : 'Rejoindre'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
