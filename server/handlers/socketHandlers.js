import { state } from '../state/gameState.js';
import { registerLobbyHandlers } from './lobbyHandlers.js';
import { registerCardHandlers } from './cardHandlers.js';
import { registerTournamentHandlers } from './tournamentHandlers.js';
import { registerSaveHandlers } from './saveHandlers.js';
import { registerDevHandlers } from './devHandlers.js';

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
    return { deleted: true, saveId };
  },
  async deleteAll() {
    return { deletedAll: true };
  },
  async clearActive() {
    return true;
  },
};

export function registerSocketHandlers(io, socket, { gameManager = defaultGameManager } = {}) {
  socket.emit('draft-update', state);

  const mergedGameManager = {
    ...defaultGameManager,
    ...gameManager,
  };

  const getCurrentPlayer = () => state.participants.find(participant => participant.id === socket.id);
  const isCurrentPlayerHost = () => {
    const player = getCurrentPlayer();
    if (!player) return false;
    if (player.isHost) return true;
    const humanParticipants = state.participants.filter(p => !p.id.startsWith('bot-') && !p.isPermanentBot && !p.isBot);
    if (humanParticipants.length <= 1) {
      player.isHost = true;
      return true;
    }
    const currentHost = state.participants.find(p => p.isHost && !p.isBot);
    if (!currentHost && humanParticipants[0]?.id === player.id) {
      player.isHost = true;
      return true;
    }
    return false;
  };

  const context = {
    state,
    gameManager: mergedGameManager,
    getCurrentPlayer,
    isCurrentPlayerHost,
  };

  registerLobbyHandlers(io, socket, context);
  registerCardHandlers(io, socket, context);
  registerTournamentHandlers(io, socket, context);
  registerSaveHandlers(io, socket, context);
  registerDevHandlers(io, socket, context);
}
