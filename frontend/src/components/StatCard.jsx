export default function StatCard({ title, amount, caption, icon: Icon, color }) {
  return <div className={`stat-card tone-${color || "ink"}`}>
    <div className="stat-top"><span>{title}</span><div className={`stat-icon ${color}`}><Icon size={19}/></div></div>
    <h2>{amount}</h2><div className="stat-caption">{caption}</div>
  </div>;
}
