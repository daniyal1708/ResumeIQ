import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState(() => location.pathname === '/register' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTab(location.pathname === '/register' ? 'register' : 'login');
  }, [location.pathname]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login({ email, password });
      navigate(user.role === 'ADMIN' ? '/admin/jobs' : '/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid login.');
    } finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await register({ fullName, email, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed.');
      setFieldErrors(err.details?.fieldErrors || {});
    }
    finally { setLoading(false); }
  };

  const clearFieldError = (field) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  return (
    <main className="auth-page observatory-auth">
      <section className="auth-brand">
        <a className="observatory-wordmark" href="/" aria-label="ResumeIQ home"><span>IQ</span> ResumeIQ</a>
        <p className="auth-lede">Make your experience easier to read—and every edit easier to verify.</p>
        <div className="auth-steps" aria-label="ResumeIQ workflow">
          <p><strong>01</strong><span>Read structure and score reasons.</span></p>
          <p><strong>02</strong><span>Choose which wording to revise.</span></p>
          <p><strong>03</strong><span>Export a clean copy for review.</span></p>
        </div>
        <p className="auth-footnote">Private by default · Your resume stays yours · Guidance is not a hiring decision</p>
      </section>

      <section className="auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button type="button" role="tab" aria-selected={tab === 'login'} className={tab === 'login' ? 'is-active' : ''} onClick={() => { setTab('login'); setError(null); setFieldErrors({}); }}>Sign in</button>
          <button type="button" role="tab" aria-selected={tab === 'register'} className={tab === 'register' ? 'is-active' : ''} onClick={() => { setTab('register'); setError(null); setFieldErrors({}); }}>Create account</button>
        </div>
        <h1>{tab === 'login' ? 'Welcome back' : 'Create your workspace'}</h1>
        <p className="auth-subtitle">{tab === 'login' ? 'Sign in to review your resume signals and saved career paths.' : 'Create a seeker account to start mapping the evidence in your resume.'}</p>

        {error && <div className="auth-alert" role="alert">{error}</div>}

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="auth-form">
            <label className="auth-field">Email address<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com"/></label>
            <label className="auth-field">Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password"/></label>
            <button type="submit" disabled={loading} className="auth-primary">{loading ? 'Authenticating…' : 'Enter observatory'} <span aria-hidden="true">→</span></button>
            {import.meta.env.DEV && (
              <div className="demo-access">
                <span>LOCAL DEMO ACCESS</span>
                <button type="button" onClick={() => { setEmail('daniyal@resumeiq.com'); setPassword('Password123'); }}>Daniyal · Seeker</button>
                <button type="button" onClick={() => { setEmail('admin@resumeiq.com'); setPassword('Admin123!'); }}>Daniyal · Admin</button>
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleRegister} className="auth-form">
            <label className="auth-field">Full name<input type="text" required autoComplete="name" spellCheck value={fullName} onChange={(e) => { setFullName(e.target.value); clearFieldError('fullName'); }} placeholder="Daniyal Ahmed" aria-invalid={Boolean(fieldErrors.fullName)}/>{fieldErrors.fullName && <span className="field-error" role="alert">{fieldErrors.fullName}</span>}</label>
            <label className="auth-field">Email address<input type="email" required autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); clearFieldError('email'); }} placeholder="name@example.com" aria-invalid={Boolean(fieldErrors.email)}/>{fieldErrors.email && <span className="field-error" role="alert">{fieldErrors.email}</span>}</label>
            <label className="auth-field">Password<input type="password" required value={password} onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }} placeholder="At least 8 characters" aria-describedby="password-requirement"/><span id="password-requirement" className="field-hint">At least 8 characters, including a letter and a number.</span>{fieldErrors.password && <span className="field-error" role="alert">{fieldErrors.password}</span>}</label>
            <label className="auth-field">Confirm password<input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat password"/></label>
            <button type="submit" disabled={loading} className="auth-primary">{loading ? 'Creating profile…' : 'Create seeker profile'} <span aria-hidden="true">→</span></button>
          </form>
        )}
      </section>
    </main>
  );
}

