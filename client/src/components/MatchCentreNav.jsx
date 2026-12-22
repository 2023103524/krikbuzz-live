const VIEWS = [
  { id: 'live', label: 'Live' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'results', label: 'Results' },
];

const FORMATS = [
  { id: 'ALL', label: 'All' },
  { id: 'T20', label: 'T20' },
  { id: 'ODI', label: 'ODI' },
  { id: 'TEST', label: 'TEST' },
];

export function MatchCentreNav({
  activeView,
  onViewChange,
  formatFilter,
  onFormatFilterChange,
}) {
  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-lg mx-auto">
        <nav aria-label="Match Centre Views" className="grid grid-cols-3 border-b border-gray-100">
          {VIEWS.map((view) => {
            const isActive = view.id === activeView;
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => onViewChange(view.id)}
                className={`py-2.5 px-2 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
                  isActive
                    ? 'border-krik-green text-krik-green bg-emerald-50/40'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                {view.id === 'live' && (
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                )}
                <span>{view.label}</span>
              </button>
            );
          })}
        </nav>

        {activeView !== 'live' && (
          <div className="px-3 py-2 flex items-center gap-1.5 overflow-x-auto bg-gray-50/70">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mr-1 shrink-0">
              Format
            </span>
            {FORMATS.map((fmt) => {
              const isSelected = formatFilter === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onFormatFilterChange(fmt.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition shrink-0 ${
                    isSelected
                      ? 'bg-krik-green text-white border-krik-green'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {fmt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
