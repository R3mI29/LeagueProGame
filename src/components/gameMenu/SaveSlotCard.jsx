import {
  formatSaveDate,
  getSaveEventInfo,
} from '../../utils/saveFormatters';

export default function SaveSlotCard({
  save,
  isActiveSlot,
  isInGame,
  busy,
  pendingAction,
  onSetPendingAction,
  onLoad,
  onOverwrite,
  onDelete,
}) {
  const ev = getSaveEventInfo(save.eventIndex);
  const confirmKeyLoad = `load:${save.id}`;
  const confirmKeyOverwrite = `overwrite:${save.id}`;
  const confirmKeyDelete = `delete:${save.id}`;

  const teamSummary =
    save.humanTeams?.length > 0
      ? save.humanTeams.map((t) => t.name || t.tag).join(', ')
      : '';

  return (
    <div
      className={`rounded-xl border px-4 py-3.5 transition-colors ${
        isActiveSlot
          ? 'border-emerald-400/50 bg-emerald-950/20'
          : 'border-white/10 bg-white/[0.02] hover:border-white/20'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-white truncate">
              {save.label || save.id.replace('.json', '')}
            </span>
            {isActiveSlot && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-300 text-[11px] font-medium shrink-0">
                Actif
              </span>
            )}
            {save.isAutoSave && (
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/65 text-[11px] font-medium shrink-0">
                Auto
              </span>
            )}
          </div>

          <div className="text-xs text-white/45 mt-1 truncate">
            Année {save.year || 1} • {ev.shortName} • {formatSaveDate(save.savedAt)}
            {teamSummary ? ` • ${teamSummary}` : ''}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pendingAction === confirmKeyLoad ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => onLoad(save.id)}
                className="px-3 py-1.5 rounded-lg bg-emerald-400 text-black font-semibold text-xs cursor-pointer"
              >
                Confirmer
              </button>
              <button
                type="button"
                onClick={() => onSetPendingAction(null)}
                className="px-2 py-1.5 rounded-lg border border-white/15 text-xs text-white/60 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (isInGame) onSetPendingAction(confirmKeyLoad);
                else onLoad(save.id);
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-400 hover:text-black border border-emerald-500/35 text-emerald-300 font-semibold text-xs transition-colors cursor-pointer"
            >
              Charger
            </button>
          )}

          {isInGame && !save.isAutoSave && (
            pendingAction === confirmKeyOverwrite ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onOverwrite(save.id)}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-semibold text-xs cursor-pointer"
                >
                  Confirmer
                </button>
                <button
                  type="button"
                  onClick={() => onSetPendingAction(null)}
                  className="px-2 py-1.5 rounded-lg border border-white/15 text-xs text-white/60 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => onSetPendingAction(confirmKeyOverwrite)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-white/80 font-medium text-xs transition-colors cursor-pointer"
              >
                Écraser
              </button>
            )
          )}

          {pendingAction === confirmKeyDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => onDelete(save.id)}
                className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-semibold text-xs cursor-pointer"
              >
                Supprimer
              </button>
              <button
                type="button"
                onClick={() => onSetPendingAction(null)}
                className="px-2 py-1.5 rounded-lg border border-white/15 text-xs text-white/60 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => onSetPendingAction(confirmKeyDelete)}
              className="px-2.5 py-1.5 rounded-lg text-rose-300/75 hover:text-rose-300 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer"
            >
              Supprimer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
