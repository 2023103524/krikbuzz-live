import { useEffect, useMemo, useState } from 'react';
import { API_URL } from '../config.js';
import { TeamFlag } from './common/TeamFlag.jsx';
import { LatestNewsSidebar } from './match/LatestNewsSidebar.jsx';

const TEAM_CATEGORIES = ['International', 'Domestic', 'League', 'Women'];

export function TeamsView({
  initialGender = 'All',
  onSelectTeam,
  onSelectArticle,
  onNavigateSection,
  hideSidebar = false,
}) {
  const [activeCategory, setActiveCategory] = useState(
    initialGender === 'Women' ? 'Women' : 'International'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialGender === 'Women') {
      setActiveCategory('Women');
    } else if (initialGender === 'Men') {
      setActiveCategory('International');
    }
  }, [initialGender]);

  useEffect(() => {
    let cancelled = false;
    async function loadTeams() {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/portal/teams`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          setTeams(Array.isArray(data.teams) ? data.teams : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadTeams();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teams.filter((t) => {
      const catMatch = (t.category || 'International') === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.code || '').toLowerCase().includes(q)
      );
    });
  }, [teams, activeCategory, searchQuery]);

  const testTeams = useMemo(
    () => filteredTeams.filter((t) => t.subGroup === 'Test Teams'),
    [filteredTeams]
  );
  const associateTeams = useMemo(
    () => filteredTeams.filter((t) => t.subGroup === 'Associate Teams'),
    [filteredTeams]
  );
  const otherTeams = useMemo(
    () =>
      activeCategory === 'International'
        ? filteredTeams.filter(
            (t) => t.subGroup !== 'Test Teams' && t.subGroup !== 'Associate Teams'
          )
        : filteredTeams,
    [filteredTeams, activeCategory]
  );

  function renderTeamRow(team) {
    return (
      <a
        key={`${team.gender}-${team.code}`}
        href={`/teams/${encodeURIComponent(team.slug || team.code.toLowerCase())}`}
        onClick={(e) => {
          if (onSelectTeam) {
            e.preventDefault();
            onSelectTeam(team.slug || team.code.toLowerCase());
          }
        }}
        className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 hover:border-[#009270] hover:bg-emerald-50/40 transition group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <TeamFlag team={team.code} className="w-8 h-5" />
          <div className="min-w-0">
            <span className="block text-[13px] font-bold text-gray-900 group-hover:text-[#009270] truncate">
              {team.name}
            </span>
            {team.bestRank && (
              <span className="text-[10px] font-semibold text-gray-400">
                #{team.bestRank.rank} in {team.bestRank.format}
              </span>
            )}
          </div>
        </div>
        <span
          aria-hidden="true"
          className="text-gray-400 group-hover:text-[#009270] text-sm font-bold shrink-0"
        >
          &gt;
        </span>
      </a>
    );
  }

  const mainContent = (
    <div className="rounded-lg bg-white border border-gray-200 p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[18px] sm:text-[20px] font-bold text-gray-900">Cricket Teams</h1>
        <span className="text-[11px] font-semibold text-gray-500">
          {filteredTeams.length} {filteredTeams.length === 1 ? 'team' : 'teams'}
        </span>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {TEAM_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1 rounded-full text-xs font-bold border transition ${
              activeCategory === cat
                ? 'bg-[#009270] text-white border-[#009270]'
                : 'bg-[#e6f2ef] text-gray-800 border-transparent hover:border-[#009270]/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search Team Input */}
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"
        >
          🔍
        </span>
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Team"
          aria-label="Search Team"
          className="w-full rounded-lg border border-gray-200 bg-gray-50 pl-8 pr-3 py-2 text-xs text-gray-900 placeholder-gray-400 focus:bg-white focus:border-[#009270] focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="rounded-lg bg-gray-50 border border-gray-200 p-3 animate-pulse">
              <div className="h-5 w-36 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      ) : filteredTeams.length === 0 ? (
        <p className="py-8 text-center text-xs text-gray-500">
          No teams matched &ldquo;{searchQuery}&rdquo;.
        </p>
      ) : activeCategory === 'International' ? (
        <div className="space-y-5">
          {testTeams.length > 0 && (
            <section className="space-y-2.5">
              <div className="rounded bg-[#e6f2ef] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-gray-700">
                TEST TEAMS
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {testTeams.map(renderTeamRow)}
              </div>
            </section>
          )}

          {associateTeams.length > 0 && (
            <section className="space-y-2.5">
              <div className="rounded bg-[#e6f2ef] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-gray-700">
                ASSOCIATE TEAMS
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {associateTeams.map(renderTeamRow)}
              </div>
            </section>
          )}

          {otherTeams.length > 0 && (
            <section className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {otherTeams.map(renderTeamRow)}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {otherTeams.map(renderTeamRow)}
        </div>
      )}
    </div>
  );

  if (hideSidebar) {
    return mainContent;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-8">{mainContent}</div>
      <div className="lg:col-span-4">
        <LatestNewsSidebar
          onSelectArticle={onSelectArticle}
          onViewAll={() => onNavigateSection && onNavigateSection('news')}
        />
      </div>
    </div>
  );
}
