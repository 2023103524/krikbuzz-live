import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { NewsArticle } from '../models/NewsArticle.js';
import { matchEvents } from './matchEvents.js';
import { evaluatePredictionsForBall } from './predictionEvaluator.js';
import { generateCommentary } from './llmService.js';
import { FORMAT_RULES } from './formatRules.js';

const MATCH_ID = 'demo';
const RAW_INTERVAL = Number(process.env.BALL_INTERVAL_MS);
const INTERVAL_MS =
  Number.isFinite(RAW_INTERVAL) && RAW_INTERVAL > 0 ? Math.min(RAW_INTERVAL, 3000) : 3000;
const MAX_WICKETS = 10;
const MAX_STORED_BALLS = 300;
const COMPLETED_PAUSE_TICKS = 2;

const SQUADS = {
  IND: {
    batters: ['R. Sharma', 'S. Gill', 'V. Kohli', 'S. Yadav', 'H. Pandya', 'R. Jadeja'],
    bowlers: ['J. Bumrah', 'M. Siraj', 'A. Singh', 'K. Yadav'],
  },
  AUS: {
    batters: ['T. Head', 'M. Marsh', 'S. Smith', 'G. Maxwell', 'M. Stoinis', 'T. David'],
    bowlers: ['P. Cummins', 'M. Starc', 'J. Hazlewood', 'A. Zampa'],
  },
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
let completedTicksElapsed = 0;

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

function getPlayersForInnings(match, nextSeq) {
  const battingSquad = SQUADS[match.battingTeam] || SQUADS.IND;
  const bowlingTeam =
    match.battingTeam === match.teams.home ? match.teams.away : match.teams.home;
  const bowlingSquad = SQUADS[bowlingTeam] || SQUADS.AUS;

  const batterIndex = Math.min(match.score.wickets, battingSquad.batters.length - 1);
  const bowlerIndex = match.score.overs % bowlingSquad.bowlers.length;

  return {
    batter: battingSquad.batters[(batterIndex + (nextSeq % 2)) % battingSquad.batters.length],
    bowler: bowlingSquad.bowlers[bowlerIndex],
  };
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
  match.format = rules.format;
  match.oversLimit = rules.oversLimit;
  match.totalInnings = rules.totalInnings;
  match.innings = 1;
  match.status = 'live';
  match.battingTeam = match.teams.home;
  match.score = { runs: 0, wickets: 0, overs: 0, balls: 0 };
  match.target = null;
  match.resultSummary = '';
  match.inningsScores = [];
  match.lastSixBalls = [];
  match.currentDay = 1;
  match.currentSession = rules.format === 'TEST' ? 'Morning' : '';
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

async function publishMatchReportArticle(match) {
  try {
    const scoresText = (match.inningsScores || [])
      .map((inn) => `${inn.team} ${inn.runs}/${inn.wickets} (${inn.overs}.${inn.balls} ov)`)
      .join(' | ');
    const articleId = `demo-report-${match.lastSeq}`;

    await NewsArticle.findOneAndUpdate(
      { articleId },
      {
        $setOnInsert: {
          articleId,
          title: `${match.title} (${match.format}): ${match.resultSummary}`,
          summary: scoresText
            ? `${match.resultSummary}. Innings totals: ${scoresText}.`
            : match.resultSummary,
          content: `Full-time in the ${match.format} showcase at ${match.venue || 'Chennai'}.\n\nResult: ${match.resultSummary}.\n\nScorecard summary: ${scoresText || `${match.battingTeam} ${match.score.runs}/${match.score.wickets}`}.`,
          category: 'Match Report',
          topicTag: `${match.format} MATCH REPORT`,
          relatedMatchId: match.matchId,
          publishedAt: new Date(),
          isFeatured: false,
        },
      },
      { upsert: true }
    );
  } catch (err) {
    console.error('[DEMO] Dynamic match report error:', err.message);
  }
}

async function enrichBallCommentary({ match, ball }) {
  try {
    const aiCommentary = await generateCommentary({ match, ball });
    if (aiCommentary && aiCommentary !== ball.commentary) {
      await Ball.updateOne(
        { matchId: ball.matchId, seq: ball.seq },
        { $set: { commentary: aiCommentary } }
      );
      matchEvents.emit('commentary_update', {
        matchId: ball.matchId,
        seq: ball.seq,
        commentary: aiCommentary,
      });
    }
  } catch (err) {
    console.error('[DEMO] AI commentary enrichment error:', err.message);
  }
}

async function tick() {
  if (isTicking) {
    return;
  }
  isTicking = true;

  try {
    const match = await Match.findOne({ matchId: MATCH_ID });
    if (!match) {
      console.warn(`[DEMO] Match "${MATCH_ID}" not found; skipping simulator tick.`);
      return;
    }

    const rules = getRulesForMatch(match);

    if (match.status === 'completed') {
      completedTicksElapsed += 1;
      if (completedTicksElapsed <= COMPLETED_PAUSE_TICKS) {
        return;
      }

      completedTicksElapsed = 0;
      resetMatchFields(match, rules);
      await match.save();

      if (match.lastSeq > MAX_STORED_BALLS) {
        await Ball.deleteMany({
          matchId: MATCH_ID,
          seq: { $lte: match.lastSeq - MAX_STORED_BALLS },
        });
      }

      matchEvents.emit('match_reset', { match: match.toObject() });
      console.log(`[DEMO] Match reset (${match.format}, lastSeq=${match.lastSeq})`);
      return;
    }

    completedTicksElapsed = 0;

    const delivery = pickWeightedOutcome(rules.weights);
    const nextSeq = match.lastSeq + 1;
    const over = match.score.overs;
    const ballInOver = delivery.isLegal ? match.score.balls + 1 : match.score.balls;

    match.score.runs += delivery.runs;
    if (delivery.isWicket) {
      match.score.wickets += 1;
    }
    if (delivery.isLegal) {
      match.score.balls += 1;
      if (match.score.balls === 6) {
        match.score.overs += 1;
        match.score.balls = 0;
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

    match.lastSeq = nextSeq;
    match.lastSixBalls = [...match.lastSixBalls, delivery.outcome].slice(-6);

    finalizeOrAdvanceAfterBall(match, rules);

    const { batter, bowler } = getPlayersForInnings(match, nextSeq);
    const commentary = pickRandom(COMMENTARY[delivery.outcome] || COMMENTARY['0']);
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

    const ball = await Ball.create({
      matchId: MATCH_ID,
      seq: nextSeq,
      innings: match.innings,
      over,
      ballInOver,
      outcome: delivery.outcome,
      runs: delivery.runs,
      extras: delivery.extras,
      isWicket: delivery.isWicket,
      batter,
      bowler,
      commentary,
      highlightTag,
    });

    await match.save();

    const matchObj = match.toObject();
    const ballObj = ball.toObject();

    if (matchObj.status === 'completed' && matchObj.resultSummary) {
      publishMatchReportArticle(matchObj);
    }

    matchEvents.emit('ball', {
      match: matchObj,
      ball: ballObj,
    });

    if (isKeyMoment(ballObj)) {
      enrichBallCommentary({ match: matchObj, ball: ballObj });
    }

    try {
      await evaluatePredictionsForBall(MATCH_ID, ballObj);
    } catch (evalErr) {
      console.error('[DEMO] Prediction evaluation error:', evalErr.message);
    }

    console.log(
      `[DEMO:${match.format}] seq=${nextSeq} ${over}.${ballInOver} ${delivery.outcome} | ${match.battingTeam} ${match.score.runs}/${match.score.wickets} (${match.score.overs}.${match.score.balls})`
    );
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

  completedTicksElapsed = 0;
  resetMatchFields(match, rules);
  await match.save();

  const matchObj = match.toObject();
  matchEvents.emit('match_reset', { match: matchObj });
  console.log(`[DEMO] Switched format to ${rules.format} (lastSeq=${match.lastSeq})`);
  return matchObj;
}

export function startBallSimulator() {
  if (intervalId) {
    return;
  }
  intervalId = setInterval(tick, INTERVAL_MS);
  console.log(`Ball simulator started for "${MATCH_ID}" every ${INTERVAL_MS}ms`);
}

export function stopBallSimulator() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('Ball simulator stopped');
  }
}
