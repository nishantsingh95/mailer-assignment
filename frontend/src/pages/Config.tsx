// frontend/src/pages/Config.tsx
import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { SMTPConfig } from '../services/api';
import { Settings, Plus, Trash2, BadgeCheck, Check, Activity, Edit2 } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { Loader } from '../components/ui/Loader';

interface ConfigProps {
  addToast: (type: 'success' | 'error', message: string) => void;
}

export const Config: React.FC<ConfigProps> = ({ addToast }) => {
  const [configs, setConfigs] = useState<SMTPConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<SMTPConfig | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [host, setHost] = useState('');
  const [port, setPort] = useState(587);
  const [secure, setSecure] = useState(false);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [fromEmail, setFromEmail] = useState('');
  const [fromName, setFromName] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  // Connection testing states
  const [testingConnection, setTestingConnection] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const res = await api.getSMTPConfigs();
      if (res.success) {
        setConfigs(res.userConfigs || []);
      }
    } catch (err: any) {
      addToast('error', 'Failed to fetch SMTP configurations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfigs();
  }, []);

  const openAddModal = () => {
    setEditingConfig(null);
    setName('');
    setHost('');
    setPort(587);
    setSecure(false);
    setUser('');
    setPass('');
    setFromEmail('');
    setFromName('');
    setIsDefault(false);
    setModalOpen(true);
  };

  const openEditModal = (config: SMTPConfig) => {
    setEditingConfig(config);
    setName(config.name);
    setHost(config.host);
    setPort(config.port);
    setSecure(config.secure);
    setUser(config.user);
    setPass(''); // Clear password for security, only update if typed
    setFromEmail(config.fromEmail);
    setFromName(config.fromName);
    setIsDefault(config.isDefault);
    setModalOpen(true);
  };

  const handleTestConnection = async () => {
    if (!host || !user || (!pass && !editingConfig)) {
      addToast('error', 'Please fill in host, username, and password to test connection');
      return;
    }

    setTestingConnection(true);
    try {
      // Use entered password or keep existing password if editing
      const res = await api.testSMTPConfig({
        host,
        port,
        secure,
        user,
        pass: pass || (editingConfig ? 'PRESERVE_EXISTING' : ''), // the backend handles empty pass differently, let's pass entered credentials
      });

      if (res.success) {
        addToast('success', '✅ SMTP connection successful!');
      } else {
        addToast('error', res.message || 'SMTP connection failed');
      }
    } catch (err: any) {
      addToast('error', err.message || 'SMTP connection failed');
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !host || !user || (!pass && !editingConfig) || !fromEmail) {
      addToast('error', 'Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      if (editingConfig) {
        // Edit existing
        const res = await api.updateSMTPConfig(editingConfig.id, {
          name,
          host,
          port,
          secure,
          user,
          pass: pass || undefined, // Send password only if changed
          fromEmail,
          fromName,
          isDefault,
        });

        if (res.success) {
          addToast('success', 'SMTP configuration updated successfully!');
          setModalOpen(false);
          await fetchConfigs();
        } else {
          addToast('error', res.message || 'Failed to update configuration');
        }
      } else {
        // Create new
        const res = await api.createSMTPConfig({
          name,
          host,
          port,
          secure,
          user,
          pass,
          fromEmail,
          fromName,
          isDefault,
        });

        if (res.success) {
          addToast('success', 'SMTP configuration created successfully!');
          setModalOpen(false);
          await fetchConfigs();
        } else {
          addToast('error', res.message || 'Failed to save configuration');
        }
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to save configuration');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this SMTP configuration?')) return;
    try {
      const res = await api.deleteSMTPConfig(id);
      if (res.success) {
        addToast('success', 'SMTP configuration deleted.');
        await fetchConfigs();
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to delete configuration');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      const res = await api.setDefaultSMTPConfig(id);
      if (res.success) {
        addToast('success', 'Default SMTP configuration updated.');
        await fetchConfigs();
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to update default config');
    }
  };

  return (
    <div className="configs-view anim-fade">
      <div className="view-header">
        <div>
          <h2>SMTP Configurations</h2>
          <p className="subtitle">Manage SMTP sending accounts and custom default connections</p>
        </div>
        <button onClick={openAddModal} className="btn btn-primary">
          <Plus size={18} /> Add SMTP Config
        </button>
      </div>

      {loading ? (
        <Loader message="Fetching SMTP credentials lists..." />
      ) : configs.length === 0 ? (
        <div className="glass-card empty-state">
          <Settings size={44} className="empty-icon" />
          <h3>No Configurations Found</h3>
          <p>Please click "Add SMTP Config" to set up your Gmail, Outlook, or custom SMTP server details.</p>
        </div>
      ) : (
        <div className="table-container glass-card padding-none">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Profile Name</th>
                <th>Host Server</th>
                <th>Username</th>
                <th>Sender (From)</th>
                <th>Secure</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {configs.map((c) => (
                <tr key={c.id}>
                  <td className="bold">{c.name}</td>
                  <td>{c.host}:{c.port}</td>
                  <td>{c.user}</td>
                  <td>{c.fromName ? `${c.fromName} <${c.fromEmail}>` : c.fromEmail}</td>
                  <td>
                    <span className={`badge badge-${c.secure ? 'success' : 'secondary'}`}>
                      {c.secure ? 'SSL/TLS' : 'Non-secure'}
                    </span>
                  </td>
                  <td>
                    {c.isDefault ? (
                      <span className="badge badge-success">
                        <BadgeCheck size={14} /> Default
                      </span>
                    ) : (
                      <button onClick={() => handleSetDefault(c.id)} className="btn-link text-xs">
                        Set as Default
                      </button>
                    )}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button onClick={() => openEditModal(c)} className="btn btn-secondary btn-icon-only" title="Edit Config">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="btn btn-secondary btn-icon-only danger-hover" title="Delete Config">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingConfig ? 'Edit SMTP Configuration' : 'Add SMTP Configuration'} size="md">
        <form onSubmit={handleSave} className="smtp-config-form">
          <div className="form-group">
            <label className="form-label">Profile Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-input"
              placeholder="E.g., Gmail Account, Personal Server"
              required
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">SMTP Host</label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                className="form-input"
                placeholder="smtp.gmail.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">SMTP Port</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(parseInt(e.target.value) || 587)}
                className="form-input"
                placeholder="587"
                required
              />
            </div>
          </div>

          <label className="checkbox-row margin-bottom">
            <input
              type="checkbox"
              checked={secure}
              onChange={(e) => setSecure(e.target.checked)}
            />
            <span>Use Secure Connection (SSL/TLS)</span>
          </label>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Username / Email</label>
              <input
                type="text"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className="form-input"
                placeholder="user@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                {editingConfig ? 'Password / App Password (Leave blank to keep existing)' : 'Password / App Password'}
              </label>
              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                className="form-input"
                placeholder="••••••••"
                required={!editingConfig}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">From Email Address</label>
              <input
                type="email"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                className="form-input"
                placeholder="user@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">From Name</label>
              <input
                type="text"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                className="form-input"
                placeholder="John Doe"
              />
            </div>
          </div>

          <label className="checkbox-row margin-bottom">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            <span>Set as default configuration</span>
          </label>

          <div className="modal-actions">
            <button 
              type="button" 
              onClick={handleTestConnection} 
              disabled={testingConnection || submitting} 
              className="btn btn-secondary"
            >
              {testingConnection ? 'Testing SMTP...' : 'Test SMTP Connection'}
              {!testingConnection && <Activity size={15} />}
            </button>
            
            <div className="right-group">
              <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? 'Saving...' : 'Save Configuration'}
                {!submitting && <Check size={15} />}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <style>{`
        .configs-view {
          display: flex;
          flex-direction: column;
          gap: 28px;
        }

        .view-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .view-header h2 {
          font-size: 26px;
        }

        .view-header .subtitle {
          font-size: 14px;
          color: var(--text-muted);
        }

        .padding-none {
          padding: 0 !important;
        }

        .row-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .form-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        @media (max-width: 640px) {
          .form-grid-2 {
            grid-template-columns: 1fr;
            gap: 0;
          }
        }

        .margin-bottom {
          margin-bottom: 20px;
        }

        .modal-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-top: 1px solid var(--border-color);
          padding-top: 20px;
          margin-top: 24px;
          flex-wrap: wrap;
          gap: 12px;
        }

        .modal-actions .right-group {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .btn-link {
          background: transparent;
          border: none;
          color: var(--primary);
          cursor: pointer;
          font-family: var(--font-sans);
          font-weight: 600;
          text-decoration: underline;
        }
        
        .btn-link:hover {
          color: var(--primary-hover);
        }
      `}</style>
    </div>
  );
};
