import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { answerMatchQuestion } from '../services/llmService.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const rawMatchId = req.body?.matchId;
    const matchId =
      typeof rawMatchId === 'string' && rawMatchId.trim() ? rawMatchId.trim() : 'demo';
    const rawQuestion = req.body?.question;

    if (typeof rawQuestion !== 'string') {
      return res.status(400).json({ error: 'Question must be a string' });
    }

    const question = rawQuestion.trim();
    if (!question) {
      return res.status(400).json({ error: 'Question cannot be empty' });
    }
    if (question.length > 250) {
      return res.status(400).json({ error: 'Question cannot exceed 250 characters' });
    }

    const match = await Match.findOne({ matchId }).select('-__v').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const recentBalls = await Ball.find({ matchId })
      .select('-__v')
      .sort({ seq: -1 })
      .limit(20)
      .lean();

    const { answer, source, contextBallCount } = await answerMatchQuestion({
      match,
      recentBalls,
      question,
    });

    return res.status(200).json({
      matchId,
      question,
      answer,
      source,
      contextBallCount,
      lastSeq: match.lastSeq,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to answer match question' });
  }
});

export default router;
