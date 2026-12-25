import { useCallback, useEffect, useRef, useState } from 'react';
import { MATCH_ID } from '../config.js';

function normalizeEntry(entry = {}) {
  return {
    view: entry.view || 'home',
    matchId: entry.matchId || MATCH_ID,
    matchTab: entry.matchTab || 'live',
    interactiveMode: entry.interactiveMode || 'feed',
    playerId: entry.playerId || '',
    seriesId: entry.seriesId || '',
    seriesTab: entry.seriesTab || 'matches',
    teamSlug: entry.teamSlug || '',
    teamTab: entry.teamTab || 'home',
    articleId: entry.articleId ?? null,
    teamsGender: entry.teamsGender || 'All',
    newsCategory: entry.newsCategory || 'all-stories',
  };
}

function entriesEqual(a, b) {
  if (!a || !b) return false;
  return (
    a.view === b.view &&
    a.matchId === b.matchId &&
    a.matchTab === b.matchTab &&
    a.interactiveMode === b.interactiveMode &&
    a.playerId === b.playerId &&
    a.seriesId === b.seriesId &&
    a.seriesTab === b.seriesTab &&
    a.teamSlug === b.teamSlug &&
    a.teamTab === b.teamTab &&
    a.articleId === b.articleId &&
    a.teamsGender === b.teamsGender &&
    a.newsCategory === b.newsCategory
  );
}

function entryToPath(entry) {
  if (entry.view === 'team_detail' && entry.teamSlug) {
    const slug = encodeURIComponent(entry.teamSlug);
    return entry.teamTab && entry.teamTab !== 'home'
      ? `/teams/${slug}?tab=${encodeURIComponent(entry.teamTab)}`
      : `/teams/${slug}`;
  }
  if (entry.view === 'series_detail' && entry.seriesId) {
    const slug = encodeURIComponent(entry.seriesId);
    return entry.seriesTab && entry.seriesTab !== 'matches'
      ? `/series/${slug}?tab=${encodeURIComponent(entry.seriesTab)}`
      : `/series/${slug}`;
  }
  if (entry.view === 'live' && entry.matchId) {
    return `/match/${encodeURIComponent(entry.matchId)}/${encodeURIComponent(entry.matchTab || 'live')}`;
  }
  if (entry.view === 'player' && entry.playerId) {
    return `/player/${encodeURIComponent(entry.playerId)}`;
  }
  if (entry.view === 'news') {
    return entry.newsCategory && entry.newsCategory !== 'all-stories'
      ? `/news?category=${encodeURIComponent(entry.newsCategory)}`
      : '/news';
  }
  if (entry.view === 'home') return '/';
  return `/${encodeURIComponent(entry.view.replace(/_/g, '-'))}`;
}

function parseEntryFromLocation(baseInitial = {}) {
  if (typeof window === 'undefined') return normalizeEntry(baseInitial);
  const path = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search || '');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);

  if (parts[0] === 'teams' && parts[1]) {
    return normalizeEntry({
      ...baseInitial,
      view: 'team_detail',
      teamSlug: parts[1],
      teamTab: params.get('tab') || 'home',
    });
  }
  if (parts[0] === 'series' && parts[1]) {
    return normalizeEntry({
      ...baseInitial,
      view: 'series_detail',
      seriesId: parts[1],
      seriesTab: params.get('tab') || 'matches',
    });
  }
  if (parts[0] === 'match' && parts[1]) {
    return normalizeEntry({
      ...baseInitial,
      view: 'live',
      matchId: parts[1],
      matchTab: parts[2] || 'live',
    });
  }
  if (parts[0] === 'player' && parts[1]) {
    return normalizeEntry({
      ...baseInitial,
      view: 'player',
      playerId: parts[1],
    });
  }
  const simpleViews = {
    'live-scores': 'live_scores',
    schedule: 'schedule',
    archives: 'archives',
    news: 'news',
    series: 'series',
    teams: 'teams',
    videos: 'videos',
    rankings: 'rankings',
  };
  if (parts[0] && simpleViews[parts[0]]) {
    return normalizeEntry({
      ...baseInitial,
      view: simpleViews[parts[0]],
      ...(parts[0] === 'news' ? { newsCategory: params.get('category') || 'all-stories' } : {}),
    });
  }
  return normalizeEntry(baseInitial);
}

export function useNavHistory(initial = {}) {
  const initialEntry = parseEntryFromLocation(initial);
  const [historyState, setHistoryState] = useState({
    entries: [initialEntry],
    index: 0,
  });

  const stateRef = useRef(historyState);
  stateRef.current = historyState;

  // Stamp initial browser history state once so Back/Forward can return to index 0
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history) return;
    const currentBrowserState = window.history.state;
    if (!currentBrowserState || typeof currentBrowserState.navHistoryIdx !== 'number') {
      window.history.replaceState(
        { navHistoryIdx: 0, entry: stateRef.current.entries[0] },
        '',
        entryToPath(stateRef.current.entries[0])
      );
    }
  }, []);

  // Keep in-app stack synchronized with browser Back / Forward buttons and window.history.back/forward
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handlePopState(event) {
      const browserState = event.state;
      if (browserState && typeof browserState.navHistoryIdx === 'number') {
        const targetIdx = browserState.navHistoryIdx;
        setHistoryState((prev) => {
          if (targetIdx >= 0 && targetIdx < prev.entries.length) {
            return { ...prev, index: targetIdx };
          }
          if (browserState.entry) {
            const restored = normalizeEntry(browserState.entry);
            return { entries: [restored], index: 0 };
          }
          return prev;
        });
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextInput) => {
    const prev = stateRef.current;
    const current = prev.entries[prev.index];
    const resolved =
      typeof nextInput === 'function' ? nextInput(current) : nextInput;
    const nextEntry = normalizeEntry(resolved);

    if (entriesEqual(current, nextEntry)) {
      return;
    }

    const truncated = prev.entries.slice(0, prev.index + 1);
    const nextEntries = [...truncated, nextEntry];
    const nextIndex = nextEntries.length - 1;

    setHistoryState({
      entries: nextEntries,
      index: nextIndex,
    });

    if (typeof window !== 'undefined' && window.history) {
      window.history.pushState(
        { navHistoryIdx: nextIndex, entry: nextEntry },
        '',
        entryToPath(nextEntry)
      );
    }
  }, []);

  const canGoBack = historyState.index > 0;
  const canGoForward = historyState.index < historyState.entries.length - 1;

  const goBack = useCallback(() => {
    const prev = stateRef.current;
    if (prev.index <= 0) return;

    if (typeof window !== 'undefined' && window.history) {
      window.history.back();
    } else {
      setHistoryState({ ...prev, index: prev.index - 1 });
    }
  }, []);

  const goForward = useCallback(() => {
    const prev = stateRef.current;
    if (prev.index >= prev.entries.length - 1) return;

    if (typeof window !== 'undefined' && window.history) {
      window.history.forward();
    } else {
      setHistoryState({ ...prev, index: prev.index + 1 });
    }
  }, []);

  const current = historyState.entries[historyState.index] || initialEntry;

  return {
    current,
    navigate,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
  };
}
