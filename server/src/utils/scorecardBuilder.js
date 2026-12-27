export function oversToBalls(oversStr = '0.0') {
  const parts = String(oversStr).split('.');
  const ov = Number(parts[0] || 0);
  const b = Number(parts[1] || 0);
  return ov * 6 + b;
}

export function ballsToOvers(balls = 0) {
  const safe = Math.max(0, Math.round(balls));
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

export function computeBoundaries(runs, balls) {
  if (runs <= 0 || balls <= 0) return { fours: 0, sixes: 0 };
  const targetBoundaryRuns = Math.floor(runs * 0.45);
  const sixes = Math.min(
    Math.floor(targetBoundaryRuns / 14),
    Math.floor(runs / 6),
    Math.max(0, Math.floor(balls / 8))
  );
  const rem = runs - sixes * 6;
  let fours = Math.min(
    Math.floor((targetBoundaryRuns - sixes * 6) / 4),
    Math.floor(rem / 4),
    Math.max(0, balls - sixes)
  );
  if (fours < 0) fours = 0;
  return { fours, sixes };
}

/**
 * Generates an internally consistent scorecard innings where:
 *  - sum(batter.runs) + extras.total === totalRuns
 *  - sum(batter.balls) === oversBalls + extras.nb
 *  - sum(bowler.oversBalls) === oversBalls
 *  - sum(bowler.wickets) === wicketsFallen
 *  - every batter, yetToBat player, and bowler belongs to the specified squads
 *  - standoutBatters & standoutBowlers preserve exact values
 */
export function buildConsistentInnings({
  innings,
  teamCode,
  format = 'ODI',
  totalRuns,
  wicketsFallen,
  oversStr,
  battingSquad,
  bowlingSquad,
  standoutBatters = [],
  standoutBowlers = [],
  extrasPreset = null,
  declared = false,
}) {
  const legalBallsTotal = oversToBalls(oversStr);
  const maxBallsPerBowler = format === 'T20' ? 24 : format === 'ODI' ? 60 : 300;

  // 1. Extras breakdown
  const defaultExtrasTotal = Math.min(
    Math.max(4, Math.round(totalRuns * 0.035)),
    Math.max(2, totalRuns - standoutBatters.reduce((s, b) => s + b.runs, 0) - 2)
  );
  const bDefault = Math.min(2, Math.floor(defaultExtrasTotal * 0.15));
  const lbDefault = Math.min(4, Math.floor(defaultExtrasTotal * 0.25));
  const nbDefault = legalBallsTotal >= 60 ? 1 : 0;
  const extrasSpec = extrasPreset || {
    b: bDefault,
    lb: lbDefault,
    nb: nbDefault,
    w: Math.max(1, defaultExtrasTotal - bDefault - lbDefault - nbDefault),
  };
  const extrasTotal = extrasSpec.b + extrasSpec.lb + extrasSpec.w + extrasSpec.nb;
  const extrasDetail = `(b ${extrasSpec.b}, lb ${extrasSpec.lb}, w ${extrasSpec.w}, nb ${extrasSpec.nb})`;

  // 2. Build Bowling Lineup
  const bowlingSquadMap = new Map(bowlingSquad.map((p) => [p.name, p]));
  const bowlerByName = new Map();
  for (const sb of standoutBowlers) {
    const sq = bowlingSquadMap.get(sb.name);
    const balls = oversToBalls(sb.overs);
    bowlerByName.set(sb.name, {
      name: sb.name,
      balls,
      runs: sb.runs,
      wickets: sb.wickets,
      maidens: sb.maidens ?? (format === 'TEST' ? Math.floor(balls / 30) : Math.floor(balls / 60)),
      wides: 0,
      noBalls: 0,
      isImpactPlayer: Boolean(sb.isImpactPlayer ?? sq?.isImpactPlayer),
      isSubbedOut: Boolean(sb.isSubbedOut ?? sq?.isSubbedOut),
      fixed: true,
    });
  }

  const usedBalls = Array.from(bowlerByName.values()).reduce((s, b) => s + b.balls, 0);
  const usedWickets = Array.from(bowlerByName.values()).reduce((s, b) => s + b.wickets, 0);
  const usedBowlerRuns = Array.from(bowlerByName.values()).reduce((s, b) => s + b.runs, 0);

  let remBalls = Math.max(0, legalBallsTotal - usedBalls);
  let remWickets = Math.max(0, wicketsFallen - usedWickets);
  const totalBowlerRunsTarget = Math.max(usedBowlerRuns, totalRuns - extrasSpec.b - extrasSpec.lb);
  const remRuns = Math.max(0, totalBowlerRunsTarget - usedBowlerRuns);

  // Pick additional bowlers from opponent squad (bowlers first, then all-rounders)
  const candidateBowlers = [
    ...bowlingSquad
      .slice()
      .reverse()
      .filter((p) => p.role === 'Bowler' || p.role === 'All-rounder'),
    ...bowlingSquad
      .slice()
      .reverse()
      .filter((p) => p.role === 'Batter'),
  ].filter((p) => !bowlerByName.has(p.name));

  const extraBowlers = [];
  for (const cand of candidateBowlers) {
    if (extraBowlers.length >= 4 && remBalls <= extraBowlers.length * maxBallsPerBowler) break;
    if (remBalls === 0 && extraBowlers.length >= 3) break;
    extraBowlers.push({
      name: cand.name,
      balls: 0,
      runs: 0,
      wickets: 0,
      maidens: 0,
      wides: 0,
      noBalls: 0,
      isImpactPlayer: Boolean(cand.isImpactPlayer),
      isSubbedOut: Boolean(cand.isSubbedOut),
      fixed: false,
    });
    if (extraBowlers.length >= 6) break;
  }

  if (extraBowlers.length > 0 && remBalls > 0) {
    let idx = 0;
    while (remBalls >= 6) {
      const target = extraBowlers[idx % extraBowlers.length];
      if (target.balls + 6 <= maxBallsPerBowler) {
        target.balls += 6;
        remBalls -= 6;
      }
      idx += 1;
      if (idx > 500) break;
    }
    if (remBalls > 0) {
      const slot =
        extraBowlers.find((b) => b.balls + remBalls <= maxBallsPerBowler) || extraBowlers[0];
      slot.balls += remBalls;
      remBalls = 0;
    }
  } else if (remBalls > 0 && bowlerByName.size > 0) {
    const first = Array.from(bowlerByName.values())[0];
    first.balls += remBalls;
  }

  const activeExtraBowlers = extraBowlers.filter((b) => b.balls > 0 || remWickets > 0);
  if (activeExtraBowlers.length > 0) {
    let wIdx = 0;
    while (remWickets > 0) {
      activeExtraBowlers[wIdx % activeExtraBowlers.length].wickets += 1;
      remWickets -= 1;
      wIdx += 1;
    }

    const totalExtraBalls = activeExtraBowlers.reduce((s, b) => s + Math.max(b.balls, 1), 0);
    let distributedRuns = 0;
    activeExtraBowlers.forEach((b, i) => {
      if (i === activeExtraBowlers.length - 1) {
        b.runs = Math.max(0, remRuns - distributedRuns);
      } else {
        const share = Math.round((remRuns * Math.max(b.balls, 1)) / totalExtraBalls);
        b.runs = Math.min(share, remRuns - distributedRuns);
        distributedRuns += b.runs;
      }
      if (format === 'TEST') {
        b.maidens = Math.floor(b.balls / 36);
      }
    });
  }

  const allBowlers = [...bowlerByName.values(), ...activeExtraBowlers];

  // Safety guard: ensure sum(bowler.wickets) === wicketsFallen
  let wGuard = 0;
  while (remWickets > 0 && allBowlers.length > 0) {
    allBowlers[wGuard % allBowlers.length].wickets += 1;
    remWickets -= 1;
    wGuard += 1;
  }

  // Distribute wides & noBalls cleanly so sums match extras.w and extras.nb
  let remWides = extrasSpec.w;
  let bWideIdx = 0;
  while (remWides > 0 && allBowlers.length > 0) {
    const bw = allBowlers[bWideIdx % allBowlers.length];
    if (bw.runs >= bw.wides + 1) {
      bw.wides += 1;
      remWides -= 1;
    }
    bWideIdx += 1;
    if (bWideIdx > 200) break;
  }
  let remNbs = extrasSpec.nb;
  let bNbIdx = 0;
  while (remNbs > 0 && allBowlers.length > 0) {
    const bw = allBowlers[bNbIdx % allBowlers.length];
    if (bw.runs >= bw.wides + bw.noBalls + 1) {
      bw.noBalls += 1;
      remNbs -= 1;
    }
    bNbIdx += 1;
    if (bNbIdx > 200) break;
  }

  const bowling = allBowlers.map((b) => ({
    name: b.name,
    overs: ballsToOvers(b.balls),
    maidens: b.maidens,
    runs: b.runs,
    wickets: b.wickets,
    noBalls: b.noBalls,
    wides: b.wides,
    econ: b.balls > 0 ? Number((b.runs / (b.balls / 6)).toFixed(2)) : 0,
    ...(b.isImpactPlayer ? { isImpactPlayer: true } : {}),
    ...(b.isSubbedOut ? { isSubbedOut: true } : {}),
  }));

  // 3. Build Batting Order & Standout Insertion
  const batCount = Math.min(11, wicketsFallen >= 10 ? 11 : wicketsFallen + 2);
  const standoutByName = new Map(standoutBatters.map((sb) => [sb.name, sb]));

  const orderedSquad = [...battingSquad];
  for (const sb of standoutBatters) {
    if (!orderedSquad.some((p) => p.name === sb.name)) {
      orderedSquad.splice(Math.min(2, orderedSquad.length), 0, {
        name: sb.name,
        role: 'Batter',
        isCaptain: false,
        isKeeper: false,
      });
    }
  }

  const battedPool = [];
  for (const p of orderedSquad) {
    if (standoutByName.has(p.name) && battedPool.length < batCount) {
      battedPool.push(p);
    }
  }
  for (const p of orderedSquad) {
    if (!battedPool.some((x) => x.name === p.name) && battedPool.length < batCount) {
      battedPool.push(p);
    }
  }

  const squadOrderIdx = new Map(orderedSquad.map((p, idx) => [p.name, idx]));
  battedPool.sort((a, b) => (squadOrderIdx.get(a.name) ?? 99) - (squadOrderIdx.get(b.name) ?? 99));

  const yetToBat = orderedSquad
    .filter((p) => !battedPool.some((b) => b.name === p.name))
    .slice(0, Math.max(0, battingSquad.length - battedPool.length))
    .map((p) => p.name);

  const notOutCount = battedPool.length - wicketsFallen;
  const notOutIndices = new Set();
  battedPool.forEach((p, idx) => {
    const sb = standoutByName.get(p.name);
    if (sb?.notOut && notOutIndices.size < notOutCount) {
      notOutIndices.add(idx);
    }
  });
  for (let i = battedPool.length - 1; i >= 0 && notOutIndices.size < notOutCount; i -= 1) {
    notOutIndices.add(i);
  }

  const wicketBowlerPool = [];
  for (const bw of bowling) {
    for (let k = 0; k < bw.wickets; k += 1) {
      wicketBowlerPool.push(bw.name);
    }
  }
  const keeper = bowlingSquad.find((p) => p.isKeeper)?.name || bowlingSquad[1]?.name || 'Keeper';
  const fielders = bowlingSquad.map((p) => p.name);

  const dismissedPlayers = battedPool
    .map((p, idx) => ({ p, idx }))
    .filter(({ idx }) => !notOutIndices.has(idx));

  const dismissalByIdx = new Map();
  dismissedPlayers.forEach(({ idx }, wNum) => {
    const bowlerName = wicketBowlerPool[wNum] || bowling[0]?.name || 'Bowler';
    const fielder = fielders[(wNum * 3 + 1) % fielders.length];
    const mode = wNum % 4;
    let dismissalStr = `b ${bowlerName}`;
    if (mode === 0 && fielder !== bowlerName) {
      dismissalStr = `c ${fielder} b ${bowlerName}`;
    } else if (mode === 1) {
      dismissalStr = `lbw b ${bowlerName}`;
    } else if (mode === 2 && keeper !== bowlerName) {
      dismissalStr = `c ${keeper} b ${bowlerName}`;
    }
    dismissalByIdx.set(idx, dismissalStr);
  });

  // 4. Reconcile Batter Runs & Balls Faced
  const targetBatRuns = Math.max(0, totalRuns - extrasTotal);
  const targetBatBalls = legalBallsTotal + extrasSpec.nb;

  const fixedRunsSum = battedPool.reduce(
    (s, p) => s + (standoutByName.get(p.name)?.runs ?? 0),
    0
  );
  const fixedBallsSum = battedPool.reduce(
    (s, p) => s + (standoutByName.get(p.name)?.balls ?? 0),
    0
  );

  const remBatRuns = Math.max(0, targetBatRuns - fixedRunsSum);
  const remBatBalls = Math.max(0, targetBatBalls - fixedBallsSum);

  const nonFixedBatters = battedPool
    .map((p, idx) => ({ p, idx }))
    .filter(({ p }) => !standoutByName.has(p.name));

  const allocatedRuns = new Map();
  const allocatedBalls = new Map();

  if (nonFixedBatters.length > 0) {
    const weights = nonFixedBatters.map(({ idx }) => Math.max(1, battedPool.length - idx + 2));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let rUsed = 0;
    let bUsed = 0;

    nonFixedBatters.forEach(({ p }, i) => {
      if (i === nonFixedBatters.length - 1) {
        allocatedRuns.set(p.name, Math.max(0, remBatRuns - rUsed));
        allocatedBalls.set(p.name, Math.max(1, remBatBalls - bUsed));
      } else {
        const rShare = Math.min(
          remBatRuns - rUsed,
          Math.floor((remBatRuns * weights[i]) / totalW)
        );
        const minReserveBalls = nonFixedBatters.length - 1 - i;
        const bShare = Math.max(
          1,
          Math.min(
            remBatBalls - bUsed - minReserveBalls,
            Math.floor((remBatBalls * weights[i]) / totalW)
          )
        );
        allocatedRuns.set(p.name, rShare);
        allocatedBalls.set(p.name, bShare);
        rUsed += rShare;
        bUsed += bShare;
      }
    });
  }

  const batting = battedPool.map((p, idx) => {
    const sb = standoutByName.get(p.name);
    const runs = sb ? sb.runs : allocatedRuns.get(p.name) ?? 0;
    const balls = sb ? sb.balls : allocatedBalls.get(p.name) ?? 1;
    const { fours, sixes } = computeBoundaries(runs, balls);
    return {
      name: p.name,
      dismissal: notOutIndices.has(idx) ? 'not out' : dismissalByIdx.get(idx),
      runs,
      balls,
      fours,
      sixes,
      sr: balls > 0 ? Number(((runs / balls) * 100).toFixed(2)) : 0,
      isCaptain: Boolean(p.isCaptain),
      isKeeper: Boolean(p.isKeeper),
      ...(sb?.isImpactPlayer ?? p.isImpactPlayer ? { isImpactPlayer: true } : {}),
      ...(sb?.isSubbedOut ?? p.isSubbedOut ? { isSubbedOut: true } : {}),
    };
  });

  // 5. Fall of Wickets (monotonic progression)
  let prevScore = 0;
  let prevBallPos = 0;
  const fallOfWickets = dismissedPlayers.map(({ p }, idx) => {
    const wNum = idx + 1;
    const frac = wNum / Math.max(1, wicketsFallen + 0.35);
    const score = Math.min(totalRuns, Math.max(prevScore, wNum, Math.round(totalRuns * frac)));
    const ballPos = Math.min(
      legalBallsTotal,
      Math.max(prevBallPos, wNum, Math.round(legalBallsTotal * frac))
    );
    prevScore = score;
    prevBallPos = ballPos;
    return {
      wicket: wNum,
      score,
      over: ballsToOvers(ballPos),
      batter: p.name,
    };
  });

  return {
    innings,
    team: teamCode,
    shortName: teamCode,
    total: totalRuns,
    wickets: wicketsFallen,
    overs: oversStr,
    declared: Boolean(declared),
    batting,
    bowling,
    extras: {
      total: extrasTotal,
      detail: extrasDetail,
    },
    fallOfWickets,
    yetToBat,
  };
}

export function makeInningsScore(inn) {
  const parts = String(inn.overs).split('.');
  return {
    innings: inn.innings,
    team: inn.shortName || inn.team,
    runs: inn.total,
    wickets: inn.wickets,
    overs: Number(parts[0] || 0),
    balls: Number(parts[1] || 0),
    declared: Boolean(inn.declared),
  };
}

/**
 * Validates mathematical, innings-count, and roster integrity for every completed match.
 * Returns `{ ok: boolean, errors: Array<{ matchId: string, issues: string[] }>, auditedCount: number }`.
 */
export function validateCompletedMatchIntegrity(matches = []) {
  const errors = [];
  let auditedCount = 0;

  for (const m of matches) {
    if (m.status !== 'completed') continue;
    auditedCount += 1;

    const issues = [];
    const innScores = Array.isArray(m.inningsScores) ? m.inningsScores : [];
    const scorecard = Array.isArray(m.scorecard) ? m.scorecard : [];

    if (innScores.length === 0) {
      issues.push('inningsScores is empty');
    }
    if (scorecard.length !== innScores.length) {
      issues.push(
        `innings count mismatch: scorecard has ${scorecard.length}, inningsScores has ${innScores.length}`
      );
    }

    const homeRoster = new Set((m.squads?.home || []).map((p) => p.name));
    const awayRoster = new Set((m.squads?.away || []).map((p) => p.name));

    for (let i = 0; i < scorecard.length; i += 1) {
      const sc = scorecard[i];
      const isc = innScores[i];
      const scTeam = sc.shortName || sc.team;

      if (isc) {
        if (sc.innings !== isc.innings) {
          issues.push(`innings ${sc.innings}: index mismatch with inningsScores ${isc.innings}`);
        }
        if (scTeam !== isc.team) {
          issues.push(`innings ${sc.innings}: team ${scTeam} != ${isc.team}`);
        }
        if (sc.total !== isc.runs) {
          issues.push(`innings ${sc.innings}: scorecard total ${sc.total} != ${isc.runs}`);
        }
        if (sc.wickets !== isc.wickets) {
          issues.push(`innings ${sc.innings}: scorecard wickets ${sc.wickets} != ${isc.wickets}`);
        }
        const expectedOvers = `${isc.overs}.${isc.balls}`;
        if (String(sc.overs) !== expectedOvers) {
          issues.push(`innings ${sc.innings}: overs ${sc.overs} != ${expectedOvers}`);
        }
      }

      const batSum = (sc.batting || []).reduce((sum, b) => sum + (b.runs || 0), 0);
      const extSum = sc.extras?.total ?? 0;
      if (batSum + extSum !== sc.total) {
        issues.push(
          `innings ${sc.innings}: batter runs (${batSum}) + extras (${extSum}) = ${batSum + extSum} != total (${sc.total})`
        );
      }

      const dismissedCount = (sc.batting || []).filter(
        (b) => b.dismissal && String(b.dismissal).toLowerCase() !== 'not out'
      ).length;
      if (dismissedCount !== sc.wickets) {
        issues.push(
          `innings ${sc.innings}: dismissed batters (${dismissedCount}) != wickets (${sc.wickets})`
        );
      }
      if (sc.wickets > 10) {
        issues.push(`innings ${sc.innings}: wickets ${sc.wickets} > 10`);
      }

      const fowCount = (sc.fallOfWickets || []).length;
      if (fowCount !== sc.wickets) {
        issues.push(`innings ${sc.innings}: fallOfWickets (${fowCount}) != wickets (${sc.wickets})`);
      }

      const bowlWickets = (sc.bowling || []).reduce((sum, bw) => sum + (bw.wickets || 0), 0);
      if (bowlWickets !== sc.wickets) {
        issues.push(
          `innings ${sc.innings}: bowler wickets (${bowlWickets}) != wickets (${sc.wickets})`
        );
      }

      const isHomeBatting = scTeam === m.teams?.home;
      const isAwayBatting = scTeam === m.teams?.away;
      if (!isHomeBatting && !isAwayBatting) {
        issues.push(`innings ${sc.innings}: batting team ${scTeam} not in match teams`);
      } else {
        const batRoster = isHomeBatting ? homeRoster : awayRoster;
        const bowlRoster = isHomeBatting ? awayRoster : homeRoster;
        const seenBat = new Set();

        for (const b of sc.batting || []) {
          if (!batRoster.has(b.name)) {
            issues.push(`innings ${sc.innings}: batter "${b.name}" missing from ${scTeam} squad`);
          }
          seenBat.add(b.name);
        }
        for (const y of sc.yetToBat || []) {
          if (!batRoster.has(y)) {
            issues.push(`innings ${sc.innings}: yetToBat "${y}" missing from ${scTeam} squad`);
          }
          if (seenBat.has(y)) {
            issues.push(`innings ${sc.innings}: player "${y}" appears in both batting and yetToBat`);
          }
        }
        for (const bw of sc.bowling || []) {
          if (!bowlRoster.has(bw.name)) {
            issues.push(`innings ${sc.innings}: bowler "${bw.name}" missing from bowling squad`);
          }
        }
      }
    }

    if (m.playerOfTheMatch?.name) {
      const potmName = m.playerOfTheMatch.name;
      if (!homeRoster.has(potmName) && !awayRoster.has(potmName)) {
        issues.push(`POTM "${potmName}" missing from match squads`);
      }
      const potmBatEntries = [];
      let potmTotalWickets = 0;
      let potmTotalRunsConceded = 0;
      for (const sc of scorecard) {
        for (const b of sc.batting || []) {
          if (b.name === potmName) potmBatEntries.push(b);
        }
        for (const bw of sc.bowling || []) {
          if (bw.name === potmName) {
            potmTotalWickets += bw.wickets || 0;
            potmTotalRunsConceded += bw.runs || 0;
          }
        }
      }
      if (potmBatEntries.length === 0 && potmTotalWickets === 0) {
        issues.push(`POTM "${potmName}" has no scorecard appearance`);
      }

      const summary = String(m.playerOfTheMatch.summary || '').trim();
      const multiBatMatch = summary.match(/^(\d+)(\*?)\s*&\s*(\d+)(\*?)$/);
      if (multiBatMatch) {
        const expected = [
          { runs: Number(multiBatMatch[1]), notOut: multiBatMatch[2] === '*' },
          { runs: Number(multiBatMatch[3]), notOut: multiBatMatch[4] === '*' },
        ];
        if (potmBatEntries.length < 2) {
          issues.push(`POTM "${potmName}" summary "${summary}" expects 2 batting innings`);
        } else {
          expected.forEach((exp, idx) => {
            const actual = potmBatEntries[idx];
            const isNotOut = String(actual.dismissal).toLowerCase() === 'not out';
            if (actual.runs !== exp.runs || isNotOut !== exp.notOut) {
              issues.push(
                `POTM "${potmName}" innings ${idx + 1} expected ${exp.runs}${exp.notOut ? '*' : ''}, got ${actual.runs}${isNotOut ? '*' : ''}`
              );
            }
          });
        }
      } else {
        const singleBatMatch = summary.match(/^(\d+)(\*?)\s*\((\d+)\)$/);
        if (singleBatMatch && potmBatEntries.length > 0) {
          const expRuns = Number(singleBatMatch[1]);
          const expBalls = Number(singleBatMatch[3]);
          const matched = potmBatEntries.some(
            (b) => b.runs === expRuns && b.balls === expBalls
          );
          if (!matched) {
            issues.push(`POTM "${potmName}" summary "${summary}" does not match scorecard batting`);
          }
        }
        const matchFiguresMatch = summary.match(/^(\d+)\/(\d+)\s+Match Figures$/i);
        if (matchFiguresMatch) {
          const expW = Number(matchFiguresMatch[1]);
          const expR = Number(matchFiguresMatch[2]);
          if (potmTotalWickets !== expW || potmTotalRunsConceded !== expR) {
            issues.push(
              `POTM "${potmName}" match figures ${potmTotalWickets}/${potmTotalRunsConceded} != ${expW}/${expR}`
            );
          }
        }
      }
    }

    if (issues.length > 0) {
      errors.push({ matchId: m.matchId, issues });
    }
  }

  return {
    ok: errors.length === 0,
    auditedCount,
    errors,
  };
}
