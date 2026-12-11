import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Header() {
  const { user, logout } = useAuth();
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  return <header className="top-header">
    <span className="today">{today}</span>
    <div className="header-user">
      <span className="header-name">{user?.name}</span>
      <div className="header-avatar" aria-hidden="true">{(user?.name || "U").slice(0, 1).toUpperCase()}</div>
      <button className="icon-button" title="Sign out" aria-label="Sign out" onClick={logout}><LogOut size={18}/></button>
    </div>
  </header>;
}
