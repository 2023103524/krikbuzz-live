import { Router } from 'express';
import { ChatMessage } from '../models/ChatMessage.js';
import { requireAuth } from '../middleware/auth.js';
import { broadcastToMatch } from '../ws/wsHub.js';
import { moderateChatMessage } from '../services/llmService.js';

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
    const { matchId } = req.params;
    const rawMessage = req.body?.message;

    if (typeof rawMessage !== 'string') {
      return res.status(400).json({ error: 'Message text is required' });
    }

    const message = rawMessage.trim();
    if (!message) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }
    if (message.length > 300) {
      return res.status(400).json({ error: 'Message cannot exceed 300 characters' });
    }

    const moderation = await moderateChatMessage(message);
    if (!moderation.allowed) {
      await ChatMessage.create({
        matchId,
        userId: req.user.id,
        userName: req.user.name,
        message,
        flagged: true,
        moderationReason: moderation.reason || 'Blocked by moderation',
      });

      return res.status(422).json({
        error: 'Message blocked by moderation',
        reason: moderation.reason || 'Please keep the fan chat respectful.',
      });
    }

    const doc = await ChatMessage.create({
      matchId,
      userId: req.user.id,
      userName: req.user.name,
      message,
    });

    const savedMsg = doc.toObject();
    delete savedMsg.__v;

    broadcastToMatch(matchId, {
      type: 'chat_message',
      matchId,
      message: savedMsg,
    });

    return res.status(201).json(savedMsg);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to send message' });
  }
});

export default router;
