const MATCH_TABS = [
  { id: 'info', label: 'Info' },
  { id: 'live', label: 'Live' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'squads', label: 'Squads' },
  { id: 'overs', label: 'Overs' },
  { id: 'graphs', label: 'Graphs' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'commentary', label: 'Full Commentary' },
  { id: 'news', label: 'News' },
];

export function MatchSubTabs({ activeTab, onTabChange }) {
  return (
    <nav
      aria-label="Match Detail Tabs"
      className="bg-white border-b border-gray-200 flex items-center overflow-x-auto no-scrollbar px-2"
    >
      {MATCH_TABS.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`px-3 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition shrink-0 ${
              isActive
                ? 'border-[#009270] text-[#009270] font-bold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
