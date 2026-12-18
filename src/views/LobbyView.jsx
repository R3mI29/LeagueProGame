import { useCallback, useEffect, useState } from 'react';
import { TEAMS_DB } from '../constants/teams.js';
import {
  getPlayerSessionTokenForSave,
  savePlayerSessionToken,
} from '../api/playerSession';
import {
  formatSaveDate,
  getSaveEventInfo,
} from '../utils/saveFormatters';
import TeamCustomizerModal from './lobby/TeamCustomizerModal';

export default function LobbyView({ state, socket }) {
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [campaignName, setCampaignName] = useState('');
  const [recentSaves, setRecentSaves] = useState([]);
  const [loadingSaveId, setLoadingSaveId] = useState(null);
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [isSubmittingTeam, setIsSubmittingTeam] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');

  const humanParticipants = (state.participants || []).filter(
    (p) => !p.id.startsWith('bot-') && !p.isPermanentBot && !p.isBot
  );
  const me = humanParticipants.find((p) => p.id === socket.id);
  const host = humanParticipants.find((p) => p.isHost) || humanParticipants[0];
  const isHost = Boolean(me && host && me.id === host.id);
  const botCount = Math.max(0, 16 - humanParticipants.length);

  const requestSavesList = useCallback((onDone) => {
    if (!socket.connected) return;
    socket.timeout(5000).emit('list-game-saves', (timeoutErr, res) => {
      if (!timeoutErr && res?.ok) {
        setRecentSaves(res.saves || []);
      }
      onDone?.();
    });
  }, [socket]);

  useEffect(() => {
    const handleConnect = () => {
      setIsConnected(true);
      setError('');
      socket.emit('enter-lobby', (res) => {
        if (res?.playerToken) savePlayerSessionToken(res.playerToken);
      });
      requestSavesList();
    };
    const handleDisconnect = () => setIsConnected(false);
    const handleConnectError = () => {
      setIsConnected(false);
      setError('Connexion au serveur impossible.');
    };
    const handleRefreshSaves = () => requestSavesList();

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    window.addEventListener('saves-updated', handleRefreshSaves);

    if (socket.connected) {
      if (!me) {
        socket.emit('enter-lobby', (res) => {
          if (res?.playerToken) savePlayerSessionToken(res.playerToken);
        });
      }
      requestSavesList();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      window.removeEventListener('saves-updated', handleRefreshSaves);
    };
  }, [socket, me, requestSavesList]);

  const usedLogos = humanParticipants
    .filter((p) => p.id !== socket.id)
    .map((p) => p.logo)
    .filter(Boolean);
  const availableLogos = TEAMS_DB.filter((t) => !usedLogos.includes(t.logo));

  const handleSetHost = (targetId) => {
    socket.emit('set-host', targetId, (res) => {
      if (!res?.ok) setError(res?.error || 'Action impossible.');
    });
  };

  const handleSaveTeam = ({ name, tag, logo }) => {
    setError('');
    const cleanName = (name || '').trim();
    const cleanTag = (tag || '').trim().toUpperCase();
    if (!cleanName) return setError("Entrez un nom d'équipe.");
    if (cleanTag.length < 2 || cleanTag.length > 4) {
      return setError('Le TAG doit faire entre 2 et 4 caractères.');
    }
    if (!logo) return setError('Sélectionnez un logo.');

    setIsSubmittingTeam(true);
    socket.timeout(5000).emit(
      'join-lobby',
      cleanName,
      cleanTag,
      logo,
      (timeoutError, response) => {
        setIsSubmittingTeam(false);
        if (timeoutError) return setError('Le serveur ne répond pas.');
        if (!response?.ok) return setError(response?.error || "Impossible d'enregistrer l'équipe.");
        if (response.playerToken) savePlayerSessionToken(response.playerToken);
        setShowCustomizer(false);
      }
    );
  };

  const handleStartNewSeason = () => {
    if (!isHost || isStarting) return;
    setIsStarting(true);
    setError('');
    socket.timeout(5000).emit(
      'start-draft',
      { campaignName: campaignName.trim() },
      (timeoutErr, res) => {
        setIsStarting(false);
        if (timeoutErr) return setError('Le serveur ne répond pas.');
        if (res && !res.ok) setError(res.error || 'Impossible de lancer la partie.');
      }
    );
  };

  const handleDirectLoadSave = (save) => {
    if (!isHost || loadingSaveId) return;
    setLoadingSaveId(save.id);
    setError('');
    const tokenForSave = getPlayerSessionTokenForSave(save.id);

    socket.timeout(8000).emit(
      'load-game',
      { saveId: save.id, playerToken: tokenForSave },
      (timeoutErr, res) => {
        setLoadingSaveId(null);
        if (timeoutErr) return setError('Le serveur ne répond pas.');
        if (!res?.ok) return setError(res?.error || 'Impossible de charger cette sauvegarde.');
        if (res.playerToken) {
          savePlayerSessionToken(res.playerToken, save.id);
        }
      }
    );
  };

  const openSavesModal = () => {
    window.dispatchEvent(new CustomEvent('open-game-management'));
  };

  return (
    <div className="min-h-screen bg-[#070910] text-white font-sans">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-8">
        <header className="flex items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-2">
              <img
                src="/logo/others/League_of_legend.svg"
                alt="League Pro Game"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <h1 className="m-0 text-xl sm:text-2xl font-bold tracking-tight text-white">
              League <span className="text-amber-400">Pro</span> Game
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-white/55">
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
              <span className="hidden sm:inline">
                {isConnected ? 'En ligne' : 'Hors ligne'}
              </span>
            </div>

            <button
              type="button"
              onClick={openSavesModal}
              className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              Sauvegardes{recentSaves.length > 0 ? ` (${recentSaves.length})` : ''}
            </button>
          </div>
        </header>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200 flex justify-between items-center">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-white/60 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Colonne gauche : Équipe & Salon */}
          <div className="md:col-span-5 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#0C1018] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="m-0 text-sm font-medium text-white/55">
                  Votre équipe
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setShowCustomizer(true);
                  }}
                  className="text-sm font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  Modifier
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-2.5 shrink-0">
                  {me?.logo ? (
                    <img
                      src={me.logo}
                      alt={me.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-white/30">Logo</span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-lg font-bold text-white truncate">
                    {me?.name || 'Connexion…'}
                  </div>
                  <div className="text-sm text-amber-400 font-semibold">
                    {me?.tag || '---'}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0C1018] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="m-0 text-sm font-medium text-white/55">
                  Joueurs
                </h2>
                <span className="text-sm font-semibold text-white/70">
                  {humanParticipants.length} / 16
                </span>
              </div>

              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {humanParticipants.map((player) => {
                  const isPlayerHost = host?.id === player.id;
                  const isMe = player.id === socket.id;
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                        isMe
                          ? 'border-white/20 bg-white/[0.05]'
                          : 'border-white/[0.06] bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-white/[0.04] flex items-center justify-center p-1 shrink-0">
                          {player.logo && (
                            <img
                              src={player.logo}
                              alt=""
                              className="w-full h-full object-contain"
                            />
                          )}
                        </div>
                        <span className="font-semibold text-sm text-white truncate">
                          {player.name}
                        </span>
                        {isPlayerHost && (
                          <span className="text-xs font-medium text-amber-300 shrink-0">
                            Hôte
                          </span>
                        )}
                      </div>

                      {isHost && !isPlayerHost && (
                        <button
                          type="button"
                          onClick={() => handleSetHost(player.id)}
                          className="text-xs font-medium text-white/50 hover:text-white cursor-pointer shrink-0"
                        >
                          Nommer hôte
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {botCount > 0 && (
                <div className="pt-3 border-t border-white/[0.07] text-xs text-white/45">
                  Complété par {botCount} équipe{botCount > 1 ? 's' : ''} IA
                </div>
              )}
            </div>
          </div>

          {/* Colonne droite : Lancer ou Reprendre */}
          <div className="md:col-span-7 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#0C1018] p-6 sm:p-7 space-y-5">
              <div>
                <h2 className="m-0 text-xl font-bold text-white">
                  Nouvelle partie
                </h2>
                <p className="m-0 mt-1 text-sm text-white/50">
                  Saison complète à 16 équipes sur les 4 tournois internationaux.
                </p>
              </div>

              {isHost ? (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={campaignName}
                    maxLength={45}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="Nom de la partie (optionnel)"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder-white/35 outline-none focus:border-amber-400 transition-colors"
                  />

                  <button
                    type="button"
                    onClick={handleStartNewSeason}
                    disabled={isStarting || !isConnected}
                    className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-base transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isStarting ? 'Lancement…' : 'Lancer la partie'}
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white/60">
                  En attente de <strong className="text-white">{host?.name || "l'hôte"}</strong> pour démarrer.
                </div>
              )}
            </div>

            {recentSaves.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#0C1018] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="m-0 text-base font-semibold text-white">
                    Reprendre une partie
                  </h2>
                  {recentSaves.length > 3 && (
                    <button
                      type="button"
                      onClick={openSavesModal}
                      className="text-xs font-medium text-white/55 hover:text-white cursor-pointer"
                    >
                      Tout voir ({recentSaves.length})
                    </button>
                  )}
                </div>

                <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-xl overflow-hidden">
                  {recentSaves.slice(0, 3).map((save) => {
                    const ev = getSaveEventInfo(save.eventIndex);
                    const isBusyThis = loadingSaveId === save.id;

                    return (
                      <div
                        key={save.id}
                        className="flex items-center justify-between gap-4 px-4 py-3.5 bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-white truncate">
                              {save.label}
                            </span>
                            {save.isAutoSave && (
                              <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/70 text-[11px] font-medium shrink-0">
                                Auto
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-white/45 mt-0.5">
                            Année {save.year} • {ev.shortName} • {formatSaveDate(save.savedAt)}
                          </div>
                        </div>

                        {isHost && (
                          <button
                            type="button"
                            onClick={() => handleDirectLoadSave(save)}
                            disabled={Boolean(loadingSaveId)}
                            className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-black font-semibold text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            {isBusyThis ? '…' : 'Charger'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showCustomizer && (
        <TeamCustomizerModal
          availableLogos={availableLogos}
          initialName={me?.name || availableLogos[0]?.name || ''}
          initialTag={me?.tag || availableLogos[0]?.tag || ''}
          initialLogo={me?.logo || availableLogos[0]?.logo || ''}
          isSubmitting={isSubmittingTeam}
          error={error}
          onSave={handleSaveTeam}
          onClose={() => setShowCustomizer(false)}
        />
      )}
    </div>
  );
}
