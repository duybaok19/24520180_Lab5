import express from 'express';
import cors from 'cors';
import { createReelsRouter } from './exercises/ex1-2-atomic-inc/reelsRouter.js';
import { createChatRouter } from './exercises/ex2-2-change-streams/chatRouter.js';
import { createSignaturesRouter } from './homework/hw1-signatures/signaturesRouter.js';

export function createApp({
  EvidenceReel,
  Message,
  AppealSignature,
  verifyIdToken,
  corsOrigin,
  trustProxy,
}) {
  const app = express();

  if (trustProxy !== undefined) {
    app.set('trust proxy', trustProxy);
  }

  if (corsOrigin) {
    app.use(cors({ origin: corsOrigin }));
  }

  app.use(express.json());
  app.use(createReelsRouter({ EvidenceReel }));

  if (Message && verifyIdToken) {
    app.use(createChatRouter({ Message, verifyIdToken }));
  }

  if (AppealSignature && verifyIdToken) {
    app.use(createSignaturesRouter({ AppealSignature, EvidenceReel, verifyIdToken }));
  }

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Express nhận ra middleware lỗi nhờ đủ 4 tham số, nên `next` phải giữ lại.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }

    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  });

  return app;
}