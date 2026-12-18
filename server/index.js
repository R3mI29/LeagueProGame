import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { registerSocketHandlers } from './handlers/socketHandlers.js';
import { state } from './state/gameState.js';
import {
  archiveGameSnapshot,
  clearActiveGameSnapshot,
  createPersistentIo,
  deleteAllGameSnapshots,
  deleteGameSnapshot,
  flushGameSnapshot,
  listGameSnapshots,
  loadArchivedGame,
  loadGameSnapshot,
  overwriteGameSnapshot,
  quickSaveGameSnapshot,
} from './services/gamePersistenceService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());

app.use(express.static(path.join(__dirname, '../dist')));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Bypass-Tunnel-Reminder'],
  },
});

const restoreResult = await loadGameSnapshot(state);
if (restoreResult.restored) {
  console.log(`Partie restaurée depuis ${restoreResult.filePath} (${restoreResult.savedAt})`);
}
const persistentIo = createPersistentIo(io, state);
const gameManager = {
  archive: (label) => archiveGameSnapshot(state, { label }),
  overwrite: (saveId, label) => overwriteGameSnapshot(state, saveId, { label }),
  quickSave: (label) => quickSaveGameSnapshot(state, { label }),
  list: () => listGameSnapshots(),
  load: (saveId) => loadArchivedGame(state, saveId),
  delete: (saveId) => deleteGameSnapshot(saveId, { gameState: state }),
  deleteAll: () => deleteAllGameSnapshots({ gameState: state }),
  clearActive: () => clearActiveGameSnapshot(),
};

io.on('connection', (socket) => {
  registerSocketHandlers(persistentIo, socket, { gameManager });
});

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

const port = Number(process.env.PORT || 3001);
server.listen(port, '0.0.0.0', () => {
  console.log(`Serveur Esport actif sur le port ${port}`);
});

const shutdown = async (signal) => {
  console.log(`${signal} reçu, sauvegarde de la partie…`);
  if (state.phase !== 'lobby') {
    try {
      await archiveGameSnapshot(state, {
        label: `[AutoSave] Dernière session (Saison ${state.year || 1})`,
        isAutoSave: true,
      });
      console.log('[AUTOSAVE] Sauvegarde automatique de session mise à jour.');
    } catch (err) {
      console.error('[AUTOSAVE] Erreur lors de la sauvegarde de coupure:', err);
    }
  }
  await flushGameSnapshot(state);
  server.close(() => process.exit(0));
};

const handleCrash = async (error, type) => {
  console.error(`[CRASH] ${type}:`, error);
  if (state.phase !== 'lobby') {
    try {
      await archiveGameSnapshot(state, {
        label: `[AutoSave] Urgence (${type}) - Saison ${state.year || 1}`,
        isAutoSave: true,
      });
      await flushGameSnapshot(state);
      console.log("[AUTOSAVE] Sauvegarde automatique d'urgence mise à jour.");
    } catch (err) {
      console.error('[AUTOSAVE] Erreur lors de la sauvegarde de crash:', err);
    }
  }
  process.exit(1);
};

process.on('uncaughtException', (err) => handleCrash(err, 'uncaughtException'));
process.on('unhandledRejection', (err) => handleCrash(err, 'unhandledRejection'));
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGBREAK', () => shutdown('SIGBREAK'));
