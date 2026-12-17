import mongoose from 'mongoose';

const appealSignatureSchema = new mongoose.Schema(
  {
    reelId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    voterHash: {
      type: String,
      required: true,
      match: /^[0-9a-f]{64}$/,
    },
  },
  { timestamps: true },
);

appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });

export const AppealSignature = mongoose.model('AppealSignature', appealSignatureSchema);
