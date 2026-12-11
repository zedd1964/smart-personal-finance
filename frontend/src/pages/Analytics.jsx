import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { TrendingUp, TrendingDown, Percent, CalendarDays, Lightbulb } from "lucide-react";
import api from "../services/api";
import StatCard from "../components/StatCard";
import { money, monthLabel, errMsg } from "../utils/format";

const COLORS = ["#1b7a55", "#e0662b", "#5b4bb7", "#d9a400", "#1e8fb0", "#c2477f", "#6b7280", "#14181f"];
const tip = v => money(v);

export default function Analytics() {
  const [months, setMonths] = useState(6);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    api.get("/analytics", { params: { months } })
      .then(r => { setData(r.data); setError(""); })
      .catch(err => setError(errMsg(err, "Unable to load analytics. Is the backend running?")));
  }, [months]);

  const s = data?.summary;
  const series = (data?.series || []).map(m => ({ ...m, label: monthLabel(m.month, true) }));
  const hasData = data && (s.totalIncome > 0 || s.totalExpenses > 0);
  const pieData = (data?.categories || []).slice(0, 7);
  const rest = (data?.categories || []).slice(7).reduce((sum, c) => sum + c.amount, 0);
  if (rest > 0) pieData.push({ category: "Other", amount: rest });

  return <div>
    <div className="welcome-section">
      <div><h1>Financial Analytics</h1><p>Understand your income and spending patterns.</p></div>
      <select className="range-select" value={months} onChange={e => setMonths(Number(e.target.value))}>
        <option value={3}>Last 3 months</option><option value={6}>Last 6 months</option><option value={12}>Last 12 months</option>
      </select>
    </div>
    {error && <div className="notice">{error}</div>}
    {!data && !error && <p className="empty-state">Loading...</p>}
    {data && !hasData && <div className="notice">No transactions in this period yet. Add income and expenses on the Transactions page to see analytics.</div>}

    {hasData && <>
      <div className="stats-grid">
        <StatCard title="Avg Monthly Income" amount={money(s.avgMonthlyIncome)} caption={`Total ${money(s.totalIncome)}`} icon={TrendingUp} color="blue"/>
        <StatCard title="Avg Monthly Expenses" amount={money(s.avgMonthlyExpenses)} caption={`Total ${money(s.totalExpenses)}`} icon={TrendingDown} color="orange"/>
        <StatCard title="Savings Rate" amount={s.savingsRate === null ? "—" : `${s.savingsRate}%`} caption={`Net ${money(s.netSavings)}`} icon={Percent} color="green"/>
        <StatCard title="Avg Daily Spend" amount={money(s.avgDailySpend)} caption="This month so far" icon={CalendarDays} color="purple"/>
      </div>

      {data.insights.length > 0 && <div className="insights"><h3><Lightbulb size={16}/> Insights</h3><ul>{data.insights.map((t, i) => <li key={i}>{t}</li>)}</ul></div>}

      <div className="dashboard-grid">
        <div className="chart-container">
          <div className="section-heading"><div><h3>Income vs Expenses</h3><p>Monthly totals</p></div></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={series} barGap={6}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d9dcd3"/>
              <XAxis dataKey="label" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/>
              <Tooltip formatter={tip}/><Legend/>
              <Bar dataKey="income" name="Income" fill="#1b7a55" radius={[5, 5, 0, 0]}/>
              <Bar dataKey="expenses" name="Expenses" fill="#e0662b" radius={[5, 5, 0, 0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-container">
          <div className="section-heading"><div><h3>Spending by category</h3><p>Share of total expenses</p></div></div>
          {pieData.length === 0 ? <p className="empty-state">No expenses in this period.</p> : <>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart><Pie data={pieData} dataKey="amount" nameKey="category" innerRadius={50} outerRadius={85} paddingAngle={2}>
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
              </Pie><Tooltip formatter={tip}/></PieChart>
            </ResponsiveContainer>
            <div className="legend-list">{pieData.map((c, i) => <div key={c.category}><span className="dot" style={{ background: COLORS[i % COLORS.length] }}/><span>{c.category}</span><strong>{money(c.amount)}</strong></div>)}</div>
          </>}
        </div>
      </div>

      <div className="dashboard-grid even">
        <div className="chart-container">
          <div className="section-heading"><div><h3>Savings trend</h3><p>Net savings and savings rate per month</p></div></div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d9dcd3"/>
              <XAxis dataKey="label" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/>
              <Tooltip formatter={(v, name) => name === "Savings rate" ? `${v}%` : money(v)}/><Legend/>
              <Line type="monotone" dataKey="net" name="Net savings" stroke="#5b4bb7" strokeWidth={2.5} dot={{ r: 3 }}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-container">
          <div className="section-heading"><div><h3>Daily spending</h3><p>Current month</p></div></div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data.daily}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d9dcd3"/>
              <XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/>
              <Tooltip formatter={tip} labelFormatter={d => `Day ${d}`}/>
              <Area type="monotone" dataKey="amount" name="Spent" stroke="#e0662b" fill="#f8d3bd"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="recent-transactions">
        <div className="section-heading"><div><h3>This month vs last month</h3><p>Expense categories compared</p></div></div>
        {data.comparison.length === 0 ? <p className="empty-state">No expenses this month or last month.</p> : <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Category</th><th>Last month</th><th>This month</th><th>Change</th></tr></thead>
          <tbody>{data.comparison.map(c => <tr key={c.category}>
            <td>{c.category}</td><td>{money(c.previous)}</td><td>{money(c.current)}</td>
            <td className={c.change === null ? "" : c.change > 0 ? "expense-amount" : "income-amount"}>{c.change === null ? (c.current > 0 ? "New" : "—") : `${c.change > 0 ? "+" : ""}${c.change}%`}</td>
          </tr>)}</tbody>
        </table></div>}
      </div>

      <div className="recent-transactions">
        <div className="section-heading"><div><h3>Largest expenses</h3><p>Top 5 in this period</p></div></div>
        {data.largest.length === 0 ? <p className="empty-state">No expenses in this period.</p> : data.largest.map(t => <div className="transaction-row" key={t._id}>
          <div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {new Date(t.date).toLocaleDateString("en-IN")}</span></div>
          <strong className="expense-amount">-{money(t.amount)}</strong>
        </div>)}
      </div>
    </>}
  </div>;
}
