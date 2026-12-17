import express from 'express';
import { createVerifyFirebaseToken } from './verifyFirebaseToken.js';

const MESSAGES_PATH = '/api/v2/rooms/:roomId/messages';
const ROOM_ID_PATTERN = /^[a-z0-9-]{1,40}$/;
const MAX_TEXT_LENGTH = 1000;
const MAX_NAME_LENGTH = 60;
const HISTORY_LIMIT = 50;
const DEFAULT_SENDER_NAME = 'Anonymous';

const resolveSenderName = (name) => {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  return trimmedName === '' ? DEFAULT_SENDER_NAME : trimmedName.slice(0, MAX_NAME_LENGTH);
};

const respondWithFailure = (res, error) => {
  console.error('chatRouter failure', error);
  res.status(500).json({ error: 'Internal Server Error' });
};

export function createChatRouter({ Message, verifyIdToken }) {
  const router = express.Router();
  const auth = createVerifyFirebaseToken({ verifyIdToken });

  router.post(MESSAGES_PATH, auth, async (req, res) => {
    try {
      const { roomId } = req.params;

      if (!ROOM_ID_PATTERN.test(roomId)) {
        res.status(400).json({ error: 'Invalid room' });
        return;
      }

      const text = req.body?.text;
      const trimmedText = typeof text === 'string' ? text.trim() : '';

      if (trimmedText.length < 1 || trimmedText.length > MAX_TEXT_LENGTH) {
        res.status(400).json({ error: 'Invalid message' });
        return;
      }

      const created = await Message.create({
        roomId,
        senderUid: req.user.uid,
        senderName: resolveSenderName(req.user.name),
        role: 'user',
        text: trimmedText,
      });

      res.status(201).json(created);
    } catch (error) {
      respondWithFailure(res, error);
    }
  });

  router.get(MESSAGES_PATH, auth, async (req, res) => {
    try {
      const { roomId } = req.params;

      if (!ROOM_ID_PATTERN.test(roomId)) {
        res.status(400).json({ error: 'Invalid room' });
        return;
      }

      const rows = await Message.find({ roomId })
        .sort({ createdAt: -1 })
        .limit(HISTORY_LIMIT)
        .lean();

      res.json(rows.reverse());
    } catch (error) {
      respondWithFailure(res, error);
    }
  });

  return router;
}