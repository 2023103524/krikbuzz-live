import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { answerMatchQuestion } from './llmService.js';

export async function handleAskMatch({ matchId, rawQuestion }) {
  if (typeof rawQuestion !== 'string') {
    return { status: 400, body: { error: 'Question must be a string' } };
  }

  const question = rawQuestion.trim();
  if (!question) {
    return { status: 400, body: { error: 'Question cannot be empty' } };
  }
  if (question.length > 250) {
    return { status: 400, body: { error: 'Question cannot exceed 250 characters' } };
  }

  const match = await Match.findOne({ matchId }).select('-__v').lean();
  if (!match) {
    return { status: 404, body: { error: 'Match not found' } };
  }

  const allBalls = await Ball.find({ matchId })
    .select('-__v')
    .sort({ seq: 1 })
    .lean();

  const recentBalls = allBalls.slice(-40);

  const { answer, source, groundedDeliveries, contextBallCount } = await answerMatchQuestion({
    match,
    recentBalls,
    allBalls,
    question,
  });

  const count = groundedDeliveries ?? contextBallCount ?? allBalls.length;

  return {
    status: 200,
    body: {
      matchId,
      question,
      answer,
      source,
      groundedDeliveries: count,
      contextBallCount: count,
      lastSeq: match.lastSeq,
    },
  };
}
