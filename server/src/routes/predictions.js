import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Prediction } from '../models/Prediction.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const ALLOWED_OUTCOMES = new Set(['dot', 'runs', 'boundary', 'wicket']);

router.post('/', requireAuth, async (req, res) => {
  try {
    const rawMatchId = req.body?.matchId;
    const matchId =
      typeof rawMatchId === 'string' && rawMatchId.trim() ? rawMatchId.trim() : 'demo';
    const { predictedOutcome } = req.body || {};

    if (!predictedOutcome || !ALLOWED_OUTCOMES.has(predictedOutcome)) {
      return res.status(400).json({
        error: 'predictedOutcome must be one of: dot, runs, boundary, wicket',
      });
    }

    const match = await Match.findOne({ matchId }).select('lastSeq').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const targetSeq = match.lastSeq + 1;

    const prediction = await Prediction.create({
      matchId,
      userId: req.user.id,
      targetSeq,
      predictedOutcome,
    });

    const saved = prediction.toObject();
    delete saved.__v;
    return res.status(201).json(saved);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Already predicted for this ball' });
    }
    return res.status(500).json({ error: 'Failed to submit prediction' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const matchId =
      typeof req.query.matchId === 'string' && req.query.matchId.trim()
        ? req.query.matchId.trim()
        : 'demo';

    const [predictions, user, pendingCount, wonCount, lostCount] = await Promise.all([
      Prediction.find({ matchId, userId: req.user.id })
        .select('-__v')
        .sort({ targetSeq: -1 })
        .limit(20)
        .lean(),
      User.findById(req.user.id).select('points').lean(),
      Prediction.countDocuments({ matchId, userId: req.user.id, status: 'pending' }),
      Prediction.countDocuments({ matchId, userId: req.user.id, status: 'won' }),
      Prediction.countDocuments({ matchId, userId: req.user.id, status: 'lost' }),
    ]);

    return res.status(200).json({
      predictions,
      totalPoints: user?.points ?? 0,
      pendingCount,
      wonCount,
      lostCount,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch predictions' });
  }
});

export default router;
