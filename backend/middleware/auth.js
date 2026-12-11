import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/env.js";

export function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Authentication required" });
  let secret;
  try { secret = getJwtSecret(); } catch (e) { return next(e); }
  try {
    const payload = jwt.verify(token, secret);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
