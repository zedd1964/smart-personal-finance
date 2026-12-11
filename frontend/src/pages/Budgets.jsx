import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2, Copy } from "lucide-react";
import api from "../services/api";
import { money, monthKey, shiftMonth, monthLabel, errMsg } from "../utils/format";

const SUGGESTED = ["Food", "Transport", "Rent", "Shopping", "Bills", "Entertainment", "Health", "Education", "Travel"];
const statusLabel = { ok: "On track", warning: "Near limit", over: "Over budget" };

export default function Budgets() {
  const [month, setMonth] = useState(monthKey());
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ category: "", limit: "" });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/budgets", { params: { month } });
      setData(data);
      setError("");
    } catch (err) { setError(errMsg(err, "Unable to load budgets. Is the backend running?")); }
  }, [month]);

  useEffect(() => { setData(null); load(); }, [load]);

  function resetForm() { setForm({ category: "", limit: "" }); setEditingId(null); }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(""); setInfo("");
    try {
      if (editingId) await api.put(`/budgets/${editingId}`, { limit: Number(form.limit) });
      else await api.post("/budgets", { category: form.category, limit: Number(form.limit), month });
      resetForm();
      await load();
    } catch (err) { setError(errMsg(err, "Could not save budget")); }
    finally { setBusy(false); }
  }

  function startEdit(b) {
    setEditingId(b._id);
    setForm({ category: b.category, limit: String(b.limit) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id) {
    if (!window.confirm("Delete this budget?")) return;
    try { await api.delete(`/budgets/${id}`); if (editingId === id) resetForm(); await load(); }
    catch (err) { setError(errMsg(err, "Could not delete budget")); }
  }

  async function copyPrevious() {
    setError(""); setInfo("");
    try {
      const { data: r } = await api.post("/budgets/copy", { from: shiftMonth(month, -1), to: month });
      setInfo(r.copied ? `Copied ${r.copied} budget(s) from ${monthLabel(r.from)}.` : `Nothing to copy from ${monthLabel(r.from)}.`);
      await load();
    } catch (err) { setError(errMsg(err, "Could not copy budgets")); }
  }

  const totals = data?.totals;
  const items = data?.items || [];
  const alerts = items.filter(b => b.status !== "ok");

  return <div>
    <div className="welcome-section">
      <div><h1>Budget Management</h1><p>Set category-wise monthly spending limits and track them live.</p></div>
      <div className="month-switcher">
        <button aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={18}/></button>
        <strong>{monthLabel(month)}</strong>
        <button aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={18}/></button>
      </div>
    </div>

    {error && <div className="notice">{error}</div>}
    {info && <div className="notice success">{info}</div>}

    {totals && <div className="stats-grid three">
      <div className="stat-card"><div className="stat-top"><span>Total Budgeted</span></div><h2>{money(totals.budgeted)}</h2><div className="stat-caption">{items.length} categories</div></div>
      <div className="stat-card"><div className="stat-top"><span>Spent So Far</span></div><h2>{money(totals.spent)}</h2><div className="stat-caption">{totals.percent}% of budget used</div></div>
      <div className="stat-card"><div className="stat-top"><span>{totals.remaining >= 0 ? "Remaining" : "Over By"}</span></div><h2 className={totals.remaining >= 0 ? "" : "expense-amount big"}>{money(Math.abs(totals.remaining))}</h2><div className="stat-caption">{totals.overCount} over · {totals.warningCount} near limit</div></div>
    </div>}

    {alerts.length > 0 && <div className="notice warn-list">
      {alerts.map(b => <div key={b._id}>{b.status === "over" ? "🔴" : "🟠"} <strong>{b.category}</strong>: {b.status === "over" ? `over budget by ${money(-b.remaining)}` : `${b.percent}% used, ${money(b.remaining)} left`}</div>)}
    </div>}

    <form className="form-card" onSubmit={submit}>
      <h3>{editingId ? `Edit budget — ${form.category}` : "Set a budget"}</h3>
      <div className="form-grid two">
        <label>Category
          <input required list="budget-cats" disabled={!!editingId} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="e.g. Food"/>
          <datalist id="budget-cats">{SUGGESTED.map(c => <option key={c} value={c}/>)}</datalist>
        </label>
        <label>Monthly limit (₹)
          <input required type="number" min="1" step="1" value={form.limit} onChange={e => setForm({ ...form, limit: e.target.value })}/>
        </label>
      </div>
      <div className="btn-row">
        <button className="primary-btn" disabled={busy}>{busy ? "Saving..." : editingId ? "Update budget" : "Save budget"}</button>
        {editingId && <button type="button" className="ghost-btn" onClick={resetForm}>Cancel</button>}
        {!editingId && <button type="button" className="ghost-btn" onClick={copyPrevious}><Copy size={14}/> Copy from {monthLabel(shiftMonth(month, -1), true)}</button>}
      </div>
      <p className="hint">Setting a budget for a category that already has one updates its limit. Spending is matched to expense categories by name (not case-sensitive).</p>
    </form>

    <div className="recent-transactions">
      <div className="section-heading"><div><h3>Category budgets</h3><p>{monthLabel(month)}</p></div></div>
      {!data ? <p className="empty-state">Loading...</p> : items.length === 0
        ? <p className="empty-state">No budgets for this month yet. Add one above or copy last month's budgets.</p>
        : items.map(b => <div className="budget-row" key={b._id}>
          <div className="budget-head">
            <div><strong>{b.category}</strong><span className={`badge ${b.status}`}>{statusLabel[b.status]}</span></div>
            <div className="budget-actions">
              <button className="icon-btn" title="Edit" onClick={() => startEdit(b)}><Pencil size={15}/></button>
              <button className="icon-btn danger" title="Delete" onClick={() => remove(b._id)}><Trash2 size={15}/></button>
            </div>
          </div>
          <div className="progress"><div className={`progress-bar ${b.status}`} style={{ width: `${Math.min(b.percent, 100)}%` }}/></div>
          <div className="budget-foot"><span>{money(b.spent)} of {money(b.limit)} ({b.percent}%)</span><span className={b.remaining < 0 ? "expense-amount" : "income-amount"}>{b.remaining >= 0 ? `${money(b.remaining)} left` : `${money(-b.remaining)} over`}</span></div>
        </div>)}
    </div>

    {data?.unbudgeted?.length > 0 && <div className="recent-transactions">
      <div className="section-heading"><div><h3>Spending without a budget</h3><p>Expense categories this month with no limit set</p></div></div>
      {data.unbudgeted.map(u => <div className="transaction-row" key={u.category}>
        <div className="transaction-info"><strong style={{ textTransform: "capitalize" }}>{u.category}</strong></div>
        <strong className="expense-amount">{money(u.amount)}</strong>
        <button className="ghost-btn small" onClick={() => { setForm({ category: u.category, limit: "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Set budget</button>
      </div>)}
    </div>}
  </div>;
}
