import { randomUUID } from 'node:crypto';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { Prediction } from '../models/Prediction.js';
import { OverPrediction } from '../models/OverPrediction.js';
import { matchEvents } from './matchEvents.js';
import {
  evaluatePredictionsForBall,
  evaluatePredictionsForCompletedOver,
} from './predictionEvaluator.js';
import {
  generateCommentary,
  generateInningsSummary,
  generateOneLineAINote,
} from './llmService.js';
import { FORMAT_RULES } from './formatRules.js';

const MATCH_ID = 'demo';
const RAW_INTERVAL = Number(process.env.BALL_INTERVAL_MS);
const INTERVAL_MS =
  Number.isFinite(RAW_INTERVAL) && RAW_INTERVAL > 0 ? Math.min(RAW_INTERVAL, 3000) : 3000;
const RAW_RESET_PAUSE = Number(process.env.DEMO_RESET_PAUSE_MS);
const RESET_PAUSE_MS =
  Number.isFinite(RAW_RESET_PAUSE) && RAW_RESET_PAUSE >= 0 ? RAW_RESET_PAUSE : 5000;
const MAX_WICKETS = 10;

const SQUADS = {
  IND: {
    batters: [
      'R. Sharma',
      'S. Gill',
      'V. Kohli',
      'S. Yadav',
      'R. Pant',
      'H. Pandya',
      'R. Jadeja',
      'A. Patel',
      'K. Yadav',
      'J. Bumrah',
      'A. Singh',
    ],
    bowlers: ['J. Bumrah', 'M. Siraj', 'A. Singh', 'K. Yadav', 'H. Pandya', 'R. Jadeja'],
  },
  AUS: {
    batters: [
      'T. Head',
      'M. Marsh',
      'S. Smith',
      'G. Maxwell',
      'J. Inglis',
      'M. Stoinis',
      'T. David',
      'P. Cummins',
      'M. Starc',
      'A. Zampa',
      'J. Hazlewood',
    ],
    bowlers: ['P. Cummins', 'M. Starc', 'J. Hazlewood', 'A. Zampa', 'M. Marsh', 'G. Maxwell'],
  },
};

const LEAGUE_IMPACT_POOL = {
  IND: { in: { name: 'R. Singh', role: 'Batter' }, out: { name: 'A. Singh', role: 'Bowler' } },
  AUS: { in: { name: 'T. David', role: 'Batter' }, out: { name: 'J. Hazlewood', role: 'Bowler' } },
  MI: { in: { name: 'N. Dhir', role: 'All-rounder' }, out: { name: 'A. Madhwal', role: 'Bowler' } },
  CSK: { in: { name: 'S. Dube', role: 'All-rounder' }, out: { name: 'T. Deshpande', role: 'Bowler' } },
};

const COMMENTARY = {
  '0': [
    'Dot ball, tight line outside off.',
    'Defended solidly back down the pitch.',
    'Beaten on the outside edge, sharp delivery.',
  ],
  '1': [
    'Tucked into the gap on the leg side for a single.',
    'Pushed to long-off for a quick one.',
    'Worked away behind square for a single.',
  ],
  '2': [
    'Driven into deep cover, comfortable two runs.',
    'Good running between the wickets for a brace.',
  ],
  '3': ['Timed into the deep outfield, they push hard for three!'],
  '4': [
    'FOUR! Cracked through the covers with authority.',
    'FOUR! Short and pulled cleanly to the midwicket fence.',
    'FOUR! Glanced fine past short fine leg.',
  ],
  '6': [
    'SIX! Launched high over long-on into the stands!',
    'SIX! Picked up cleanly over deep square leg!',
  ],
  W: [
    'OUT! Clean bowled, off stump goes cartwheeling!',
    'OUT! Caught at point off a sharp rising delivery!',
  ],
  WD: ['Wide down the leg side, one extra added.'],
  NB: ['No ball for overstepping! Extra run awarded.'],
};

let intervalId = null;
let isTicking = false;
let isResetting = false;
let resetTimer = null;
let seq = 1;

function pickWeightedOutcome(weights) {
  const totalWeight = weights.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of weights) {
    roll -= item.weight;
    if (roll <= 0) {
      return item;
    }
  }
  return weights[0];
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function getBattingOrderForTeam(match, teamCode) {
  const fromMatch =
    teamCode === match.teams?.home
      ? match.squads?.home
      : teamCode === match.teams?.away
      ? match.squads?.away
      : null;
  if (Array.isArray(fromMatch) && fromMatch.length >= 2) {
    return fromMatch.map((p) => p.name);
  }
  const squad = SQUADS[teamCode] || SQUADS.IND;
  return [...squad.batters];
}

function initCreaseState(match, teamCode) {
  const battingOrder = getBattingOrderForTeam(match, teamCode);
  match.creaseState = {
    battingOrder,
    strikerIdx: 0,
    nonStrikerIdx: 1,
    nextBatterIdx: Math.min(2, battingOrder.length),
    dismissedIndices: [],
  };
}

function ensureCreaseState(match) {
  const order = match.creaseState?.battingOrder;
  if (!Array.isArray(order) || order.length < 2) {
    initCreaseState(match, match.battingTeam);
    return;
  }
  const cs = match.creaseState;
  if (
    typeof cs.strikerIdx !== 'number' ||
    typeof cs.nonStrikerIdx !== 'number' ||
    cs.strikerIdx >= order.length ||
    cs.nonStrikerIdx >= order.length
  ) {
    initCreaseState(match, match.battingTeam);
  }
}

function maybeApplyLeagueImpactPlayer(match, deliveryInnings, overNum, ballNum) {
  if (match.category !== 'League') return;
  const sideKey = match.battingTeam === match.teams?.home ? 'home' : 'away';
  const existing = match.impactPlayers?.[sideKey];
  if (existing?.applied) return;

  const pool = LEAGUE_IMPACT_POOL[match.battingTeam];
  if (!pool) return;

  const squadArr = match.squads?.[sideKey] || [];
  const hasIn = squadArr.some((p) => p.name === pool.in.name);
  const nextSquad = squadArr.map((p) =>
    p.name === pool.out.name ? { ...p.toObject?.() || p, isSubbedOut: true } : p
  );
  if (!hasIn) {
    nextSquad.push({
      name: pool.in.name,
      role: pool.in.role,
      isCaptain: false,
      isKeeper: false,
      isImpactPlayer: true,
    });
  } else {
    for (let i = 0; i < nextSquad.length; i += 1) {
      if (nextSquad[i].name === pool.in.name) {
        nextSquad[i] = { ...(nextSquad[i].toObject?.() || nextSquad[i]), isImpactPlayer: true };
      }
    }
  }
  match.squads[sideKey] = nextSquad;

  const order = [...(match.creaseState?.battingOrder || [])];
  if (!order.includes(pool.in.name)) {
    order.push(pool.in.name);
    match.creaseState.battingOrder = order;
  }

  match.impactPlayers = match.impactPlayers || { home: {}, away: {} };
  match.impactPlayers[sideKey] = {
    in: pool.in,
    out: pool.out,
    innings: deliveryInnings,
    over: `${overNum}.${ballNum}`,
    applied: true,
  };
}

function getBowlerForOver(match, overNum) {
  const bowlingTeam =
    match.battingTeam === match.teams.home ? match.teams.away : match.teams.home;
  const bowlingSquad = SQUADS[bowlingTeam] || SQUADS.AUS;
  return bowlingSquad.bowlers[overNum % bowlingSquad.bowlers.length];
}

function getFielderForTeam(match) {
  const bowlingTeam =
    match.battingTeam === match.teams.home ? match.teams.away : match.teams.home;
  const bowlingSquad = SQUADS[bowlingTeam] || SQUADS.AUS;
  return pickRandom(bowlingSquad.batters);
}

function getRulesForMatch(match) {
  return FORMAT_RULES[match.format] || FORMAT_RULES.T20;
}

function getTestSession(overs) {
  const dayOver = overs % 90;
  if (dayOver < 30) {
    return 'Morning';
  }
  if (dayOver < 60) {
    return 'Afternoon';
  }
  return 'Evening';
}

function isInningsComplete(match, rules) {
  return match.score.wickets >= MAX_WICKETS || match.score.overs >= rules.oversPerInnings;
}

function recordCurrentInnings(match, declared = false) {
  const entry = {
    innings: match.innings,
    team: match.battingTeam,
    runs: match.score.runs,
    wickets: match.score.wickets,
    overs: match.score.overs,
    balls: match.score.balls,
    declared,
  };
  const filtered = (match.inningsScores || []).filter((s) => s.innings !== match.innings);
  match.inningsScores = [...filtered, entry].sort((a, b) => a.innings - b.innings);
}

function getTeamTotalFromInnings(inningsScores, team) {
  return inningsScores
    .filter((entry) => entry.team === team)
    .reduce((sum, entry) => sum + (entry.runs || 0), 0);
}

function getBowlingTeam(match) {
  return match.battingTeam === match.teams.home ? match.teams.away : match.teams.home;
}

function resetMatchFields(match, rules) {
  match.runId = randomUUID();
  match.format = rules.format;
  match.oversLimit = rules.oversLimit;
  match.totalInnings = rules.totalInnings;
  match.innings = 1;
  match.status = 'live';
  match.battingTeam = match.teams.home;
  match.score = { runs: 0, wickets: 0, overs: 0, balls: 0 };
  match.target = null;
  match.resultSummary = '';
  match.lastSeq = 0;
  match.inningsScores = [];
  match.inningsSummaries = [];
  match.scorecard = [];
  match.lastSixBalls = [];
  match.currentDay = 1;
  match.currentSession = rules.format === 'TEST' ? 'Morning' : '';
  match.impactPlayers = { home: {}, away: {} };
  initCreaseState(match, match.teams.home);
}

function finalizeOrAdvanceAfterBall(match, rules) {
  const isFinalInnings = match.innings === rules.totalInnings;

  if (isFinalInnings && match.target !== null && match.score.runs >= match.target) {
    recordCurrentInnings(match, false);
    const wicketsRemaining = Math.max(1, MAX_WICKETS - match.score.wickets);
    match.status = 'completed';
    match.resultSummary = `${match.battingTeam} won by ${wicketsRemaining} wicket${
      wicketsRemaining === 1 ? '' : 's'
    }`;
    return;
  }

  if (rules.format === 'TEST' && match.currentDay > rules.maxDays) {
    recordCurrentInnings(match, false);
    match.status = 'completed';
    match.resultSummary = 'Match Drawn';
    return;
  }

  if (!isInningsComplete(match, rules)) {
    return;
  }

  const wasDeclared =
    rules.format === 'TEST' &&
    match.score.overs >= rules.oversPerInnings &&
    match.score.wickets < MAX_WICKETS;
  recordCurrentInnings(match, wasDeclared);

  if (!isFinalInnings) {
    const nextInnings = match.innings + 1;
    const nextBattingTeam =
      nextInnings % 2 === 1 ? match.teams.home : match.teams.away;

    if (rules.format === 'TEST' && nextInnings === 4) {
      const homeTotal = getTeamTotalFromInnings(match.inningsScores, match.teams.home);
      const awayTotal = getTeamTotalFromInnings(match.inningsScores, match.teams.away);
      if (awayTotal > homeTotal) {
        const margin = awayTotal - homeTotal;
        match.status = 'completed';
        match.resultSummary = `${match.teams.away} won by an innings and ${margin} run${
          margin === 1 ? '' : 's'
        }`;
        return;
      }
      match.target = homeTotal - awayTotal + 1;
    } else if (rules.format !== 'TEST' && nextInnings === 2) {
      match.target = match.score.runs + 1;
    }

    match.innings = nextInnings;
    match.battingTeam = nextBattingTeam;
    match.score = { runs: 0, wickets: 0, overs: 0, balls: 0 };
    match.lastSixBalls = [];
    initCreaseState(match, nextBattingTeam);
    if (rules.format === 'TEST') {
      match.currentDay = Math.min(rules.maxDays, match.currentDay + 1);
      match.currentSession = 'Morning';
    }
    return;
  }

  match.status = 'completed';
  if (match.target !== null) {
    if (match.score.runs === match.target - 1) {
      match.resultSummary = 'Match Tied';
    } else {
      const margin = match.target - 1 - match.score.runs;
      const defendingTeam = getBowlingTeam(match);
      match.resultSummary = `${defendingTeam} won by ${margin} run${margin === 1 ? '' : 's'}`;
    }
  } else {
    match.resultSummary = 'Match Drawn';
  }
}

function isKeyMoment(ball) {
  return (
    ball.outcome === '4' ||
    ball.outcome === '6' ||
    ball.outcome === 'W' ||
    ball.ballInOver === 6
  );
}

function formatOrdinalWicket(n) {
  const words = {
    1: '1st',
    2: '2nd',
    3: '3rd',
    4: '4th',
    5: '5th',
    6: '6th',
    7: '7th',
    8: '8th',
    9: '9th',
    10: '10th',
  };
  return words[n] || `${n}th`;
}

function buildRichDeliveryCommentary({
  delivery,
  striker,
  nonStriker,
  bowler,
  fielder,
  dismissalMode,
  dismissalText,
  batterStats,
  bowlerStats,
  match,
}) {
  const outcome = delivery.outcome;
  if (outcome === 'W') {
    const scoreStr = `${match.score.runs}/${match.score.wickets}`;
    const wicketOrd = formatOrdinalWicket(match.score.wickets);
    const duckNote = batterStats.runs === 0 ? ' for a duck' : ` for ${batterStats.runs}`;
    const statLine = `${striker} ${dismissalText} ${batterStats.runs}(${batterStats.balls}) [4s-${batterStats.fours} 6s-${batterStats.sixes}]`;
    const bowlerLine = bowlerStats?.figures ? ` (${bowler} ${bowlerStats.figures})` : '';
    if (dismissalMode === 'bowled') {
      return `OUT Bowled! ${bowler} cleans up ${striker}${duckNote} as off stump goes flying! ${match.battingTeam} lose their ${wicketOrd} wicket at ${scoreStr}.${bowlerLine} ${statLine}`;
    }
    if (dismissalMode === 'lbw') {
      return `OUT LBW! ${bowler} traps ${striker}${duckNote} right in front of middle stump! ${match.battingTeam} lose their ${wicketOrd} wicket at ${scoreStr}.${bowlerLine} ${statLine}`;
    }
    return `OUT Caught by ${fielder}! ${bowler} gets ${striker}${duckNote}, taken safely by ${fielder}. ${match.battingTeam} lose their ${wicketOrd} wicket at ${scoreStr}.${bowlerLine} ${statLine}`;
  }

  if (outcome === '6') {
    const sixTemplates = [
      `SIX! What a clean strike from ${striker}! ${bowler} misses the yorker and serves up a length ball right in the arc, and ${striker} holds his shape to launch it high over long-on deep into the stands. That puts real pressure right back on ${bowler}.`,
      `SIX! Smoked over deep mid-wicket! ${bowler} drops slightly short outside off, ${striker} clears the front leg early and sends it sailing way back into the second tier. Brilliant batting under pressure!`,
    ];
    return pickRandom(sixTemplates);
  }

  if (outcome === '4') {
    const fourTemplates = [
      `FOUR! Sublime timing through extra cover! ${bowler} pitches up looking for movement, and ${striker} leans gracefully into the drive to pierce the gap between cover and mid-off before the sweeper can cut it off.`,
      `FOUR! Short and punished! ${bowler} errs slightly down the leg side, and ${striker} swivels cleanly on the back foot to pull it racing past deep backward square leg to the fence.`,
      `FOUR! Cracked past backward point! Width offered outside off, ${striker} frees his arms with a crisp square cut and gets full value on a lightning-fast outfield.`,
    ];
    return pickRandom(fourTemplates);
  }

  if (outcome === 'WD') {
    return `Wide! ${bowler} loses his radar and sprays this one well down the leg side beyond the tramline. ${striker} lets it pass harmlessly to the keeper, and an extra run goes on the board.`;
  }

  if (outcome === 'NB') {
    return `No ball! ${bowler} oversteps the popping crease while delivering a quick back-of-a-length ball. ${striker} defends cautiously, an extra run is added to the total, and a free hit awaits!`;
  }

  if (outcome === '3') {
    return `Three runs! ${bowler} lands it full on middle and leg; ${striker} clips it firmly through mid-wicket where the fielder gives a long chase and slides near the ropes to save the boundary. Smart running between ${striker} and ${nonStriker}.`;
  }

  if (outcome === '2') {
    return `Two runs! Back of a length outside off from ${bowler}. ${striker} opens the face of the bat to guide it deep behind point, calling early with ${nonStriker} to turn back comfortably for the second.`;
  }

  if (outcome === '1') {
    const singleTemplates = [
      `Single! Good-length delivery angled into the pads by ${bowler}. ${striker} tucks it softly into the mid-wicket pocket and scampers across with ${nonStriker} to rotate the strike.`,
      `One run! Driven firmly down the ground towards long-off against ${bowler}'s full delivery. Crisp footwork from ${striker}, though the fielder cuts it off cleanly on the bounce.`,
    ];
    return pickRandom(singleTemplates);
  }

  const dotTemplates = [
    `No run. Tight channel outside off stump from ${bowler}, drawing ${striker} forward before nipping away just past the outside edge. Good carry through to the keeper.`,
    `Dot ball. ${bowler} hits a hard length on off stump, and ${striker} gets right behind the line to dead-bat it back down the pitch. Building dot-ball pressure here.`,
  ];
  return pickRandom(dotTemplates);
}

async function computeStrikerStatsAfterBall(matchId, innings, striker, delivery) {
  const prevBalls = await Ball.find({ matchId, innings, batter: striker })
    .select('outcome runs')
    .lean();
  let runs = 0;
  let balls = 0;
  let fours = 0;
  let sixes = 0;
  for (const b of prevBalls) {
    if (b.outcome !== 'WD') balls += 1;
    if (b.outcome !== 'WD' && b.outcome !== 'NB') {
      runs += b.runs || 0;
      if (b.outcome === '4') fours += 1;
      if (b.outcome === '6') sixes += 1;
    }
  }
  if (delivery.outcome !== 'WD') balls += 1;
  if (delivery.outcome !== 'WD' && delivery.outcome !== 'NB') {
    runs += delivery.runs || 0;
    if (delivery.outcome === '4') fours += 1;
    if (delivery.outcome === '6') sixes += 1;
  }
  return { runs, balls, fours, sixes };
}

async function computeBowlerFiguresAfterBall(matchId, innings, bowler, delivery) {
  const prevBalls = await Ball.find({ matchId, innings, bowler })
    .select('outcome runs isWicket')
    .lean();
  let runs = 0;
  let legalBalls = 0;
  let wickets = 0;
  for (const b of prevBalls) {
    if (b.outcome !== 'WD' && b.outcome !== 'NB') legalBalls += 1;
    runs += b.runs || 0;
    if (b.isWicket) wickets += 1;
  }
  if (delivery.isLegal) legalBalls += 1;
  runs += delivery.runs || 0;
  if (delivery.isWicket) wickets += 1;

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
  return {
    wickets,
    runs,
    overs,
    figures: `${wickets}/${runs} (${overs} ov)`,
  };
}

async function enrichBallCommentary({ match, ball, authoritativeStats = null }) {
  try {
    const [aiNote, aiCommentary] = await Promise.all([
      generateOneLineAINote({ match, ball, authoritativeStats }),
      isKeyMoment(ball)
        ? generateCommentary({ match, ball, authoritativeStats })
        : Promise.resolve(ball.commentary),
    ]);

    const updateFields = {};
    if (aiNote) updateFields.aiNote = aiNote;
    if (aiCommentary && aiCommentary !== ball.commentary) {
      updateFields.commentary = aiCommentary;
    }

    if (Object.keys(updateFields).length > 0) {
      await Ball.updateOne(
        { matchId: ball.matchId, seq: ball.seq },
        { $set: updateFields }
      );
      matchEvents.emit('commentary_update', {
        matchId: ball.matchId,
        seq: ball.seq,
        commentary: updateFields.commentary || ball.commentary,
        aiNote: updateFields.aiNote || ball.aiNote || '',
      });
    }
  } catch (err) {
    console.error('[DEMO] AI commentary enrichment error:', err.message);
  }
}

async function emitCompletedInningsSummary({ matchId, innings }) {
  try {
    const match = await Match.findOne({ matchId });
    if (!match) return;
    const scoreEntry = (match.inningsScores || []).find((s) => s.innings === innings);
    if (!scoreEntry) return;
    const inningsBalls = await Ball.find({ matchId, innings }).sort({ seq: 1 }).lean();
    const summaryObj = await generateInningsSummary({
      match: match.toObject(),
      innings,
      team: scoreEntry.team,
      scoreObj: scoreEntry,
      inningsBalls,
    });
    const remaining = (match.inningsSummaries || []).filter((s) => s.innings !== innings);
    match.inningsSummaries = [...remaining, summaryObj].sort((a, b) => a.innings - b.innings);
    await match.save();
    matchEvents.emit('innings_summary', {
      matchId,
      inningsSummary: summaryObj,
    });
  } catch (err) {
    console.error('[DEMO] Innings summary error:', err.message);
  }
}

export async function resetDemoMatch({ emitReset = true } = {}) {
  resetTimer = null;
  try {
    const match = await Match.findOne({ matchId: MATCH_ID });
    if (!match) {
      seq = 1;
      return null;
    }

    const rules = getRulesForMatch(match);
    await Promise.all([
      Ball.deleteMany({ matchId: MATCH_ID }),
      Prediction.deleteMany({ matchId: MATCH_ID }),
      OverPrediction.deleteMany({ matchId: MATCH_ID }),
    ]);
    resetMatchFields(match, rules);
    await match.save();
    seq = 1;

    const matchObj = match.toObject();
    if (emitReset) {
      matchEvents.emit('match_reset', { match: matchObj });
    }
    console.log(`[DEMO] Match reset cleanly (${match.format}, lastSeq=0, nextSeq=1)`);
    return matchObj;
  } catch (err) {
    console.error('[DEMO] Match reset error:', err.message);
    return null;
  } finally {
    isResetting = false;
  }
}

function scheduleDemoReset() {
  if (isResetting || resetTimer) {
    return;
  }
  isResetting = true;
  console.log(`[DEMO] Match completed — pausing ${RESET_PAUSE_MS}ms before auto-reset`);
  resetTimer = setTimeout(() => {
    resetDemoMatch({ emitReset: true });
  }, RESET_PAUSE_MS);
}

async function createBallSafely(matchId, ballPayload) {
  try {
    const created = await Ball.create(ballPayload);
    if (matchId === MATCH_ID) {
      seq = ballPayload.seq + 1;
    }
    return created;
  } catch (err) {
    if (err?.code === 11000) {
      const lastBall = await Ball.findOne({ matchId })
        .sort({ seq: -1 })
        .select('seq')
        .lean();
      const recoveredSeq = (lastBall?.seq || 0) + 1;
      if (matchId === MATCH_ID) {
        seq = recoveredSeq + 1;
      }
      return Ball.create({ ...ballPayload, seq: recoveredSeq });
    }
    throw err;
  }
}

async function runSingleDelivery(matchId = MATCH_ID, { allowAutoReset = true } = {}) {
  const match = await Match.findOne({ matchId });
  if (!match) {
    if (matchId === MATCH_ID) {
      console.warn(`[DEMO] Match "${matchId}" not found; skipping simulator tick.`);
    }
    return null;
  }

  const rules = getRulesForMatch(match);

  if (match.status === 'completed') {
    if (allowAutoReset && matchId === MATCH_ID) {
      scheduleDemoReset();
      return null;
    }
    return { error: 'Match is already completed' };
  }

  if (match.status === 'upcoming') {
    match.status = 'live';
  }

  ensureCreaseState(match);
  const cs = match.creaseState;
  const battingOrder = cs.battingOrder;
  const ballInnings = match.innings;
  const prevStatus = match.status;

  const striker = battingOrder[cs.strikerIdx] || battingOrder[0];
  const nonStriker = battingOrder[cs.nonStrikerIdx] || battingOrder[1] || striker;

  const delivery = pickWeightedOutcome(rules.weights);
  if (!match.runId) {
    match.runId = randomUUID();
  }
  const nextSeq =
    matchId === MATCH_ID
      ? Math.max(seq, (match.lastSeq || 0) + 1)
      : (match.lastSeq || 0) + 1;
  const over = match.score.overs;
  const ballInOver = delivery.isLegal ? match.score.balls + 1 : match.score.balls;
  const bowler = getBowlerForOver(match, over);

  let dismissalMode = '';
  let dismissalFielder = '';
  let dismissalText = '';
  if (delivery.isWicket) {
    dismissalFielder = getFielderForTeam(match);
    const modeChoices = [
      { mode: 'bowled', text: `b ${bowler}` },
      { mode: 'caught', text: `c ${dismissalFielder} b ${bowler}` },
      { mode: 'lbw', text: `lbw b ${bowler}` },
    ];
    const chosen = pickRandom(modeChoices);
    dismissalMode = chosen.mode;
    dismissalText = chosen.text;

    const dismissed = Array.isArray(cs.dismissedIndices) ? [...cs.dismissedIndices] : [];
    if (!dismissed.includes(cs.strikerIdx)) {
      dismissed.push(cs.strikerIdx);
    }
    cs.dismissedIndices = dismissed;
  }

  const [batterStats, bowlerStats] = await Promise.all([
    computeStrikerStatsAfterBall(matchId, ballInnings, striker, delivery),
    computeBowlerFiguresAfterBall(matchId, ballInnings, bowler, delivery),
  ]);

  match.score.runs += delivery.runs;
  if (delivery.isWicket) {
    match.score.wickets += 1;
  }
  const completedOver = delivery.isLegal && match.score.balls + 1 === 6;
  if (delivery.isLegal) {
    match.score.balls += 1;
    if (match.score.balls === 6) {
      match.score.overs += 1;
      match.score.balls = 0;
    }
  }

  // Capture authoritative post-ball innings score before innings rollover resets match.score
  const inningsScoreAfterBall = {
    runs: match.score.runs,
    wickets: match.score.wickets,
    overs: match.score.overs,
    balls: match.score.balls,
  };
  const battingTeamForBall = match.battingTeam;

  // Strict 2-batter crease progression & strike rotation
  if (delivery.isWicket) {
    if (cs.nextBatterIdx < battingOrder.length && match.score.wickets < MAX_WICKETS) {
      cs.strikerIdx = cs.nextBatterIdx;
      cs.nextBatterIdx += 1;
    }
  } else if (delivery.outcome === '1' || delivery.outcome === '3') {
    const prevStriker = cs.strikerIdx;
    cs.strikerIdx = cs.nonStrikerIdx;
    cs.nonStrikerIdx = prevStriker;
  }

  if (completedOver) {
    const prevStriker = cs.strikerIdx;
    cs.strikerIdx = cs.nonStrikerIdx;
    cs.nonStrikerIdx = prevStriker;
    if (ballInnings === 2 && over === 0) {
      maybeApplyLeagueImpactPlayer(match, ballInnings, match.score.overs, match.score.balls);
    }
  }

  if (rules.format === 'TEST') {
    match.currentSession = getTestSession(match.score.overs);
    if (
      delivery.isLegal &&
      match.score.balls === 0 &&
      match.score.overs > 0 &&
      match.score.overs % 90 === 0
    ) {
      match.currentDay += 1;
    }
  }

  match.lastSixBalls = [...match.lastSixBalls, delivery.outcome].slice(-6);

  finalizeOrAdvanceAfterBall(match, rules);

  const inningsEnded =
    match.innings !== ballInnings || (prevStatus !== 'completed' && match.status === 'completed');

  const matchViewForBall = {
    title: match.title,
    battingTeam: battingTeamForBall,
    score: inningsScoreAfterBall,
  };

  const commentary = buildRichDeliveryCommentary({
    delivery,
    striker,
    nonStriker,
    bowler,
    fielder: dismissalFielder,
    dismissalMode,
    dismissalText,
    batterStats,
    bowlerStats,
    match: matchViewForBall,
  });
  const highlightTag =
    delivery.outcome === '4'
      ? 'four'
      : delivery.outcome === '6'
      ? 'six'
      : delivery.outcome === 'W'
      ? 'wicket'
      : delivery.outcome === 'WD' || delivery.outcome === 'NB'
      ? 'other'
      : 'none';

  const authoritativeStats = {
    totalRuns: inningsScoreAfterBall.runs,
    totalWickets: inningsScoreAfterBall.wickets,
    batterRuns: batterStats.runs,
    batterBalls: batterStats.balls,
    bowlerFigures: bowlerStats.figures,
    dismissalText,
    extras: delivery.extras,
  };

  const ball = await createBallSafely(matchId, {
    matchId,
    seq: nextSeq,
    runId: match.runId,
    innings: ballInnings,
    over,
    ballInOver,
    outcome: delivery.outcome,
    runs: delivery.runs,
    extras: delivery.extras,
    isWicket: delivery.isWicket,
    batter: striker,
    nonStriker,
    dismissalText,
    bowler,
    batterRuns: batterStats.runs,
    batterBalls: batterStats.balls,
    bowlerFigures: bowlerStats.figures,
    totalRuns: inningsScoreAfterBall.runs,
    totalWickets: inningsScoreAfterBall.wickets,
    commentary,
    aiNote: buildFallbackBallNoteInline(
      matchViewForBall,
      {
        over,
        ballInOver,
        outcome: delivery.outcome,
        runs: delivery.runs,
        extras: delivery.extras,
        isWicket: delivery.isWicket,
        batter: striker,
        bowler,
      },
      authoritativeStats
    ),
    highlightTag,
  });

  match.lastSeq = ball.seq;
  await match.save();

  const matchObj = match.toObject();
  const ballObj = ball.toObject();

  matchEvents.emit('ball', {
    match: matchObj,
    ball: ballObj,
  });

  // Asynchronous AI enrichment — never blocks ball broadcast
  enrichBallCommentary({
    match: matchViewForBall,
    ball: ballObj,
    authoritativeStats,
  });

  try {
    await evaluatePredictionsForBall(matchId, ballObj);
    if (completedOver || inningsEnded) {
      await evaluatePredictionsForCompletedOver({
        matchId,
        innings: ballInnings,
        overIndex: over,
      });
    }
  } catch (evalErr) {
    console.error('[DEMO] Prediction evaluation error:', evalErr.message);
  }

  if (inningsEnded) {
    emitCompletedInningsSummary({ matchId, innings: ballInnings });
  }

  if (matchId === MATCH_ID) {
    console.log(
      `[DEMO:${match.format}] seq=${ball.seq} ${over}.${ballInOver} ${delivery.outcome} | ${match.battingTeam} ${match.score.runs}/${match.score.wickets} (${match.score.overs}.${match.score.balls})`
    );
  }

  if (allowAutoReset && matchId === MATCH_ID && matchObj.status === 'completed') {
    scheduleDemoReset();
  }

  return { seq: ballObj.seq, ball: ballObj, match: matchObj };
}

function buildFallbackBallNoteInline(match, ball, stats = null) {
  const scoreStr = `${stats?.totalRuns ?? match.score?.runs ?? 0}/${stats?.totalWickets ?? match.score?.wickets ?? 0}`;
  const isExtra = ball.outcome === 'WD' || ball.outcome === 'NB';
  const overStr = isExtra ? `${ball.over}.${ball.ballInOver} (${ball.outcome})` : `${ball.over}.${ball.ballInOver}`;
  if (ball.isWicket || ball.outcome === 'W') {
    const batNote =
      typeof stats?.batterRuns === 'number'
        ? ` (${stats.batterRuns}${stats.batterBalls != null ? ` off ${stats.batterBalls}b` : ''})`
        : '';
    return `Wicket #${stats?.totalWickets ?? match.score?.wickets ?? 1} at ${overStr}: ${ball.bowler} removes ${ball.batter}${batNote}; ${match.battingTeam} ${scoreStr}.`;
  }
  if (ball.outcome === '6') {
    return `Six at ${overStr}: ${ball.batter} launches ${ball.bowler} over the ropes (${scoreStr}).`;
  }
  if (ball.outcome === '4') {
    return `Boundary at ${overStr}: ${ball.batter} finds the fence off ${ball.bowler} (${scoreStr}).`;
  }
  if (isExtra) {
    return `Extra (${ball.outcome}) at ${overStr}: ${ball.bowler} concedes +${ball.extras || 1} (${scoreStr}).`;
  }
  return `${overStr}: ${ball.bowler} to ${ball.batter}, ${ball.outcome === '0' ? 'dot ball' : `${ball.runs} run(s)`} (${scoreStr}).`;
}

export async function simulateNextBall(matchId = MATCH_ID) {
  if (isResetting && matchId === MATCH_ID) {
    return { error: 'Match is resetting; retry in a moment' };
  }
  while (isTicking) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  isTicking = true;
  try {
    return await runSingleDelivery(matchId, { allowAutoReset: false });
  } finally {
    isTicking = false;
  }
}

async function tick() {
  if (isTicking || isResetting) {
    return;
  }
  isTicking = true;
  try {
    await runSingleDelivery(MATCH_ID, { allowAutoReset: true });
  } catch (err) {
    console.error('[DEMO] Ball simulator error:', err.message);
  } finally {
    isTicking = false;
  }
}

export async function switchDemoFormat(format) {
  const rules = FORMAT_RULES[format];
  if (!rules) {
    throw new Error('Invalid format');
  }

  const match = await Match.findOne({ matchId: MATCH_ID });
  if (!match) {
    throw new Error('Demo match not found');
  }

  if (resetTimer) {
    clearTimeout(resetTimer);
    resetTimer = null;
  }
  isResetting = false;
  await Promise.all([
    Ball.deleteMany({ matchId: MATCH_ID }),
    Prediction.deleteMany({ matchId: MATCH_ID }),
    OverPrediction.deleteMany({ matchId: MATCH_ID }),
  ]);
  resetMatchFields(match, rules);
  await match.save();
  seq = 1;

  const matchObj = match.toObject();
  matchEvents.emit('match_reset', { match: matchObj });
  console.log(`[DEMO] Switched format to ${rules.format} (lastSeq=${match.lastSeq})`);
  return matchObj;
}

export async function startBallSimulator() {
  if (intervalId) {
    return;
  }
  await resetDemoMatch({ emitReset: true });
  intervalId = setInterval(tick, INTERVAL_MS);
  console.log(`Ball simulator started for "${MATCH_ID}" every ${INTERVAL_MS}ms (seq=${seq})`);
}

export function stopBallSimulator() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('Ball simulator stopped');
  }
  if (resetTimer) {
    clearTimeout(resetTimer);
    resetTimer = null;
  }
  isResetting = false;
}
