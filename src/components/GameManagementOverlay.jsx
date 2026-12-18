import { useCallback, useEffect, useState } from 'react';
import {
  bindSessionTokenToSave,
  clearAllSaveSessionTokens,
  clearPlayerSessionToken,
  getPlayerSessionTokenForSave,
  removeSaveSessionToken,
  savePlayerSessionToken,
} from '../api/playerSession';
import {
  formatSaveDate,
  getSaveEventInfo,
} from '../utils/saveFormatters';
import SaveSlotCard from './gameMenu/SaveSlotCard';

export default function GameManagementOverlay({ socket, state }) {
  const me = state.participants?.find((participant) => participant.id === socket.id);
  const [open, setOpen] = useState(false);
  const [saves, setSaves] = useState([]);
  const [newSlotName, setNewSlotName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  const humanParticipants =
    state.participants?.filter((p) => !p.id.startsWith('bot-') && !p.isPermanentBot && !p.isBot) || [];
  const host =
    state.participants?.find((p) => p.isHost && !p.isBot) || humanParticipants[0] || state.participants?.[0];
  const isHost =
    Boolean(me?.isHost) || Boolean(me && host && me.id === host.id) || (humanParticipants.length <= 1 && Boolean(me));
  const isInGame = state.phase !== 'lobby';
  const decisionRequired = Boolean(state.awaitingResumeDecision) && isHost && !dismissed;
  const visible = open || decisionRequired;

  const request = useCallback(
    (event, payload) =>
      new Promise((resolve, reject) => {
        const args = payload === undefined ? [] : [payload];
        socket.timeout(8000).emit(event, ...args, (timeoutError, response) => {
          if (timeoutError) return reject(new Error('Le serveur ne répond pas.'));
          if (!response?.ok) return reject(new Error(response?.error || 'Action impossible.'));
          resolve(response);
        });
      }),
    [socket]
  );

  const notifySavesChanged = () => {
    window.dispatchEvent(new CustomEvent('saves-updated'));
  };

  const refreshSaves = useCallback(async () => {
    try {
      const response = await request('list-game-saves');
      setSaves(response.saves || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [request]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setDismissed(true);
    setPendingAction(null);
    setError('');
    setSuccess('');
  }, []);

  useEffect(() => {
    const handleOpen = () => {
      setOpen(true);
      setDismissed(false);
    };
    window.addEventListener('open-game-management', handleOpen);
    return () => window.removeEventListener('open-game-management', handleOpen);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, handleClose]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    request('list-game-saves')
      .then((response) => {
        if (active) setSaves(response.saves || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [visible, request]);

  const run = async (action, successMsg = '') => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
      if (successMsg) setSuccess(successMsg);
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResume = () =>
    run(async () => {
      await request('resume-game');
      handleClose();
    });

  const handleQuickSave = () =>
    run(async () => {
      const res = await request('quick-save-game');
      if (res.save?.saveId) {
        bindSessionTokenToSave(res.save.saveId);
      }
      await refreshSaves();
      notifySavesChanged();
    }, 'Partie sauvegardée.');

  const handleQuickSaveAndQuit = () =>
    run(async () => {
      const res = await request('quick-save-and-quit');
      if (res.save?.saveId) {
        bindSessionTokenToSave(res.save.saveId);
      }
      notifySavesChanged();
      handleClose();
    });

  const handleCreateNewSlot = (e) => {
    if (e) e.preventDefault();
    return run(async () => {
      const label = newSlotName.trim() || `Saison ${state.year || 1}`;
      const res = await request('save-game', label);
      if (res.save?.saveId) {
        bindSessionTokenToSave(res.save.saveId);
      }
      setNewSlotName('');
      await refreshSaves();
      notifySavesChanged();
    }, 'Sauvegarde créée.');
  };

  const handleOverwriteSave = (saveId) =>
    run(async () => {
      await request('overwrite-game-save', saveId);
      bindSessionTokenToSave(saveId);
      setPendingAction(null);
      await refreshSaves();
      notifySavesChanged();
    }, 'Sauvegarde mise à jour.');

  const handleLoadSave = (saveId) =>
    run(async () => {
      const tokenForSave = getPlayerSessionTokenForSave(saveId);
      const response = await request('load-game', {
        saveId,
        playerToken: tokenForSave,
      });
      if (response.playerToken) {
        savePlayerSessionToken(response.playerToken, saveId);
      } else if (!response.reconnected) {
        clearPlayerSessionToken();
      }
      setPendingAction(null);
      handleClose();
    });

  const handleDeleteSave = (saveId) =>
    run(async () => {
      await request('delete-game-save', saveId);
      removeSaveSessionToken(saveId);
      setPendingAction(null);
      await refreshSaves();
      notifySavesChanged();
    }, 'Sauvegarde supprimée.');

  const handleDeleteAllSaves = () =>
    run(async () => {
      await request('delete-all-game-saves');
      clearAllSaveSessionTokens();
      setPendingAction(null);
      await refreshSaves();
      notifySavesChanged();
    }, 'Sauvegardes supprimées.');

  const handleQuitWithoutSaving = () =>
    run(async () => {
      await request('quit-to-menu');
      setPendingAction(null);
      handleClose();
    });

  const handleGuestLeaveFranchise = () =>
    run(async () => {
      await request('leave-game');
      clearPlayerSessionToken();
      setPendingAction(null);
      handleClose();
    });

  const currentEvent = getSaveEventInfo(state.eventIndex);

  return (
    <>
      {me && isInGame && (
        <div className="fixed right-4 top-4 z-[9500]">
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setDismissed(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-white/15 hover:border-white/30 bg-[#0D111A]/90 hover:bg-[#141A28] px-3.5 py-2 text-sm font-medium text-white backdrop-blur-md transition-colors cursor-pointer shadow-lg"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                state.activeSaveId ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>Menu</span>
          </button>
        </div>
      )}

      {visible && (
        <div
          onClick={handleClose}
          className="fixed inset-0 z-[20000] flex items-center justify-center overflow-y-auto bg-black/80 p-4 font-sans backdrop-blur-sm animate-[fadeIn_0.15s]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[700px] rounded-2xl border border-white/15 bg-[#0D111A] p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto text-white space-y-5"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="m-0 text-xl font-bold text-white">
                  {decisionRequired
                    ? 'Reprendre la partie'
                    : isInGame
                    ? 'Menu de la partie'
                    : 'Sauvegardes'}
                </h2>
                {isInGame && (
                  <div className="text-xs text-white/50 mt-0.5">
                    Année {state.year || 1} • {currentEvent.name}
                    {state.lastSavedAt ? ` • Sauvegardé ${formatSaveDate(state.lastSavedAt)}` : ''}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-white/60 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                ✕
              </button>
            </div>

            {success && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
                {success}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-sm text-rose-200">
                {error}
              </div>
            )}

            {!isHost ? (
              <div className="space-y-4 py-2">
                <p className="text-sm text-white/65 m-0">
                  La partie est gérée par <strong className="text-white">{host?.name || "l'hôte"}</strong>.
                </p>

                {isInGame && me && (
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                    <span className="text-sm text-white/60">Quitter et confier mon équipe à l'IA</span>

                    {pendingAction === 'guest-leave' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleGuestLeaveFranchise}
                          className="px-3.5 py-2 rounded-lg bg-rose-500 text-white font-semibold text-xs cursor-pointer"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAction(null)}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-white/70 cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingAction('guest-leave')}
                        className="px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/15 font-medium text-xs cursor-pointer"
                      >
                        Quitter la partie
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                {decisionRequired && (
                  <div className="rounded-xl border border-white/15 bg-white/[0.04] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-sm text-white/80">
                      Session en cours : <strong>{state.activeSaveLabel || `Saison ${state.year || 1}`}</strong>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleResume}
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-sm cursor-pointer shrink-0"
                    >
                      Continuer
                    </button>
                  </div>
                )}

                {isInGame && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleQuickSave}
                        className="py-3 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Sauvegarder
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleQuickSaveAndQuit}
                        className="py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Sauvegarder et quitter
                      </button>
                    </div>

                    <form onSubmit={handleCreateNewSlot} className="flex gap-2">
                      <input
                        type="text"
                        value={newSlotName}
                        maxLength={45}
                        onChange={(e) => setNewSlotName(e.target.value)}
                        placeholder="Nouvelle sauvegarde sous un autre nom…"
                        className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none focus:border-white/40"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        Créer
                      </button>
                    </form>
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white/60">
                      Sauvegardes ({saves.length})
                    </span>

                    {saves.length > 0 && (
                      pendingAction === 'delete-all' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleDeleteAllSaves}
                            className="px-3 py-1 rounded-lg bg-rose-500 text-white font-semibold text-xs cursor-pointer"
                          >
                            Confirmer la suppression
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingAction(null)}
                            className="text-xs text-white/60 hover:text-white cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setPendingAction('delete-all')}
                          className="text-xs font-medium text-rose-300/80 hover:text-rose-300 cursor-pointer"
                        >
                          Tout supprimer
                        </button>
                      )
                    )}
                  </div>

                  <div className="max-h-[300px] space-y-2 overflow-y-auto">
                    {saves.map((save) => (
                      <SaveSlotCard
                        key={save.id}
                        save={save}
                        isActiveSlot={Boolean(state.activeSaveId && state.activeSaveId === save.id)}
                        isInGame={isInGame}
                        busy={busy}
                        pendingAction={pendingAction}
                        onSetPendingAction={setPendingAction}
                        onLoad={handleLoadSave}
                        onOverwrite={handleOverwriteSave}
                        onDelete={handleDeleteSave}
                      />
                    ))}

                    {saves.length === 0 && (
                      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center text-sm text-white/45">
                        Aucune sauvegarde.
                      </div>
                    )}
                  </div>
                </div>

                {isInGame && (
                  <div className="pt-3 border-t border-white/10 flex justify-end">
                    {pendingAction === 'quit-no-save' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleQuitWithoutSaving}
                          className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs cursor-pointer"
                        >
                          Confirmer le retour au salon
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAction(null)}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-white/70 hover:text-white cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingAction('quit-no-save')}
                        className="text-xs font-medium text-rose-300/80 hover:text-rose-300 cursor-pointer"
                      >
                        Quitter sans sauvegarder
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
