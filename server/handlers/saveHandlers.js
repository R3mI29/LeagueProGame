import { state as defaultState, returnToLobbyState } from '../state/gameState.js';
import {
  clearActiveGameSnapshot,
  deleteAllGameSnapshots,
  deleteGameSnapshot,
} from '../services/gamePersistenceService.js';
import {
  assignHost,
  clearPlayerSessions,
  createPlayerSession,
  ensureConnectedHost,
  reconnectPlayer,
  transferPlayerIdentity,
} from '../services/playerSessionService.js';

const SAVE_ID_PATTERN = /^[a-zA-Z0-9._-]+\.json$/;

const defaultGameManager = {
  async archive(label = 'partie') {
    return { saveId: null, label };
  },
  async overwrite(saveId) {
    return { saveId };
  },
  async quickSave(label = 'partie') {
    return { saveId: null, label };
  },
  async list() {
    return [];
  },
  async load() {
    return { restored: false };
  },
  async delete(saveId) {
    return deleteGameSnapshot(saveId);
  },
  async deleteAll() {
    return deleteAllGameSnapshots();
  },
  async clearActive() {
    return clearActiveGameSnapshot();
  },
};

export function registerSaveHandlers(io, socket, {
  state = defaultState,
  gameManager = defaultGameManager,
  getCurrentPlayer = () => state.participants.find(p => p.id === socket.id),
  isCurrentPlayerHost = () => Boolean(getCurrentPlayer()?.isHost),
} = {}) {
  const manager = { ...defaultGameManager, ...gameManager };

  const resetSessionToLobby = async () => {
    await manager.clearActive();
    clearPlayerSessions();
    returnToLobbyState();
    ensureConnectedHost(state, socket.id);

    state.participants.forEach((participant) => {
      if (!participant.isBot) {
        const freshToken = createPlayerSession(participant.id);
        if (participant.id === socket.id) {
          socket.emit('player-session-issued', { playerToken: freshToken });
        }
      }
    });

    io.emit('draft-update', state);
  };

  socket.on('list-game-saves', async (acknowledge = () => {}) => {
    try {
      acknowledge({ ok: true, saves: await manager.list() });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });

  socket.on('save-game', async (label, acknowledge = () => {}) => {
    if (!isCurrentPlayerHost()) return acknowledge({ ok: false, error: "Seul l'hôte peut sauvegarder la partie." });
    try {
      const cleanLabel = typeof label === 'string' && label.trim() ? label.trim() : `Saison ${state.year || 1}`;
      const save = await manager.archive(cleanLabel);
      io.emit('draft-update', state);
      acknowledge({ ok: true, save });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });

  socket.on('quick-save-game', async (label, acknowledge = () => {}) => {
    const callback = typeof label === 'function' ? label : acknowledge;
    const explicitLabel = typeof label === 'string' && label.trim() ? label.trim() : null;
    if (!isCurrentPlayerHost()) return callback({ ok: false, error: "Seul l'hôte peut sauvegarder la partie." });
    try {
      const save = await manager.quickSave(explicitLabel);
      io.emit('draft-update', state);
      callback({ ok: true, save });
    } catch (error) {
      callback({ ok: false, error: error.message });
    }
  });

  socket.on('overwrite-game-save', async (payload, acknowledge = () => {}) => {
    if (!isCurrentPlayerHost()) return acknowledge({ ok: false, error: "Seul l'hôte peut sauvegarder par-dessus une archive." });
    try {
      const saveId = typeof payload === 'string' ? payload : payload?.saveId;
      const customLabel = typeof payload === 'object' && payload?.label ? payload.label : null;
      if (!saveId || !SAVE_ID_PATTERN.test(saveId)) {
        return acknowledge({ ok: false, error: 'ID de sauvegarde invalide.' });
      }
      const save = await manager.overwrite(saveId, customLabel);
      io.emit('draft-update', state);
      acknowledge({ ok: true, save });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });

  socket.on('save-and-quit', async (label, acknowledge = () => {}) => {
    if (!isCurrentPlayerHost()) return acknowledge({ ok: false, error: "Seul l'hôte peut sauvegarder et quitter." });
    try {
      const cleanLabel = typeof label === 'string' && label.trim() ? label.trim() : `Saison ${state.year || 1}`;
      const save = await manager.archive(cleanLabel);
      await resetSessionToLobby();
      acknowledge({ ok: true, save });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });

  socket.on('quick-save-and-quit', async (label, acknowledge = () => {}) => {
    const callback = typeof label === 'function' ? label : acknowledge;
    const explicitLabel = typeof label === 'string' && label.trim() ? label.trim() : null;
    if (!isCurrentPlayerHost()) return callback({ ok: false, error: "Seul l'hôte peut sauvegarder et quitter." });
    try {
      const save = await manager.quickSave(explicitLabel);
      await resetSessionToLobby();
      callback({ ok: true, save });
    } catch (error) {
      callback({ ok: false, error: error.message });
    }
  });

  socket.on('overwrite-and-quit', async (saveId, acknowledge = () => {}) => {
    if (!isCurrentPlayerHost()) return acknowledge({ ok: false, error: "Seul l'hôte peut sauvegarder et quitter." });
    try {
      if (!SAVE_ID_PATTERN.test(saveId)) {
        return acknowledge({ ok: false, error: 'ID de sauvegarde invalide.' });
      }
      const save = await manager.overwrite(saveId);
      await resetSessionToLobby();
      acknowledge({ ok: true, save });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });

  socket.on('quit-to-menu', async (acknowledge = () => {}) => {
    if (!isCurrentPlayerHost()) return acknowledge({ ok: false, error: "Seul l'hôte peut quitter vers le menu." });
    try {
      await resetSessionToLobby();
      acknowledge({ ok: true });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });

  socket.on('delete-game-save', async (saveId, callback = () => {}) => {
    if (!isCurrentPlayerHost()) {
      return callback({ ok: false, error: "Seul l'hôte peut supprimer les sauvegardes." });
    }
    try {
      if (!SAVE_ID_PATTERN.test(saveId)) {
        throw new Error('ID de sauvegarde invalide');
      }
      await manager.delete(saveId);
      io.emit('draft-update', state);
      callback({ ok: true, saveId });
    } catch (error) {
      console.error('Erreur lors de la suppression de la sauvegarde:', error);
      callback({ ok: false, error: 'Impossible de supprimer la sauvegarde.' });
    }
  });

  socket.on('delete-all-game-saves', async (callback = () => {}) => {
    if (!isCurrentPlayerHost()) {
      return callback({ ok: false, error: "Seul l'hôte peut supprimer toutes les sauvegardes." });
    }
    try {
      await manager.deleteAll();
      io.emit('draft-update', state);
      callback({ ok: true });
    } catch (error) {
      console.error('Erreur lors de la purge des sauvegardes:', error);
      callback({ ok: false, error: 'Impossible de purger les sauvegardes.' });
    }
  });

  socket.on('new-game', async (acknowledge = () => {}) => {
    if (!isCurrentPlayerHost()) return acknowledge({ ok: false, error: "Seul l'hôte peut réinitialiser la partie." });
    try {
      await resetSessionToLobby();
      acknowledge({ ok: true });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });

  socket.on('load-game', async ({ saveId, playerToken } = {}, acknowledge = () => {}) => {
    if (state.participants.length > 0 && !isCurrentPlayerHost()) {
      return acknowledge({ ok: false, error: "Seul l'hôte peut charger une partie." });
    }
    try {
      const result = await manager.load(saveId);
      let reconnectResult = reconnectPlayer(state, playerToken, socket.id);
      let issuedToken = reconnectResult.ok ? playerToken : null;

      // En solo (1 seule équipe humaine dans la sauvegarde), reconnexion automatique directe même sans token
      if (!reconnectResult.ok) {
        const humanSlots = (state.participants || []).filter(
          p => !p.id.startsWith('bot-') && !p.isPermanentBot
        );
        if (humanSlots.length === 1) {
          const soleHuman = humanSlots[0];
          const oldId = soleHuman.id;
          transferPlayerIdentity(state, oldId, socket.id);
          soleHuman.id = socket.id;
          soleHuman.isBot = false;
          soleHuman.isDisconnected = false;
          issuedToken = createPlayerSession(socket.id);
          reconnectResult = { ok: true, playerId: socket.id, playerName: soleHuman.name };
        }
      }

      if (reconnectResult.ok) {
        assignHost(state, socket.id);
      }
      state.awaitingResumeDecision = false;
      io.emit('game-loaded', { saveId });
      io.emit('draft-update', state);
      acknowledge({
        ok: true,
        result,
        reconnected: reconnectResult.ok,
        playerToken: issuedToken,
        saveId,
      });
    } catch (error) {
      acknowledge({ ok: false, error: error.message });
    }
  });
}
