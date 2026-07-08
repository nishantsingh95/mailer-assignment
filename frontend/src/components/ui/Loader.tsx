// frontend/src/components/ui/Loader.tsx
import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoaderProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  fullPage?: boolean;
}

export const Loader: React.FC<LoaderProps> = ({ message = 'Loading...', size = 'md', fullPage = false }) => {
  const pixelSizes = {
    sm: 24,
    md: 40,
    lg: 64,
  };

  const loaderContent = (
    <div className="loader-content-wrapper">
      <Loader2 className="loader-spinner" size={pixelSizes[size]} color="var(--primary)" />
      {message && <div className="loader-message">{message}</div>}
      
      <style>{`
        .loader-content-wrapper {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 20px;
        }

        .loader-spinner {
          animation: spin 1s linear infinite;
        }

        .loader-message {
          font-family: var(--font-sans);
          font-size: 14px;
          font-weight: 500;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );

  if (fullPage) {
    return (
      <div className="loader-fullpage-overlay anim-fade">
        {loaderContent}
        <style>{`
          .loader-fullpage-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(9, 10, 15, 0.45);
            backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 200;
          }
        `}</style>
      </div>
    );
  }

  return loaderContent;
};
