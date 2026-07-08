// frontend/src/App.tsx
import { useState, useEffect } from 'react';
import { api } from './services/api';
import type { User } from './services/api';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { SendCampaign } from './pages/Send';
import { Config } from './pages/Config';
import { Reports } from './pages/Reports';
import { Toast } from './components/ui/Toast';
import type { ToastType } from './components/ui/Toast';
import { Loader } from './components/ui/Loader';
import { LayoutDashboard, Send, Settings, BarChart2, LogOut, Sun, Moon, Menu, X, Mail } from 'lucide-react';
import './App.css';

type Tab = 'dashboard' | 'send' | 'config' | 'reports';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [showRegister, setShowRegister] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Toast helper
  const addToast = (type: ToastType, message: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Auth initialization
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await api.getMe();
        if (res.success) {
          setUser(res.user);
        }
      } catch (error) {
        // Not authenticated
      } finally {
        setAuthLoading(false);
      }
    };
    checkAuth();
  }, []);

  // Theme synchronization
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light' | null;
    const initialTheme = savedTheme || 'dark';
    setTheme(initialTheme);
    document.documentElement.setAttribute('data-theme', initialTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    addToast('info', `Switched to ${newTheme} mode.`);
  };

  const handleLogout = async () => {
    if (!window.confirm('Are you sure you want to sign out?')) return;
    try {
      const res = await api.logout();
      if (res.success) {
        setUser(null);
        setActiveTab('dashboard');
        addToast('success', 'Signed out successfully.');
      }
    } catch (err: any) {
      addToast('error', 'Sign out failed');
    }
  };

  if (authLoading) {
    return (
      <div className="fullscreen-loader">
        <Loader message="Checking security credentials..." size="lg" />
        <style>{`
          .fullscreen-loader {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background-color: var(--bg-app);
          }
        `}</style>
      </div>
    );
  }

  // Auth pages rendering
  if (!user) {
    return (
      <div className="auth-layout">
        {showRegister ? (
          <Register
            onRegisterSuccess={(u) => setUser(u)}
            onNavigateToLogin={() => setShowRegister(false)}
            addToast={addToast}
          />
        ) : (
          <Login
            onLoginSuccess={(u) => setUser(u)}
            onNavigateToRegister={() => setShowRegister(true)}
            addToast={addToast}
          />
        )}
        
        {/* Global Toast Container */}
        <div className="toasts-container">
          {toasts.map((t) => (
            <Toast key={t.id} id={t.id} type={t.type} message={t.message} onClose={removeToast} />
          ))}
        </div>

        <style>{`
          .auth-layout {
            min-height: 100vh;
            background: var(--bg-app);
            position: relative;
          }

          .toasts-container {
            position: fixed;
            bottom: 24px;
            right: 24px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            pointer-events: none;
            z-index: 1000;
          }
        `}</style>
      </div>
    );
  }

  // App Pages Tab-routing
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard addToast={addToast} />;
      case 'send':
        return (
          <SendCampaign
            onNavigateToConfigs={() => setActiveTab('config')}
            onNavigateToDashboard={() => setActiveTab('dashboard')}
            addToast={addToast}
          />
        );
      case 'config':
        return <Config addToast={addToast} />;
      case 'reports':
        return <Reports addToast={addToast} />;
      default:
        return <Dashboard addToast={addToast} />;
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'send', label: 'Send Campaign', icon: <Send size={20} /> },
    { id: 'config', label: 'SMTP Configs', icon: <Settings size={20} /> },
    { id: 'reports', label: 'Analytics Reports', icon: <BarChart2 size={20} /> },
  ];

  return (
    <div className="app-layout">
      {/* Mobile Header Menu Trigger */}
      <div className="mobile-header">
        <div className="mobile-logo">
          <Mail size={22} color="var(--primary)" />
          <span>Bulk Mailer Pro</span>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="mobile-menu-btn">
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Sidebar navigation */}
      <aside className={`sidebar ${sidebarOpen ? 'active' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo-icon">
            <Mail size={22} color="#ffffff" />
          </div>
          <span>Bulk Mailer Pro</span>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as Tab);
                setSidebarOpen(false);
              }}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile-badge">
            <div className="avatar">
              {user.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div className="user-info">
              <span className="name">{user.name}</span>
              <span className="email">{user.email}</span>
            </div>
          </div>

          <div className="footer-actions">
            <button onClick={toggleTheme} className="footer-action-btn" title="Toggle Dark/Light Mode">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={handleLogout} className="footer-action-btn text-danger-btn" title="Sign Out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="main-header">
          <div className="header-greeting">
            <h3>Hello, {user.name.split(' ')[0]}</h3>
            <span className="header-time">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
          </div>
          <div className="header-theme-toggle">
            <button onClick={toggleTheme} className="theme-toggle-circle-btn">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        <div className="tab-pane-container">
          {renderTabContent()}
        </div>
      </main>

      {/* Global Toast Container */}
      <div className="toasts-container">
        {toasts.map((t) => (
          <Toast key={t.id} id={t.id} type={t.type} message={t.message} onClose={removeToast} />
        ))}
      </div>

      <style>{`
        .mobile-header {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 64px;
          background: var(--bg-sidebar);
          border-bottom: 1px solid var(--border-color);
          align-items: center;
          justify-content: space-between;
          padding: 0 20px;
          z-index: 60;
        }

        .mobile-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 16px;
          color: var(--text-heading);
        }

        .mobile-menu-btn {
          background: transparent;
          border: none;
          color: var(--text-main);
          cursor: pointer;
          padding: 8px;
          border-radius: var(--radius-sm);
        }

        .sidebar-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 24px;
          border-bottom: 1px solid var(--border-color);
          font-family: var(--font-heading);
          font-weight: 800;
          font-size: 18px;
          color: var(--text-heading);
        }

        .brand-logo-icon {
          width: 32px;
          height: 32px;
          background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 10px rgba(99, 102, 241, 0.2);
        }

        .sidebar-nav {
          flex: 1;
          padding: 20px 16px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-family: var(--font-sans);
          font-size: 14px;
          font-weight: 600;
          border-radius: var(--radius-sm);
          cursor: pointer;
          text-align: left;
          transition: all var(--transition-fast);
          width: 100%;
        }

        .nav-item:hover {
          background: rgba(99, 102, 241, 0.05);
          color: var(--text-heading);
        }

        .nav-item.active {
          background: var(--primary-light);
          color: var(--primary);
        }

        .sidebar-footer {
          padding: 20px 16px;
          border-top: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .user-profile-badge {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .avatar {
          width: 36px;
          height: 36px;
          border-radius: var(--radius-full);
          background: linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 14px;
        }

        .user-info {
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .user-info .name {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-heading);
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }

        .user-info .email {
          font-size: 11px;
          color: var(--text-muted);
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }

        .footer-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-top: 1px solid var(--border-color);
          padding-top: 12px;
        }

        .footer-action-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 8px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background var(--transition-fast), color var(--transition-fast);
        }

        .footer-action-btn:hover {
          background: var(--border-color);
          color: var(--text-heading);
        }

        .text-danger-btn:hover {
          color: var(--danger) !important;
          background: var(--danger-light) !important;
        }

        /* Main Area Header */
        .main-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 20px;
        }

        .header-greeting h3 {
          font-size: 20px;
        }

        .header-time {
          font-size: 12px;
          color: var(--text-muted);
          font-weight: 500;
        }

        .theme-toggle-circle-btn {
          background: var(--bg-sidebar);
          border: 1px solid var(--border-color);
          color: var(--text-main);
          width: 40px;
          height: 40px;
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: var(--shadow-sm);
          transition: all var(--transition-fast);
        }

        .theme-toggle-circle-btn:hover {
          color: var(--primary);
          border-color: var(--primary);
          box-shadow: var(--shadow-md);
        }

        .tab-pane-container {
          flex: 1;
        }

        .toasts-container {
          position: fixed;
          bottom: 24px;
          right: 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          pointer-events: none;
          z-index: 1000;
        }

        @media (max-width: 1024px) {
          .mobile-header {
            display: flex;
          }
          .main-content {
            padding-top: 88px;
          }
          .main-header {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
