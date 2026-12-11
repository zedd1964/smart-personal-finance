import { Router } from "express";
import Transaction from "../models/Transaction.js";
import { protect } from "../middleware/auth.js";
import { monthKey, lastMonths, monthRange, shiftMonth } from "../utils/dates.js";

const router = Router();
router.use(protect);

const round = (n) => Math.round(n * 100) / 100;
const pct = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null);

// GET /api/analytics?months=6
router.get("/", async (req, res, next) => {
  try {
    const months = Math.min(Math.max(parseInt(req.query.months, 10) || 6, 1), 24);
    const keys = lastMonths(months);
    const rangeStart = monthRange(keys[0]).start;
    const rows = await Transaction.find({ userId: req.userId, date: { $gte: rangeStart } }).sort({ date: 1 });

    // Monthly income / expense series
    const monthly = Object.fromEntries(keys.map(k => [k, { month: k, income: 0, expenses: 0 }]));
    // Category totals across the whole window + per-month for the current/previous month
    const catTotals = {};
    const catByMonth = {};
    const expenseList = [];
    for (const t of rows) {
      const k = monthKey(t.date);
      if (!monthly[k]) continue;
      if (t.type === "income") monthly[k].income += t.amount;
      else {
        monthly[k].expenses += t.amount;
        const cat = t.category.trim();
        catTotals[cat] = (catTotals[cat] || 0) + t.amount;
        (catByMonth[k] ||= {})[cat] = ((catByMonth[k] || {})[cat] || 0) + t.amount;
        expenseList.push(t);
      }
    }
    const series = keys.map(k => {
      const m = monthly[k];
      const net = m.income - m.expenses;
      return {
        month: k, income: round(m.income), expenses: round(m.expenses), net: round(net),
        savingsRate: m.income ? Math.round((net / m.income) * 1000) / 10 : null
      };
    });

    const totalIncome = series.reduce((s, m) => s + m.income, 0);
    const totalExpenses = series.reduce((s, m) => s + m.expenses, 0);
    const activeMonths = series.filter(m => m.income || m.expenses).length || 1;

    const categories = Object.entries(catTotals)
      .map(([category, amount]) => ({
        category, amount: round(amount),
        percent: totalExpenses ? Math.round((amount / totalExpenses) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.amount - a.amount);

    // Current vs previous month comparison per category
    const cur = keys[keys.length - 1];
    const prev = shiftMonth(cur, -1);
    const curCats = catByMonth[cur] || {};
    const prevCats = catByMonth[prev] || {};
    const comparison = [...new Set([...Object.keys(curCats), ...Object.keys(prevCats)])]
      .map(category => ({
        category,
        current: round(curCats[category] || 0),
        previous: round(prevCats[category] || 0),
        change: pct(curCats[category] || 0, prevCats[category] || 0)
      }))
      .sort((a, b) => b.current - a.current);

    // Daily spending for the current month
    const { start, end } = monthRange(cur);
    const daysInMonth = Math.round((end - start) / 86400000);
    const daily = Array.from({ length: daysInMonth }, (_, i) => ({ day: i + 1, amount: 0 }));
    for (const t of expenseList) {
      if (monthKey(t.date) === cur) daily[t.date.getDate() - 1].amount += t.amount;
    }
    daily.forEach(d => { d.amount = round(d.amount); });

    const largest = [...expenseList].sort((a, b) => b.amount - a.amount).slice(0, 5)
      .map(t => ({ _id: t._id, title: t.title, category: t.category, amount: t.amount, date: t.date }));

    const curSeries = series[series.length - 1];
    const prevSeries = series[series.length - 2];
    const insights = [];
    if (categories[0]) insights.push(`${categories[0].category} is your biggest expense category (${categories[0].percent}% of spending).`);
    if (prevSeries && prevSeries.expenses > 0) {
      const ch = pct(curSeries.expenses, prevSeries.expenses);
      insights.push(ch > 0
        ? `Spending is up ${ch}% compared to last month.`
        : ch < 0 ? `Spending is down ${Math.abs(ch)}% compared to last month.` : "Spending is the same as last month.");
    }
    if (curSeries.savingsRate !== null) {
      insights.push(curSeries.savingsRate >= 20
        ? `Great job — you are saving ${curSeries.savingsRate}% of your income this month.`
        : curSeries.savingsRate >= 0
          ? `You are saving ${curSeries.savingsRate}% of income this month; aiming for 20% or more is a common target.`
          : "You are spending more than you earn this month.");
    }
    const biggestJump = comparison.filter(c => c.change !== null && c.previous > 0 && c.change > 25)
      .sort((a, b) => b.change - a.change)[0];
    if (biggestJump) insights.push(`${biggestJump.category} spending rose ${biggestJump.change}% versus last month.`);

    res.json({
      months,
      series,
      categories,
      comparison,
      daily,
      largest,
      insights,
      summary: {
        totalIncome: round(totalIncome),
        totalExpenses: round(totalExpenses),
        netSavings: round(totalIncome - totalExpenses),
        avgMonthlyIncome: round(totalIncome / activeMonths),
        avgMonthlyExpenses: round(totalExpenses / activeMonths),
        savingsRate: totalIncome ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10 : null,
        avgDailySpend: round(curSeries.expenses / Math.max(new Date().getDate(), 1))
      }
    });
  } catch (e) { next(e); }
});

export default router;
