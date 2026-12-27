import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { NEWS_CATEGORIES } from '../config.js';
import { NavHistoryButtons } from './NavHistoryButtons.jsx';
import { ASSOCIATE_TEAMS_LIST, TEST_TEAMS_LIST, TeamFlag } from './common/TeamFlag.jsx';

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
  onSelectNewsCategory,
  onSelectTeam,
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
  const [teamsMenuOpen, setTeamsMenuOpen] = useState(false);
  const [newsMenuOpen, setNewsMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [spacerHeight, setSpacerHeight] = useState(84);
  const closeTimerRef = useRef(null);
  const newsCloseTimerRef = useRef(null);
  const teamsDropdownRef = useRef(null);
  const newsDropdownRef = useRef(null);
  const headerRef = useRef(null);
  const lastScrollYRef = useRef(0);
  const menuOpenRef = useRef(false);

  menuOpenRef.current = mobileMenuOpen || teamsMenuOpen || newsMenuOpen;

  useEffect(() => {
    setHeaderVisible(true);
  }, [activeSection]);

  useEffect(() => {
    if (mobileMenuOpen || teamsMenuOpen || newsMenuOpen) {
      setHeaderVisible(true);
    }
  }, [mobileMenuOpen, teamsMenuOpen, newsMenuOpen]);

  useEffect(() => {
    lastScrollYRef.current = Math.max(0, window.scrollY || 0);
    function handleScroll() {
      const currentY = Math.max(0, window.scrollY || 0);
      const delta = currentY - lastScrollYRef.current;
      setIsScrolled(currentY > 60);

      if (currentY <= 60 || menuOpenRef.current) {
        setHeaderVisible(true);
      } else if (delta > 6) {
        setHeaderVisible(false);
      } else if (delta < -8) {
        setHeaderVisible(true);
      }

      lastScrollYRef.current = currentY;
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const updateHeight = () => {
      if (!mobileMenuOpen) {
        setSpacerHeight(el.offsetHeight || 84);
      }
    };
    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mobileMenuOpen]);

  useEffect(() => {
    function handleOutside(event) {
      if (teamsDropdownRef.current && !teamsDropdownRef.current.contains(event.target)) {
        setTeamsMenuOpen(false);
      }
      if (newsDropdownRef.current && !newsDropdownRef.current.contains(event.target)) {
        setNewsMenuOpen(false);
      }
    }
    function handleEsc(event) {
      if (event.key === 'Escape') {
        setTeamsMenuOpen(false);
        setNewsMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (newsCloseTimerRef.current) clearTimeout(newsCloseTimerRef.current);
    };
  }, []);

  function openTeamsMenu() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setNewsMenuOpen(false);
    setTeamsMenuOpen(true);
  }

  function scheduleCloseTeamsMenu() {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setTeamsMenuOpen(false);
    }, 150);
  }

  function openNewsMenu() {
    if (newsCloseTimerRef.current) {
      clearTimeout(newsCloseTimerRef.current);
      newsCloseTimerRef.current = null;
    }
    setTeamsMenuOpen(false);
    setNewsMenuOpen(true);
  }

  function scheduleCloseNewsMenu() {
    if (newsCloseTimerRef.current) clearTimeout(newsCloseTimerRef.current);
    newsCloseTimerRef.current = setTimeout(() => {
      setNewsMenuOpen(false);
    }, 150);
  }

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
    <>
      <header
        ref={headerRef}
        className={`fixed top-0 left-0 right-0 z-50 transition-transform duration-300 ease-in-out ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        } ${isScrolled && headerVisible ? 'shadow-lg' : 'shadow-sm'}`}
      >
      {/* Top Cricbuzz Green Brand & Navigation Bar */}
      <div className="bg-[#009270] text-white">
        <div className="max-w-[980px] mx-auto px-2 sm:px-3">
          <div className="flex items-center justify-between gap-2 h-12">
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <NavHistoryButtons
                canGoBack={canGoBack}
                canGoForward={canGoForward}
                onGoBack={onGoBack}
                onGoForward={onGoForward}
              />
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  onSelectSection('home');
                }}
                aria-label="Krikbuzz Live Home"
                className="flex items-center shrink-0 focus:outline-none hover:opacity-95 transition"
              >
                <img
                  src="/krikbuzz-logo.png"
                  alt="Krikbuzz Live"
                  className="h-[22px] sm:h-7 w-auto object-contain"
                />
              </a>
            </div>

            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-0.5"
            >
              {NAV_ITEMS.map((item) => {
                const isTeamsItem = item.id === 'teams';
                const isNewsItem = item.id === 'news';
                const isActive =
                  activeSection === item.id ||
                  (item.id === 'live_scores' && activeSection === 'live') ||
                  (isTeamsItem && activeSection === 'team_detail');

                if (isNewsItem) {
                  return (
                    <div
                      key={item.id}
                      ref={newsDropdownRef}
                      className="relative"
                      onMouseEnter={openNewsMenu}
                      onMouseLeave={scheduleCloseNewsMenu}
                    >
                      <button
                        type="button"
                        aria-haspopup="true"
                        aria-expanded={newsMenuOpen}
                        onClick={() => {
                          if (newsMenuOpen) {
                            setNewsMenuOpen(false);
                            onSelectSection('news');
                          } else {
                            openNewsMenu();
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded text-[13px] font-medium whitespace-nowrap transition ${
                          isActive || newsMenuOpen
                            ? 'bg-[#007358] text-white'
                            : 'text-emerald-50 hover:bg-white/10'
                        }`}
                      >
                        <span>News</span>
                        <span className="text-[10px]" aria-hidden="true">
                          ▾
                        </span>
                      </button>

                      {newsMenuOpen && (
                        <div className="absolute left-0 top-full mt-0 w-52 rounded-b-lg border border-gray-200 bg-white text-gray-800 shadow-xl z-50 py-1.5">
                          <ul className="divide-y divide-gray-50">
                            {NEWS_CATEGORIES.map((cat) => (
                              <li key={cat.slug}>
                                <a
                                  href={
                                    cat.slug === 'all-stories'
                                      ? '/news'
                                      : `/news?category=${encodeURIComponent(cat.slug)}`
                                  }
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setNewsMenuOpen(false);
                                    if (onSelectNewsCategory) {
                                      onSelectNewsCategory(cat.slug);
                                    } else {
                                      onSelectSection('news');
                                    }
                                  }}
                                  className="block px-3.5 py-2 text-[12px] font-medium text-gray-700 hover:bg-emerald-50 hover:text-[#009270] transition"
                                >
                                  {cat.label}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                }

                if (isTeamsItem) {
                  return (
                    <div
                      key={item.id}
                      ref={teamsDropdownRef}
                      className="relative"
                      onMouseEnter={openTeamsMenu}
                      onMouseLeave={scheduleCloseTeamsMenu}
                    >
                      <button
                        type="button"
                        aria-haspopup="true"
                        aria-expanded={teamsMenuOpen}
                        onClick={() => {
                          if (teamsMenuOpen) {
                            setTeamsMenuOpen(false);
                            onSelectSection('teams');
                          } else {
                            openTeamsMenu();
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded text-[13px] font-medium whitespace-nowrap transition ${
                          isActive || teamsMenuOpen
                            ? 'bg-[#007358] text-white'
                            : 'text-emerald-50 hover:bg-white/10'
                        }`}
                      >
                        <span>Teams</span>
                        <span className="text-[10px]" aria-hidden="true">
                          ▾
                        </span>
                      </button>

                      {teamsMenuOpen && (
                        <div className="absolute left-0 top-full mt-0 w-[410px] rounded-b-lg border border-gray-200 bg-white text-gray-800 shadow-xl z-50 p-4">
                          <div className="grid grid-cols-2 gap-x-5">
                            {/* Column 1: Test Teams */}
                            <div>
                              <h3 className="text-[12px] font-extrabold text-gray-900 mb-2">
                                Test Teams
                              </h3>
                              <ul className="space-y-1">
                                {TEST_TEAMS_LIST.map((team) => (
                                  <li key={team.code}>
                                    <a
                                      href={`/teams/${team.slug}`}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setTeamsMenuOpen(false);
                                        if (onSelectTeam) onSelectTeam(team.slug);
                                      }}
                                      className="flex items-center gap-2 py-1 px-1 rounded text-[12px] text-gray-700 hover:bg-emerald-50 hover:text-[#009270] transition"
                                    >
                                      <TeamFlag team={team.code} />
                                      <span className="truncate">{team.name}</span>
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Column 2: Associate Teams */}
                            <div>
                              <h3 className="text-[12px] font-extrabold text-gray-900 mb-2">
                                Associate Teams
                              </h3>
                              <ul className="space-y-1">
                                {ASSOCIATE_TEAMS_LIST.map((team) => (
                                  <li key={team.code}>
                                    <a
                                      href={`/teams/${team.slug}`}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setTeamsMenuOpen(false);
                                        if (onSelectTeam) onSelectTeam(team.slug);
                                      }}
                                      className="flex items-center gap-2 py-1 px-1 rounded text-[12px] text-gray-700 hover:bg-emerald-50 hover:text-[#009270] transition"
                                    >
                                      <TeamFlag team={team.code} />
                                      <span className="truncate">{team.name}</span>
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="mt-2 pt-2 border-t border-gray-100 flex justify-end">
                            <a
                              href="/teams"
                              onClick={(e) => {
                                e.preventDefault();
                                setTeamsMenuOpen(false);
                                onSelectSection('teams');
                              }}
                              className="text-[12px] font-semibold text-[#1D4ED8] hover:underline"
                            >
                              More...
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTeamsMenuOpen(false);
                      onSelectSection(item.id);
                    }}
                    className={`px-2 py-1.5 rounded text-[13px] font-medium whitespace-nowrap transition ${
                      isActive ? 'bg-[#007358] text-white' : 'text-emerald-50 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 shrink-0">
              <button
                type="button"
                onClick={wsStatus === 'live' ? () => onSelectSection('live') : onReconnect}
                title={wsStatus === 'live' ? 'Live WebSocket connected' : 'Tap to reconnect'}
                className="inline-flex items-center gap-1 rounded-full bg-black/20 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold tracking-wide shrink-0"
              >
                <span className={`h-2 w-2 rounded-full ${statusDot}`} />
                <span>{statusLabel}</span>
              </button>

              {user ? (
                <div className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-white/15 pl-2 pr-1 py-0.5 text-[10px] sm:text-[11px] font-medium min-w-0">
                  <span className="max-w-[56px] sm:max-w-[130px] truncate font-semibold">
                    {user.name}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider shrink-0 ${
                      user.role === 'admin'
                        ? 'bg-amber-300 text-amber-950'
                        : 'bg-emerald-200 text-emerald-950'
                    }`}
                  >
                    {user.role === 'admin' ? 'admin' : 'fan'}
                  </span>
                  <span className="hidden sm:inline text-emerald-100 tabular-nums shrink-0">
                    {user.points ?? 0} pts
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    aria-label="Log out"
                    className="rounded-full bg-white/20 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold hover:bg-white/30 shrink-0"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="rounded-full bg-white text-[#009270] px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-bold hover:bg-emerald-50 transition whitespace-nowrap"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="rounded-full border border-white/60 text-white px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-bold hover:bg-white/15 transition whitespace-nowrap"
                  >
                    Sign Up
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/15 hover:bg-white/25 text-white shrink-0 transition"
              >
                {mobileMenuOpen ? (
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Mobile slide-down drawer (< 768px) */}
          {mobileMenuOpen && (
            <nav
              id="mobile-nav-drawer"
              aria-label="Mobile Navigation Menu"
              className="md:hidden border-t border-white/15 py-2 grid grid-cols-2 gap-1.5"
            >
              {NAV_ITEMS.map((item) => {
                const isActive =
                  activeSection === item.id ||
                  (item.id === 'live_scores' && activeSection === 'live') ||
                  (item.id === 'teams' && activeSection === 'team_detail');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSelectSection(item.id);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-md text-xs font-semibold text-left transition ${
                      isActive
                        ? 'bg-[#007358] text-white'
                        : 'bg-white/10 text-emerald-50 hover:bg-white/20'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Tablet scrollable nav row (768px–1023px) */}
          <nav
            aria-label="Tablet Navigation"
            className="hidden md:flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar pb-2 w-full"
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
        <div className="max-w-[980px] mx-auto px-2 sm:px-3 h-9 flex items-center justify-between gap-2 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto whitespace-nowrap no-scrollbar touch-pan-x">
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
      <div aria-hidden="true" style={{ height: `${spacerHeight}px` }} />
    </>
  );
}
