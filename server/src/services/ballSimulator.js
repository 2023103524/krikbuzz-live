import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { matchEvents } from './matchEvents.js';
import { evaluatePredictionsForBall } from './predictionEvaluator.js';
import { generateCommentary } from './llmService.js';

const MATCH_ID = 'demo';
const RAW_INTERVAL = Number(process.env.BALL_INTERVAL_MS);
const INTERVAL_MS =
  Number.isFinite(RAW_INTERVAL) && RAW_INTERVAL > 0 ? Math.min(RAW_INTERVAL, 3000) : 3000;
const OVERS_PER_INNINGS = 5;
const MAX_WICKETS = 10;
const MAX_STORED_BALLS = 300;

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

const OUTCOMES = [
  { outcome: '0', weight: 30, runs: 0, extras: 0, isWicket: false, isLegal: true },
  { outcome: '1', weight: 30, runs: 1, extras: 0, isWicket: false, isLegal: true },
  { outcome: '2', weight: 12, runs: 2, extras: 0, isWicket: false, isLegal: true },
  { outcome: '3', weight: 2, runs: 3, extras: 0, isWicket: false, isLegal: true },
  { outcome: '4', weight: 12, runs: 4, extras: 0, isWicket: false, isLegal: true },
  { outcome: '6', weight: 6, runs: 6, extras: 0, isWicket: false, isLegal: true },
  { outcome: 'W', weight: 4, runs: 0, extras: 0, isWicket: true, isLegal: true },
  { outcome: 'WD', weight: 3, runs: 1, extras: 1, isWicket: false, isLegal: false },
  { outcome: 'NB', weight: 1, runs: 1, extras: 1, isWicket: false, isLegal: false },
];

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

function pickWeightedOutcome() {
  const totalWeight = OUTCOMES.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of OUTCOMES) {
    roll -= item.weight;
    if (roll <= 0) {
      return item;
    }
  }
  return OUTCOMES[0];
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

function isInningsOver(score) {
  return score.overs >= OVERS_PER_INNINGS || score.wickets >= MAX_WICKETS;
}

function isKeyMoment(ball) {
  return (
    ball.outcome === '4' ||
    ball.outcome === '6' ||
    ball.outcome === 'W' ||
    ball.ballInOver === 6
  );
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

    if (match.status === 'completed') {
      match.innings = 1;
      match.status = 'live';
      match.battingTeam = match.teams.home;
      match.score = { runs: 0, wickets: 0, overs: 0, balls: 0 };
      match.lastSixBalls = [];
      await match.save();

      if (match.lastSeq > MAX_STORED_BALLS) {
        await Ball.deleteMany({
          matchId: MATCH_ID,
          seq: { $lte: match.lastSeq - MAX_STORED_BALLS },
        });
      }

      matchEvents.emit('match_reset', { match: match.toObject() });
      console.log(`[DEMO] Match reset for new cycle (lastSeq=${match.lastSeq})`);
      return;
    }

    if (match.innings === 1 && isInningsOver(match.score)) {
      match.innings = 2;
      match.battingTeam = match.teams.away;
      match.score = { runs: 0, wickets: 0, overs: 0, balls: 0 };
      match.lastSixBalls = [];
    } else if (match.innings === 2 && isInningsOver(match.score)) {
      match.status = 'completed';
      await match.save();
      console.log(
        `[DEMO] Match completed | ${match.battingTeam} ${match.score.runs}/${match.score.wickets} (${match.score.overs}.${match.score.balls})`
      );
      return;
    }

    const delivery = pickWeightedOutcome();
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

    match.lastSeq = nextSeq;
    match.lastSixBalls = [...match.lastSixBalls, delivery.outcome].slice(-6);

    if (match.innings === 2 && isInningsOver(match.score)) {
      match.status = 'completed';
    }

    const { batter, bowler } = getPlayersForInnings(match, nextSeq);
    const commentary = pickRandom(COMMENTARY[delivery.outcome] || COMMENTARY['0']);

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
    });

    await match.save();

    const matchObj = match.toObject();
    const ballObj = ball.toObject();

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
      `[DEMO] seq=${nextSeq} ${over}.${ballInOver} ${delivery.outcome} | ${match.battingTeam} ${match.score.runs}/${match.score.wickets} (${match.score.overs}.${match.score.balls})`
    );
  } catch (err) {
    console.error('[DEMO] Ball simulator error:', err.message);
  } finally {
    isTicking = false;
  }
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
