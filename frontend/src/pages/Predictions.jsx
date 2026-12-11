import { useEffect, useState } from "react";
import { BrainCircuit, TrendingUp } from "lucide-react";
import api from "../services/api";
export default function Predictions() {
  const [data,setData] = useState(null);
  const [error,setError] = useState("");
  useEffect(()=>{api.get("/dashboard/prediction").then(r=>setData(r.data)).catch(()=>setError("Could not load forecast. Check backend connection."));},[]);
  return <div><div className="welcome-section"><div><h1>Expense Predictions</h1><p>Forecast future spending from your recorded expenses.</p></div></div>
    {error && <div className="notice">{error}</div>}
    <div className="prediction-detail"><div className="prediction-icon"><BrainCircuit size={25}/></div><span>NEXT MONTH ESTIMATE</span><h2>₹{Number(data?.forecast || 0).toLocaleString("en-IN")}</h2><p>{data?.message || "Calculating forecast..."}</p><small>Method: {data?.method || "Moving average"}</small></div>
    <div className="recent-transactions"><h3>Monthly expense history</h3>{(data?.history || []).length===0 ? <p className="empty-state">Add expenses across months to build your forecast history.</p> : data.history.map(row=><div className="transaction-row" key={row.month}><div className="transaction-info"><strong>{row.month}</strong></div><strong>₹{row.amount.toLocaleString("en-IN")}</strong></div>)}</div>
  </div>;
}
