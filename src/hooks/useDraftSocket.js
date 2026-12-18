import { registerCardInPool, unregisterCardFromPool } from '../constants/cardPlayers';
import { useEffect, useState } from 'react';
import { socket } from '../api/socket';
import {
  bindSessionTokenToSave,
  clearPlayerSessionToken,
  getPlayerSessionToken,
  getPlayerSessionTokenForSave,
  savePlayerSessionToken,
} from '../api/playerSession';
import { createInitialClientState } from '../constants/initialState';

/**
 * Encapsule la connexion socket et expose l'état du jeu ainsi que
 * tous les émetteurs d'événements utilisés par les vues.
 */
export function useDraftSocket() {
  const [state, setState] = useState(createInitialClientState);

  useEffect(() => {
    try {
      localStorage.removeItem('custom_cards');
    } catch {}
    ['custom-career-1793322955045', 'custom-career-1793322845982', 'custom-career-1793322188369'].forEach(id => {
      unregisterCardFromPool(id);
    });

    const handleUpdate = (newState) => {
      setState(newState);
      if (newState?.activeSaveId && newState?.participants?.some(p => p.id === socket.id && !p.isBot)) {
        bindSessionTokenToSave(newState.activeSaveId);
      }
    };

    const handleCardSaved = (card) => {
      registerCardInPool(card);
    };

    const handleCardDeleted = (cardId) => {
      unregisterCardFromPool(cardId);
    };

    const reconnectPlayer = (payload) => {
      const saveId = typeof payload === 'object' && payload !== null ? payload.saveId : null;
      const token = saveId ? getPlayerSessionTokenForSave(saveId) : getPlayerSessionToken();
      if (!token) return;

      socket.timeout(5000).emit('reconnect-player', token, (error, response) => {
        if (error) return;
        if (response?.ok) {
          savePlayerSessionToken(token, saveId);
        } else if (!saveId && response?.error === 'Cette ancienne session n’existe plus.') {
          clearPlayerSessionToken();
        }
      });
    };

    const handleSessionIssued = ({ playerToken, saveId } = {}) => {
      if (playerToken) {
        savePlayerSessionToken(playerToken, saveId || null);
      }
    };

    socket.on('draft-update', handleUpdate);
    socket.on('dev-card-saved', handleCardSaved);
    socket.on('dev-card-deleted', handleCardDeleted);
    socket.on('connect', reconnectPlayer);
    socket.on('game-loaded', reconnectPlayer);
    socket.on('player-session-issued', handleSessionIssued);
    socket.on('game-reset', clearPlayerSessionToken);
    socket.on('player-session-cleared', clearPlayerSessionToken);
    if (socket.connected) reconnectPlayer();

    return () => {
      socket.off('draft-update', handleUpdate);
      socket.off('dev-card-saved', handleCardSaved);
      socket.off('dev-card-deleted', handleCardDeleted);
      socket.off('connect', reconnectPlayer);
      socket.off('game-loaded', reconnectPlayer);
      socket.off('player-session-issued', handleSessionIssued);
      socket.off('game-reset', clearPlayerSessionToken);
      socket.off('player-session-cleared', clearPlayerSessionToken);
    };
  }, []);

  return {
    state,
    matchReady: (id) => socket.emit('match-ready', id),
    dismissMatch: (id) => socket.emit('dismiss-match', id),
    setLineupCard: (role, cardId) => socket.emit('set-lineup-card', { role, cardId }),
    toggleLineupReady: () => socket.emit('toggle-lineup-ready'),
  };
}
