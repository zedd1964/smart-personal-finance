import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthPage } from "./Login";
export default function Register() {
  const {register}=useAuth(), navigate=useNavigate();
  const [form,setForm]=useState({name:"",email:"",password:""}), [error,setError]=useState("");
  async function submit(e){e.preventDefault();setError("");try{await register(form.name,form.email,form.password);navigate("/");}catch(err){setError(err.response?.data?.message||"Registration failed");}}
  return <AuthPage title="Create your account" subtitle="Start managing your money smarter"><form onSubmit={submit} className="auth-form"><label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" minLength="8" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>{error&&<p className="error-text">{error}</p>}<button className="primary-btn">Create account</button><p>Already registered? <Link to="/login">Sign in</Link></p></form></AuthPage>;
}
