import { Ball } from '../models/Ball.js';

const FULL_TEAM_NAMES = {
  IND: 'India',
  AUS: 'Australia',
  ENG: 'England',
  SA: 'South Africa',
  NZ: 'New Zealand',
  MI: 'Mumbai Indians',
  CSK: 'Chennai Super Kings',
  RCB: 'Royal Challengers Bengaluru',
  KKR: 'Kolkata Knight Riders',
};

function deriveHighlightTag(ball) {
  if (ball.highlightTag && ball.highlightTag !== 'none') {
    return ball.highlightTag;
  }
  if (ball.outcome === '4') return 'four';
  if (ball.outcome === '6') return 'six';
  if (ball.isWicket || ball.outcome === 'W') return 'wicket';
  if (ball.outcome === 'WD' || ball.outcome === 'NB') return 'other';
  return 'none';
}

async function getCurrentCycleBalls(matchId) {
  const allBalls = await Ball.find({ matchId }).select('-__v').sort({ seq: 1 }).lean();
  if (allBalls.length === 0) {
    return [];
  }

  let cycleStartIndex = 0;
  for (let i = allBalls.length - 1; i > 0; i -= 1) {
    if (allBalls[i].innings < allBalls[i - 1].innings) {
      cycleStartIndex = i;
      break;
    }
  }

  return allBalls.slice(cycleStartIndex);
}

function getSquadMap(match) {
  const map = new Map();
  for (const side of [match.squads?.home || [], match.squads?.away || []]) {
    for (const player of side) {
      map.set(player.name, player);
    }
  }
  return map;
}

function synthesizeInningsBalls(match, inningsNum) {
  const innScorecard = (match.scorecard || []).find((i) => i.innings === inningsNum);
  const innScore = (match.inningsScores || []).find((i) => i.innings === inningsNum);
  if (!innScorecard && !innScore) {
    return [];
  }

  const totalOvers = Math.min(Math.max(innScore?.overs || 10, 1), 20);
  const bowlers =
    innScorecard?.bowling?.length > 0
      ? innScorecard.bowling.map((b) => b.name)
      : ['Lead Bowler', 'Spinner'];
  const batters =
    innScorecard?.batting?.length > 0
      ? innScorecard.batting.map((b) => b.name)
      : ['Opener 1', 'Opener 2'];

  const balls = [];
  let seq = inningsNum * 1000;
  let batterIdx = 0;
  let wicketsTaken = 0;
  const maxWickets = innScore?.wickets ?? 5;

  const pattern = ['0', '1', '4', '0', '1', '2', '0', '6', '1', '0', '4', '1', 'WD', '0', '1', 'W'];

  for (let ov = 0; ov < totalOvers; ov += 1) {
    const bowler = bowlers[ov % bowlers.length];
    let legalCount = 0;
    let guard = 0;

    while (legalCount < 6 && guard < 8) {
      guard += 1;
      seq += 1;
      const idx = (ov * 7 + guard + inningsNum * 3) % pattern.length;
      let outcome = pattern[idx];
      if (outcome === 'W' && wicketsTaken >= maxWickets) {
        outcome = '1';
      }
      const isWide = outcome === 'WD';
      const isWicket = outcome === 'W';
      if (!isWide) legalCount += 1;
      if (isWicket) wicketsTaken += 1;

      const runs =
        outcome === '4' ? 4 : outcome === '6' ? 6 : outcome === '2' ? 2 : outcome === '1' || isWide ? 1 : 0;
      const batter = batters[batterIdx % batters.length];
      if (isWicket) batterIdx += 1;

      const commentaryText =
        outcome === '6'
          ? `${bowler} to ${batter}, SIX, launched cleanly into the stands!`
          : outcome === '4'
          ? `${bowler} to ${batter}, FOUR, crisp drive through the covers!`
          : outcome === 'W'
          ? `${bowler} to ${batter}, OUT, breakthrough for the bowling side!`
          : isWide
          ? `${bowler} to ${batter}, wide down leg side, 1 extra.`
          : `${bowler} to ${batter}, ${runs === 0 ? 'no run' : `${runs} run${runs > 1 ? 's' : ''}`}.`;

      balls.push({
        seq,
        innings: inningsNum,
        over: ov,
        ballInOver: isWide ? legalCount : legalCount,
        outcome,
        runs,
        extras: isWide ? 1 : 0,
        isWicket,
        batter,
        bowler,
        commentary: commentaryText,
        highlightTag:
          outcome === '4'
            ? 'four'
            : outcome === '6'
            ? 'six'
            : isWicket
            ? 'wicket'
            : isWide
            ? 'other'
            : 'none',
      });
    }
  }

  return balls;
}

export async function getBallsForMatchInnings(match, inningsNum) {
  const cycleBalls = await getCurrentCycleBalls(match.matchId);
  const filtered = cycleBalls.filter((b) => b.innings === inningsNum);
  if (filtered.length > 0) {
    return filtered;
  }
  if (match.status === 'completed') {
    return synthesizeInningsBalls(match, inningsNum);
  }
  return [];
}

export async function buildLiveScorecard(match) {
  const squadMap = getSquadMap(match);

  if (Array.isArray(match.scorecard) && match.scorecard.length > 0) {
    return match.scorecard.map((inn) => {
      const innScore = (match.inningsScores || []).find((s) => s.innings === inn.innings);
      const shortName = inn.shortName || inn.team;
      const fullTeam = FULL_TEAM_NAMES[shortName] || inn.team;
      const total =
        inn.total ||
        innScore?.runs ||
        inn.batting.reduce((sum, b) => sum + (b.runs || 0), 0) + (inn.extras?.total || 0);
      const wickets = inn.wickets ?? innScore?.wickets ?? 0;
      const overs =
        inn.overs && inn.overs !== '0.0'
          ? inn.overs
          : innScore
          ? `${innScore.overs}.${innScore.balls}`
          : '0.0';

      return {
        ...inn,
        team: fullTeam,
        shortName,
        total,
        wickets,
        overs,
        batting: (inn.batting || []).map((b) => {
          const sq = squadMap.get(b.name);
          return {
            ...b,
            isCaptain: b.isCaptain ?? Boolean(sq?.isCaptain),
            isKeeper: b.isKeeper ?? Boolean(sq?.isKeeper),
          };
        }),
      };
    });
  }

  const cycleBalls = await getCurrentCycleBalls(match.matchId);
  if (cycleBalls.length === 0) {
    return [];
  }

  const byInnings = new Map();
  for (const ball of cycleBalls) {
    if (!byInnings.has(ball.innings)) {
      byInnings.set(ball.innings, []);
    }
    byInnings.get(ball.innings).push(ball);
  }

  const result = [];
  const inningsNumbers = Array.from(byInnings.keys()).sort((a, b) => a - b);

  for (const innNum of inningsNumbers) {
    const balls = byInnings.get(innNum);
    const shortName =
      innNum % 2 === 1 ? match.teams?.home || match.battingTeam : match.teams?.away || match.battingTeam;
    const team = FULL_TEAM_NAMES[shortName] || shortName;

    const battersMap = new Map();
    const bowlersMap = new Map();
    const overBowlerRuns = new Map();
    const fallOfWickets = [];
    let wides = 0;
    let noBalls = 0;
    let cumulativeRuns = 0;
    let cumulativeWickets = 0;
    let legalDeliveries = 0;

    for (const ball of balls) {
      const isWide = ball.outcome === 'WD';
      const isNoBall = ball.outcome === 'NB';
      const isLegal = !isWide && !isNoBall;

      if (isLegal) legalDeliveries += 1;
      cumulativeRuns += ball.runs || 0;
      if (isWide) wides += ball.extras || 1;
      if (isNoBall) noBalls += ball.extras || 1;

      if (!battersMap.has(ball.batter)) {
        const sq = squadMap.get(ball.batter);
        battersMap.set(ball.batter, {
          name: ball.batter,
          dismissal: 'not out',
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          sr: 0,
          isCaptain: Boolean(sq?.isCaptain),
          isKeeper: Boolean(sq?.isKeeper),
        });
      }
      const batter = battersMap.get(ball.batter);
      if (!isWide) batter.balls += 1;
      if (!isWide && !isNoBall) {
        batter.runs += ball.runs || 0;
        if (ball.outcome === '4') batter.fours += 1;
        if (ball.outcome === '6') batter.sixes += 1;
      }
      if (ball.isWicket) {
        cumulativeWickets += 1;
        batter.dismissal = `b ${ball.bowler}`;
        fallOfWickets.push({
          wicket: cumulativeWickets,
          score: cumulativeRuns,
          over: `${ball.over}.${ball.ballInOver}`,
          batter: ball.batter,
        });
      }
      batter.sr = batter.balls > 0 ? Number(((batter.runs / batter.balls) * 100).toFixed(2)) : 0;

      if (!bowlersMap.has(ball.bowler)) {
        bowlersMap.set(ball.bowler, {
          name: ball.bowler,
          legalBalls: 0,
          runs: 0,
          wickets: 0,
        });
      }
      const bowler = bowlersMap.get(ball.bowler);
      if (isLegal) bowler.legalBalls += 1;
      bowler.runs += ball.runs || 0;
      if (ball.isWicket) bowler.wickets += 1;

      const overKey = `${ball.over}:${ball.bowler}`;
      if (!overBowlerRuns.has(overKey)) {
        overBowlerRuns.set(overKey, { legal: 0, runs: 0, bowler: ball.bowler });
      }
      const ob = overBowlerRuns.get(overKey);
      if (isLegal) ob.legal += 1;
      ob.runs += ball.runs || 0;
    }

    const maidensByBowler = new Map();
    for (const ob of overBowlerRuns.values()) {
      if (ob.legal === 6 && ob.runs === 0) {
        maidensByBowler.set(ob.bowler, (maidensByBowler.get(ob.bowler) || 0) + 1);
      }
    }

    const bowling = Array.from(bowlersMap.values()).map((b) => {
      const completedOvers = Math.floor(b.legalBalls / 6);
      const remBalls = b.legalBalls % 6;
      const totalOversFloat = b.legalBalls / 6;
      return {
        name: b.name,
        overs: `${completedOvers}.${remBalls}`,
        maidens: maidensByBowler.get(b.name) || 0,
        runs: b.runs,
        wickets: b.wickets,
        econ: totalOversFloat > 0 ? Number((b.runs / totalOversFloat).toFixed(2)) : 0,
      };
    });

    const totalExtras = wides + noBalls;
    result.push({
      innings: innNum,
      team,
      shortName,
      total: cumulativeRuns,
      wickets: cumulativeWickets,
      overs: `${Math.floor(legalDeliveries / 6)}.${legalDeliveries % 6}`,
      batting: Array.from(battersMap.values()),
      bowling,
      extras: {
        total: totalExtras,
        detail: `(b 0, lb 0, w ${wides}, nb ${noBalls}, p 0)`,
      },
      fallOfWickets,
    });
  }

  return result;
}

export async function buildOversSummary(match, inningsNum = 1) {
  const balls = await getBallsForMatchInnings(match, inningsNum);
  if (balls.length === 0) {
    return [];
  }

  let runningRuns = 0;
  let runningWickets = 0;
  const overMap = new Map();

  for (const ball of balls) {
    runningRuns += ball.runs || 0;
    if (ball.isWicket) runningWickets += 1;

    const ovNumber = ball.over + 1;
    if (!overMap.has(ovNumber)) {
      overMap.set(ovNumber, {
        innings: inningsNum,
        over: ovNumber,
        bowler: ball.bowler,
        battersSet: new Set(),
        runsInOver: 0,
        wicketsInOver: 0,
        cumulativeScore: `${runningRuns}-${runningWickets}`,
        balls: [],
      });
    }
    const entry = overMap.get(ovNumber);
    entry.battersSet.add(ball.batter);
    entry.runsInOver += ball.runs || 0;
    if (ball.isWicket) entry.wicketsInOver += 1;
    entry.cumulativeScore = `${runningRuns}-${runningWickets}`;
    entry.balls.push({
      seq: ball.seq,
      ballInOver: ball.ballInOver,
      outcome: ball.outcome,
      runs: ball.runs,
      isWicket: ball.isWicket,
    });
  }

  return Array.from(overMap.values())
    .map((ov) => ({
      innings: ov.innings,
      over: ov.over,
      cumulativeScore: ov.cumulativeScore,
      bowler: ov.bowler,
      batters: Array.from(ov.battersSet),
      runsInOver: ov.runsInOver,
      wicketsInOver: ov.wicketsInOver,
      balls: ov.balls,
    }))
    .sort((a, b) => b.over - a.over);
}

function buildPartnershipsForInnings(match, inningsNum, innBalls) {
  const team =
    inningsNum % 2 === 1 ? match.teams?.home || match.battingTeam : match.teams?.away || match.battingTeam;
  const slug = (n = '') =>
    String(n)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const innSc = (match.scorecard || []).find((i) => i.innings === inningsNum);
  if (innSc && Array.isArray(innSc.batting) && innSc.batting.length >= 2) {
    const batters = innSc.batting;
    const list = [];
    for (let i = 0; i < batters.length - 1; i += 1) {
      const b1 = batters[i];
      const b2 = batters[i + 1];
      const b1Runs = Math.max(0, Math.round((b1.runs || 0) * (i === 0 ? 0.55 : 0.65)));
      const b1Balls = Math.max(1, Math.round((b1.balls || 1) * (i === 0 ? 0.55 : 0.65)));
      const b2Runs = Math.max(0, Math.round((b2.runs || 0) * 0.45));
      const b2Balls = Math.max(0, Math.round((b2.balls || 0) * 0.45));
      list.push({
        batter1: b1.name,
        batter1Id: slug(b1.name),
        batter1Runs: b1Runs,
        batter1Balls: b1Balls,
        batter1Avatar: '',
        batter2: b2.name,
        batter2Id: slug(b2.name),
        batter2Runs: b2Runs,
        batter2Balls: b2Balls,
        batter2Avatar: '',
        totalRuns: b1Runs + b2Runs,
        totalBalls: b1Balls + b2Balls,
      });
    }
    return { innings: inningsNum, team, list };
  }

  // Live Ball aggregation for partnerships
  const list = [];
  let pair = [];
  let stats = new Map();

  const flush = () => {
    if (pair.length === 0) return;
    const n1 = pair[0];
    const n2 = pair[1] || 'Partner';
    const s1 = stats.get(n1) || { runs: 0, balls: 0 };
    const s2 = stats.get(n2) || { runs: 0, balls: 0 };
    list.push({
      batter1: n1,
      batter1Id: slug(n1),
      batter1Runs: s1.runs,
      batter1Balls: s1.balls,
      batter1Avatar: '',
      batter2: n2,
      batter2Id: slug(n2),
      batter2Runs: s2.runs,
      batter2Balls: s2.balls,
      batter2Avatar: '',
      totalRuns: s1.runs + s2.runs,
      totalBalls: s1.balls + s2.balls,
    });
  };

  for (const b of innBalls) {
    if (!pair.includes(b.batter)) {
      if (pair.length < 2) {
        pair.push(b.batter);
      } else {
        flush();
        pair = [pair[1], b.batter];
        stats = new Map();
      }
    }
    if (!stats.has(b.batter)) stats.set(b.batter, { runs: 0, balls: 0 });
    const s = stats.get(b.batter);
    if (b.outcome !== 'WD' && b.outcome !== 'NB') s.runs += b.runs || 0;
    if (b.outcome !== 'WD') s.balls += 1;
  }
  flush();

  return { innings: inningsNum, team, list };
}

export async function buildMatchGraphs(
  match,
  { innings = 1, bowler = 'All', batter = 'All' } = {}
) {
  const allBalls = await getBallsForMatchInnings(match, innings);
  const bowlers = Array.from(new Set(allBalls.map((b) => b.bowler)));
  const batters = Array.from(new Set(allBalls.map((b) => b.batter)));

  const filteredOverMap = new Map();
  for (const ball of allBalls) {
    const ov = ball.over + 1;
    const matchesBowler = bowler === 'All' || ball.bowler === bowler;
    const matchesBatter = batter === 'All' || ball.batter === batter;
    if (matchesBowler && matchesBatter) {
      if (!filteredOverMap.has(ov)) {
        filteredOverMap.set(ov, { over: ov, balls: [] });
      }
      filteredOverMap.get(ov).balls.push({
        ballInOver: ball.ballInOver,
        outcome: ball.outcome,
        runs: ball.runs,
        isWicket: ball.isWicket,
        bowler: ball.bowler,
        batter: ball.batter,
      });
    }
  }

  // Build rich multi-innings series for Win Probability, Overs, Run Rate, Worm & Partnerships
  const totalInningsCount = Math.max(
    match.innings || 1,
    (match.inningsScores || []).length,
    (match.scorecard || []).length,
    1
  );

  const oversBar = [];
  const worm = [];
  const runRate = [];
  const winProbability = [];
  const partnerships = [];

  for (let innNum = 1; innNum <= totalInningsCount; innNum += 1) {
    const innBalls =
      innNum === innings ? allBalls : await getBallsForMatchInnings(match, innNum);
    if (innBalls.length === 0) continue;

    const team =
      innNum % 2 === 1 ? match.teams?.home || match.battingTeam : match.teams?.away || match.battingTeam;

    partnerships.push(buildPartnershipsForInnings(match, innNum, innBalls));

    const overMap = new Map();
    for (const b of innBalls) {
      const ov = b.over + 1;
      if (!overMap.has(ov)) overMap.set(ov, { over: ov, runs: 0, wickets: 0 });
      const entry = overMap.get(ov);
      entry.runs += b.runs || 0;
      if (b.isWicket) entry.wickets += 1;
    }

    const sortedOvers = Array.from(overMap.values()).sort((a, b) => a.over - b.over);
    let cumRuns = 0;

    for (const item of sortedOvers) {
      cumRuns += item.runs;
      const isWicket = item.wickets > 0;
      const rr = Number((cumRuns / item.over).toFixed(2));
      oversBar.push({
        over: item.over,
        innings: innNum,
        team,
        runs: item.runs,
        wickets: item.wickets,
        isWicket,
      });
      worm.push({
        over: item.over,
        innings: innNum,
        team,
        cumulativeRuns: cumRuns,
        isWicket,
      });
      runRate.push({
        over: item.over,
        innings: innNum,
        team,
        runRate: rr,
        isWicket,
      });
      const shift = Math.min(38, Math.max(-38, Math.round((rr - 7.5) * 4 - item.wickets * 5)));
      const homeWinPct = Math.min(96, Math.max(4, 50 + (innNum === 1 ? shift : -shift)));
      winProbability.push({
        over: item.over,
        innings: innNum,
        team,
        homeWinPct,
        awayWinPct: 100 - homeWinPct,
        isWicket,
      });
    }
  }

  const totalRunsAll = oversBar.reduce((s, o) => s + o.runs, 0);
  const avgRunRate = oversBar.length > 0 ? Number((totalRunsAll / oversBar.length).toFixed(2)) : 0;

  const ballMap = Array.from(filteredOverMap.values()).sort((a, b) => a.over - b.over);
  const innScore = (match.inningsScores || []).find((s) => s.innings === innings);
  const selectedTeam =
    innings % 2 === 1 ? match.teams?.home || match.battingTeam : match.teams?.away || match.battingTeam;
  const selectedWorm = worm.filter((w) => w.innings === innings);
  const selectedCumRuns =
    selectedWorm.length > 0 ? selectedWorm[selectedWorm.length - 1].cumulativeRuns : 0;

  return {
    summary: {
      team: selectedTeam,
      runs: innScore?.runs ?? selectedCumRuns,
      wickets: innScore?.wickets ?? 0,
      overs: innScore ? `${innScore.overs}.${innScore.balls}` : `${selectedWorm.length}`,
    },
    ballMap,
    bowlers,
    batters,
    runRate,
    worm,
    oversBar,
    avgRunRate,
    partnerships,
    winProbability,
    runProgression: selectedWorm.map((w) => ({
      over: w.over,
      runs: w.cumulativeRuns,
      wickets: w.isWicket ? 1 : 0,
    })),
    runsPerOver: oversBar.filter((o) => o.innings === innings),
  };
}

export async function buildHighlightsForInnings(match, { innings = 1, filter = 'All' } = {}) {
  const allBalls = await getBallsForMatchInnings(match, innings);
  if (allBalls.length === 0) {
    return [];
  }

  // Track batter running totals so Fifties & Hundreds fire accurately
  const batterRuns = new Map();
  const enriched = allBalls.map((ball) => {
    const prev = batterRuns.get(ball.batter) || 0;
    const add = ball.outcome !== 'WD' && ball.outcome !== 'NB' ? ball.runs || 0 : 0;
    const next = prev + add;
    batterRuns.set(ball.batter, next);

    let tag = deriveHighlightTag(ball);
    if (prev < 100 && next >= 100) tag = 'hundred';
    else if (prev < 50 && next >= 50) tag = 'fifty';

    return {
      seq: ball.seq,
      over: ball.over,
      ballInOver: ball.ballInOver,
      outcome: ball.outcome,
      runs: ball.runs,
      isWicket: ball.isWicket,
      batter: ball.batter,
      bowler: ball.bowler,
      commentary: ball.commentary,
      highlightTag: tag,
    };
  });

  const filtered = enriched.filter((b) => {
    switch (filter) {
      case 'Fours':
        return b.outcome === '4' || b.highlightTag === 'four';
      case 'Sixes':
        return b.outcome === '6' || b.highlightTag === 'six';
      case 'Wickets':
        return b.isWicket || b.outcome === 'W' || b.highlightTag === 'wicket';
      case 'Fifties':
        return b.highlightTag === 'fifty';
      case 'Hundreds':
        return b.highlightTag === 'hundred';
      case 'Dropped Catches':
        return b.highlightTag === 'dropped_catch';
      case 'UDRS':
        return b.highlightTag === 'udrs';
      case 'Others':
        return b.highlightTag === 'other' || b.outcome === 'WD' || b.outcome === 'NB';
      case 'All':
      default:
        return b.highlightTag !== 'none';
    }
  });

  return filtered.sort((a, b) => b.seq - a.seq);
}

export async function buildFullCommentary(match, { innings = 1 } = {}) {
  const balls = await getBallsForMatchInnings(match, innings);
  const startDate = new Date(match.startTime || Date.now());

  return {
    matchInfo: {
      title: `${FULL_TEAM_NAMES[match.teams?.home] || match.teams?.home} vs ${
        FULL_TEAM_NAMES[match.teams?.away] || match.teams?.away
      }, ${match.series || match.title}`,
      series: match.series || match.title,
      toss:
        match.toss?.winner
          ? `${match.toss.winner} (${match.toss.decision || 'Bowling'})`
          : `${FULL_TEAM_NAMES[match.battingTeam] || match.battingTeam} (Batting)`,
      date: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(startDate),
      time: new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(startDate),
      venue: match.venue || 'TBD',
    },
    preview:
      match.preview ||
      `Welcome to live coverage of ${match.title} from ${match.venue}. Conditions look balanced for an absorbing ${match.format} contest.`,
    playingXI: match.squads || { home: [], away: [] },
    captainQuotes: Array.isArray(match.captainQuotes) ? match.captainQuotes : [],
    balls: [...balls].sort((a, b) => b.seq - a.seq),
  };
}
