import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI as string;

if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGODB_URI environment variable in .env.local"
  );
}

/**
 * ---------------------------------------------------------------------------
 * Connection Cache
 * ---------------------------------------------------------------------------
 * Next.js runs in a serverless / hot-reload environment. Without caching,
 * every API route invocation would open a NEW Mongoose connection, quickly
 * exhausting MongoDB Atlas's connection limit (e.g. M0 free tier = 500 max).
 *
 * The cache is stored on the `global` object so it survives module re-imports
 * caused by Next.js hot-reloading in development and warm lambda re-use in
 * production serverless functions.
 * ---------------------------------------------------------------------------
 */

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Extend NodeJS global to hold our cache (TypeScript requirement)
declare global {
  // eslint-disable-next-line no-var
  var mongoose: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongoose ?? { conn: null, promise: null };

// Persist cache on global object
if (!global.mongoose) {
  global.mongoose = cached;
}

/**
 * connectDB
 * Call this at the top of any API route or server action that needs the DB.
 * Returns the existing connection if already established.
 */
export async function connectDB(): Promise<typeof mongoose> {
  // ── Return existing connection immediately ─────────────────────────────
  if (cached.conn) {
    return cached.conn;
  }

  // ── No pending promise — start a new connection ────────────────────────
  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false, // Fail fast instead of buffering operations
      dbName: "ai_farmer",   // Explicit DB name (overrides URI if needed)
    };

    cached.promise = mongoose
      .connect(MONGODB_URI, opts)
      .then((mongooseInstance) => {
        console.log("✅ MongoDB connected successfully");
        return mongooseInstance;
      })
      .catch((err: Error) => {
        cached.promise = null; // Reset so the next call retries
        console.error("❌ MongoDB connection failed:", err.message);
        throw err;
      });
  }

  // ── Await the pending promise (could be from this call or a previous one) ─
  cached.conn = await cached.promise;
  return cached.conn;
}
