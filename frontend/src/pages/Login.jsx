import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Login() {
  const {login}=useAuth(), navigate=useNavigate();
  const [form,setForm]=useState({email:"",password:""}), [error,setError]=useState("");
  async function submit(e){e.preventDefault();setError("");try{await login(form.email,form.password);navigate("/");}catch(err){setError(err.response?.data?.message||"Login failed");}}
  return <AuthPage title="Welcome back" subtitle="Sign in to your FinSmart account"><form onSubmit={submit} className="auth-form"><label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>{error&&<p className="error-text">{error}</p>}<button className="primary-btn">Sign in</button><p>New to FinSmart? <Link to="/register">Create an account</Link></p></form></AuthPage>;
}
function AuthPage({title,subtitle,children}){return <div className="auth-page"><aside className="auth-aside"><div className="brand"><span className="brand-mark">₹</span><h2>FinSmart</h2></div><div><h2 className="auth-tagline">Know where every rupee went.</h2><p>Track spending, hold yourself to budgets, and save toward what matters.</p></div></aside><main className="auth-main"><div className="auth-card"><h1>{title}</h1><p>{subtitle}</p>{children}</div></main></div>}
export { AuthPage };
