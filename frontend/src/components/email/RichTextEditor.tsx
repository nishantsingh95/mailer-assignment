// frontend/src/components/email/RichTextEditor.tsx
import React, { useRef, useEffect, useState } from 'react';
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Heading1, Heading2, FileCode } from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [showCode, setShowCode] = useState(false);
  const [htmlContent, setHtmlContent] = useState(value);

  // Sync initial value or template loads
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
      setHtmlContent(value);
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      setHtmlContent(html);
      onChange(html);
    }
  };

  const executeCommand = (command: string, value: string = '') => {
    document.execCommand(command, false, value);
    handleInput();
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  const insertPlaceholder = (placeholder: string) => {
    // Insert text at cursor position in contentEditable
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      
      // Ensure cursor is inside the editor
      const isInsideEditor = editorRef.current?.contains(range.commonAncestorContainer);
      
      if (isInsideEditor) {
        range.deleteContents();
        const textNode = document.createTextNode(placeholder);
        range.insertNode(textNode);
        
        // Move cursor after the inserted text
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        // Fallback: append to end
        if (editorRef.current) {
          editorRef.current.innerHTML += placeholder;
        }
      }
    } else {
      if (editorRef.current) {
        editorRef.current.innerHTML += placeholder;
      }
    }
    handleInput();
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setHtmlContent(text);
    onChange(text);
  };

  return (
    <div className="editor-wrapper glass-card">
      <div className="editor-toolbar">
        <div className="toolbar-group">
          <button type="button" onClick={() => executeCommand('bold')} className="toolbar-btn" title="Bold">
            <Bold size={16} />
          </button>
          <button type="button" onClick={() => executeCommand('italic')} className="toolbar-btn" title="Italic">
            <Italic size={16} />
          </button>
          <button type="button" onClick={() => executeCommand('underline')} className="toolbar-btn" title="Underline">
            <Underline size={16} />
          </button>
        </div>

        <div className="toolbar-divider"></div>

        <div className="toolbar-group">
          <button type="button" onClick={() => executeCommand('formatBlock', '<h1>')} className="toolbar-btn" title="Heading 1">
            <Heading1 size={16} />
          </button>
          <button type="button" onClick={() => executeCommand('formatBlock', '<h2>')} className="toolbar-btn" title="Heading 2">
            <Heading2 size={16} />
          </button>
          <button type="button" onClick={() => executeCommand('formatBlock', '<p>')} className="toolbar-btn" title="Paragraph" style={{fontWeight: 'bold', fontSize: '12px'}}>
            P
          </button>
        </div>

        <div className="toolbar-divider"></div>

        <div className="toolbar-group">
          <button type="button" onClick={() => executeCommand('justifyLeft')} className="toolbar-btn" title="Align Left">
            <AlignLeft size={16} />
          </button>
          <button type="button" onClick={() => executeCommand('justifyCenter')} className="toolbar-btn" title="Align Center">
            <AlignCenter size={16} />
          </button>
          <button type="button" onClick={() => executeCommand('justifyRight')} className="toolbar-btn" title="Align Right">
            <AlignRight size={16} />
          </button>
        </div>

        <div className="toolbar-divider"></div>

        <div className="toolbar-group">
          <button type="button" onClick={() => setShowCode(!showCode)} className={`toolbar-btn ${showCode ? 'active' : ''}`} title="Source Code">
            <FileCode size={16} />
          </button>
        </div>
      </div>

      {/* Placeholders bar */}
      <div className="placeholder-bar">
        <span className="placeholder-label">Variables:</span>
        <button type="button" onClick={() => insertPlaceholder('{{FirstName}}')} className="placeholder-chip">
          + First Name
        </button>
        <button type="button" onClick={() => insertPlaceholder('{{LastName}}')} className="placeholder-chip">
          + Last Name
        </button>
        <button type="button" onClick={() => insertPlaceholder('{{Company}}')} className="placeholder-chip">
          + Company
        </button>
        <button type="button" onClick={() => insertPlaceholder('{{Email}}')} className="placeholder-chip">
          + Email
        </button>
        <button type="button" onClick={() => insertPlaceholder('{{Subject}}')} className="placeholder-chip">
          + Subject
        </button>
      </div>

      <div className="editor-container">
        {showCode ? (
          <textarea
            value={htmlContent}
            onChange={handleCodeChange}
            className="editor-textarea"
            placeholder="Type HTML here..."
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            onInput={handleInput}
            className="editor-editable"
            data-placeholder="Write your email campaign content here... Select text to apply formatting."
          />
        )}
      </div>

      <style>{`
        .editor-wrapper {
          padding: 0 !important;
          overflow: hidden;
          border-radius: var(--radius-md);
          display: flex;
          flex-direction: column;
        }

        .editor-toolbar {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 8px 16px;
          background: var(--editor-toolbar-bg);
          border-bottom: 1px solid var(--border-color);
          flex-wrap: wrap;
        }

        .toolbar-group {
          display: flex;
          align-items: center;
          gap: 2px;
        }

        .toolbar-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          padding: 8px;
          border-radius: var(--radius-sm);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all var(--transition-fast);
        }

        .toolbar-btn:hover {
          background: var(--border-color);
          color: var(--text-heading);
        }

        .toolbar-btn.active {
          background: var(--primary-light);
          color: var(--primary);
        }

        .toolbar-divider {
          width: 1px;
          height: 18px;
          background: var(--border-color);
          margin: 0 8px;
        }

        .placeholder-bar {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: rgba(255, 255, 255, 0.01);
          border-bottom: 1px solid var(--border-color);
          flex-wrap: wrap;
        }

        .placeholder-label {
          font-family: var(--font-sans);
          font-size: 12px;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .placeholder-chip {
          background: var(--primary-light);
          border: 1px solid rgba(99, 102, 241, 0.2);
          color: var(--primary);
          padding: 4px 10px;
          border-radius: var(--radius-full);
          font-family: var(--font-sans);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .placeholder-chip:hover {
          background: var(--primary);
          color: #ffffff;
          box-shadow: 0 2px 4px rgba(99, 102, 241, 0.2);
        }

        .editor-container {
          flex: 1;
          display: flex;
          min-height: 250px;
        }

        .editor-editable, .editor-textarea {
          width: 100%;
          min-height: 250px;
          max-height: 450px;
          overflow-y: auto;
          padding: 16px;
          font-family: var(--font-sans);
          font-size: 15px;
          color: var(--text-main);
          outline: none;
          background: var(--editor-bg);
          border: none;
          line-height: 1.6;
        }

        .editor-textarea {
          font-family: 'Courier New', Courier, monospace;
          font-size: 14px;
          resize: vertical;
        }

        .editor-editable:empty:before {
          content: attr(data-placeholder);
          color: var(--text-muted);
          font-style: italic;
        }
      `}</style>
    </div>
  );
};
