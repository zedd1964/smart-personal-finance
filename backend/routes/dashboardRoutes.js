import { Router } from "express";
import Transaction from "../models/Transaction.js";
import { protect } from "../middleware/auth.js";
import { lastMonths, monthKey } from "../utils/dates.js";

const router = Router();
router.use(protect);

router.get("/summary", async (req, res, next) => {
  try {
    const rows = await Transaction.find({ userId: req.userId });
    const income = rows.filter(x => x.type === "income").reduce((s, x) => s + x.amount, 0);
    const expenses = rows.filter(x => x.type === "expense").reduce((s, x) => s + x.amount, 0);
    const monthly = {};
    rows.filter(x => x.type === "expense").forEach(x => {
      const key = `${x.date.getFullYear()}-${String(x.date.getMonth() + 1).padStart(2, "0")}`;
      monthly[key] = (monthly[key] || 0) + x.amount;
    });
    const values = Object.keys(monthly).sort().slice(-3).map(k => monthly[k]);
    const forecast = values.length
      ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
      : 0;
    const recent = [...rows].sort((a, b) => b.date - a.date).slice(0, 5);
    const keys = lastMonths(6);
    const chart = keys.map(k => ({ month: k, income: 0, expenses: 0 }));
    rows.forEach(x => {
      const row = chart.find(c => c.month === monthKey(x.date));
      if (row) row[x.type === "income" ? "income" : "expenses"] += x.amount;
    });
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    chart.forEach(c => { c.month = monthNames[Number(c.month.slice(5)) - 1]; });
    res.json({ income, expenses, balance: income - expenses, savings: income - expenses, forecast, recent, chart });
  } catch (e) { next(e); }
});

router.get("/prediction", async (req, res, next) => {
  try {
    const rows = await Transaction.find({ userId: req.userId, type: "expense" });
    const monthly = {};
    rows.forEach(x => {
      const key = `${x.date.getFullYear()}-${String(x.date.getMonth() + 1).padStart(2, "0")}`;
      monthly[key] = (monthly[key] || 0) + x.amount;
    });
    const history = Object.entries(monthly).sort(([a], [b]) => a.localeCompare(b)).slice(-6);
    const values = history.map(([, amount]) => amount);
    const forecast = values.length ? Math.round(values.slice(-3).reduce((a, b) => a + b, 0) / Math.min(values.length, 3)) : 0;
    res.json({
      method: "3-month moving average",
      forecast,
      currency: "INR",
      history: history.map(([month, amount]) => ({ month, amount })),
      message: values.length < 3 ? "Add more monthly expense history to improve this estimate." : "Estimate based on your latest three months."
    });
  } catch (e) { next(e); }
});

export default router;
