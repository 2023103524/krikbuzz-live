import mongoose from 'mongoose';

const rankingEntrySchema = new mongoose.Schema(
  {
    format: {
      type: String,
      enum: ['TEST', 'ODI', 'T20'],
      required: true,
    },
    category: {
      type: String,
      enum: ['Teams', 'Batters', 'Bowlers', 'All-rounders'],
      required: true,
    },
    gender: {
      type: String,
      enum: ['Men', 'Women'],
      default: 'Men',
    },
    rank: {
      type: Number,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    team: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

rankingEntrySchema.index({ format: 1, category: 1, gender: 1, rank: 1 });

export const RankingEntry = mongoose.model('RankingEntry', rankingEntrySchema);
