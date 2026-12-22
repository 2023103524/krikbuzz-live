const TABS = [
  { id: 'live', label: 'Live' },
  { id: 'predictions', label: 'Predictions' },
  { id: 'chat', label: 'Chat' },
  { id: 'ai', label: 'Ask AI' },
];

export function MatchTabs({ activeTab, onTabChange }) {
  return (
    <nav
      aria-label="Match sections"
      className="bg-white border-b border-gray-200 grid grid-cols-4"
    >
      {TABS.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`py-2.5 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
              isActive
                ? 'border-krik-green text-krik-green bg-emerald-50/40'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
