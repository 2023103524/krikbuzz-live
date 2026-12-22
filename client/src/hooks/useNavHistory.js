import { useCallback, useEffect, useRef, useState } from 'react';
import { MATCH_ID } from '../config.js';

function normalizeEntry(entry = {}) {
  return {
    view: entry.view || 'home',
    matchId: entry.matchId || MATCH_ID,
    matchTab: entry.matchTab || 'live',
    playerId: entry.playerId || '',
    articleId: entry.articleId ?? null,
    teamsGender: entry.teamsGender || 'All',
  };
}

function entriesEqual(a, b) {
  if (!a || !b) return false;
  return (
    a.view === b.view &&
    a.matchId === b.matchId &&
    a.matchTab === b.matchTab &&
    a.playerId === b.playerId &&
    a.articleId === b.articleId &&
    a.teamsGender === b.teamsGender
  );
}

export function useNavHistory(initial = {}) {
  const initialEntry = normalizeEntry(initial);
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
        ''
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
        ''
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
