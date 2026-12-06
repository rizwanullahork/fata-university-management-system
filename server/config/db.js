import mongoose from 'mongoose';
import dns from 'node:dns';

let memoryServer = null;
let isUsingMemoryDb = false;

function maskMongoUri(uri) {
  return uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@');
}

/**
 * Connect to MongoDB using MONGO_URI.
 * - Uses a 15s selection timeout for Atlas / remote URIs (SRV DNS + TLS takes >2.5s).
 * - Automatically retries with public DNS (8.8.8.8 / 1.1.1.1) if Windows local DNS refuses SRV queries.
 * - Only falls back to mongodb-memory-server for local dev when USE_MEMORY_DB_FALLBACK !== 'false'
 *   and the configured URI is localhost/127.0.0.1 (never silently hides Atlas connection errors).
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fata_ums';
  const isRemoteUri =
    uri.startsWith('mongodb+srv://') ||
    (!uri.includes('127.0.0.1') && !uri.includes('localhost'));
  const allowFallback = process.env.USE_MEMORY_DB_FALLBACK !== 'false' && !isRemoteUri;

  const connectOpts = {
    serverSelectionTimeoutMS: isRemoteUri ? 15000 : 2500,
  };

  try {
    try {
      await mongoose.connect(uri, connectOpts);
    } catch (firstErr) {
      if (uri.startsWith('mongodb+srv://') && firstErr?.syscall === 'querySrv') {
        console.warn('System DNS refused SRV lookup; retrying with Google/Cloudflare DNS...');
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(uri, connectOpts);
      } else {
        throw firstErr;
      }
    }

    isUsingMemoryDb = false;
    console.log(`MongoDB connected: ${maskMongoUri(uri)} (db: ${mongoose.connection.name})`);
    return { isUsingMemoryDb };
  } catch (err) {
    if (!allowFallback) {
      console.error(`MongoDB connection failed for ${maskMongoUri(uri)}: ${err.message}`);
      throw err;
    }

    console.warn(`Local MongoDB unreachable (${err.message}). Starting mongodb-memory-server fallback...`);
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri('fata_ums');
    await mongoose.connect(memUri);
    isUsingMemoryDb = true;
    console.log(`In-memory MongoDB started: ${memUri}`);
    return { isUsingMemoryDb };
  }
}

export function getDbStatus() {
  return {
    connected: mongoose.connection.readyState === 1,
    isUsingMemoryDb,
    host: mongoose.connection.host,
    name: mongoose.connection.name,
  };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
