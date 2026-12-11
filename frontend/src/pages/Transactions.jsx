import { useEffect, useState } from "react";
import api from "../services/api";
const initial = { title:"", amount:"", type:"expense", category:"Food", date:new Date().toISOString().slice(0,10), notes:"" };
const money = n => `₹${Number(n).toLocaleString("en-IN")}`;
export default function Transactions() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function load() { try { const {data} = await api.get("/transactions"); setItems(data); } catch { setError("Unable to load transactions. Is the backend running?"); } }
  useEffect(() => { load(); }, []);
  async function submit(e) { e.preventDefault(); setLoading(true); setError(""); try { await api.post("/transactions", {...form, amount:Number(form.amount)}); setForm(initial); await load(); } catch (err) { setError(err.response?.data?.message || "Could not save transaction"); } finally { setLoading(false); } }
  async function remove(id) { try { await api.delete(`/transactions/${id}`); setItems(old => old.filter(x => x._id !== id)); } catch { setError("Could not delete transaction"); } }
  return <div><div className="welcome-section"><div><h1>Transactions</h1><p>Add and manage your income and expenses.</p></div></div>
    <form className="form-card transaction-form" onSubmit={submit}><h3>Add transaction</h3><div className="form-grid">
      <label>Title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Grocery shopping"/></label>
      <label>Amount (₹)<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label>
      <label>Type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="expense">Expense</option><option value="income">Income</option></select></label>
      <label>Category<input required value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></label>
      <label>Date<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>
      <label>Notes<input value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Optional"/></label>
    </div><button className="primary-btn" disabled={loading}>{loading ? "Saving..." : "Save transaction"}</button>{error && <p className="error-text">{error}</p>}</form>
    <div className="recent-transactions"><div className="section-heading"><div><h3>All Transactions</h3><p>{items.length} records</p></div></div>
      {items.length === 0 ? <p className="empty-state">No transactions found.</p> : items.map(x=><div className="transaction-row" key={x._id}><div className="transaction-info"><strong>{x.title}</strong><span>{x.category} · {new Date(x.date).toLocaleDateString()}</span></div><strong className={x.type==="income"?"income-amount":"expense-amount"}>{x.type==="income"?"+":"-"}{money(x.amount)}</strong><button className="delete-btn" onClick={()=>remove(x._id)}>Delete</button></div>)}
    </div>
  </div>;
}
