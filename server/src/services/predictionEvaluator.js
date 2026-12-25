import { Prediction } from '../models/Prediction.js';
import { OverPrediction } from '../models/OverPrediction.js';
import { Ball } from '../models/Ball.js';
import { User } from '../models/User.js';
import { getTopLeaderboard } from '../routes/leaderboard.js';
import { matchEvents } from './matchEvents.js';

const POINTS_BY_CATEGORY = {
  dot: 10,
  runs: 10,
  boundary: 20,
  wicket: 30,
};

const OVER_BUCKETS = ['0-5', '6-10', '11+'];

export function getBucketForOverRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function scoreOverBucket(predictedBucket, actualRuns) {
  const actualBucket = getBucketForOverRuns(actualRuns);
  const predIdx = OVER_BUCKETS.indexOf(predictedBucket);
  const actualIdx = OVER_BUCKETS.indexOf(actualBucket);
  if (predIdx === -1 || actualIdx === -1) {
    return { actualBucket, status: 'lost', pointsAwarded: 0 };
  }
  const distance = Math.abs(predIdx - actualIdx);
  if (distance === 0) {
    return { actualBucket, status: 'won', pointsAwarded: 10 };
  }
  if (distance === 1) {
    return { actualBucket, status: 'won', pointsAwarded: 3 };
  }
  return { actualBucket, status: 'lost', pointsAwarded: 0 };
}

export async function evaluatePredictionsForCompletedOver({
  matchId,
  innings,
  overIndex,
}) {
  const targetOver = overIndex + 1;
  const pending = await OverPrediction.find({
    matchId,
    innings,
    over: targetOver,
    status: 'pending',
  });

  if (pending.length === 0) {
    return { updatedCount: 0, results: [] };
  }

  const overBalls = await Ball.find({
    matchId,
    innings,
    over: overIndex,
  })
    .select('runs')
    .lean();

  const overRuns = overBalls.reduce((sum, b) => sum + (b.runs || 0), 0);
  let anyWinner = false;
  const results = [];

  for (const pred of pending) {
    const scored = scoreOverBucket(pred.bucket, overRuns);
    pred.actualRuns = overRuns;
    pred.actualBucket = scored.actualBucket;
    pred.status = scored.status;
    pred.pointsAwarded = scored.pointsAwarded;
    await pred.save();

    if (scored.pointsAwarded > 0) {
      anyWinner = true;
      await User.findByIdAndUpdate(pred.userId, {
        $inc: { points: scored.pointsAwarded },
      });
    }

    results.push({
      userId: pred.userId.toString(),
      innings: pred.innings,
      over: pred.over,
      bucket: pred.bucket,
      actualRuns: overRuns,
      actualBucket: scored.actualBucket,
      status: pred.status,
      pointsAwarded: pred.pointsAwarded,
    });
  }

  const leaderboard = anyWinner ? await getTopLeaderboard(10) : null;

  matchEvents.emit('over_predictions_evaluated', {
    matchId,
    innings,
    over: targetOver,
    overRuns,
    updatedCount: results.length,
    results,
    leaderboard,
  });

  return { updatedCount: results.length, overRuns, results };
}

function mapOutcomeToCategory(outcome) {
  if (outcome === '0') {
    return 'dot';
  }
  if (outcome === '4' || outcome === '6') {
    return 'boundary';
  }
  if (outcome === 'W') {
    return 'wicket';
  }
  return 'runs';
}

export async function evaluatePredictionsForBall(matchId, ball) {
  const pendingPredictions = await Prediction.find({
    matchId,
    targetSeq: ball.seq,
    status: 'pending',
  });

  if (pendingPredictions.length === 0) {
    return { updatedCount: 0, results: [] };
  }

  const actualCategory = mapOutcomeToCategory(ball.outcome);
  const categoryPoints = POINTS_BY_CATEGORY[actualCategory] || 0;
  let anyWinner = false;
  const results = [];

  for (const prediction of pendingPredictions) {
    const won = prediction.predictedOutcome === actualCategory;
    const pointsAwarded = won ? categoryPoints : 0;

    prediction.status = won ? 'won' : 'lost';
    prediction.pointsAwarded = pointsAwarded;
    await prediction.save();

    if (won && pointsAwarded > 0) {
      anyWinner = true;
      await User.findByIdAndUpdate(prediction.userId, {
        $inc: { points: pointsAwarded },
      });
    }

    results.push({
      userId: prediction.userId.toString(),
      targetSeq: prediction.targetSeq,
      status: prediction.status,
      pointsAwarded: prediction.pointsAwarded,
    });
  }

  const leaderboard = anyWinner ? await getTopLeaderboard(10) : null;

  matchEvents.emit('predictions_evaluated', {
    matchId,
    seq: ball.seq,
    updatedCount: results.length,
    results,
    leaderboard,
  });

  return { updatedCount: results.length, results };
}
