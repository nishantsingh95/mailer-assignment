// frontend/src/pages/Send.tsx
import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import type { SMTPConfig } from '../services/api';
import { RichTextEditor } from '../components/email/RichTextEditor';
import { Modal } from '../components/ui/Modal';
import { Loader } from '../components/ui/Loader';
import { FileSpreadsheet, FileCode, CheckCircle2, AlertTriangle, Eye, Send, Info } from 'lucide-react';

interface SendProps {
  onNavigateToConfigs: () => void;
  onNavigateToDashboard: () => void;
  addToast: (type: 'success' | 'error' | 'warning', message: string) => void;
}

export const SendCampaign: React.FC<SendProps> = ({ onNavigateToConfigs, onNavigateToDashboard, addToast }) => {
  // Configs
  const [smtpConfigs, setSmtpConfigs] = useState<SMTPConfig[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState('');
  
  // Fields
  const [subject, setSubject] = useState('');
  const [htmlContent, setHtmlContent] = useState('<p>Hello {{FirstName}},</p><p>Type your message here...</p>');
  
  // Files
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [htmlTemplate, setHtmlTemplate] = useState<File | null>(null);
  const [excelPreview, setExcelPreview] = useState<{ contacts: any[]; totalCount: number } | null>(null);
  
  // Range selection
  const [useRange, setUseRange] = useState(false);
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeCount, setRangeCount] = useState(100);

  // Delivery settings
  const [useBatch, setUseBatch] = useState(false);
  const [batchSize, setBatchSize] = useState(10);
  const [batchDelay, setBatchDelay] = useState(5); // in minutes
  const [emailDelay, setEmailDelay] = useState(5); // in seconds
  const [delay, setDelay] = useState(5); // in seconds (for non-batch)

  const [scheduleEmail, setScheduleEmail] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('');
  
  const [notifyEmail, setNotifyEmail] = useState('');
  
  // UI States
  const [loadingConfigs, setLoadingConfigs] = useState(true);
  const [parsingExcel, setParsingExcel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');

  const excelInputRef = useRef<HTMLInputElement>(null);
  const htmlTemplateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchConfigs = async () => {
      try {
        const res = await api.getSMTPConfigs();
        if (res.success) {
          setSmtpConfigs(res.userConfigs || []);
          const defaultConf = res.userConfigs.find((c) => c.isDefault);
          if (defaultConf) {
            setSelectedConfigId(defaultConf.id);
          } else if (res.userConfigs.length > 0) {
            setSelectedConfigId(res.userConfigs[0].id);
          }
        }
      } catch (err: any) {
        addToast('error', 'Failed to load SMTP configurations');
      } finally {
        setLoadingConfigs(false);
      }
    };
    fetchConfigs();
  }, []);

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExcelFile(file);
    setParsingExcel(true);

    const formData = new FormData();
    formData.append('excelFile', file);

    try {
      const res = await api.parseExcel(formData);
      if (res.success) {
        setExcelPreview({
          contacts: res.contacts || [],
          totalCount: res.totalCount || 0,
        });
        setRangeCount(res.totalCount || 0);
        addToast('success', `Parsed Excel file: ${res.totalCount} recipients found.`);
      } else {
        addToast('error', res.message || 'Failed to parse Excel file');
        setExcelFile(null);
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to parse Excel file');
      setExcelFile(null);
    } finally {
      setParsingExcel(false);
    }
  };

  const handleHtmlTemplateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setHtmlTemplate(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setHtmlContent(text);
        addToast('success', 'HTML template file loaded into content editor.');
      }
    };
    reader.readAsText(file);
  };

  const generatePreview = () => {
    if (!htmlContent) {
      addToast('warning', 'Please add some content first');
      return;
    }

    // Replace placeholders with first contact data if available
    let testContact = {
      FirstName: 'John',
      LastName: 'Doe',
      Company: 'Acme Corp',
      Email: 'john.doe@example.com',
      Subject: subject || 'Test Campaign',
    };

    if (excelPreview && excelPreview.contacts.length > 0) {
      testContact = { ...testContact, ...excelPreview.contacts[0] };
    }

    let result = htmlContent;
    Object.keys(testContact).forEach((key) => {
      const placeholder = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      result = result.replace(placeholder, String((testContact as any)[key] || ''));
    });

    setPreviewHtml(result);
    setPreviewOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedConfigId) {
      addToast('error', 'Please select or add an SMTP configuration');
      return;
    }
    if (!subject.trim()) {
      addToast('error', 'Subject is required');
      return;
    }
    if (!excelFile) {
      addToast('error', 'Please upload a recipient Excel sheet');
      return;
    }
    if (scheduleEmail && !scheduledTime) {
      addToast('error', 'Please select a scheduled execution time');
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append('configId', selectedConfigId);
    formData.append('subject', subject);
    formData.append('htmlContent', htmlContent);
    formData.append('excelFile', excelFile);
    
    if (htmlTemplate) {
      formData.append('htmlTemplate', htmlTemplate);
    }

    // Range slicing
    if (useRange) {
      formData.append('emailRangeStart', String(rangeStart));
      formData.append('emailRangeCount', String(rangeCount));
    }

    // Delivery mode options
    if (useBatch) {
      formData.append('useBatch', 'on');
      formData.append('batchSize', String(batchSize));
      formData.append('batchDelay', String(batchDelay));
      formData.append('emailDelay', String(emailDelay));
    } else {
      formData.append('delay', String(delay));
    }

    if (scheduleEmail) {
      formData.append('scheduleEmail', 'on');
      // Submit ISO UTC string
      const localDate = new Date(scheduledTime);
      formData.append('scheduledTime', localDate.toISOString());
    }

    if (notifyEmail) {
      formData.append('notifyEmail', notifyEmail);
      formData.append('notifyBrowser', 'on');
    }

    try {
      const res = await api.sendCampaign(formData);
      if (res.success) {
        if (res.scheduledMode) {
          addToast('success', `Campaign scheduled successfully for ${new Date(res.scheduledTime || '').toLocaleString()}`);
        } else if (res.batchMode) {
          addToast('success', 'Batch campaign launched successfully!');
        } else {
          addToast('success', 'Campaign delivery process started successfully!');
        }
        onNavigateToDashboard();
      } else {
        addToast('error', res.message || 'Failed to submit campaign');
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to submit campaign');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="send-view anim-fade">
      <div className="view-header">
        <h2>Compose Campaign</h2>
        <p className="subtitle">Deliver bulk HTML templates and newsletters to targeted Excel lists</p>
      </div>

      {loadingConfigs ? (
        <Loader message="Loading account SMTP settings..." />
      ) : smtpConfigs.length === 0 ? (
        <div className="glass-card empty-state-card">
          <AlertTriangle size={48} className="text-warning" />
          <h3>No SMTP Configuration Available</h3>
          <p>You must configure at least one SMTP credentials profile to compose and dispatch email campaigns.</p>
          <button onClick={onNavigateToConfigs} className="btn btn-primary">
            Configure SMTP Settings
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="campaign-composer-form">
          <div className="form-sections-grid">
            {/* Left Column: Email Composer */}
            <div className="composer-left-column">
              <div className="glass-card flex-form">
                <div className="form-group">
                  <label className="form-label">SMTP Delivery Configuration</label>
                  <select 
                    value={selectedConfigId} 
                    onChange={(e) => setSelectedConfigId(e.target.value)}
                    className="form-input"
                  >
                    {smtpConfigs.map((config) => (
                      <option key={config.id} value={config.id}>
                        {config.name} ({config.user} via {config.host}) {config.isDefault ? '[Default]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="form-input"
                    placeholder="E.g., Exciting updates for {{FirstName}}!"
                    required
                  />
                  <span className="input-tip"><Info size={12} /> Use variables like <code>{"{{FirstName}}"}</code> in subjects.</span>
                </div>

                <div className="form-group">
                  <div className="content-label-row">
                    <label className="form-label">Email Body Content</label>
                    <button type="button" onClick={() => htmlTemplateInputRef.current?.click()} className="btn-link">
                      <FileCode size={14} /> Load HTML File
                    </button>
                    <input 
                      type="file" 
                      ref={htmlTemplateInputRef} 
                      onChange={handleHtmlTemplateUpload} 
                      accept=".html" 
                      style={{display: 'none'}} 
                    />
                  </div>
                  <RichTextEditor value={htmlContent} onChange={setHtmlContent} />
                </div>
              </div>
            </div>

            {/* Right Column: List & Settings */}
            <div className="composer-right-column">
              {/* Recipient List Upload */}
              <div className="glass-card settings-box">
                <h3>Recipients Excel Sheet</h3>
                
                <div className="upload-zone" onClick={() => excelInputRef.current?.click()}>
                  <FileSpreadsheet size={32} className="upload-icon" />
                  <span className="upload-text">
                    {excelFile ? excelFile.name : 'Drag & drop or click to upload .xlsx file'}
                  </span>
                  <input
                    type="file"
                    ref={excelInputRef}
                    onChange={handleExcelUpload}
                    accept=".xlsx, .xls"
                    style={{ display: 'none' }}
                  />
                </div>

                {parsingExcel && <Loader message="Parsing contacts list..." size="sm" />}

                {excelPreview && (
                  <div className="excel-preview-details anim-slide-up">
                    <div className="preview-stat">
                      <CheckCircle2 size={16} color="var(--success)" />
                      <span>{excelPreview.totalCount} Contacts found</span>
                    </div>

                    <div className="range-controls">
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={useRange}
                          onChange={(e) => setUseRange(e.target.checked)}
                        />
                        <span>Send to specific range</span>
                      </label>

                      {useRange && (
                        <div className="range-inputs">
                          <div className="range-field">
                            <span>Start Index:</span>
                            <input
                              type="number"
                              min="0"
                              max={excelPreview.totalCount - 1}
                              value={rangeStart}
                              onChange={(e) => setRangeStart(Math.max(0, parseInt(e.target.value) || 0))}
                              className="form-input text-sm"
                            />
                          </div>
                          <div className="range-field">
                            <span>Count Limit:</span>
                            <input
                              type="number"
                              min="1"
                              max={excelPreview.totalCount - rangeStart}
                              value={rangeCount}
                              onChange={(e) => setRangeCount(Math.max(1, parseInt(e.target.value) || 1))}
                              className="form-input text-sm"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Delivery Speed / Batching */}
              <div className="glass-card settings-box">
                <h3>Delivery Configurations</h3>
                
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={useBatch}
                    onChange={(e) => setUseBatch(e.target.checked)}
                  />
                  <span>Enable Batch Delivery (Avoid Spam Block)</span>
                </label>

                {useBatch ? (
                  <div className="batch-settings anim-slide-up">
                    <div className="form-group sm">
                      <label className="form-label text-sm">Batch Size (emails per batch)</label>
                      <input
                        type="number"
                        min="1"
                        value={batchSize}
                        onChange={(e) => setBatchSize(Math.max(1, parseInt(e.target.value) || 1))}
                        className="form-input"
                      />
                    </div>
                    <div className="form-group sm">
                      <label className="form-label text-sm">Batch Interval Delay (minutes)</label>
                      <input
                        type="number"
                        min="1"
                        value={batchDelay}
                        onChange={(e) => setBatchDelay(Math.max(1, parseInt(e.target.value) || 1))}
                        className="form-input"
                      />
                    </div>
                    <div className="form-group sm">
                      <label className="form-label text-sm">Individual Email Delay (seconds)</label>
                      <input
                        type="number"
                        min="1"
                        value={emailDelay}
                        onChange={(e) => setEmailDelay(Math.max(1, parseInt(e.target.value) || 1))}
                        className="form-input"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="form-group sm anim-slide-up">
                    <label className="form-label text-sm">Individual Email Delay (seconds)</label>
                    <input
                      type="number"
                      min="1"
                      value={delay}
                      onChange={(e) => setDelay(Math.max(1, parseInt(e.target.value) || 1))}
                      className="form-input"
                    />
                  </div>
                )}
              </div>

              {/* Scheduling and Notifications */}
              <div className="glass-card settings-box">
                <h3>Schedule & Notifications</h3>
                
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={scheduleEmail}
                    onChange={(e) => setScheduleEmail(e.target.checked)}
                  />
                  <span>Schedule Campaign for later date</span>
                </label>

                {scheduleEmail && (
                  <div className="form-group sm anim-slide-up">
                    <label className="form-label text-sm">Execution Date & Time</label>
                    <input
                      type="datetime-local"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="form-input"
                      required={scheduleEmail}
                    />
                  </div>
                )}

                <div className="form-divider"></div>

                <div className="form-group sm">
                  <label className="form-label text-sm">Campaign Completion Notification Email</label>
                  <input
                    type="email"
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    className="form-input"
                    placeholder="manager@company.com"
                  />
                  <span className="input-tip">Send notification reports on campaign end.</span>
                </div>
              </div>

              {/* Form Submission Actions */}
              <div className="actions-card">
                <button type="button" onClick={generatePreview} className="btn btn-secondary btn-full">
                  <Eye size={16} /> Preview Sample Email
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-full">
                  {submitting ? 'Processing Campaign...' : scheduleEmail ? 'Schedule Campaign' : 'Send Campaign Now'}
                  {!submitting && <Send size={16} />}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Preview Modal */}
      <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} title="Email Template Live Preview" size="lg">
        <div className="preview-subject-header">
          <strong>Subject:</strong> {subject || '(No Subject Provided)'}
        </div>
        <div className="preview-rendered-body" dangerouslySetInnerHTML={{ __html: previewHtml }}></div>
        <div className="preview-modal-footer">
          <button onClick={() => setPreviewOpen(false)} className="btn btn-secondary">
            Close Preview
          </button>
        </div>
      </Modal>

      <style>{`
        .send-view {
          display: flex;
          flex-direction: column;
          gap: 28px;
        }

        .view-header h2 {
          font-size: 26px;
        }

        .view-header .subtitle {
          font-size: 14px;
          color: var(--text-muted);
        }

        .empty-state-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 64px;
          gap: 16px;
          text-align: center;
          max-width: 550px;
          margin: 0 auto;
        }

        .empty-state-card h3 {
          font-size: 20px;
        }

        .empty-state-card p {
          color: var(--text-muted);
          font-size: 14px;
          line-height: 1.6;
        }

        .form-sections-grid {
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 28px;
          align-items: start;
        }

        @media (max-width: 1024px) {
          .form-sections-grid {
            grid-template-columns: 1fr;
          }
        }

        .flex-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .content-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 4px;
        }

        .btn-link {
          background: transparent;
          border: none;
          color: var(--primary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .btn-link:hover {
          color: var(--primary-hover);
          text-decoration: underline;
        }

        .input-tip {
          font-size: 12px;
          color: var(--text-muted);
          display: flex;
          align-items: center;
          gap: 4px;
          margin-top: 4px;
        }

        .settings-box {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-bottom: 20px;
        }

        .settings-box h3 {
          font-size: 16px;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 8px;
        }

        .upload-zone {
          border: 2px dashed var(--border-color);
          border-radius: var(--radius-sm);
          padding: 24px;
          text-align: center;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          transition: all var(--transition-fast);
        }

        .upload-zone:hover {
          border-color: var(--primary);
          background: var(--primary-light);
        }

        .upload-icon {
          color: var(--text-muted);
          transition: color var(--transition-fast);
        }
        
        .upload-zone:hover .upload-icon {
          color: var(--primary);
        }

        .upload-text {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-muted);
          line-height: 1.4;
        }

        .checkbox-row {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          font-weight: 500;
          color: var(--text-heading);
          cursor: pointer;
        }

        .checkbox-row input {
          width: 16px;
          height: 16px;
          accent-color: var(--primary);
        }

        .range-controls {
          border-top: 1px solid var(--border-color);
          padding-top: 12px;
          margin-top: 4px;
        }

        .range-inputs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 12px;
        }

        .range-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 12px;
          color: var(--text-muted);
        }

        .text-sm {
          padding: 8px 12px;
          font-size: 13px;
        }

        .excel-preview-details {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .preview-stat {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 600;
          color: var(--success);
          background: var(--success-light);
          padding: 10px 14px;
          border-radius: var(--radius-sm);
        }

        .batch-settings {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 4px;
        }

        .batch-settings .form-group {
          margin-bottom: 0;
        }

        .form-divider {
          height: 1px;
          background: var(--border-color);
          margin: 4px 0;
        }

        .actions-card {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .btn-full {
          width: 100%;
          padding: 14px;
        }

        /* Preview Modal styles */
        .preview-subject-header {
          background: var(--editor-toolbar-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: 14px 18px;
          font-size: 15px;
          color: var(--text-heading);
          margin-bottom: 20px;
        }

        .preview-rendered-body {
          min-height: 250px;
          max-height: 480px;
          overflow-y: auto;
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          background: var(--editor-bg);
          padding: 24px;
          color: var(--text-main);
          font-size: 15px;
          line-height: 1.6;
        }

        .preview-modal-footer {
          display: flex;
          justify-content: flex-end;
          margin-top: 24px;
        }
      `}</style>
    </div>
  );
};
