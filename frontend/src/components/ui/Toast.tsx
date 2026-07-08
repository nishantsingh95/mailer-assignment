// frontend/src/components/ui/Toast.tsx
import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  id: string;
  type: ToastType;
  message: string;
  onClose: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ id, type, message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id);
    }, 5000);
    return () => clearTimeout(timer);
  }, [id, onClose]);

  const icons = {
    success: <CheckCircle2 className="toast-icon" size={20} color="var(--success)" />,
    warning: <AlertTriangle className="toast-icon" size={20} color="var(--warning)" />,
    error: <XCircle className="toast-icon" size={20} color="var(--danger)" />,
    info: <Info className="toast-icon" size={20} color="var(--primary)" />,
  };

  return (
    <div className={`toast-item anim-slide-in-right toast-${type}`}>
      {icons[type]}
      <div className="toast-content">{message}</div>
      <button onClick={() => onClose(id)} className="toast-close-btn">
        <X size={16} />
      </button>
      
      <style>{`
        .toast-item {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 320px;
          max-width: 450px;
          background: var(--bg-sidebar);
          border: 1px solid var(--border-color);
          box-shadow: var(--shadow-lg);
          padding: 16px;
          border-radius: var(--radius-md);
          pointer-events: auto;
          position: relative;
          overflow: hidden;
        }
        
        .toast-item::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 4px;
        }
        
        .toast-success::before { background: var(--success); }
        .toast-warning::before { background: var(--warning); }
        .toast-error::before { background: var(--danger); }
        .toast-info::before { background: var(--primary); }

        .toast-content {
          font-family: var(--font-sans);
          font-size: 14px;
          font-weight: 500;
          color: var(--text-heading);
          flex: 1;
          line-height: 1.4;
        }

        .toast-close-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 4px;
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background var(--transition-fast), color var(--transition-fast);
        }
        
        .toast-close-btn:hover {
          background: var(--border-color);
          color: var(--text-heading);
        }
      `}</style>
    </div>
  );
};
