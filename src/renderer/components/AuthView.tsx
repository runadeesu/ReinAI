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
          setError('パスワードが一致しません');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('パスワードは6文字以上で入力してください');
          setLoading(false);
          return;
        }
        await registerUser(email, password);
        setSuccess('アカウントが作成されました！メールで確認してください。');
      } else {
        await loginUser(email, password);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      if (message.includes('auth/email-already-in-use')) {
        setError('このメールアドレスは既に登録されています');
      } else if (message.includes('auth/invalid-credential') || message.includes('auth/wrong-password')) {
        setError('メールアドレスまたはパスワードが正しくありません');
      } else if (message.includes('auth/user-not-found')) {
        setError('このメールアドレスのアカウントが見つかりません');
      } else if (message.includes('auth/too-many-requests')) {
        setError('試行回数が多すぎます。しばらくしてから再試行してください');
      } else {
        setError(message);
      }
    }
    setLoading(false);
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setSuccess('確認メールを送信しました！');
    } catch (err) {
      setError(err instanceof Error ? err.message : '確認メールの送信に失敗しました');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>ReinAI</h1>
          <p>AI搭載コードアシスタント</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}

          <div className="form-group">
            <label className="form-label">メールアドレス</label>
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
            <label className="form-label">パスワード</label>
            <input
              className="form-input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="パスワードを入力"
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label">パスワード確認</label>
              <input
                className="form-input"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="パスワードを再入力"
                required
              />
            </div>
          )}

          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? '処理中...' : mode === 'login' ? 'ログイン' : 'アカウント作成'}
          </button>
        </form>

        <div className="auth-link">
          {mode === 'login' ? (
            <>
              アカウントをお持ちでない方は{' '}
              <button onClick={() => { setMode('register'); setError(''); setSuccess(''); }}>
                新規登録
              </button>
            </>
          ) : (
            <>
              アカウントをお持ちの方は{' '}
              <button onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>
                ログイン
              </button>
            </>
          )}
        </div>

        {success && success.includes('\u78ba\u8a8d') && (
          <div className="auth-link" style={{ marginTop: 8 }}>
            <button onClick={handleResendVerification}>確認メールを再送信</button>
          </div>
        )}

        <div className="auth-link" style={{ marginTop: 16 }}>
          <button onClick={onSkip} style={{ color: 'var(--text-muted)' }}>
            ログインをスキップして続行
          </button>
        </div>
      </div>
    </div>
  );
}
