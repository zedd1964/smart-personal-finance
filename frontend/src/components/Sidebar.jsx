import { NavLink } from "react-router-dom";
import { LayoutDashboard, ArrowLeftRight, Wallet, BrainCircuit, ChartNoAxesCombined, Target } from "lucide-react";
import { NOTE_BY_PATH } from "../utils/notes";

const items = [
  ["Dashboard", "/", LayoutDashboard], ["Transactions", "/transactions", ArrowLeftRight],
  ["Budgets", "/budgets", Wallet], ["Predictions", "/predictions", BrainCircuit],
  ["Analytics", "/analytics", ChartNoAxesCombined], ["Savings Goals", "/savings", Target]
];

export default function Sidebar() {
  return <aside className="sidebar">
    <div className="brand"><span className="brand-mark">₹</span><h2>FinSmart</h2></div>
    <nav className="sidebar-menu" aria-label="Main">
      {items.map(([name, path, Icon]) => <NavLink key={path} to={path} end={path === "/"}
        style={{ "--n": `var(--${NOTE_BY_PATH[path]})` }}
        className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
        <Icon size={19} aria-hidden="true"/><span>{name}</span>
      </NavLink>)}
    </nav>
  </aside>;
}
