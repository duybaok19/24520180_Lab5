import mongoose from 'mongoose';

const evidenceReelSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    videoUrl: {
      type: String,
      required: true,
    },
    tag: {
      type: String,
      enum: ['handcam', 'timeline'],
      required: true,
    },
    fps: {
      type: Number,
      required: true,
      min: 1,
      max: 240,
    },
    verticalRecoilDeg: {
      type: Number,
      required: true,
    },
    endorsements: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

export const EvidenceReel = mongoose.model(
  'EvidenceReel',
  evidenceReelSchema,
);