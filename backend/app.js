import express from "express";
import cors from "cors";
import { getAllowedOrigins } from "./config/env.js";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import budgetRoutes from "./routes/budgetRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import goalRoutes from "./routes/goalRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
app.disable("x-powered-by");

// On Vercel the frontend and API share one domain, so requests are same-origin
// and CORS doesn't apply. CLIENT_URL is only needed when the API is called
// from a different domain (e.g. local dev or a separately hosted frontend).
const allowed = getAllowedOrigins();
app.use(cors({
  origin(origin, cb) {
    if (!origin || allowed.includes(origin) || allowed.includes("*")) return cb(null, true);
    return cb(null, false);
  }
}));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "FinSmart API" }));

// Make sure MongoDB is connected before any route that needs it.
app.use("/api", async (_req, _res, next) => {
  try { await connectDB(); next(); } catch (e) { next(e); }
});

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api", (_req, res) => res.status(404).json({ message: "Route not found" }));
app.use(errorHandler);

export default app;
