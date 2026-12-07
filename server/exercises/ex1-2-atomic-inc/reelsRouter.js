import express from 'express';

export function createReelsRouter({ EvidenceReel }) {
  const router = express.Router();

  router.patch('/api/v2/reels/:id/endorse', async (req, res) => {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid reel id' });
    }

    const updated = await EvidenceReel.findByIdAndUpdate(
      req.params.id,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true },
    );

    if (!updated) {
      return res.status(404).json({ error: 'Reel not found' });
    }

    return res.status(200).json(updated);
  });

  return router;
}