import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetSeq: {
      type: Number,
      required: true,
    },
    predictedOutcome: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'won', 'lost'],
      default: 'pending',
    },
    pointsAwarded: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

predictionSchema.index({ matchId: 1, userId: 1, targetSeq: 1 }, { unique: true });
predictionSchema.index({ matchId: 1, targetSeq: 1, status: 1 });

export const Prediction = mongoose.model('Prediction', predictionSchema);
