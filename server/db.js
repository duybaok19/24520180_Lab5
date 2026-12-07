import mongoose from 'mongoose';

const MONGO_SCHEME = /^mongodb(?:\+srv)?:\/\//;
const HAS_DATABASE_NAME = /^mongodb(?:\+srv)?:\/\/[^/?#]+\/[^/?#]+/;

export function getMongoUri(env = process.env) {
  const uri = env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error('Missing required environment variable MONGODB_URI');
  }

  if (!MONGO_SCHEME.test(uri)) {
    throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv://');
  }

  if (!HAS_DATABASE_NAME.test(uri)) {
    throw new Error(
      'MONGODB_URI must include a database name, for example .../lab5',
    );
  }

  return uri;
}

export async function connectDb(uri = getMongoUri()) {
  await mongoose.connect(uri);

  return mongoose.connection;
}