import express from 'express';
import { createVerifyFirebaseToken } from '../../exercises/ex2-2-change-streams/verifyFirebaseToken.js';
import { createVoterHash } from './voterHash.js';

const REEL_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const DUPLICATE_KEY_CODE = 11000;

export function createSignaturesRouter({ AppealSignature, EvidenceReel, verifyIdToken }) {
  const router = express.Router();
  const authenticate = createVerifyFirebaseToken({ verifyIdToken });

  router.post('/api/v2/reels/:id/signatures', authenticate, async (req, res) => {
    const reelId = req.params.id;
    if (!REEL_ID_PATTERN.test(reelId)) {
      return res.status(400).json({ error: 'Invalid reel id' });
    }

    const voterHash = createVoterHash(req.ip, req.user.uid);

    try {
      await AppealSignature.create({ reelId, voterHash });
    } catch (error) {
      if (error.code === DUPLICATE_KEY_CODE) {
        return res.status(409).json({ error: 'Already signed' });
      }
      throw error;
    }

    let updated;
    try {
      updated = await EvidenceReel.findByIdAndUpdate(
        reelId,
        { $inc: { endorsements: 1 } },
        { new: true, runValidators: true },
      );
    } catch (error) {
      await AppealSignature.deleteOne({ reelId, voterHash });
      throw error;
    }

    if (!updated) {
      await AppealSignature.deleteOne({ reelId, voterHash });
      return res.status(404).json({ error: 'Reel not found' });
    }

    return res.status(201).json(updated);
  });

  return router;
}
