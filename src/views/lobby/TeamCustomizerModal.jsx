import { useMemo, useState } from 'react';

export default function TeamCustomizerModal({
  availableLogos,
  initialName,
  initialTag,
  initialLogo,
  isSubmitting,
  error,
  onSave,
  onClose,
}) {
  const [name, setName] = useState(initialName || '');
  const [tag, setTag] = useState(initialTag || '');
  const [selectedLogo, setSelectedLogo] = useState(initialLogo || availableLogos[0]?.logo || '');
  const [search, setSearch] = useState('');

  const filteredLogos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return availableLogos;
    return availableLogos.filter(
      (t) => t.name.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q)
    );
  }, [availableLogos, search]);

  const handlePickPreset = (team) => {
    setSelectedLogo(team.logo);
    setName(team.name);
    setTag(team.tag);
  };

  const handleRandomPreset = () => {
    if (availableLogos.length === 0) return;
    const randomTeam = availableLogos[Math.floor(Math.random() * availableLogos.length)];
    handlePickPreset(randomTeam);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ name, tag, logo: selectedLogo });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[15000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-[fadeIn_0.15s]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[780px] rounded-2xl border border-white/15 bg-[#0D111A] p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto text-white"
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
          <h2 className="m-0 text-xl font-bold text-white">
            Modifier mon équipe
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-white/60 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col sm:flex-row gap-4 items-center p-4 rounded-xl bg-white/[0.03] border border-white/10">
            <div className="w-16 h-16 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-2.5 shrink-0">
              {selectedLogo ? (
                <img
                  src={selectedLogo}
                  alt={name}
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <span className="text-xs text-white/30">Logo</span>
              )}
            </div>

            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-[1fr_110px_auto] gap-3 items-center">
              <input
                type="text"
                placeholder="Nom de l'équipe"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white font-medium outline-none focus:border-amber-400"
              />
              <input
                type="text"
                placeholder="TAG"
                value={tag}
                maxLength={4}
                onChange={(e) => setTag(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-center text-amber-400 font-bold uppercase outline-none focus:border-amber-400 text-sm"
              />
              <button
                type="button"
                onClick={handleRandomPreset}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Aléatoire
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-white/70">
                Choisir une équipe ({filteredLogos.length})
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-48 sm:w-60 rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white placeholder-white/35 outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-[260px] overflow-y-auto p-2.5 rounded-xl bg-black/30 border border-white/10">
              {filteredLogos.map((team) => {
                const isSelected = selectedLogo === team.logo;
                return (
                  <button
                    type="button"
                    key={team.name}
                    onClick={() => handlePickPreset(team)}
                    title={team.name}
                    className={`flex flex-col items-center justify-center gap-1.5 aspect-square p-2 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/[0.06] bg-white/[0.02] hover:border-white/25'
                    }`}
                  >
                    <img
                      src={team.logo}
                      alt={team.name}
                      onError={(ev) => {
                        ev.currentTarget.style.display = 'none';
                      }}
                      className="w-9 h-9 object-contain"
                    />
                    <span
                      className={`text-xs font-medium truncate max-w-full ${
                        isSelected ? 'text-amber-300' : 'text-white/55'
                      }`}
                    >
                      {team.tag}
                    </span>
                  </button>
                );
              })}
              {filteredLogos.length === 0 && (
                <div className="col-span-full py-8 text-center text-sm text-white/40">
                  Aucun résultat.
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-white/75 text-sm font-medium cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Enregistrement…' : 'Valider'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
