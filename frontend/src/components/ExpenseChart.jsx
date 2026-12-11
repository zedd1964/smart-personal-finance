import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
export default function ExpenseChart({ data = [] }) {
  return <div className="chart-container"><div className="section-heading"><div><h3>Income vs Expenses</h3><p>Your monthly financial overview</p></div></div>
    <ResponsiveContainer width="100%" height={280}><BarChart data={data} barGap={8}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d9dcd3"/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip formatter={v => `₹${Number(v).toLocaleString("en-IN")}`}/><Legend/><Bar dataKey="income" name="Income" fill="#1b7a55" radius={[5,5,0,0]}/><Bar dataKey="expenses" name="Expenses" fill="#e0662b" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>
  </div>;
}
