import { Router } from "express";
import SavingsGoal from "../models/SavingsGoal.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

const bad = (res, message) => res.status(400).json({ message });
const DAY = 86400000;

function decorate(goal) {
  const g = goal.toObject ? goal.toObject() : goal;
  const remaining = Math.max(g.targetAmount - g.savedAmount, 0);
  const percent = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 1000) / 10);
  const completed = g.savedAmount >= g.targetAmount;
  let daysLeft = null, monthlyNeeded = null, overdue = false;
  if (g.deadline && !completed) {
    daysLeft = Math.ceil((new Date(g.deadline).getTime() - Date.now()) / DAY);
    overdue = daysLeft < 0;
    if (!overdue) monthlyNeeded = Math.ceil(remaining / Math.max(daysLeft / 30.44, 1));
  }
  return { ...g, remaining, percent, completed, daysLeft, overdue, monthlyNeeded };
}

router.get("/", async (req, res, next) => {
  try {
    const goals = await SavingsGoal.find({ userId: req.userId }).sort({ createdAt: -1 });
    const items = goals.map(decorate);
    res.json({
      items,
      totals: {
        saved: items.reduce((s, g) => s + g.savedAmount, 0),
        target: items.reduce((s, g) => s + g.targetAmount, 0),
        active: items.filter(g => !g.completed).length,
        completed: items.filter(g => g.completed).length
      }
    });
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  try {
    const { name, deadline, notes } = req.body;
    const targetAmount = Number(req.body.targetAmount);
    const initial = Number(req.body.savedAmount || 0);
    if (!name || !String(name).trim()) return bad(res, "Goal name is required");
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) return bad(res, "Target amount must be greater than 0");
    if (!Number.isFinite(initial) || initial < 0) return bad(res, "Starting amount cannot be negative");
    if (deadline && Number.isNaN(new Date(deadline).getTime())) return bad(res, "Invalid deadline");
    const goal = await SavingsGoal.create({
      userId: req.userId, name, targetAmount, notes,
      deadline: deadline || undefined,
      savedAmount: initial,
      contributions: initial > 0 ? [{ amount: initial, note: "Starting balance" }] : []
    });
    res.status(201).json(decorate(goal));
  } catch (e) { next(e); }
});

router.put("/:id", async (req, res, next) => {
  try {
    const update = {};
    if (req.body.name !== undefined) {
      if (!String(req.body.name).trim()) return bad(res, "Goal name is required");
      update.name = req.body.name;
    }
    if (req.body.targetAmount !== undefined) {
      const t = Number(req.body.targetAmount);
      if (!Number.isFinite(t) || t <= 0) return bad(res, "Target amount must be greater than 0");
      update.targetAmount = t;
    }
    if (req.body.deadline !== undefined) {
      if (req.body.deadline && Number.isNaN(new Date(req.body.deadline).getTime())) return bad(res, "Invalid deadline");
      update.deadline = req.body.deadline || null;
    }
    if (req.body.notes !== undefined) update.notes = req.body.notes;
    const goal = await SavingsGoal.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId }, update, { new: true, runValidators: true }
    );
    if (!goal) return res.status(404).json({ message: "Goal not found" });
    res.json(decorate(goal));
  } catch (e) { next(e); }
});

// POST /api/goals/:id/contribute { amount, note } — negative amount = withdrawal
router.post("/:id/contribute", async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount === 0) return bad(res, "Enter a non-zero amount");
    const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.userId });
    if (!goal) return res.status(404).json({ message: "Goal not found" });
    if (goal.savedAmount + amount < 0) return bad(res, "Withdrawal exceeds the saved amount");
    goal.savedAmount += amount;
    goal.contributions.push({ amount, note: req.body.note || "" });
    await goal.save();
    res.json(decorate(goal));
  } catch (e) { next(e); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!goal) return res.status(404).json({ message: "Goal not found" });
    res.json({ message: "Goal deleted" });
  } catch (e) { next(e); }
});

export default router;
