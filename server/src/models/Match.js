import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    teams: {
      home: { type: String, required: true, trim: true },
      away: { type: String, required: true, trim: true },
    },
    status: {
      type: String,
      enum: ['live', 'innings_break', 'completed'],
      default: 'live',
    },
    innings: {
      type: Number,
      default: 1,
    },
    battingTeam: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      overs: { type: Number, default: 0 },
      balls: { type: Number, default: 0 },
    },
    lastSeq: {
      type: Number,
      default: 0,
    },
    lastSixBalls: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

export const Match = mongoose.model('Match', matchSchema);
