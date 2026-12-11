import { useEffect, useState } from "react";
import { Target, PiggyBank, CheckCircle2, Trash2, Plus, Minus, Pencil } from "lucide-react";
import api from "../services/api";
import { money, errMsg } from "../utils/format";

const emptyForm = { name: "", targetAmount: "", savedAmount: "", deadline: "", notes: "" };

export default function SavingsGoals() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [txn, setTxn] = useState({}); // per-goal contribution input: { [id]: {amount, note} }
  const [openHistory, setOpenHistory] = useState(null);

  async function load() {
    try { const { data } = await api.get("/goals"); setData(data); setError(""); }
    catch (err) { setError(errMsg(err, "Unable to load goals. Is the backend running?")); }
  }
  useEffect(() => { load(); }, []);

  function resetForm() { setForm(emptyForm); setEditingId(null); }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const payload = { name: form.name, targetAmount: Number(form.targetAmount), deadline: form.deadline || null, notes: form.notes };
      if (editingId) await api.put(`/goals/${editingId}`, payload);
      else await api.post("/goals", { ...payload, savedAmount: Number(form.savedAmount || 0) });
      resetForm();
      await load();
    } catch (err) { setError(errMsg(err, "Could not save goal")); }
    finally { setBusy(false); }
  }

  function startEdit(g) {
    setEditingId(g._id);
    setForm({ name: g.name, targetAmount: String(g.targetAmount), savedAmount: "", deadline: g.deadline ? g.deadline.slice(0, 10) : "", notes: g.notes || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function contribute(g, sign) {
    const entry = txn[g._id] || {};
    const value = Number(entry.amount);
    if (!value || value <= 0) { setError("Enter an amount greater than 0"); return; }
    setError("");
    try {
      await api.post(`/goals/${g._id}/contribute`, { amount: sign * value, note: entry.note || "" });
      setTxn(t => ({ ...t, [g._id]: { amount: "", note: "" } }));
      await load();
    } catch (err) { setError(errMsg(err, "Could not update goal")); }
  }

  async function remove(g) {
    if (!window.confirm(`Delete goal "${g.name}"?`)) return;
    try { await api.delete(`/goals/${g._id}`); if (editingId === g._id) resetForm(); await load(); }
    catch (err) { setError(errMsg(err, "Could not delete goal")); }
  }

  const items = data?.items || [];
  const totals = data?.totals;

  return <div>
    <div className="welcome-section"><div><h1>Savings Goals</h1><p>Set and track your financial goals.</p></div></div>
    {error && <div className="notice">{error}</div>}

    {totals && <div className="stats-grid three">
      <div className="stat-card"><div className="stat-top"><span>Total Saved</span><div className="stat-icon green"><PiggyBank size={21}/></div></div><h2>{money(totals.saved)}</h2><div className="stat-caption">of {money(totals.target)} total target</div></div>
      <div className="stat-card"><div className="stat-top"><span>Active Goals</span><div className="stat-icon blue"><Target size={21}/></div></div><h2>{totals.active}</h2><div className="stat-caption">in progress</div></div>
      <div className="stat-card"><div className="stat-top"><span>Completed</span><div className="stat-icon purple"><CheckCircle2 size={21}/></div></div><h2>{totals.completed}</h2><div className="stat-caption">goals reached</div></div>
    </div>}

    <form className="form-card" onSubmit={submit}>
      <h3>{editingId ? "Edit goal" : "Create a new goal"}</h3>
      <div className="form-grid">
        <label>Goal name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Emergency fund"/></label>
        <label>Target amount (₹)<input required type="number" min="1" step="1" value={form.targetAmount} onChange={e => setForm({ ...form, targetAmount: e.target.value })}/></label>
        {!editingId && <label>Already saved (₹)<input type="number" min="0" step="1" value={form.savedAmount} onChange={e => setForm({ ...form, savedAmount: e.target.value })} placeholder="Optional"/></label>}
        <label>Target date<input type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })}/></label>
        <label>Notes<input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Optional"/></label>
      </div>
      <div className="btn-row">
        <button className="primary-btn" disabled={busy}>{busy ? "Saving..." : editingId ? "Update goal" : "Create goal"}</button>
        {editingId && <button type="button" className="ghost-btn" onClick={resetForm}>Cancel</button>}
      </div>
    </form>

    {!data ? <p className="empty-state">Loading...</p> : items.length === 0
      ? <div className="recent-transactions"><p className="empty-state">No goals yet. Create your first savings goal above.</p></div>
      : <div className="goal-grid">{items.map(g => {
        const entry = txn[g._id] || { amount: "", note: "" };
        return <div className={`goal-card ${g.completed ? "done" : ""}`} key={g._id}>
          <div className="budget-head">
            <div><strong>{g.name}</strong>{g.completed && <span className="badge ok">Completed 🎉</span>}{g.overdue && <span className="badge over">Overdue</span>}</div>
            <div className="budget-actions">
              <button className="icon-btn" title="Edit" onClick={() => startEdit(g)}><Pencil size={15}/></button>
              <button className="icon-btn danger" title="Delete" onClick={() => remove(g)}><Trash2 size={15}/></button>
            </div>
          </div>
          <div className="goal-amount"><h2>{money(g.savedAmount)}</h2><span>of {money(g.targetAmount)}</span></div>
          <div className="progress"><div className={`progress-bar ${g.completed ? "ok" : "goal"}`} style={{ width: `${g.percent}%` }}/></div>
          <div className="budget-foot"><span>{g.percent}% saved</span><span>{g.completed ? "Goal reached" : `${money(g.remaining)} to go`}</span></div>
          {g.deadline && <p className="goal-meta">Target: {new Date(g.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            {!g.completed && g.daysLeft !== null && (g.overdue ? ` · ${-g.daysLeft} days past due` : ` · ${g.daysLeft} days left`)}
            {g.monthlyNeeded ? ` · save about ${money(g.monthlyNeeded)}/month` : ""}</p>}
          {g.notes && <p className="goal-meta">{g.notes}</p>}
          <div className="contribute">
            <input type="number" min="1" placeholder="Amount ₹" value={entry.amount} onChange={e => setTxn({ ...txn, [g._id]: { ...entry, amount: e.target.value } })}/>
            <input placeholder="Note (optional)" value={entry.note} onChange={e => setTxn({ ...txn, [g._id]: { ...entry, note: e.target.value } })}/>
            <button className="primary-btn small" onClick={() => contribute(g, 1)}><Plus size={14}/> Add</button>
            <button className="ghost-btn small" onClick={() => contribute(g, -1)}><Minus size={14}/> Withdraw</button>
          </div>
          {g.contributions?.length > 0 && <>
            <button className="link-btn" onClick={() => setOpenHistory(openHistory === g._id ? null : g._id)}>{openHistory === g._id ? "Hide" : "Show"} history ({g.contributions.length})</button>
            {openHistory === g._id && <div className="history">{[...g.contributions].reverse().slice(0, 10).map(c => <div key={c._id} className="history-row">
              <span>{new Date(c.date).toLocaleDateString("en-IN")}{c.note ? ` · ${c.note}` : ""}</span>
              <strong className={c.amount >= 0 ? "income-amount" : "expense-amount"}>{c.amount >= 0 ? "+" : "-"}{money(Math.abs(c.amount))}</strong>
            </div>)}</div>}
          </>}
        </div>;
      })}</div>}
  </div>;
}
