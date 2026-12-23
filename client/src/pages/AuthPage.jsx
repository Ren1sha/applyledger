import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BarChart3, CalendarClock, KanbanSquare, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

export function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', targetRole: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const { login, register, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function switchMode(next) {
    setMode(next);
    setError('');
    setFieldErrors({});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const localErrors = {};
    if (mode === 'register' && form.name.trim().length < 2) {
      localErrors.name = 'Name must be at least 2 characters.';
    }
    if (!form.email.trim()) localErrors.email = 'Email is required.';
    if (!form.password) localErrors.password = 'Password is required.';
    if (mode === 'register' && form.password.length < 8) {
      localErrors.password = 'Password must be at least 8 characters.';
    }
    if (Object.keys(localErrors).length) {
      setFieldErrors(localErrors);
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password });
        showToast('Welcome back to ApplyLedger.', 'success');
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          targetRole: form.targetRole.trim(),
        });
        showToast('Account created! Start adding your applications.', 'success');
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
      if (Array.isArray(err.details) && err.details.length) {
        const map = {};
        err.details.forEach((d) => {
          if (d.field) map[d.field] = d.message;
        });
        setFieldErrors(map);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDemo() {
    setError('');
    setBusy(true);
    try {
      await demoLogin();
      showToast('Signed in to the seeded demo workspace.', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not load demo workspace.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-showcase">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="brand-mark"
              style={{ background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.28)' }}
            >
              AL
            </div>
            <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em' }}>
              ApplyLedger
            </span>
          </div>

          <h1>Track every application from wishlist to offer.</h1>
          <p>
            Replace scattered spreadsheets and missed follow-ups with a structured MERN pipeline
            built for active job searches.
          </p>

          <div className="feature-list">
            <div className="feature-item">
              <KanbanSquare size={19} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Visual Kanban & Table Pipeline</strong>
                <span>Drag roles across stages with instant MongoDB persistence and filters.</span>
              </div>
            </div>
            <div className="feature-item">
              <CalendarClock size={19} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Interview Rounds & Follow-Up Alerts</strong>
                <span>Log upcoming rounds, outcomes, recruiter contacts, and overdue check-ins.</span>
              </div>
            </div>
            <div className="feature-item">
              <BarChart3 size={19} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Live Conversion Analytics</strong>
                <span>Powered by MongoDB aggregation pipelines for interview and offer rates.</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12.5, color: '#c7d2fe' }}>
          Built with MongoDB · Express.js · React · Node.js
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {mode === 'login' ? 'Sign in to your workspace' : 'Create your account'}
          </h2>
          <p style={{ marginTop: 4, fontSize: 13.5, color: 'var(--text-muted)' }}>
            {mode === 'login'
              ? 'Manage your applications, interviews, and follow-ups.'
              : 'Start organizing your job search in seconds.'}
          </p>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab${mode === 'login' ? ' active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab${mode === 'register' ? ' active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Create account
            </button>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 14 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }} noValidate>
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className={`input${fieldErrors.name ? ' has-error' : ''}`}
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="Alex Morgan"
                  autoComplete="name"
                />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                className={`input${fieldErrors.email ? ' has-error' : ''}`}
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className={`input${fieldErrors.password ? ' has-error' : ''}`}
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-role">Target Role (optional)</label>
                <input
                  id="auth-role"
                  className="input"
                  value={form.targetRole}
                  onChange={(e) => setField('targetRole', e.target.value)}
                  placeholder="e.g. Full-Stack Engineer"
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary w-full" style={{ marginTop: 4 }} disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="divider-text">or try instantly</div>

          <button
            type="button"
            className="btn btn-secondary w-full"
            onClick={handleDemo}
            disabled={busy}
          >
            <Sparkles size={15} color="#4338ca" />
            Explore Demo Workspace
          </button>
          <p className="field-hint" style={{ textAlign: 'center', marginTop: 8 }}>
            Pre-loaded with 10 sample applications, interview rounds, and analytics.
          </p>
        </div>
      </section>
    </div>
  );
}
