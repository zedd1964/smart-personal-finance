import mongoose from "mongoose";
import { getMongoUri } from "./env.js";

// Serverless functions are reused between requests, so cache the connection
// on globalThis instead of opening a new one for every invocation.
const cached = globalThis.__finsmartMongo || (globalThis.__finsmartMongo = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(getMongoUri(), { serverSelectionTimeoutMS: 10000, maxPoolSize: 10 })
      .catch((err) => { cached.promise = null; throw err; });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
