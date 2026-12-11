// Vercel serverless function: every /api/* request is rewritten here
// (see vercel.json) and handled by the Express app.
import app from "../backend/app.js";

export default app;
