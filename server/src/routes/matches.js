import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const matches = await Match.find({})
      .select('-__v')
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json(matches);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch matches' });
  }
});

router.get('/:matchId', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId })
      .select('-__v')
      .lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    return res.status(200).json(match);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch match' });
  }
});

router.get('/:matchId/balls', async (req, res) => {
  try {
    const { matchId } = req.params;
    const match = await Match.findOne({ matchId }).select('lastSeq').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (req.query.afterSeq !== undefined) {
      const afterSeq = Number(req.query.afterSeq);
      if (!Number.isFinite(afterSeq) || afterSeq < 0) {
        return res.status(400).json({ error: 'afterSeq must be a non-negative number' });
      }

      const balls = await Ball.find({ matchId, seq: { $gt: afterSeq } })
        .select('-__v')
        .sort({ seq: 1 })
        .lean();

      return res.status(200).json({
        matchId,
        balls,
        lastSeq: match.lastSeq,
      });
    }

    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 30;

    const balls = await Ball.find({ matchId })
      .select('-__v')
      .sort({ seq: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      matchId,
      balls,
      lastSeq: match.lastSeq,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch match balls' });
  }
});

export default router;
