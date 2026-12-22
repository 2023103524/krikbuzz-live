import { Prediction } from '../models/Prediction.js';
import { User } from '../models/User.js';
import { getTopLeaderboard } from '../routes/leaderboard.js';
import { matchEvents } from './matchEvents.js';

const POINTS_BY_CATEGORY = {
  dot: 10,
  runs: 10,
  boundary: 20,
  wicket: 30,
};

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
