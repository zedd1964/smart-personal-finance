export function errorHandler(err, _req, res, _next) {
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid identifier supplied" });
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors).map(e => e.message).join(", ");
    return res.status(400).json({ message });
  }
  if (err.code === 11000) return res.status(409).json({ message: "That record already exists" });
  console.error(err);
  const status = err.status || 500;
  // Mongo connection problems: give a clear message instead of a raw driver error
  if (["MongooseServerSelectionError", "MongoServerSelectionError", "MongoParseError"].includes(err.name))
    return res.status(503).json({ message: "Database unavailable. Check MONGODB_URI and Atlas network access." });
  res.status(status).json({ message: err.message || "Internal server error" });
}
