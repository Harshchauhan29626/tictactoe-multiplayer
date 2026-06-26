import React, { useState } from 'react';

const API_BASE = 'http://localhost:5000/api';

export default function AuthPage({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validations
    if (!username.trim() || !password) {
      setError('All fields are required');
      return;
    }

    if (username.length < 3) {
      setError('Username must be at least 3 characters long');
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters long');
      return;
    }

    if (activeTab === 'register' && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    const endpoint = activeTab === 'login' ? 'login' : 'register';

    try {
      const res = await fetch(`${API_BASE}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password
        })
      });

      const data = await res.json();

      if (res.ok) {
        // Success
        onLoginSuccess({
          username: data.user.username,
          token: data.token,
          id: data.user.id
        });
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setError('Could not connect to the authentication server. Please check if backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setError('');
    setUsername('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="auth-page-container">
      {/* Visual branding showcase panel */}
      <div className="auth-showcase-panel">
        <div className="showcase-glow"></div>
        <div className="showcase-content">
          <div className="logo-badge">
            <div className="xo-logo-container">
              <svg className="svg-logo svg-x-logo" viewBox="0 0 50 50">
                <line x1="12" y1="12" x2="38" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                <line x1="38" y1="12" x2="12" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
              </svg>
              <svg className="svg-logo svg-o-logo" viewBox="0 0 50 50">
                <circle cx="25" cy="25" r="13" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" fill="none" />
              </svg>
            </div>
          </div>
          <h1>ArcadeX Hub</h1>
          <p className="showcase-subtitle">
            The ultimate arena for real-time competitive web gaming.
          </p>
          <div className="showcase-features">
            <div className="feature-item">
              <span className="feature-icon">🎮</span>
              <div>
                <h4>Live Multiplayer</h4>
                <p>Play classic games face-to-face with friends in real-time.</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🏆</span>
              <div>
                <h4>Global Leaderboard</h4>
                <p>Rise through the ranks, win matches, and claim the top spot.</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">📊</span>
              <div>
                <h4>Detailed Stats</h4>
                <p>Track your wins, losses, and draws to analyze your gameplay style.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="auth-form-panel">
        <div className="auth-form-card">
          <div className="auth-form-header">
            <h2>Welcome Back, Player</h2>
            <p>Sign in to log stats and compete on the leaderboard, or register a new profile.</p>
          </div>

          <div className="auth-form-tabs">
            <button
              onClick={() => handleTabChange('login')}
              className={`auth-form-tab-btn ${activeTab === 'login' ? 'active' : ''}`}
            >
              Sign In
            </button>
            <button
              onClick={() => handleTabChange('register')}
              className={`auth-form-tab-btn ${activeTab === 'register' ? 'active' : ''}`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="auth-error-banner animate-fade-in">
              <span className="banner-icon">⚠️</span>
              <span className="banner-text">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form-element">
            <div className="form-group">
              <label>Username</label>
              <div className="input-wrapper">
                <span className="input-icon">👤</span>
                <input
                  type="text"
                  placeholder="e.g. SpeedRunner42"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={15}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <span className="input-icon">🔒</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {activeTab === 'register' && (
              <div className="form-group animate-slide-down">
                <label>Confirm Password</label>
                <div className="input-wrapper">
                  <span className="input-icon">🔐</span>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn-auth-submit"
              disabled={loading}
            >
              {loading ? (
                <div className="spinner-loader"></div>
              ) : activeTab === 'login' ? (
                'Sign In & Enter Lobby'
              ) : (
                'Create Profile & Start'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
