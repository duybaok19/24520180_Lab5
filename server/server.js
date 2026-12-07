import { createApp } from './app.js';
import { connectDb, getMongoUri } from './db.js';
import { EvidenceReel } from './exercises/ex1-2-atomic-inc/EvidenceReel.js';

const PORT = Number(process.env.PORT) || 3001;

await connectDb(getMongoUri());

const app = createApp({
  EvidenceReel,
  corsOrigin: process.env.CLIENT_ORIGIN,
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});