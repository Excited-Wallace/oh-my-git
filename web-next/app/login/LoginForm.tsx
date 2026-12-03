'use client';

import { useState } from 'react';
import { LOCAL_ANONYMOUS_NAME, LOCAL_ANONYMOUS_NAME_STORAGE_KEY, LOCAL_ANONYMOUS_STORAGE_KEY } from '../lib/localAnonymous';

type AuthMode = 'login' | 'register';

export function LoginForm() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setError('请输入用户名。');
      return;
    }
    if (!password) {
      setError('请输入密码。');
      return;
    }
    if (mode === 'register') {
      if (password.length < 4) {
        setError('密码至少需要 4 位。');
        return;
      }
      if (password !== confirmPassword) {
        setError('两次输入的密码不一致。');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = mode === 'register'
        ? { username: trimmedUsername, password, ...(displayName.trim() ? { name: displayName.trim() } : {}) }
        : { username: trimmedUsername, password };
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.error || (mode === 'register' ? '注册失败，请重试。' : '登录失败，请检查用户名和密码。'));
        return;
      }
      localStorage.removeItem(LOCAL_ANONYMOUS_STORAGE_KEY);
      window.location.href = '/play';
    } catch {
      setError('网络异常，请稍后再试。');
    } finally {
      setSubmitting(false);
    }
  }

  function startLocalAnonymous() {
    localStorage.setItem(LOCAL_ANONYMOUS_STORAGE_KEY, 'on');
    if (!localStorage.getItem(LOCAL_ANONYMOUS_NAME_STORAGE_KEY)) {
      localStorage.setItem(LOCAL_ANONYMOUS_NAME_STORAGE_KEY, LOCAL_ANONYMOUS_NAME);
    }
    window.location.href = '/play';
  }

  return (
    <section className="auth-card local-auth-card">
      <div className="login-topline"><span>Oh My Git! Web</span><em>Cloudflare KV Sync</em></div>
      <div className="local-auth-tabs" role="tablist" aria-label="登录或注册">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={mode === 'login' ? 'active' : ''}
          onClick={() => { setMode('login'); setError(''); }}
        >
          登录账号
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={mode === 'register' ? 'active' : ''}
          onClick={() => { setMode('register'); setError(''); }}
        >
          注册新账号
        </button>
      </div>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form className="local-auth-form" onSubmit={(event) => void handleSubmit(event)}>
        <label>
          <span>用户名</span>
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="2-32 位字母、数字、下划线或中文"
            autoComplete="username"
            maxLength={32}
            required
          />
        </label>
        {mode === 'register' && (
          <label>
            <span>显示昵称（选填）</span>
            <input
              type="text"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="留空则默认使用用户名"
              maxLength={32}
            />
          </label>
        )}
        <label>
          <span>密码</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={mode === 'register' ? '至少 4 位密码' : '请输入密码'}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            maxLength={128}
            required
          />
        </label>
        {mode === 'register' && (
          <label>
            <span>确认密码</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="再次输入密码"
              autoComplete="new-password"
              maxLength={128}
              required
            />
          </label>
        )}
        <button type="submit" className="hero-auth-button" disabled={submitting}>
          {submitting ? '提交中...' : mode === 'register' ? '注册并开始学习' : '登录并同步进度'}
        </button>
      </form>
      <div className="local-auth-footer">
        <p className="oauth-only-note">每个注册账号对应独立的 Cloudflare 云端进度，换设备登录也能继续学习。</p>
        <button type="button" className="hero-secondary-button" onClick={startLocalAnonymous}>暂不登录，本地试玩</button>
      </div>
    </section>
  );
}
