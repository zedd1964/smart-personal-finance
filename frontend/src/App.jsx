import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Predictions from "./pages/Predictions";
import Budgets from "./pages/Budgets";
import Analytics from "./pages/Analytics";
import SavingsGoals from "./pages/SavingsGoals";
import Login from "./pages/Login";
import Register from "./pages/Register";

function ProtectedLayout() {
  const { user } = useAuth();
  return user ? <MainLayout /> : <Navigate to="/login" replace />;
}
function AppRoutes() {
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<ProtectedLayout />}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/transactions" element={<Transactions />} />
      <Route path="/budgets" element={<Budgets />} />
      <Route path="/predictions" element={<Predictions />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/savings" element={<SavingsGoals />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}
