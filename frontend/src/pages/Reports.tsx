// frontend/src/pages/Reports.tsx
import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { EmailLog, EmailStats } from '../services/api';
import { Download, Search, Trash2, Calendar, FileText, CheckCircle2, AlertTriangle, RefreshCw, XCircle } from 'lucide-react';
import { Loader } from '../components/ui/Loader';

interface ReportsProps {
  addToast: (type: 'success' | 'error' | 'warning', message: string) => void;
}

export const Reports: React.FC<ReportsProps> = ({ addToast }) => {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [stats, setStats] = useState<EmailStats>({ total: 0, sent: 0, failed: 0, errors: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Sent' | 'Failed' | 'Error'>('All');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const fetchReports = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.getReports();
      if (res.success) {
        setLogs(res.data.logs || []);
        setStats(res.data.stats || { total: 0, sent: 0, failed: 0, errors: 0 });
      }
    } catch (err: any) {
      addToast('error', 'Failed to retrieve campaign analytics logs');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleClearLogs = async () => {
    if (!window.confirm('Are you sure you want to permanently clear all campaign logs? This cannot be undone.')) return;
    setLoading(true);
    try {
      const res = await api.clearReports();
      if (res.success) {
        addToast('success', 'Campaign logs cleared successfully!');
        await fetchReports();
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to clear logs');
      setLoading(false);
    }
  };

  // Filter and sort logic
  const filteredLogs = logs
    .filter((log) => {
      const matchesSearch = 
        log.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (log.subject && log.subject.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (log.firstName && log.firstName.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesStatus = 
        statusFilter === 'All' || 
        log.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });

  const successRate = stats.total > 0 ? Math.round((stats.sent / stats.total) * 100) : 0;

  return (
    <div className="reports-view anim-fade">
      <div className="view-header">
        <div>
          <h2>Analytics & Reports</h2>
          <p className="subtitle">Audit logs and delivery performance metrics for email campaigns</p>
        </div>
        <div className="header-actions">
          {logs.length > 0 && (
            <>
              <a href={api.getCSVExportUrl()} download="email-logs.csv" className="btn btn-secondary">
                <Download size={15} /> Export CSV
              </a>
              <a href={api.getJSONExportUrl()} download="email-logs.json" className="btn btn-secondary">
                <FileText size={15} /> Export JSON
              </a>
              <button onClick={handleClearLogs} className="btn btn-danger">
                <Trash2 size={15} /> Clear Logs
              </button>
            </>
          )}
          <button onClick={() => fetchReports(true)} className="btn btn-secondary btn-icon-only" title="Refresh Logs">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {loading ? (
        <Loader message="Loading campaign analytics logs..." />
      ) : (
        <div className="reports-layout-grid">
          {/* Summary Mini Widgets */}
          <div className="reports-stats-row stats-grid">
            <div className="glass-card stat-card">
              <div className="stat-icon-wrapper primary-glow">
                <FileText size={20} color="var(--primary)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Total Logs</span>
                <span className="stat-number">{stats.total}</span>
              </div>
            </div>

            <div className="glass-card stat-card">
              <div className="stat-icon-wrapper success-glow">
                <CheckCircle2 size={20} color="var(--success)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Sent Successful</span>
                <span className="stat-number">{stats.sent}</span>
                <span className="stat-sub">{successRate}% Delivery rate</span>
              </div>
            </div>

            <div className="glass-card stat-card">
              <div className="stat-icon-wrapper danger-glow">
                <XCircle size={20} color="var(--danger)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Failed Deliveries</span>
                <span className="stat-number">{stats.failed}</span>
              </div>
            </div>

            <div className="glass-card stat-card">
              <div className="stat-icon-wrapper warning-glow">
                <AlertTriangle size={20} color="var(--warning)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Transporter Errors</span>
                <span className="stat-number">{stats.errors}</span>
              </div>
            </div>
          </div>

          {/* Filtering Panel */}
          <div className="glass-card filters-panel">
            <div className="search-box">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by email, subject, or first name..."
                className="form-input search-input"
              />
            </div>

            <div className="filter-selects">
              <div className="filter-group">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e: any) => setStatusFilter(e.target.value)}
                  className="form-input select-sm"
                >
                  <option value="All">All statuses</option>
                  <option value="Sent">Sent successfully</option>
                  <option value="Failed">Failed attempts</option>
                  <option value="Error">Transporter errors</option>
                </select>
              </div>

              <div className="filter-group">
                <span>Order:</span>
                <select
                  value={sortOrder}
                  onChange={(e: any) => setSortOrder(e.target.value)}
                  className="form-input select-sm"
                >
                  <option value="desc">Newest first</option>
                  <option value="asc">Oldest first</option>
                </select>
              </div>
            </div>
          </div>

          {/* Logs Table */}
          <div className="glass-card logs-table-card">
            {filteredLogs.length === 0 ? (
              <div className="empty-state">
                <FileText size={44} className="empty-icon" />
                <h3>No Logs Found</h3>
                <p>No campaign logs match your search and filter settings.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Recipient</th>
                      <th>First Name</th>
                      <th>Subject</th>
                      <th>Execution Time</th>
                      <th>Delivery Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="bold">{log.email}</td>
                        <td>{log.firstName || '—'}</td>
                        <td>{log.subject || '—'}</td>
                        <td>
                          <div className="time-col">
                            <Calendar size={12} />
                            {new Date(log.timestamp).toLocaleString()}
                          </div>
                        </td>
                        <td>
                          <div className="status-cell">
                            <span className={`badge badge-${
                              log.status === 'Sent' ? 'success' : 
                              log.status === 'Failed' ? 'danger' : 'warning'
                            }`}>
                              {log.status}
                            </span>
                            {log.message && (
                              <span className="error-hover-tip" title={log.message}>
                                {log.message}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        .reports-view {
          display: flex;
          flex-direction: column;
          gap: 28px;
        }

        .view-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }

        .view-header h2 {
          font-size: 26px;
        }

        .view-header .subtitle {
          font-size: 14px;
          color: var(--text-muted);
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .reports-layout-grid {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .filters-panel {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px !important;
          flex-wrap: wrap;
          gap: 16px;
        }

        .search-box {
          position: relative;
          width: 320px;
          max-width: 100%;
        }

        .search-input {
          padding-left: 40px;
          padding-top: 10px;
          padding-bottom: 10px;
        }

        .search-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
        }

        .filter-selects {
          display: flex;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
        }

        .filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 500;
          color: var(--text-muted);
        }

        .select-sm {
          padding: 8px 12px;
          font-size: 13px;
          width: 160px;
        }

        .time-col {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .bold {
          font-weight: 600;
          color: var(--text-heading) !important;
        }

        .status-cell {
          display: flex;
          flex-direction: column;
          gap: 4px;
          max-width: 250px;
        }

        .error-hover-tip {
          font-size: 11px;
          color: var(--danger);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-weight: 500;
          cursor: help;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 64px;
          color: var(--text-muted);
          gap: 12px;
          text-align: center;
        }

        .empty-icon {
          opacity: 0.3;
        }
      `}</style>
    </div>
  );
};
