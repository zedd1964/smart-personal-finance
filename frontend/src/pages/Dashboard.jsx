import { useEffect, useState } from "react";
import { Wallet, TrendingDown, PiggyBank, ChartNoAxesCombined, ShoppingBag, Utensils, Car, House } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";
import StatCard from "../components/StatCard";
import ExpenseChart from "../components/ExpenseChart";
const icons = [ShoppingBag, Utensils, Car, House];
const money = n => `₹${Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits:0})}`;
export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/dashboard/summary").then(r => setSummary(r.data)).catch(() => setError("Could not load dashboard data. Add transactions or check the backend connection.")); }, []);
  const recent = summary?.recent || [];
  return <div className="dashboard">
    <div className="welcome-section"><div><h1>Dashboard Overview</h1><p>Here's your financial summary.</p></div><Link className="primary-btn" to="/transactions">+ Add Transaction</Link></div>
    {error && !summary && <div className="notice">{error}</div>}
    <div className="stats-grid">
      <StatCard title="Total Balance" amount={money(summary?.balance)} caption="Income minus expenses" icon={Wallet} color="green"/>
      <StatCard title="Total Income" amount={money(summary?.income)} caption="All recorded income" icon={ChartNoAxesCombined} color="blue"/>
      <StatCard title="Total Expenses" amount={money(summary?.expenses)} caption="All recorded expenses" icon={TrendingDown} color="orange"/>
      <StatCard title="Net Savings" amount={money(summary?.savings)} caption="Income remaining" icon={PiggyBank} color="purple"/>
    </div>
    <div className="dashboard-grid"><ExpenseChart data={summary?.chart || []}/><div className="prediction-card"><div className="prediction-icon"><ChartNoAxesCombined size={23}/></div><span>EXPENSE FORECAST</span><h2>{money(summary?.forecast)}</h2><p>Estimated monthly expenses using a 3-month moving average.</p><div className="prediction-divider"/><Link to="/predictions">View prediction details →</Link><p className="prediction-note">Forecast improves as you add more transaction history.</p></div></div>
    <div className="recent-transactions"><div className="section-heading"><div><h3>Recent Transactions</h3><p>Your latest financial activities</p></div><Link to="/transactions">View All</Link></div>
      {recent.length === 0 ? <p className="empty-state">No transactions yet. Add your first income or expense.</p> : recent.map((item, i) => { const Icon = icons[i % icons.length]; return <div className="transaction-row" key={item._id}><div className="transaction-icon"><Icon size={19}/></div><div className="transaction-info"><strong>{item.title}</strong><span>{item.category} · {new Date(item.date).toLocaleDateString()}</span></div><strong className={item.type === "income" ? "income-amount" : "expense-amount"}>{item.type === "income" ? "+" : "-"}{money(item.amount)}</strong></div>; })}
    </div>
  </div>;
}
