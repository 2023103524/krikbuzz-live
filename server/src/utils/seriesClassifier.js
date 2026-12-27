export function deriveSeriesName(match) {
  if (match.series) {
    return match.series;
  }
  if (match.matchId === 'demo') {
    return 'IND vs AUS Live Showcase 2026';
  }
  if (match.matchId?.includes('t20-1') && match.teams?.home === 'MI') {
    return 'Indian T20 League Classics';
  }
  if (match.matchId === 'upcoming-t20-2') {
    return 'Indian T20 League Classics';
  }
  if (match.matchId === 'completed-odi-1') {
    return 'England Tour of India 2026';
  }
  if (match.matchId === 'completed-test-1') {
    return 'Border-Gavaskar Trophy 2026';
  }
  if (match.matchId === 'upcoming-t20-1') {
    return 'South Africa Tour of India 2026';
  }
  if (match.matchId === 'upcoming-odi-1') {
    return 'New Zealand Tour of Australia 2026';
  }
  if (match.matchId === 'upcoming-test-1') {
    return 'India Tour of England 2026';
  }
  return `${match.teams?.home || ''} vs ${match.teams?.away || ''} (${match.format})`;
}

export function classifySeries(matches = []) {
  const uniqueTeams = new Set();
  for (const m of matches) {
    if (m.teams?.home) uniqueTeams.add(m.teams.home);
    if (m.teams?.away) uniqueTeams.add(m.teams.away);
  }
  const hasLeagueCat = matches.some((m) => m.category === 'League');
  const hasDomesticCat = matches.some((m) => m.category === 'Domestic');

  if (hasLeagueCat) {
    return { seriesType: 'league', hasPointsTable: true };
  }
  if (hasDomesticCat) {
    return { seriesType: 'domestic', hasPointsTable: true };
  }
  if (uniqueTeams.size >= 3) {
    return { seriesType: 'tri-series', hasPointsTable: true };
  }
  return { seriesType: 'bilateral', hasPointsTable: false };
}

export function annotateMatchesWithSeriesMeta(matches = [], allMatchesForContext = matches) {
  const grouped = new Map();
  for (const m of allMatchesForContext) {
    const sName = deriveSeriesName(m);
    if (!grouped.has(sName)) grouped.set(sName, []);
    grouped.get(sName).push(m);
  }

  const classBySeries = new Map();
  for (const [sName, items] of grouped.entries()) {
    classBySeries.set(sName, classifySeries(items));
  }

  return matches.map((m) => {
    const sName = deriveSeriesName(m);
    const meta = classBySeries.get(sName) || classifySeries([m]);
    return {
      ...m,
      seriesType: meta.seriesType,
      hasPointsTable: meta.hasPointsTable,
    };
  });
}
