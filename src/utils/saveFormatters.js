import { EVENTS } from '../constants/seasonConfig';

export const PHASE_LABELS = {
  lobby: 'Salon principal',
  cards: 'Mercato & Roster',
  season_hub: 'Veille de Tournoi',
  tournament: 'Arbre du Tournoi',
  simulation: 'Matchs en direct',
};

export function getPhaseLabel(phase) {
  return PHASE_LABELS[phase] || phase || 'En cours';
}

export function getSaveEventInfo(eventIndex = 0) {
  const ev = EVENTS[eventIndex] || EVENTS[0];
  return {
    id: ev?.id || 'first_stand',
    name: ev?.name || 'First Stand',
    shortName: ev?.shortName || 'FS',
    logo: ev?.logo || '/logo/tournament/first-stand.webp',
    color: ev?.color || '#38BDF8',
  };
}

export function formatSaveDate(isoString) {
  if (!isoString) return 'Date inconnue';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';

  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `Aujourd'hui à ${timeStr}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return `Hier à ${timeStr}`;

  return `${date.toLocaleDateString('fr-FR')} à ${timeStr}`;
}
