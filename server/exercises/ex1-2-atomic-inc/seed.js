import mongoose from 'mongoose';

import { SAMPLE_REELS } from '../../../src/exercises/ex1-1-reels-frontend/reelsData.js';
import { connectDb, getMongoUri } from '../../db.js';
import { EvidenceReel } from './EvidenceReel.js';

await connectDb(getMongoUri());

const operations = SAMPLE_REELS.map((reel, index) => ({
  updateOne: {
    filter: { _id: reel._id },
    update: {
      $setOnInsert: {
        title: reel.title,
        videoUrl: reel.videoUrl,
        tag: reel.tag,
        fps: reel.fps,
        verticalRecoilDeg: Number((0.5 + index * 0.1).toFixed(1)),
        endorsements: reel.endorsements,
      },
    },
    upsert: true,
  },
}));

const result = await EvidenceReel.bulkWrite(operations);
const total = await EvidenceReel.countDocuments();

console.log(`Inserted ${result.upsertedCount}, already existed ${SAMPLE_REELS.length - result.upsertedCount}, total in collection: ${total}`);

await mongoose.disconnect();