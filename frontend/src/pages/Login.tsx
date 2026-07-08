// frontend/src/pages/Login.tsx
import React, { useState } from 'react';
import { api } from '../services/api';
import type { User } from '../services/api';
import { Mail, Lock, LogIn, ArrowRight, Eye, EyeOff } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
  onNavigateToRegister: () => void;
  addToast: (type: 'success' | 'error', message: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess, onNavigateToRegister, addToast }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      addToast('error', 'Please enter email and password');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(email, password);
      if (res.success) {
        addToast('success', 'Logged in successfully!');
        onLoginSuccess(res.user);
      } else {
        addToast('error', res.message || 'Login failed');
      }
    } catch (error: any) {
      addToast('error', error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page anim-fade">
      <div className="login-card glass-card">
        <div className="login-header">
          <div className="brand-logo">
            <LogIn size={28} color="#ffffff" />
          </div>
          <h2>Welcome Back</h2>
          <p>Login to your Bulk Mailer Pro account</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-with-icon">
              <Mail className="input-icon" size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                placeholder="name@company.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-with-icon">
              <Lock className="input-icon" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-block">
            {loading ? 'Authenticating...' : 'Sign In'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div className="login-footer">
          Don't have an account?{' '}
          <button onClick={onNavigateToRegister} className="link-btn">
            Create account
          </button>
        </div>
      </div>

      <style>{`
        .login-page {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 20px;
        }

        .login-card {
          width: 100%;
          max-width: 420px;
          padding: 40px !important;
          border-radius: var(--radius-lg);
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .login-header {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }

        .brand-logo {
          width: 56px;
          height: 56px;
          border-radius: var(--radius-md);
          background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 12px;
          box-shadow: var(--shadow-glow);
        }

        .login-header h2 {
          font-size: 24px;
        }

        .login-header p {
          color: var(--text-muted);
          font-size: 14px;
        }

        .input-with-icon {
          position: relative;
        }

        .input-with-icon .form-input {
          padding-left: 44px;
          padding-right: 44px;
        }

        .input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
        }

        .btn-block {
          width: 100%;
          padding: 14px;
          margin-top: 8px;
        }

        .password-toggle {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          border-radius: var(--radius-sm);
        }

        .password-toggle:hover {
          color: var(--text);
          background: rgba(255, 255, 255, 0.05);
        }

        .login-footer {
          text-align: center;
          font-size: 14px;
          color: var(--text-muted);
        }

        .link-btn {
          background: transparent;
          border: none;
          color: var(--primary);
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
          font-size: 14px;
          transition: color var(--transition-fast);
        }

        .link-btn:hover {
          color: var(--primary-hover);
          text-decoration: underline;
        }
      `}</style>
    </div>
  );
};
