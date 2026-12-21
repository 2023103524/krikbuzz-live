import { Match } from '../models/Match.js';

export async function ensureDemoMatch() {
  const match = await Match.findOneAndUpdate(
    { matchId: 'demo' },
    {
      $setOnInsert: {
        matchId: 'demo',
        title: 'IND vs AUS — Live Demo',
        teams: { home: 'IND', away: 'AUS' },
        status: 'live',
        innings: 1,
        battingTeam: 'IND',
        score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
        lastSeq: 0,
        lastSixBalls: [],
      },
    },
    { upsert: true, new: true }
  );

  return match;
}
