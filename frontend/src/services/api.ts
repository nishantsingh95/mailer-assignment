// frontend/src/services/api.ts

const API_BASE_URL = 'http://localhost:3000';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface SMTPConfig {
  id: string;
  name: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromEmail: string;
  fromName: string;
  isDefault: boolean;
  createdAt: string;
}

export interface EmailLog {
  id: string;
  email: string;
  status: 'Sent' | 'Failed' | 'Error';
  message?: string;
  timestamp: string;
  messageId?: string;
  firstName?: string;
  company?: string;
  subject?: string;
}

export interface EmailStats {
  total: number;
  sent: number;
  failed: number;
  errors: number;
}

export interface ScheduledJob {
  id: string;
  scheduled_time: string;
  status: 'scheduled' | 'running' | 'completed' | 'failed' | 'cancelled';
  contact_count: number;
  subject: string;
  use_batch: number;
  notify_email?: string;
  config_name?: string;
}

export interface BatchConfig {
  batchSize: number;
  emailDelay: number;
  batchDelay: number;
  enabled: boolean;
}

export interface BatchJob {
  id: string;
  totalContacts: number;
  currentBatch: number;
  totalBatches: number;
  emailsSent: number;
  emailsFailed: number;
  status: 'Running' | 'Paused' | 'Completed' | 'Failed';
  startTime: string;
  config: BatchConfig;
  emailJob?: any;
  nextBatchTime?: string;
  configName?: string;
}

export interface BatchStatus {
  isRunning: boolean;
  currentJob: BatchJob | null;
  totalJobs: number;
  completedJobs: number;
}

class ApiClient {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    // Auto-detect if body is FormData, if so, let fetch set the Content-Type header with the boundary
    const isFormData = options?.body instanceof FormData;
    
    const headers = new Headers();
    if (!isFormData) {
      headers.set('Content-Type', 'application/json');
    }
    
    if (options?.headers) {
      Object.entries(options.headers).forEach(([key, val]) => {
        headers.set(key, val);
      });
    }

    const fetchOptions: RequestInit = {
      ...options,
      headers,
      credentials: 'include', // Crucial for session cookies to work across origins
    };

    try {
      const response = await fetch(url, fetchOptions);
      
      if (response.status === 401) {
        // Clear session or redirect if authenticated context fails
        // We will let the caller handle auth failures
      }

      if (!response.ok) {
        let errorMessage = `API Error: ${response.status} ${response.statusText}`;
        try {
          const errData = await response.json();
          if (errData && errData.message) {
            errorMessage = errData.message;
          }
        } catch {
          // ignore
        }
        throw new Error(errorMessage);
      }

      return await response.json() as T;
    } catch (error) {
      console.error(`Request to ${endpoint} failed:`, error);
      throw error;
    }
  }

  // Auth Methods
  async login(email: string, password: string): Promise<{ success: boolean; user: User; message?: string }> {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(name: string, email: string, password: string): Promise<{ success: boolean; user: User; message?: string }> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  }

  async logout(): Promise<{ success: boolean; message?: string }> {
    return this.request('/auth/logout', {
      method: 'POST',
    });
  }

  async getMe(): Promise<{ success: boolean; user: User }> {
    return this.request('/auth/me', {
      method: 'GET',
    });
  }

  // SMTP Config Methods
  async getSMTPConfigs(): Promise<{
    success: boolean;
    userConfigs: SMTPConfig[];
    hasConfig: boolean;
    currentMode: 'user' | 'env';
    userId: string;
    userName: string;
  }> {
    return this.request('/config/smtp', {
      method: 'GET',
    });
  }

  async createSMTPConfig(config: Omit<SMTPConfig, 'id' | 'createdAt' | 'isDefault'> & { isDefault: boolean; pass: string }): Promise<{
    success: boolean;
    message: string;
    configId: string;
  }> {
    return this.request('/config/smtp', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async updateSMTPConfig(configId: string, updates: Partial<SMTPConfig & { pass?: string }>): Promise<{
    success: boolean;
    message: string;
  }> {
    return this.request(`/config/smtp/${configId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteSMTPConfig(configId: string): Promise<{ success: boolean; message: string }> {
    return this.request(`/config/smtp/${configId}`, {
      method: 'DELETE',
    });
  }

  async setDefaultSMTPConfig(configId: string): Promise<{ success: boolean; message: string }> {
    return this.request(`/config/smtp/${configId}/default`, {
      method: 'POST',
    });
  }

  async testSMTPConfig(config: { host: string; port: number; secure: boolean; user: string; pass: string }): Promise<{
    success: boolean;
    message: string;
  }> {
    return this.request('/config/smtp/test', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  // Email Campaign Methods
  async parseExcel(formData: FormData): Promise<{
    success: boolean;
    contacts: any[];
    totalCount: number;
    message?: string;
  }> {
    return this.request('/parse-excel', {
      method: 'POST',
      body: formData,
    });
  }

  async sendCampaign(formData: FormData): Promise<{
    success: boolean;
    message: string;
    contactCount: number;
    jobId?: string;
    batchMode?: boolean;
    scheduledMode?: boolean;
    scheduledTime?: string;
  }> {
    return this.request('/send', {
      method: 'POST',
      body: formData,
    });
  }

  // Batch Control Methods
  async getBatchStatus(): Promise<{ success: boolean; data: BatchStatus }> {
    return this.request('/batch-status', {
      method: 'GET',
    });
  }

  async pauseBatch(): Promise<{ success: boolean; message: string }> {
    return this.request('/batch-pause', {
      method: 'POST',
    });
  }

  async resumeBatch(): Promise<{ success: boolean; message: string }> {
    return this.request('/batch-resume', {
      method: 'POST',
    });
  }

  async cancelBatch(): Promise<{ success: boolean; message: string }> {
    return this.request('/batch-cancel', {
      method: 'DELETE',
    });
  }

  // Scheduled Jobs Methods
  async getScheduledJobs(): Promise<{ success: boolean; data: ScheduledJob[] }> {
    return this.request('/scheduled-jobs', {
      method: 'GET',
    });
  }

  async cancelScheduledJob(jobId: string): Promise<{ success: boolean; message: string }> {
    return this.request(`/scheduled-jobs/${jobId}`, {
      method: 'DELETE',
    });
  }

  // Dashboard Data Methods
  async getDashboardPollStatus(): Promise<{
    success: boolean;
    data: {
      pollNeeded: boolean;
      pollInterval: number;
      hasActiveBatch: boolean;
      hasScheduledJobs: boolean;
      hasRunningScheduledJobs: boolean;
      activeBatchCount: number;
      scheduledJobCount: number;
    };
  }> {
    return this.request('/dashboard/poll-status', {
      method: 'GET',
    });
  }

  async getDashboardData(): Promise<{
    success: boolean;
    data: {
      batch: BatchStatus | null;
      scheduledJobs: any[];
      timestamp: string;
    };
  }> {
    return this.request('/dashboard/data', {
      method: 'GET',
    });
  }

  // Analytics Reports Methods
  async getReports(): Promise<{
    success: boolean;
    data: {
      logs: EmailLog[];
      stats: EmailStats;
    };
  }> {
    return this.request('/report', {
      method: 'GET',
    });
  }

  async clearReports(): Promise<{ success: boolean; message: string }> {
    return this.request('/report/clear', {
      method: 'DELETE',
    });
  }

  // Export URLs
  getCSVExportUrl(): string {
    return `${API_BASE_URL}/report/export/csv`;
  }

  getJSONExportUrl(): string {
    return `${API_BASE_URL}/report/export/json`;
  }
}

export const api = new ApiClient();
