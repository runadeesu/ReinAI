import React, { useState } from 'react';
import { registerUser, loginUser, resendVerification } from '../utils/firebase';

interface AuthViewProps {
  onSkip: () => void;
}

export function AuthView({ onSkip }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters');
          setLoading(false);
          return;
        }
        await registerUser(email, password);
        setSuccess('Account created! Check your email for verification.');
      } else {
        await loginUser(email, password);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      if (message.includes('auth/email-already-in-use')) {
        setError('This email is already registered');
      } else if (message.includes('auth/invalid-credential') || message.includes('auth/wrong-password')) {
        setError('Invalid email or password');
      } else if (message.includes('auth/user-not-found')) {
        setError('No account found with this email');
      } else if (message.includes('auth/too-many-requests')) {
        setError('Too many attempts. Please try again later');
      } else {
        setError(message);
      }
    }
    setLoading(false);
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setSuccess('Verification email sent!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send verification email');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>ReinAI</h1>
          <p>AI-Powered Code Assistant</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}

          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              className="form-input"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                className="form-input"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                required
              />
            </div>
          )}

          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? 'Processing...' : mode === 'login' ? 'Login' : 'Create Account'}
          </button>
        </form>

        <div className="auth-link">
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button onClick={() => { setMode('register'); setError(''); setSuccess(''); }}>
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>
                Login
              </button>
            </>
          )}
        </div>

        {success && success.includes('verification') && (
          <div className="auth-link" style={{ marginTop: 8 }}>
            <button onClick={handleResendVerification}>Resend verification email</button>
          </div>
        )}

        <div className="auth-link" style={{ marginTop: 16 }}>
          <button onClick={onSkip} style={{ color: 'var(--text-muted)' }}>
            Skip login and continue
          </button>
        </div>
      </div>
    </div>
  );
}
