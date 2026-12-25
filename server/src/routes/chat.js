import { Router } from 'express';
import { ChatMessage } from '../models/ChatMessage.js';
import { requireAuth } from '../middleware/auth.js';
import { processAndBroadcastChat } from '../services/chatHelper.js';

const router = Router();

router.get('/:matchId', async (req, res) => {
  try {
    const { matchId } = req.params;
    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 50;

    const latest = await ChatMessage.find({ matchId, flagged: false })
      .select('-__v')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      matchId,
      messages: latest.reverse(),
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch chat messages' });
  }
});

router.post('/:matchId', requireAuth, async (req, res) => {
  try {
    const result = await processAndBroadcastChat({
      matchId: req.params.matchId,
      user: req.user,
      rawBody: req.body,
    });
    if (result.headers) {
      for (const [k, v] of Object.entries(result.headers)) {
        res.setHeader(k, v);
      }
    }
    return res.status(result.status).json(result.body);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to send message' });
  }
});

export default router;
