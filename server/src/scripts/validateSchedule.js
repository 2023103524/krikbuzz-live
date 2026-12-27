import { buildSeedMatches } from '../config/seedDemoMatch.js';
import { buildRecentAndCompanionMatches } from './seedRecentMatchesDec2026.js';
import { validateMatchSchedule } from '../utils/scheduleValidator.js';

function getCombinedSeedMatches() {
  const byId = new Map();
  for (const m of buildSeedMatches(Date.now())) {
    byId.set(m.matchId, m);
  }
  for (const m of buildRecentAndCompanionMatches()) {
    byId.set(m.matchId, m);
  }
  return Array.from(byId.values());
}

const matches = getCombinedSeedMatches();
const report = validateMatchSchedule(matches);

console.log(`Audited ${matches.length} fixtures across ${Object.keys(report.teamScheduleSummary).length} teams.`);
console.log(`minuteErrors=${report.minuteErrors.length}, testLockErrors=${report.testLockErrors.length}, seriesOverlapErrors=${report.seriesOverlapErrors.length}`);

if (!report.ok) {
  console.error(JSON.stringify(report, null, 2));
  process.exit(1);
}

for (const [team, spans] of Object.entries(report.teamScheduleSummary).sort()) {
  const formatted = spans.map((s) => `${s.series} [${s.start} .. ${s.end}] (${s.matches}m)`).join(' -> ');
  console.log(`- ${team}: ${formatted}`);
}
