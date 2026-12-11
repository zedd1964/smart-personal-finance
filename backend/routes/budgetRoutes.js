import { Router } from "express";
import mongoose from "mongoose";
import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";
import { protect } from "../middleware/auth.js";
import { monthKey, isMonthKey, monthRange, shiftMonth } from "../utils/dates.js";

const router = Router();
router.use(protect);

const bad = (res, message) => res.status(400).json({ message });

// Spent per category (case-insensitive) for a month
async function spentByCategory(userId, month) {
  const { start, end } = monthRange(month);
  const rows = await Transaction.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), type: "expense", date: { $gte: start, $lt: end } } },
    { $group: { _id: { $toLower: "$category" }, spent: { $sum: "$amount" } } }
  ]);
  return Object.fromEntries(rows.map(r => [r._id, r.spent]));
}

function decorate(budget, spentMap) {
  const spent = spentMap[budget.category.toLowerCase()] || 0;
  const percent = budget.limit ? (spent / budget.limit) * 100 : 0;
  return {
    _id: budget._id,
    category: budget.category,
    limit: budget.limit,
    month: budget.month,
    spent,
    remaining: budget.limit - spent,
    percent: Math.round(percent * 10) / 10,
    status: percent >= 100 ? "over" : percent >= 80 ? "warning" : "ok"
  };
}

// GET /api/budgets?month=YYYY-MM  -> budgets with live spending + totals
router.get("/", async (req, res, next) => {
  try {
    const month = isMonthKey(req.query.month) ? req.query.month : monthKey(new Date());
    const [budgets, spentMap] = await Promise.all([
      Budget.find({ userId: req.userId, month }).sort({ category: 1 }),
      spentByCategory(req.userId, month)
    ]);
    const items = budgets.map(b => decorate(b, spentMap));
    const budgeted = items.reduce((s, b) => s + b.limit, 0);
    const spent = items.reduce((s, b) => s + b.spent, 0);
    const budgetedCats = new Set(items.map(b => b.category.toLowerCase()));
    const unbudgeted = Object.entries(spentMap)
      .filter(([cat]) => !budgetedCats.has(cat))
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
    res.json({
      month,
      items,
      unbudgeted,
      totals: {
        budgeted, spent, remaining: budgeted - spent,
        percent: budgeted ? Math.round((spent / budgeted) * 1000) / 10 : 0,
        overCount: items.filter(b => b.status === "over").length,
        warningCount: items.filter(b => b.status === "warning").length
      }
    });
  } catch (e) { next(e); }
});

// POST /api/budgets  -> create or update (upsert) a category budget for a month
router.post("/", async (req, res, next) => {
  try {
    const category = String(req.body.category || "").trim();
    const limit = Number(req.body.limit);
    const month = req.body.month || monthKey(new Date());
    if (!category) return bad(res, "Category is required");
    if (!Number.isFinite(limit) || limit <= 0) return bad(res, "Limit must be greater than 0");
    if (!isMonthKey(month)) return bad(res, "Month must be in YYYY-MM format");
    const existing = await Budget.findOne({
      userId: req.userId, month,
      category: new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")
    });
    if (existing) {
      existing.limit = limit;
      await existing.save();
      return res.json(existing);
    }
    const budget = await Budget.create({ userId: req.userId, category, limit, month });
    res.status(201).json(budget);
  } catch (e) { next(e); }
});

// POST /api/budgets/copy  { from, to } -> copy budgets that don't already exist in target month
router.post("/copy", async (req, res, next) => {
  try {
    const to = isMonthKey(req.body.to) ? req.body.to : monthKey(new Date());
    const from = isMonthKey(req.body.from) ? req.body.from : shiftMonth(to, -1);
    const [source, target] = await Promise.all([
      Budget.find({ userId: req.userId, month: from }),
      Budget.find({ userId: req.userId, month: to })
    ]);
    const have = new Set(target.map(b => b.category.toLowerCase()));
    const docs = source.filter(b => !have.has(b.category.toLowerCase()))
      .map(b => ({ userId: req.userId, category: b.category, limit: b.limit, month: to }));
    if (docs.length) await Budget.insertMany(docs);
    res.json({ copied: docs.length, from, to });
  } catch (e) { next(e); }
});

router.put("/:id", async (req, res, next) => {
  try {
    const limit = Number(req.body.limit);
    if (!Number.isFinite(limit) || limit <= 0) return bad(res, "Limit must be greater than 0");
    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId }, { limit }, { new: true, runValidators: true }
    );
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    res.json(budget);
  } catch (e) { next(e); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    res.json({ message: "Budget deleted" });
  } catch (e) { next(e); }
});

export default router;
