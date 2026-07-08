// frontend/src/pages/Dashboard.tsx
import React, { useEffect, useState, useRef } from 'react';
import { api } from '../services/api';
import type { BatchStatus, ScheduledJob } from '../services/api';
import { Clock, Send, CheckCircle2, AlertCircle, Play, Pause, Trash2, RefreshCw } from 'lucide-react';
import { Loader } from '../components/ui/Loader';

interface DashboardProps {
  addToast: (type: 'success' | 'error' | 'warning', message: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ addToast }) => {
  const [stats, setStats] = useState({ total: 0, sent: 0, failed: 0, errors: 0 });
  const [batchData, setBatchData] = useState<BatchStatus | null>(null);
  const [scheduledJobs, setScheduledJobs] = useState<ScheduledJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const pollingTimerRef = useRef<any>(null);
  const isPollingRef = useRef(false);

  const fetchDashboardData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      // Get dashboard details
      const [dbDataRes, reportsRes] = await Promise.all([
        api.getDashboardData(),
        api.getReports()
      ]);

      if (dbDataRes.success) {
        setBatchData(dbDataRes.data.batch);
        setScheduledJobs(dbDataRes.data.scheduledJobs || []);
      }

      if (reportsRes.success) {
        setStats(reportsRes.data.stats);
      }
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Smart polling mechanism
  const startSmartPolling = () => {
    if (isPollingRef.current) return;
    isPollingRef.current = true;

    const poll = async () => {
      let nextInterval = 20000; // default 20s
      try {
        const pollStatusRes = await api.getDashboardPollStatus();
        if (pollStatusRes.success) {
          const { pollNeeded, pollInterval } = pollStatusRes.data;

          if (pollNeeded) {
            nextInterval = pollInterval; // E.g., 3000ms for active batch, 10000ms for running schedule
            await fetchDashboardData(true);
          }
        }
      } catch (error) {
        console.error('Polling status check failed:', error);
      } finally {
        if (isPollingRef.current) {
          pollingTimerRef.current = setTimeout(poll, nextInterval);
        }
      }
    };

    pollingTimerRef.current = setTimeout(poll, 5000);
  };

  const stopSmartPolling = () => {
    isPollingRef.current = false;
    if (pollingTimerRef.current) {
      clearTimeout(pollingTimerRef.current);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    startSmartPolling();
    return () => stopSmartPolling();
  }, []);

  const handlePause = async () => {
    setActionLoading(true);
    try {
      const res = await api.pauseBatch();
      if (res.success) {
        addToast('success', 'Batch sending paused.');
        await fetchDashboardData(true);
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to pause');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResume = async () => {
    setActionLoading(true);
    try {
      const res = await api.resumeBatch();
      if (res.success) {
        addToast('success', 'Batch sending resumed.');
        await fetchDashboardData(true);
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to resume');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelBatch = async () => {
    if (!window.confirm('Are you sure you want to cancel the current batch campaign?')) return;
    setActionLoading(true);
    try {
      const res = await api.cancelBatch();
      if (res.success) {
        addToast('warning', 'Batch campaign cancelled.');
        await fetchDashboardData(true);
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to cancel');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelScheduled = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this scheduled campaign?')) return;
    setActionLoading(true);
    try {
      const res = await api.cancelScheduledJob(id);
      if (res.success) {
        addToast('success', 'Scheduled campaign cancelled successfully.');
        await fetchDashboardData(true);
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to cancel schedule');
    } finally {
      setActionLoading(false);
    }
  };

  // Helper formatting variables
  const successRate = stats.total > 0 ? Math.round((stats.sent / stats.total) * 100) : 0;
  const activeJob = batchData?.currentJob;

  return (
    <div className="dashboard-view anim-fade">
      <div className="view-header">
        <div>
          <h2>Dashboard</h2>
          <p className="subtitle">Real-time campaigns monitoring and analytics</p>
        </div>
        <button onClick={() => fetchDashboardData()} className="btn btn-secondary btn-icon-only" title="Refresh Now">
          <RefreshCw size={18} className={loading ? 'loader-spinner' : ''} />
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '80px 0' }}>
          <Loader message="Loading workspace statistics..." />
        </div>
      ) : (
        <div className="dashboard-grid">
          {/* Stats Cards */}
          <div className="stats-grid">
            <div className="glass-card stat-card interactive anim-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="stat-icon-wrapper primary-glow">
                <Send size={22} color="var(--primary)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Total Processed</span>
                <span className="stat-number">{stats.total}</span>
              </div>
            </div>

            <div className="glass-card stat-card interactive anim-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="stat-icon-wrapper success-glow">
                <CheckCircle2 size={22} color="var(--success)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Success Rate</span>
                <span className="stat-number">{successRate}%</span>
                <span className="stat-sub">{stats.sent} sent successfully</span>
              </div>
            </div>

            <div className="glass-card stat-card interactive anim-slide-up" style={{ animationDelay: '0.3s' }}>
              <div className="stat-icon-wrapper danger-glow">
                <AlertCircle size={22} color="var(--danger)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Failed Deliveries</span>
                <span className="stat-number">{stats.failed + stats.errors}</span>
                <span className="stat-sub">Failed: {stats.failed} | Errors: {stats.errors}</span>
              </div>
            </div>

            <div className="glass-card stat-card interactive anim-slide-up" style={{ animationDelay: '0.4s' }}>
              <div className="stat-icon-wrapper warning-glow">
                <Clock size={22} color="var(--warning)" />
              </div>
              <div className="stat-content">
                <span className="stat-label">Scheduled Queues</span>
                <span className="stat-number">{scheduledJobs.length}</span>
              </div>
            </div>
          </div>

          {/* Active Batch Monitor Section */}
          {activeJob && (
            <div className="glass-card active-batch-card interactive anim-slide-up" style={{ animationDelay: '0.5s' }}>
              <div className="batch-header">
                <div className="batch-title">
                  <div className="pulse-indicator"></div>
                  <h3>Active Batch Campaign</h3>
                  <span className={`badge badge-${activeJob.status === 'Running' ? 'success' : 'warning'}`}>
                    {activeJob.status}
                  </span>
                </div>
                <div className="batch-actions">
                  {activeJob.status === 'Running' ? (
                    <button onClick={handlePause} disabled={actionLoading} className="btn btn-warning btn-sm">
                      <Pause size={14} /> Pause
                    </button>
                  ) : (
                    <button onClick={handleResume} disabled={actionLoading} className="btn btn-primary btn-sm">
                      <Play size={14} /> Resume
                    </button>
                  )}
                  <button onClick={handleCancelBatch} disabled={actionLoading} className="btn btn-danger btn-sm">
                    <Trash2 size={14} /> Cancel
                  </button>
                </div>
              </div>

              <div className="batch-details">
                <div className="detail-item">
                  <span className="label">Campaign Name:</span>
                  <span className="value">{activeJob.configName || 'Bulk Campaign'}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Subject Line:</span>
                  <span className="value">{activeJob.emailJob?.subject || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Next Send Batch:</span>
                  <span className="value text-warning">
                    {activeJob.nextBatchTime ? new Date(activeJob.nextBatchTime).toLocaleTimeString() : 'Immediate'}
                  </span>
                </div>
              </div>

              <div className="batch-progress-section">
                <div className="progress-labels">
                  <span>Progress: {Math.round(((activeJob.emailsSent + activeJob.emailsFailed) / activeJob.totalContacts) * 100)}%</span>
                  <span>{activeJob.emailsSent + activeJob.emailsFailed} / {activeJob.totalContacts} Contacts</span>
                </div>
                <div className="progress-bar-bg">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${((activeJob.emailsSent + activeJob.emailsFailed) / activeJob.totalContacts) * 100}%` }}
                  ></div>
                </div>
                <div className="progress-stats">
                  <span className="text-success">Sent: {activeJob.emailsSent}</span>
                  <span className="text-danger">Failed: {activeJob.emailsFailed}</span>
                  <span>Batch: {activeJob.currentBatch} of {activeJob.totalBatches}</span>
                </div>
              </div>
            </div>
          )}

          {/* Scheduled Jobs Section */}
          <div className="glass-card scheduled-jobs-card interactive anim-slide-up" style={{ animationDelay: activeJob ? '0.6s' : '0.5s' }}>
            <h3>Upcoming Scheduled Campaigns</h3>
            {scheduledJobs.length === 0 ? (
              <div className="empty-state">
                <Clock size={40} className="empty-icon" />
                <p>No campaigns scheduled at the moment.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Subject Line</th>
                      <th>SMTP Config</th>
                      <th>Contacts</th>
                      <th>Execution Time</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduledJobs.map((job) => (
                      <tr key={job.id}>
                        <td className="bold">{job.subject}</td>
                        <td>{job.config_name || 'Global default'}</td>
                        <td>{job.contact_count}</td>
                        <td>
                          <div className="time-col">
                            <Clock size={12} />
                            {new Date(job.scheduled_time).toLocaleString()}
                          </div>
                        </td>
                        <td>
                          <span className={`badge badge-${job.status === 'running' ? 'success' : 'info'}`}>
                            {job.status}
                          </span>
                        </td>
                        <td>
                          {job.status === 'scheduled' && (
                            <button
                              onClick={() => handleCancelScheduled(job.id)}
                              disabled={actionLoading}
                              className="btn btn-secondary btn-icon-only danger-hover"
                              title="Cancel Scheduled Campaign"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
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
        .dashboard-view {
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

        .btn-icon-only {
          padding: 10px;
          border-radius: var(--radius-sm);
        }

        .dashboard-grid {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .stat-card {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
        }

        .stat-icon-wrapper {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform var(--transition-normal);
        }

        .stat-card:hover .stat-icon-wrapper {
          transform: scale(1.15) rotate(-5deg);
        }

        .primary-glow { background: var(--primary-light); }
        .success-glow { background: var(--success-light); }
        .danger-glow { background: var(--danger-light); }
        .warning-glow { background: var(--warning-light); }

        .stat-content {
          display: flex;
          flex-direction: column;
        }

        .stat-label {
          font-size: 13px;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .stat-number {
          font-family: var(--font-heading);
          font-size: 22px;
          font-weight: 700;
          color: var(--text-heading);
          line-height: 1.2;
          margin: 2px 0;
        }

        .stat-sub {
          font-size: 11px;
          color: var(--text-muted);
        }

        /* Active Batch Design */
        .active-batch-card {
          border-left: 4px solid var(--success);
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .batch-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }

        .batch-title {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .pulse-indicator {
          width: 10px;
          height: 10px;
          background-color: var(--success);
          border-radius: 50%;
          animation: pulse 1.5s infinite;
        }

        .batch-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .batch-details {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          background: rgba(255, 255, 255, 0.02);
          padding: 16px;
          border-radius: var(--radius-sm);
          border: 1px solid var(--border-color);
        }

        .detail-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .detail-item .label {
          font-size: 12px;
          color: var(--text-muted);
        }

        .detail-item .value {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-heading);
        }

        .batch-progress-section {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .progress-labels, .progress-stats {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          color: var(--text-muted);
        }

        .progress-stats {
          font-size: 12px;
          font-weight: 600;
        }

        .text-success { color: var(--success); }
        .text-danger { color: var(--danger); }
        .text-warning { color: var(--warning); }

        /* Scheduled jobs design */
        .scheduled-jobs-card {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .scheduled-jobs-card h3 {
          font-size: 18px;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 48px;
          color: var(--text-muted);
          gap: 12px;
        }

        .empty-icon {
          opacity: 0.3;
        }

        .bold {
          font-weight: 600;
          color: var(--text-heading) !important;
        }

        .time-col {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .danger-hover:hover {
          background-color: var(--danger-light) !important;
          border-color: var(--danger) !important;
          color: var(--danger) !important;
        }
      `}</style>
    </div>
  );
};
