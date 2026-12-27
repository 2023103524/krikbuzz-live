import { Ball } from '../models/Ball.js';
import { Player } from '../models/Player.js';
import { makeRealisticMatchTime } from '../utils/matchTime.js';

export async function buildAvatarLookup(names = []) {
  const clean = Array.from(new Set(names.filter(Boolean)));
  if (clean.length === 0) return new Map();
  const docs = await Player.find({
    $or: [{ shortName: { $in: clean } }, { name: { $in: clean } }],
  })
    .select('name shortName avatarUrl')
    .lean();

  const map = new Map();
  for (const d of docs) {
    if (!d.avatarUrl) continue;
    if (d.shortName) map.set(d.shortName, d.avatarUrl);
    if (d.name) map.set(d.name, d.avatarUrl);
  }
  return map;
}

const FULL_TEAM_NAMES = {
  IND: 'India',
  AUS: 'Australia',
  ENG: 'England',
  SA: 'South Africa',
  NZ: 'New Zealand',
  SL: 'Sri Lanka',
  PAK: 'Pakistan',
  BAN: 'Bangladesh',
  WI: 'West Indies',
  AFG: 'Afghanistan',
  IRE: 'Ireland',
  ZIM: 'Zimbabwe',
  THA: 'Thailand',
  UZB: 'Uzbekistan',
  BHR: 'Bahrain',
  MDV: 'Maldives',
  BHU: 'Bhutan',
  MI: 'Mumbai Indians',
  CSK: 'Chennai Super Kings',
  RCB: 'Royal Challengers Bengaluru',
  KKR: 'Kolkata Knight Riders',
  MUM: 'Mumbai',
  DEL: 'Delhi',
  INDW: 'India Women',
  SAW: 'South Africa Women',
  AUSW: 'Australia Women',
  ENGW: 'England Women',
  NZW: 'New Zealand Women',
  SLW: 'Sri Lanka Women',
  PAKW: 'Pakistan Women',
  BANW: 'Bangladesh Women',
  WIW: 'West Indies Women',
  IREW: 'Ireland Women',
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

  const dismissedBatters = (innScorecard?.batting || []).filter(
    (b) => b.dismissal && String(b.dismissal).toLowerCase() !== 'not out'
  );
  const maxWickets = dismissedBatters.length > 0 ? dismissedBatters.length : innScore?.wickets ?? 5;

  const balls = [];
  let seq = inningsNum * 1000;
  let batterIdx = 0;
  let wicketsTaken = 0;

  const pattern = ['0', '1', '4', '0', '1', '2', '0', '6', '1', '0', '4', '1', 'WD', '0', '1', 'W'];

  for (let ov = 0; ov < totalOvers; ov += 1) {
    let bowler = bowlers[ov % bowlers.length];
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
      // Guarantee all scorecard wickets land before innings synthesis finishes
      if (
        ov >= totalOvers - 2 &&
        legalCount === 5 &&
        wicketsTaken < maxWickets &&
        outcome !== 'WD'
      ) {
        outcome = 'W';
      }

      const isWide = outcome === 'WD';
      const isWicket = outcome === 'W';
      if (!isWide) legalCount += 1;

      const runs =
        outcome === '4' ? 4 : outcome === '6' ? 6 : outcome === '2' ? 2 : outcome === '1' || isWide ? 1 : 0;
      let batter = batters[batterIdx % batters.length];
      let ballBowler = bowler;
      let commentaryText = '';

      if (isWicket) {
        const dBatter = dismissedBatters[wicketsTaken];
        wicketsTaken += 1;
        batterIdx += 1;
        if (dBatter) {
          batter = dBatter.name;
          const bMatch = String(dBatter.dismissal || '').match(/\bb\s+(.+)$/i);
          if (bMatch?.[1]) {
            ballBowler = bMatch[1].trim();
          }
          commentaryText = `${ballBowler} to ${batter}, OUT!! Clean execution from the bowler and the pressure tells! ${batter} ${dBatter.dismissal} ${dBatter.runs}(${dBatter.balls}) [4s-${dBatter.fours ?? 0} 6s-${dBatter.sixes ?? 0}]`;
        } else {
          commentaryText = `${ballBowler} to ${batter}, OUT, breakthrough for the bowling side!`;
        }
      } else if (outcome === '6') {
        commentaryText = `${ballBowler} to ${batter}, SIX, launched cleanly into the stands! ${batter} picks the length early and sends it sailing over the ropes.`;
      } else if (outcome === '4') {
        commentaryText = `${ballBowler} to ${batter}, FOUR, crisp drive through the covers! Timed sweetly off the middle of the bat to the boundary.`;
      } else if (isWide) {
        commentaryText = `${ballBowler} to ${batter}, wide down leg side, 1 extra.`;
      } else {
        commentaryText = `${ballBowler} to ${batter}, ${runs === 0 ? 'no run' : `${runs} run${runs > 1 ? 's' : ''}`}.`;
      }

      balls.push({
        seq,
        innings: inningsNum,
        over: ov,
        ballInOver: legalCount,
        outcome,
        runs,
        extras: isWide ? 1 : 0,
        isWicket,
        batter,
        bowler: ballBowler,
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

function ensureTwoNotOutMax(battingRows, creaseInfo = null) {
  if (!Array.isArray(battingRows) || battingRows.length === 0) return battingRows;

  // If live creaseInfo specifies exact active indices, ensure only those remain not out
  if (creaseInfo && Array.isArray(creaseInfo.activeNames) && creaseInfo.activeNames.length > 0) {
    const activeSet = new Set(creaseInfo.activeNames);
    const dismissedSet = new Set(creaseInfo.dismissedNames || []);
    return battingRows.map((b) => {
      const isActive = activeSet.has(b.name) && !dismissedSet.has(b.name);
      let dismissal = b.dismissal;
      if (dismissedSet.has(b.name) && dismissal === 'not out') {
        dismissal = 'out';
      } else if (!isActive && dismissal === 'not out') {
        dismissal = 'retired out';
      }
      return {
        ...b,
        dismissal,
        isAtCrease: isActive,
        isStriker: creaseInfo.strikerName ? creaseInfo.strikerName === b.name : false,
      };
    });
  }

  // Fallback safeguard for completed / legacy innings: max 2 batters may stay not out
  const notOutIndices = [];
  battingRows.forEach((b, idx) => {
    if (String(b.dismissal || '').toLowerCase() === 'not out') {
      notOutIndices.push(idx);
    }
  });
  if (notOutIndices.length <= 2) {
    return battingRows.map((b) => ({ ...b, isAtCrease: false, isStriker: false }));
  }

  const keepNotOut = new Set(notOutIndices.slice(-2));
  return battingRows.map((b, idx) => {
    if (String(b.dismissal || '').toLowerCase() === 'not out' && !keepNotOut.has(idx)) {
      return { ...b, dismissal: 'c sub b Bowler', isAtCrease: false, isStriker: false };
    }
    return { ...b, isAtCrease: false, isStriker: false };
  });
}

export async function buildLiveScorecard(match) {
  const squadMap = getSquadMap(match);
  const fullSquadHome = (match.squads?.home || []).map((p) => p.name);
  const fullSquadAway = (match.squads?.away || []).map((p) => p.name);

  if (Array.isArray(match.scorecard) && match.scorecard.length > 0) {
    return match.scorecard.map((inn) => {
      const innScore = (match.inningsScores || []).find((s) => s.innings === inn.innings);
      const shortName = inn.shortName || inn.team;
      const fullTeam = FULL_TEAM_NAMES[shortName] || inn.team;
      const dismissedCount = (inn.batting || []).filter(
        (b) => b.dismissal && String(b.dismissal).toLowerCase() !== 'not out'
      ).length;
      const total =
        inn.total > 0
          ? inn.total
          : innScore?.runs ??
            ((inn.batting || []).reduce((sum, b) => sum + (b.runs || 0), 0) + (inn.extras?.total || 0));
      const wickets =
        inn.wickets > 0
          ? inn.wickets
          : dismissedCount > 0
          ? dismissedCount
          : innScore?.wickets ?? 0;
      const overs =
        inn.overs && inn.overs !== '0.0'
          ? inn.overs
          : innScore
          ? `${innScore.overs}.${innScore.balls}`
          : '0.0';

      const mappedBatting = ensureTwoNotOutMax(
        (inn.batting || []).map((b) => {
          const sq = squadMap.get(b.name);
          return {
            ...b,
            isCaptain: b.isCaptain ?? Boolean(sq?.isCaptain),
            isKeeper: b.isKeeper ?? Boolean(sq?.isKeeper),
            isImpactPlayer: b.isImpactPlayer ?? Boolean(sq?.isImpactPlayer),
            isSubbedOut: b.isSubbedOut ?? Boolean(sq?.isSubbedOut),
          };
        })
      );

      const battedSet = new Set(mappedBatting.map((b) => b.name));
      const baseSquadNames =
        shortName === match.teams?.home
          ? fullSquadHome
          : shortName === match.teams?.away
          ? fullSquadAway
          : [];
      const derivedYetToBat =
        Array.isArray(inn.yetToBat) && inn.yetToBat.length > 0
          ? inn.yetToBat
          : baseSquadNames.filter((n) => !battedSet.has(n));

      return {
        ...inn,
        team: fullTeam,
        shortName,
        total,
        wickets,
        overs,
        batting: mappedBatting,
        bowling: (inn.bowling || []).map((bw) => {
          const sq = squadMap.get(bw.name);
          return {
            ...bw,
            noBalls: bw.noBalls ?? 0,
            wides: bw.wides ?? 0,
            isImpactPlayer: bw.isImpactPlayer ?? Boolean(sq?.isImpactPlayer),
            isSubbedOut: bw.isSubbedOut ?? Boolean(sq?.isSubbedOut),
          };
        }),
        yetToBat: derivedYetToBat,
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
    const isCurrentLiveInnings = match.status === 'live' && innNum === match.innings;

    const sideSquadNames =
      shortName === match.teams?.home ? fullSquadHome : fullSquadAway;
    const orderedNames =
      isCurrentLiveInnings && match.creaseState?.battingOrder?.length > 0
        ? match.creaseState.battingOrder
        : sideSquadNames;

    const battersMap = new Map();
    const bowlersMap = new Map();
    const overBowlerRuns = new Map();
    const fallOfWickets = [];
    const dismissedNames = [];
    let wides = 0;
    let noBalls = 0;
    let cumulativeRuns = 0;
    let cumulativeWickets = 0;
    let legalDeliveries = 0;

    const ensureBatterEntry = (name) => {
      if (!name) return null;
      if (!battersMap.has(name)) {
        const sq = squadMap.get(name);
        battersMap.set(name, {
          name,
          dismissal: 'not out',
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          sr: 0,
          isCaptain: Boolean(sq?.isCaptain),
          isKeeper: Boolean(sq?.isKeeper),
          isImpactPlayer: Boolean(sq?.isImpactPlayer),
          isSubbedOut: Boolean(sq?.isSubbedOut),
        });
      }
      return battersMap.get(name);
    };

    for (const ball of balls) {
      const isWide = ball.outcome === 'WD';
      const isNoBall = ball.outcome === 'NB';
      const isLegal = !isWide && !isNoBall;

      if (isLegal) legalDeliveries += 1;
      cumulativeRuns += ball.runs || 0;
      if (isWide) wides += ball.extras || 1;
      if (isNoBall) noBalls += ball.extras || 1;

      const batter = ensureBatterEntry(ball.batter);
      if (ball.nonStriker) ensureBatterEntry(ball.nonStriker);

      if (batter) {
        if (!isWide) batter.balls += 1;
        if (!isWide && !isNoBall) {
          batter.runs += ball.runs || 0;
          if (ball.outcome === '4') batter.fours += 1;
          if (ball.outcome === '6') batter.sixes += 1;
        }
        if (ball.isWicket) {
          cumulativeWickets += 1;
          batter.dismissal = ball.dismissalText || `b ${ball.bowler}`;
          dismissedNames.push(ball.batter);
          fallOfWickets.push({
            wicket: cumulativeWickets,
            score: cumulativeRuns,
            over: `${ball.over}.${ball.ballInOver}`,
            batter: ball.batter,
          });
        }
        batter.sr = batter.balls > 0 ? Number(((batter.runs / batter.balls) * 100).toFixed(2)) : 0;
      }

      if (!bowlersMap.has(ball.bowler)) {
        const bSq = squadMap.get(ball.bowler);
        bowlersMap.set(ball.bowler, {
          name: ball.bowler,
          legalBalls: 0,
          runs: 0,
          wickets: 0,
          noBalls: 0,
          wides: 0,
          isImpactPlayer: Boolean(bSq?.isImpactPlayer),
          isSubbedOut: Boolean(bSq?.isSubbedOut),
        });
      }
      const bowler = bowlersMap.get(ball.bowler);
      if (isLegal) bowler.legalBalls += 1;
      if (isWide) bowler.wides += 1;
      if (isNoBall) bowler.noBalls += 1;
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

    // Ensure both active crease batters appear cleanly when live
    let creaseInfo = null;
    if (isCurrentLiveInnings && orderedNames.length >= 2 && match.creaseState) {
      const sName = orderedNames[match.creaseState.strikerIdx] || '';
      const nsName = orderedNames[match.creaseState.nonStrikerIdx] || '';
      if (sName) ensureBatterEntry(sName);
      if (nsName) ensureBatterEntry(nsName);
      creaseInfo = {
        activeNames: [sName, nsName].filter(Boolean),
        strikerName: sName,
        dismissedNames,
      };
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
        noBalls: b.noBalls || 0,
        wides: b.wides || 0,
        econ: totalOversFloat > 0 ? Number((b.runs / totalOversFloat).toFixed(2)) : 0,
        isImpactPlayer: b.isImpactPlayer,
        isSubbedOut: b.isSubbedOut,
      };
    });

    // Order batting rows strictly by battingOrder (#1, #2, #3, ...)
    const orderIndex = new Map(orderedNames.map((n, idx) => [n, idx]));
    const sortedBatting = Array.from(battersMap.values()).sort((a, b) => {
      const ia = orderIndex.has(a.name) ? orderIndex.get(a.name) : 999;
      const ib = orderIndex.has(b.name) ? orderIndex.get(b.name) : 999;
      return ia - ib;
    });

    const finalBatting = ensureTwoNotOutMax(sortedBatting, creaseInfo);
    const battedNamesSet = new Set(finalBatting.map((b) => b.name));
    const yetToBat = orderedNames.filter((name) => !battedNamesSet.has(name));

    const totalExtras = wides + noBalls;
    result.push({
      innings: innNum,
      team,
      shortName,
      total: cumulativeRuns,
      wickets: cumulativeWickets,
      overs: `${Math.floor(legalDeliveries / 6)}.${legalDeliveries % 6}`,
      batting: finalBatting,
      bowling,
      extras: {
        total: totalExtras,
        detail: `(b 0, lb 0, w ${wides}, nb ${noBalls}, p 0)`,
      },
      fallOfWickets,
      yetToBat,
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

function computeInningsWinProbability({
  format = 'T20',
  oversLimit = 20,
  inningsNum = 1,
  runs = 0,
  wickets = 0,
  legalBalls = 0,
  target = null,
}) {
  const maxBalls = (oversLimit || (format === 'ODI' ? 50 : format === 'TEST' ? 450 : 20)) * 6;
  const oversFloat = legalBalls / 6;
  const curRR = oversFloat > 0 ? runs / oversFloat : 0;

  // Chasing innings with an explicit target (2nd innings limited overs or 4th innings Test)
  if (target && target > 0 && (inningsNum === 2 || (format === 'TEST' && inningsNum === 4))) {
    const runsNeeded = target - runs;
    const ballsRemaining = Math.max(0, maxBalls - legalBalls);
    const wicketsInHand = Math.max(0, 10 - wickets);

    if (runsNeeded <= 0) return 100;
    if (wicketsInHand <= 0 || ballsRemaining <= 0) return 0;

    // Impossible without multiple extras (e.g., 38 needed off 2 balls)
    if (runsNeeded > ballsRemaining * 6) {
      return Math.max(1, Math.min(3, Math.round((ballsRemaining / Math.max(1, runsNeeded)) * 12)));
    }

    const reqRR = runsNeeded / (ballsRemaining / 6);
    const baselineRR = format === 'TEST' ? 3.5 : format === 'ODI' ? 6.0 : 8.5;
    const effectiveRR = Math.max(curRR, baselineRR * 0.8);
    const rrDiff = reqRR - effectiveRR;
    const wicketBonus = (wicketsInHand - 5) * 4;
    let chasePct = Math.round(55 - rrDiff * 7 + wicketBonus);

    if (runsNeeded <= 6 && wicketsInHand >= 2 && ballsRemaining >= 6) {
      chasePct = Math.max(chasePct, 85);
    }
    if (reqRR > 18 && ballsRemaining <= 18) {
      chasePct = Math.min(chasePct, 12);
    }

    return Math.min(99, Math.max(1, chasePct));
  }

  // First innings / non-chase model
  const parRR = format === 'TEST' ? 3.4 : format === 'ODI' ? 5.6 : 8.2;
  const shift = Math.min(32, Math.max(-32, Math.round((curRR - parRR) * 4 - wickets * 4)));
  return Math.min(88, Math.max(12, 50 + shift));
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
  const inningsTotals = new Map();

  for (const s of match.inningsScores || []) {
    if (s?.innings) inningsTotals.set(s.innings, s.runs || 0);
  }

  const oversLimit = match.oversLimit || (match.format === 'ODI' ? 50 : match.format === 'TEST' ? 90 : 20);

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
      if (!overMap.has(ov)) overMap.set(ov, { over: ov, runs: 0, wickets: 0, legalBalls: 0 });
      const entry = overMap.get(ov);
      entry.runs += b.runs || 0;
      if (b.isWicket) entry.wickets += 1;
      if (b.outcome !== 'WD' && b.outcome !== 'NB') entry.legalBalls += 1;
    }

    const sortedOvers = Array.from(overMap.values()).sort((a, b) => a.over - b.over);
    let cumRuns = 0;
    let cumWickets = 0;
    let cumLegalBalls = 0;

    const prevInnTarget =
      innNum === 2 && inningsTotals.has(1)
        ? inningsTotals.get(1) + 1
        : innNum === match.innings && match.target
        ? match.target
        : null;

    for (const item of sortedOvers) {
      cumRuns += item.runs;
      cumWickets += item.wickets;
      cumLegalBalls += item.legalBalls;
      const isWicket = item.wickets > 0;
      const effectiveOvers = cumLegalBalls > 0 ? cumLegalBalls / 6 : item.over;
      const rr = Number((cumRuns / effectiveOvers).toFixed(2));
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

      const battingWinPct = computeInningsWinProbability({
        format: match.format,
        oversLimit,
        inningsNum: innNum,
        runs: cumRuns,
        wickets: cumWickets,
        legalBalls: cumLegalBalls,
        target: prevInnTarget,
      });
      const battingIsHome = team === match.teams?.home;
      const homeWinPct = battingIsHome ? battingWinPct : 100 - battingWinPct;
      winProbability.push({
        over: item.over,
        innings: innNum,
        team,
        homeWinPct,
        awayWinPct: 100 - homeWinPct,
        isWicket,
      });
    }

    if (!inningsTotals.has(innNum)) {
      inningsTotals.set(innNum, cumRuns);
    }
  }

  const totalRunsAll = oversBar.reduce((s, o) => s + o.runs, 0);
  const avgRunRate = oversBar.length > 0 ? Number((totalRunsAll / oversBar.length).toFixed(2)) : 0;

  const partnershipPlayerNames = [];
  for (const grp of partnerships) {
    for (const row of grp.list || []) {
      partnershipPlayerNames.push(row.batter1, row.batter2);
    }
  }
  const avatarMap = await buildAvatarLookup(partnershipPlayerNames);
  const enrichedPartnerships = partnerships.map((grp) => ({
    ...grp,
    list: (grp.list || []).map((row) => ({
      ...row,
      batter1Avatar: row.batter1Avatar || avatarMap.get(row.batter1) || '',
      batter2Avatar: row.batter2Avatar || avatarMap.get(row.batter2) || '',
    })),
  }));

  const ballMap = Array.from(filteredOverMap.values()).sort((a, b) => a.over - b.over);
  const innScore = (match.inningsScores || []).find((s) => s.innings === innings);
  const selectedTeam =
    innings % 2 === 1 ? match.teams?.home || match.battingTeam : match.teams?.away || match.battingTeam;
  const selectedWorm = worm.filter((w) => w.innings === innings);

  const liveTotalRuns = allBalls.reduce((s, b) => s + (b.runs || 0), 0);
  const liveTotalWkts = allBalls.filter((b) => b.isWicket).length;
  const liveLegalBalls = allBalls.filter((b) => b.outcome !== 'WD' && b.outcome !== 'NB').length;
  const useLiveSummary = allBalls.length > 0;

  return {
    summary: {
      team: selectedTeam,
      runs: useLiveSummary ? liveTotalRuns : innScore?.runs ?? 0,
      wickets: useLiveSummary ? liveTotalWkts : innScore?.wickets ?? 0,
      overs: useLiveSummary
        ? `${Math.floor(liveLegalBalls / 6)}.${liveLegalBalls % 6}`
        : innScore
        ? `${innScore.overs}.${innScore.balls}`
        : '0.0',
    },
    ballMap,
    bowlers,
    batters,
    runRate,
    worm,
    oversBar,
    avgRunRate,
    partnerships: enrichedPartnerships,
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
        return !['none', 'other'].includes(b.highlightTag);
    }
  });

  return filtered.sort((a, b) => b.seq - a.seq);
}

export async function buildFullCommentary(match, { innings = 1 } = {}) {
  const balls = await getBallsForMatchInnings(match, innings);
  const startDate = match.startTime
    ? new Date(match.startTime)
    : makeRealisticMatchTime({ dayOffset: 0, istHour: 19, istMinute: 30 });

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
    category: match.category || 'International',
    impactPlayers: match.impactPlayers || null,
    playingXI: match.squads || { home: [], away: [] },
    captainQuotes: Array.isArray(match.captainQuotes) ? match.captainQuotes : [],
    balls: [...balls].sort((a, b) => b.seq - a.seq),
  };
}

export async function buildLiveTabSummary(match) {
  const currentInnings = match.innings || 1;
  const [scorecard, allBalls] = await Promise.all([
    buildLiveScorecard(match),
    getBallsForMatchInnings(match, currentInnings),
  ]);

  const currentCard =
    scorecard.find((c) => c.innings === currentInnings) || scorecard[scorecard.length - 1] || null;
  const lastBall = allBalls.length > 0 ? allBalls[allBalls.length - 1] : null;

  const strikerName =
    Array.isArray(match.battingOrder) && typeof match.strikerIdx === 'number'
      ? match.battingOrder[match.strikerIdx]
      : lastBall?.batter || '';

  const battingRows = currentCard?.batting || [];
  const notOutBatters = battingRows.filter(
    (b) => String(b.dismissal || '').toLowerCase() === 'not out'
  );
  const activeBatters = (notOutBatters.length > 0 ? notOutBatters : battingRows.slice(-2))
    .slice(0, 2)
    .map((b, idx) => ({
      name: b.name,
      runs: b.runs || 0,
      balls: b.balls || 0,
      fours: b.fours || 0,
      sixes: b.sixes || 0,
      sr: Number(b.sr || 0),
      isStriker: strikerName ? b.name === strikerName : idx === 0,
    }));

  const bowlingRows = currentCard?.bowling || [];
  const currentBowlerName = lastBall?.bowler || '';
  const sortedBowlers = [...bowlingRows].sort((a, b) => {
    if (a.name === currentBowlerName) return -1;
    if (b.name === currentBowlerName) return 1;
    return 0;
  });
  const activeBowlers = sortedBowlers.slice(0, 2).map((b, idx) => ({
    name: b.name,
    overs: b.overs || '0.0',
    maidens: b.maidens || 0,
    runs: b.runs || 0,
    wickets: b.wickets || 0,
    econ: Number(b.econ || 0),
    isCurrent: currentBowlerName ? b.name === currentBowlerName : idx === 0,
  }));

  const partnershipGroup = buildPartnershipsForInnings(match, currentInnings, allBalls);
  const pList = partnershipGroup?.list || [];
  const latestPartnership = pList.length > 0 ? pList[pList.length - 1] : null;

  let lastWicket = null;
  for (let i = allBalls.length - 1; i >= 0; i -= 1) {
    if (allBalls[i].isWicket) {
      const wb = allBalls[i];
      const dismissedRow = battingRows.find((r) => r.name === wb.batter);
      lastWicket = {
        batter: wb.batter,
        runs: dismissedRow?.runs ?? 0,
        balls: dismissedRow?.balls ?? 0,
        dismissal: dismissedRow?.dismissal || `b ${wb.bowler}`,
        over: `${wb.over}.${wb.ballInOver}`,
        text: `${wb.batter} ${dismissedRow?.runs ?? 0}(${dismissedRow?.balls ?? 0})`,
      };
      break;
    }
  }

  let l5Runs = 0;
  let l5Wkts = 0;
  let l5Legal = 0;
  for (let i = allBalls.length - 1; i >= 0 && l5Legal < 30; i -= 1) {
    const b = allBalls[i];
    l5Runs += b.runs || 0;
    if (b.isWicket) l5Wkts += 1;
    if (b.outcome !== 'WD' && b.outcome !== 'NB') l5Legal += 1;
  }

  const oversLimit =
    match.oversLimit || (match.format === 'ODI' ? 50 : match.format === 'TEST' ? 90 : 20);
  const legalBalls = (match.score?.overs || 0) * 6 + (match.score?.balls || 0);
  const isChase =
    Boolean(match.target && match.target > 0) &&
    (currentInnings === 2 || (match.format === 'TEST' && currentInnings === 4));

  let chase = null;
  if (isChase) {
    const maxBalls = oversLimit * 6;
    const runsNeeded = Math.max(0, match.target - (match.score?.runs || 0));
    const ballsRemaining = Math.max(0, maxBalls - legalBalls);
    const reqRate =
      ballsRemaining > 0 && runsNeeded > 0
        ? Number((runsNeeded / (ballsRemaining / 6)).toFixed(2))
        : 0;
    const chasingName = FULL_TEAM_NAMES[match.battingTeam] || match.battingTeam;
    chase = {
      target: match.target,
      runsNeeded,
      ballsRemaining,
      reqRate,
      equation:
        runsNeeded === 0
          ? `${chasingName} reached target ${match.target}`
          : `${chasingName} need ${runsNeeded} ${runsNeeded === 1 ? 'run' : 'runs'} in ${ballsRemaining} ${
              ballsRemaining === 1 ? 'ball' : 'balls'
            }`,
    };
  }

  const battingWinPct = computeInningsWinProbability({
    format: match.format,
    oversLimit,
    inningsNum: currentInnings,
    runs: match.score?.runs || 0,
    wickets: match.score?.wickets || 0,
    legalBalls,
    target: match.target,
  });
  const homeTeam = match.teams?.home || match.battingTeam;
  const awayTeam = match.teams?.away || '';
  const battingIsHome = match.battingTeam === homeTeam;
  const homeWinPct = battingIsHome ? battingWinPct : 100 - battingWinPct;

  return {
    matchId: match.matchId,
    innings: currentInnings,
    inningsScores: match.inningsScores || [],
    activeBatters,
    activeBowlers,
    partnership: latestPartnership
      ? {
          runs: latestPartnership.runs ?? latestPartnership.totalRuns ?? 0,
          balls: latestPartnership.balls ?? latestPartnership.totalBalls ?? 0,
          batter1: latestPartnership.batter1,
          batter2: latestPartnership.batter2,
        }
      : null,
    lastWicket,
    last5Overs: {
      runs: l5Runs,
      wickets: l5Wkts,
      overs: `${Math.floor(l5Legal / 6)}.${l5Legal % 6}`,
    },
    toss: match.toss?.winner
      ? `${match.toss.winner} (${match.toss.decision || 'Bowling'})`
      : `${FULL_TEAM_NAMES[match.battingTeam] || match.battingTeam} (Batting)`,
    chase,
    winProbability: {
      homeTeam,
      awayTeam,
      homeWinPct,
      awayWinPct: 100 - homeWinPct,
    },
  };
}
