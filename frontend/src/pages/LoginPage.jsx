import { useContext, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { loginUser, registerUser } from '../services/api';

const LoginPage = () => {
  const { token, role, login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (token) {
    return <Navigate to={role === 'agent' ? '/agent' : '/book'} replace />;
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await loginUser({ email: email.trim(), password });
      login({
        customer: data.customer,
        token: data.token,
        role: data.role
      });

      if (data.role === 'agent') {
        navigate('/agent', { replace: true });
      } else {
        navigate('/book', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim()
      });

      setSuccess('Account created successfully. Please log in with your credentials.');
      setMode('login');
      setPassword('');
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-brand-panel">
          <div>
            <div className="auth-logo">
              <div className="logo-mark">SP</div>
              <span className="logo-text">SwiftParcel</span>
            </div>

            <div style={{ marginTop: '2.25rem' }}>
              <h1 className="auth-hero-title">Smart Courier Booking & Live Dispatch</h1>
              <p className="auth-hero-desc">
                Book domestic shipments from verified operational hubs, track real-time delivery
                milestones, and manage dispatches in one streamlined portal.
              </p>

              <ul className="auth-highlights">
                <li>
                  <span className="highlight-dot" />
                  <span>Instant server-verified pricing with Standard & Express tiers</span>
                </li>
                <li>
                  <span className="highlight-dot" />
                  <span>Unique SP tracking IDs with real-time status progression</span>
                </li>
                <li>
                  <span className="highlight-dot" />
                  <span>Role-secured customer booking and agent operations console</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="auth-pricing-note">
            <strong>Transparent Tariffs:</strong> Base ₹50 + ₹20/kg (Standard) • 1.5× multiplier
            for priority Express delivery.
          </div>
        </aside>

        <section className="auth-form-panel">
          <h2 className="page-title" style={{ fontSize: '1.5rem' }}>
            {mode === 'login' ? 'Welcome back' : 'Create customer account'}
          </h2>
          <p className="page-subtitle">
            {mode === 'login'
              ? 'Sign in to book shipments, track parcels, or manage hub operations.'
              : 'Register as a SwiftParcel customer to start booking shipments.'}
          </p>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Login to SwiftParcel'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  className="form-input"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-phone">
                  Phone Number (Optional)
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  className="form-input"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Create Customer Account'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};

export default LoginPage;
