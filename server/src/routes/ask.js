import { Router } from 'express';
import { handleAskMatch } from '../services/askHelper.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const rawMatchId = req.body?.matchId;
    const matchId =
      typeof rawMatchId === 'string' && rawMatchId.trim() ? rawMatchId.trim() : 'demo';
    const result = await handleAskMatch({
      matchId,
      rawQuestion: req.body?.question,
    });
    return res.status(result.status).json(result.body);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to answer match question' });
  }
});

export default router;
