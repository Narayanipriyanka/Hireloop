import React, { useState } from 'react';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { HireloopLogo } from '../common/HireloopUI';
import { apiClient } from '../../services/apiClient';

interface LoginPageProps {
  onLogin: (email: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToLanding: () => void;
}

export function LoginPage({ onLogin, isDark, onToggleTheme, onBackToLanding }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCognitoLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const { authorize_url } = await apiClient.getCognitoLoginUrl();
      if (authorize_url) {
        window.location.href = authorize_url;
        return;
      }
      setError('Cognito login URL not configured.');
    } catch {
      setError('Unable to reach Cognito auth service.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your work email.');
      return;
    }
    onLogin(email.trim());
  };

  return (
    <div className="lo">
      <div className="l">
        <div className="lg" onClick={onBackToLanding}>
          <HireloopLogo />
          Hireloop
        </div>
        <div>
          <h2>“We cut our screening time from days to minutes.”</h2>
          <p style={{ opacity: 0.88, marginTop: 14 }}>
            Hireloop is an AI-powered recruitment workspace built for modern talent teams.
          </p>
          <div
            style={{
              marginTop: 24,
              display: 'grid',
              gap: 10,
              fontSize: 14,
              opacity: 0.92,
            }}
          >
            <div>• Evidence-based resume screening with skill &amp; experience citations</div>
            <div>• Automated Google Meet scheduling with conflict detection</div>
            <div>• Live Kanban pipeline &amp; bias-safe blind screening</div>
          </div>
        </div>
        <span style={{ opacity: 0.8, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={18} /> SOC 2 ready · DPDP &amp; GDPR aware
        </span>
      </div>

      <div className="r">
        <button
          type="button"
          className="ib lo-theme-btn"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <form className="fm" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 30 }}>Welcome back</h1>
          <p className="mu" style={{ margin: 0 }}>
            Sign in to your hiring workspace.
          </p>
          <button
            type="button"
            className="bt lgbtn"
            onClick={handleCognitoLogin}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.700-2.100 5-4.400 6.500v5.400h7.100C42.600 36.600 45 31 45 24.500z"
              />
              <path
                fill="#34A853"
                d="M24 46c5.900 0 10.900-2 14.500-5.300l-7.100-5.400c-2 1.300-4.500 2.100-7.400 2.100-5.700 0-10.500-3.800-12.200-9H4.500v5.600C8.100 41.100 15.500 46 24 46z"
              />
              <path
                fill="#FBBC05"
                d="M11.800 28.400c-.4-1.300-.7-2.700-.7-4.400s.3-3 .7-4.400v-5.600H4.500C3 17.100 2 20.400 2 24s1 6.900 2.500 10l7.300-5.600z"
              />
              <path
                fill="#EA4335"
                d="M24 10.600c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300C34.900 4.100 29.900 2 24 2 15.500 2 8.100 6.900 4.500 14l7.300 5.600c1.700-5.200 6.500-9 12.200-9z"
              />
            </svg>
            Continue with Google
          </button>
          <div className="or">or</div>
          <input
            type="email"
            placeholder="Work email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="bt pr lgbtn">
            Sign in
          </button>
          {error && (
            <p style={{ color: '#EF4444', textAlign: 'center', margin: 0, fontSize: 13 }}>
              {error}
            </p>
          )}
          <p className="mu" style={{ textAlign: 'center', margin: 0, fontSize: 13 }}>
            Secured by AWS Cognito
          </p>
        </form>
      </div>
    </div>
  );
}
