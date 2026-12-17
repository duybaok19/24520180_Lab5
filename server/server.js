import { once } from 'node:events';
import Pusher from 'pusher';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createApp } from './app.js';
import { connectDb, getMongoUri } from './db.js';
import { EvidenceReel } from './exercises/ex1-2-atomic-inc/EvidenceReel.js';
import { Message } from './exercises/ex2-2-change-streams/Message.js';
import { AppealSignature } from './homework/hw1-signatures/AppealSignature.js';
import { startMessageStream } from './exercises/ex2-2-change-streams/changeStream.js';

const requireEnv = (name) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }

  return value;
};

const PORT = Number(process.env.PORT) || 3001;

const trustProxy = process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : undefined;

if (trustProxy !== undefined && !Number.isInteger(trustProxy)) {
  throw new Error('TRUST_PROXY must be an integer');
}

const appId = requireEnv('PUSHER_APP_ID');
const key = requireEnv('PUSHER_KEY');
const secret = requireEnv('PUSHER_SECRET');
const cluster = requireEnv('PUSHER_CLUSTER');
const projectId = requireEnv('FIREBASE_PROJECT_ID');

initializeApp({ projectId });

const verifyIdToken = (token) => getAuth().verifyIdToken(token);
const pusher = new Pusher({ appId, key, secret, cluster, useTLS: true });

await connectDb(getMongoUri());
await AppealSignature.init();

const app = createApp({
  EvidenceReel,
  Message,
  AppealSignature,
  verifyIdToken,
  corsOrigin: process.env.CLIENT_ORIGIN,
  trustProxy,
});

const server = app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

await once(server, 'listening');

const stream = startMessageStream({ Message, pusher });

const shutdown = async () => {
  await stream.stop();
  server.close(() => process.exit(0));
};

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);