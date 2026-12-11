import dotenv from "dotenv";
dotenv.config();

// Vercel sets VERCEL=1 and NODE_ENV=production for deployed functions.
export const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

export function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (isProduction) {
    const err = new Error("Server misconfigured: JWT_SECRET is not set");
    err.status = 500;
    throw err;
  }
  return "development_secret_change_me";
}

export function getMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  if (isProduction) {
    const err = new Error("Server misconfigured: MONGODB_URI is not set");
    err.status = 500;
    throw err;
  }
  return "mongodb://127.0.0.1:27017/finsmart";
}

// CLIENT_URL may be a comma-separated list of allowed origins.
export function getAllowedOrigins() {
  return (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map(s => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
}
