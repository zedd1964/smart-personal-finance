import { Router } from "express";
import Transaction from "../models/Transaction.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.get("/", async (req, res, next) => {
  try {
    const { type, category } = req.query;
    const filter = { userId: req.userId };
    if (type) filter.type = type;
    if (category) filter.category = category;
    const items = await Transaction.find(filter).sort({ date: -1 });
    res.json(items);
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, amount, type, category, date, notes } = req.body;
    if (!title || !amount || !type || !category)
      return res.status(400).json({ message: "Title, amount, type and category are required" });
    const item = await Transaction.create({ userId: req.userId, title, amount, type, category, date: date || new Date(), notes });
    res.status(201).json(item);
  } catch (e) { next(e); }
});

router.put("/:id", async (req, res, next) => {
  try {
    const item = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      Object.fromEntries(["title", "amount", "type", "category", "date", "notes"].filter(k => req.body[k] !== undefined).map(k => [k, req.body[k]])),
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: "Transaction not found" });
    res.json(item);
  } catch (e) { next(e); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const item = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!item) return res.status(404).json({ message: "Transaction not found" });
    res.json({ message: "Transaction deleted" });
  } catch (e) { next(e); }
});

export default router;
