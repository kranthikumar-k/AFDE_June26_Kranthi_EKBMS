import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { authAPI } from '../../services/api';

// ── Login Page ─────────────────────────────────────────────────
export function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]     = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors]  = useState({});

  const validate = () => {
    const e = {};
    if (!form.email)    e.email    = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.first_name}!`);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>EK<span>BMS</span></h1>
          <p>Enterprise Knowledge Base Management System</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address <span className="required">*</span></label>
            <input className={`form-control ${errors.email ? 'error' : ''}`} type="email"
              placeholder="you@company.com" value={form.email}
              onChange={e => setForm({...form, email: e.target.value})}/>
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Password <span className="required">*</span></label>
            <input className={`form-control ${errors.password ? 'error' : ''}`} type="password"
              placeholder="••••••••" value={form.password}
              onChange={e => setForm({...form, password: e.target.value})}/>
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>

          <div style={{ textAlign: 'right', marginTop: -10, marginBottom: 20 }}>
            <Link to="/forgot-password" style={{ fontSize: '.875rem' }}>Forgot password?</Link>
          </div>

          <button className="btn btn-dark btn-lg w-full" type="submit" disabled={loading}>
            {loading ? <><span className="spinner spinner-sm"/>&nbsp;Signing in…</> : 'Sign In'}
          </button>
        </form>

        <div className="auth-divider"><span>Don't have an account?</span></div>
        <Link to="/register" className="btn btn-outline btn-lg w-full" style={{ justifyContent: 'center' }}>
          Create Account
        </Link>

        <div style={{ marginTop: 24, padding: '14px', background: '#F8FAFC', borderRadius: 8, fontSize: '.8rem', color: '#475569' }}>
          <strong>Demo credentials:</strong><br/>
          Admin: admin@ekbms.com / Admin@1234<br/>
          Author: author@ekbms.com / Author@1234
        </div>
      </div>
    </div>
  );
}

// ── Register Page ─────────────────────────────────────────────
export function RegisterPage() {
  const { register } = useAuth();
  const navigate     = useNavigate();
  const [form, setForm]     = useState({ first_name:'', last_name:'', email:'', password:'', confirm:'', department:'' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors]  = useState({});

  const validate = () => {
    const e = {};
    if (!form.first_name) e.first_name = 'First name required';
    if (!form.last_name)  e.last_name  = 'Last name required';
    if (!form.email)      e.email      = 'Email required';
    if (!form.password)   e.password   = 'Password required';
    else if (form.password.length < 8) e.password = 'Min 8 characters';
    else if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d)/.test(form.password)) e.password = 'Must include uppercase, lowercase, and number';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register({ first_name: form.first_name, last_name: form.last_name, email: form.email, password: form.password, department: form.department });
      toast.success('Account created! Welcome aboard.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const f = (key) => ({ value: form[key], onChange: e => setForm({...form, [key]: e.target.value}) });

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <div className="auth-logo">
          <h1>EK<span>BMS</span></h1>
          <p>Create your account</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">First Name <span className="required">*</span></label>
              <input className={`form-control ${errors.first_name?'error':''}`} placeholder="John" {...f('first_name')}/>
              {errors.first_name && <div className="form-error">{errors.first_name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name <span className="required">*</span></label>
              <input className={`form-control ${errors.last_name?'error':''}`} placeholder="Smith" {...f('last_name')}/>
              {errors.last_name && <div className="form-error">{errors.last_name}</div>}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Work Email <span className="required">*</span></label>
            <input className={`form-control ${errors.email?'error':''}`} type="email" placeholder="john@company.com" {...f('email')}/>
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <input className="form-control" placeholder="Engineering, HR, Operations…" {...f('department')}/>
          </div>
          <div className="form-group">
            <label className="form-label">Password <span className="required">*</span></label>
            <input className={`form-control ${errors.password?'error':''}`} type="password" placeholder="Min 8 chars, uppercase + number" {...f('password')}/>
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password <span className="required">*</span></label>
            <input className={`form-control ${errors.confirm?'error':''}`} type="password" placeholder="Repeat password" {...f('confirm')}/>
            {errors.confirm && <div className="form-error">{errors.confirm}</div>}
          </div>
          <button className="btn btn-dark btn-lg w-full" type="submit" disabled={loading}>
            {loading ? <><span className="spinner spinner-sm"/>&nbsp;Creating account…</> : 'Create Account'}
          </button>
        </form>
        <div className="auth-divider"><span>Already have an account?</span></div>
        <Link to="/login" className="btn btn-outline btn-lg w-full" style={{ justifyContent:'center' }}>Sign In</Link>
      </div>
    </div>
  );
}

// ── Forgot Password Page ───────────────────────────────────────
export function ForgotPasswordPage() {
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email });
      setSent(true);
    } catch (_) { setSent(true); } // always show success
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>EK<span>BMS</span></h1>
          <p>Reset your password</p>
        </div>
        {sent ? (
          <div style={{ textAlign:'center', padding:'20px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
            <h3 style={{ color:'var(--success)', marginBottom: 8 }}>Email sent!</h3>
            <p style={{ color:'var(--text-secondary)', fontSize:'.875rem' }}>
              If an account exists for <strong>{email}</strong>, a reset link has been sent.
            </p>
            <Link to="/login" className="btn btn-primary mt-6" style={{ display:'inline-flex' }}>Back to Login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-control" type="email" placeholder="you@company.com"
                value={email} onChange={e => setEmail(e.target.value)} required/>
              <div className="form-hint">We'll send a password reset link to this email.</div>
            </div>
            <button className="btn btn-dark btn-lg w-full" disabled={loading}>
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>
        )}
        <div style={{ marginTop: 20, textAlign:'center' }}>
          <Link to="/login" style={{ fontSize:'.875rem' }}>← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
