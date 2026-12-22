import { Router } from 'express';
import { User } from '../models/User.js';

const router = Router();

export async function getTopLeaderboard(limit = 10) {
  const parsed = Number(limit);
  const safeLimit = Number.isFinite(parsed) && parsed > 0 ? Math.min(Math.floor(parsed), 50) : 10;

  const users = await User.find()
    .sort({ points: -1, createdAt: 1 })
    .limit(safeLimit)
    .select('name points')
    .lean();

  return users.map((user, index) => ({
    rank: index + 1,
    id: user._id.toString(),
    name: user.name,
    points: user.points,
  }));
}

router.get('/', async (req, res) => {
  try {
    const leaderboard = await getTopLeaderboard(req.query.limit);
    return res.status(200).json({ leaderboard });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

export default router;
