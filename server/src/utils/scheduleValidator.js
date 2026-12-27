const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const ALLOWED_MINUTES = new Set([0, 5, 10, 15, 30, 35, 50, 55]);

function toIstDayNumber(dateInput) {
  const ms = new Date(dateInput).getTime();
  return Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
}

function formatIstDay(dayNum) {
  return new Date(dayNum * DAY_MS).toISOString().slice(0, 10);
}

function getMatchDayWindow(match) {
  const startDay = toIstDayNumber(match.startTime);
  const durationDays = String(match.format || '').toUpperCase() === 'TEST' ? 5 : 1;
  return { startDay, endDay: startDay + durationDays - 1 };
}

/**
 * Audit matches for:
 *  1) Allowed startTime minutes (:00, :05, :10, :15, :30, :35, :50, :55) in UTC & IST
 *  2) 5-day Test match lock ([D, D + 4]) per team (no other match for that team during those 5 days)
 *  3) No overlapping series spans ([minStart, maxEnd]) for any team across distinct series
 */
export function validateMatchSchedule(matches = []) {
  const minuteErrors = [];
  const testLockErrors = [];
  const seriesOverlapErrors = [];

  const byTeamMatches = new Map();
  const byTeamSeries = new Map();

  for (const m of matches) {
    if (!m?.startTime) continue;
    const dt = new Date(m.startTime);
    const utcMin = dt.getUTCMinutes();
    const istMin = new Date(dt.getTime() + IST_OFFSET_MS).getUTCMinutes();
    if (!ALLOWED_MINUTES.has(utcMin) || !ALLOWED_MINUTES.has(istMin)) {
      minuteErrors.push({
        matchId: m.matchId,
        title: m.title,
        utcMin,
        istMin,
        startTime: dt.toISOString(),
      });
    }

    const { startDay, endDay } = getMatchDayWindow(m);
    const seriesName = m.series || m.title || m.matchId;
    const teams = [m.teams?.home, m.teams?.away].filter(Boolean);

    for (const team of teams) {
      if (!byTeamMatches.has(team)) byTeamMatches.set(team, []);
      byTeamMatches.get(team).push({
        matchId: m.matchId,
        title: m.title,
        series: seriesName,
        format: String(m.format || 'T20').toUpperCase(),
        startDay,
        endDay,
      });

      if (!byTeamSeries.has(team)) byTeamSeries.set(team, new Map());
      const seriesMap = byTeamSeries.get(team);
      const prev = seriesMap.get(seriesName);
      if (!prev) {
        seriesMap.set(seriesName, { series: seriesName, startDay, endDay, matchCount: 1 });
      } else {
        prev.startDay = Math.min(prev.startDay, startDay);
        prev.endDay = Math.max(prev.endDay, endDay);
        prev.matchCount += 1;
      }
    }
  }

  for (const [team, list] of byTeamMatches.entries()) {
    const tests = list.filter((item) => item.format === 'TEST');
    for (const testMatch of tests) {
      for (const other of list) {
        if (other.matchId === testMatch.matchId) continue;
        const overlaps =
          other.startDay <= testMatch.endDay && other.endDay >= testMatch.startDay;
        if (overlaps) {
          testLockErrors.push({
            team,
            testMatch: `${testMatch.matchId} (${formatIstDay(testMatch.startDay)}..${formatIstDay(testMatch.endDay)})`,
            conflictingMatch: `${other.matchId} (${formatIstDay(other.startDay)}..${formatIstDay(other.endDay)})`,
          });
        }
      }
    }
  }

  const teamScheduleSummary = {};
  for (const [team, seriesMap] of byTeamSeries.entries()) {
    const spans = Array.from(seriesMap.values()).sort((a, b) => a.startDay - b.startDay);
    teamScheduleSummary[team] = spans.map((s) => ({
      series: s.series,
      start: formatIstDay(s.startDay),
      end: formatIstDay(s.endDay),
      matches: s.matchCount,
    }));

    for (let i = 0; i < spans.length; i += 1) {
      for (let j = i + 1; j < spans.length; j += 1) {
        const a = spans[i];
        const b = spans[j];
        if (a.endDay >= b.startDay && a.startDay <= b.endDay) {
          seriesOverlapErrors.push({
            team,
            seriesA: `${a.series} (${formatIstDay(a.startDay)}..${formatIstDay(a.endDay)})`,
            seriesB: `${b.series} (${formatIstDay(b.startDay)}..${formatIstDay(b.endDay)})`,
          });
        }
      }
    }
  }

  return {
    ok:
      minuteErrors.length === 0 &&
      testLockErrors.length === 0 &&
      seriesOverlapErrors.length === 0,
    minuteErrors,
    testLockErrors,
    seriesOverlapErrors,
    teamScheduleSummary,
  };
}
