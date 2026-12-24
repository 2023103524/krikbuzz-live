import { useAuth } from '../context/AuthContext.jsx';
import { NavHistoryButtons } from './NavHistoryButtons.jsx';

const NAV_ITEMS = [
  { id: 'live_scores', label: 'Live Scores' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'archives', label: 'Archives' },
  { id: 'news', label: 'News' },
  { id: 'series', label: 'Series' },
  { id: 'teams', label: 'Teams' },
  { id: 'videos', label: 'Videos' },
  { id: 'rankings', label: 'Rankings' },
];

function getTickerLabel(match) {
  if (match.matchId === 'demo') {
    const score = match.score
      ? `${match.battingTeam} ${match.score.runs}/${match.score.wickets}`
      : `${match.teams?.home} vs ${match.teams?.away}`;
    return `DEMO · ${score} (LIVE)`;
  }
  if (match.status === 'completed') {
    return `${match.teams?.home} vs ${match.teams?.away} · ${match.resultSummary || 'Result'}`;
  }
  return `${match.teams?.home} vs ${match.teams?.away} · Preview`;
}

export function Navbar({
  activeSection,
  onSelectSection,
  wsStatus,
  onReconnect,
  onOpenAuth,
  matches,
  tickerFormat,
  onTickerFormatChange,
  onSelectMatch,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
}) {
  const { user, logout } = useAuth();

  const statusDot =
    wsStatus === 'live'
      ? 'bg-emerald-300 animate-pulse'
      : wsStatus === 'offline'
      ? 'bg-red-400'
      : 'bg-amber-300 animate-pulse';

  const statusLabel =
    wsStatus === 'live' ? 'LIVE' : wsStatus === 'offline' ? 'OFFLINE' : 'SYNC';

  const filteredTickerMatches = (matches || []).filter((m) =>
    tickerFormat === 'ALL' ? true : (m.format || 'T20') === tickerFormat
  );

  return (
    <header className="sticky top-0 z-30 shadow-sm">
      {/* Top Cricbuzz Green Brand & Navigation Bar */}
      <div className="bg-[#009270] text-white">
        <div className="max-w-[980px] mx-auto px-2 sm:px-3">
          <div className="flex items-center justify-between gap-2 h-12">
            <div className="flex items-center gap-2 shrink-0">
              <NavHistoryButtons
                canGoBack={canGoBack}
                canGoForward={canGoForward}
                onGoBack={onGoBack}
                onGoForward={onGoForward}
              />
              <button
                type="button"
                onClick={() => onSelectSection('home')}
                className="flex items-center gap-1.5 shrink-0 focus:outline-none"
              >
                <span className="text-lg sm:text-xl font-black tracking-tight lowercase">
                  krikbuzz
                </span>
                <span className="hidden sm:inline-block rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  Live
                </span>
              </button>
            </div>

            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-0.5 overflow-x-auto no-scrollbar"
            >
              {NAV_ITEMS.map((item) => {
                const isActive =
                  activeSection === item.id ||
                  (item.id === 'live_scores' && activeSection === 'live');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`px-2 py-1.5 rounded text-[13px] font-medium whitespace-nowrap transition ${
                      isActive ? 'bg-[#007358] text-white' : 'text-emerald-50 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={wsStatus === 'live' ? () => onSelectSection('live') : onReconnect}
                title={wsStatus === 'live' ? 'Live WebSocket connected' : 'Tap to reconnect'}
                className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-bold tracking-wide"
              >
                <span className={`h-2 w-2 rounded-full ${statusDot}`} />
                <span>{statusLabel}</span>
              </button>

              {user ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 pl-2.5 pr-1 py-0.5 text-[11px] font-medium">
                  <span className="max-w-[95px] sm:max-w-[140px] truncate">
                    {user.name} · {user.points} pts
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold hover:bg-white/30"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="rounded-full bg-white text-[#009270] px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-50 transition"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>

          {/* Mobile / Tablet scrollable nav row */}
          <nav
            aria-label="Mobile Navigation"
            className="flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeSection === item.id ||
                (item.id === 'live_scores' && activeSection === 'live');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    isActive ? 'bg-[#007358] text-white' : 'text-emerald-50 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Dark Charcoal Sub-Navbar Match Ticker */}
      <div className="bg-[#4A4A4A] text-white border-b border-black/15">
        <div className="max-w-[980px] mx-auto px-2 sm:px-3 h-9 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto whitespace-nowrap no-scrollbar">
            <span className="bg-[#333333] text-gray-200 px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider shrink-0">
              MATCHES
            </span>

            {filteredTickerMatches.map((m) => (
              <button
                key={m.matchId}
                type="button"
                onClick={() => onSelectMatch(m)}
                className={`text-[11px] whitespace-nowrap px-2 py-0.5 rounded transition shrink-0 ${
                  m.matchId === 'demo'
                    ? 'bg-emerald-600/35 text-emerald-100 hover:bg-emerald-600/55 font-semibold'
                    : 'text-gray-200 hover:bg-white/10'
                }`}
              >
                {getTickerLabel(m)}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter ticker by format"
            value={tickerFormat}
            onChange={(e) => onTickerFormatChange(e.target.value)}
            className="bg-[#3A3A3A] text-gray-100 text-[11px] font-bold px-2 py-0.5 rounded border border-white/15 focus:outline-none shrink-0"
          >
            <option value="ALL">ALL</option>
            <option value="T20">T20</option>
            <option value="ODI">ODI</option>
            <option value="TEST">TEST</option>
          </select>
        </div>
      </div>
    </header>
  );
}
