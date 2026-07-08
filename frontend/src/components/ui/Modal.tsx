// frontend/src/components/ui/Modal.tsx
import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop anim-fade">
      <div className={`modal-container anim-slide-up modal-size-${size}`}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button onClick={onClose} className="modal-close-btn">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {children}
        </div>
      </div>

      <style>{`
        .modal-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(9, 10, 15, 0.65);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          z-index: 100;
        }

        .modal-container {
          background: var(--bg-sidebar);
          border: 1px solid var(--border-color);
          box-shadow: var(--shadow-xl);
          border-radius: var(--radius-md);
          display: flex;
          flex-direction: column;
          max-height: 90vh;
          width: 100%;
          overflow: hidden;
          transition: background-color var(--transition-normal);
        }

        .modal-size-sm { max-width: 440px; }
        .modal-size-md { max-width: 640px; }
        .modal-size-lg { max-width: 900px; }
        .modal-size-xl { max-width: 1100px; }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border-color);
        }

        .modal-title {
          font-family: var(--font-heading);
          font-size: 18px;
          font-weight: 600;
          color: var(--text-heading);
        }

        .modal-close-btn {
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

        .modal-close-btn:hover {
          background: var(--border-color);
          color: var(--text-heading);
        }

        .modal-body {
          padding: 24px;
          overflow-y: auto;
          flex: 1;
        }
      `}</style>
    </div>
  );
};
