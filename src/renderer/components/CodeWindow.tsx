import React, { useState } from 'react';
import hljs from 'highlight.js';
import type { CodeBlock } from '../types';

interface CodeWindowProps {
  block: CodeBlock;
  onClose: () => void;
}

export function CodeWindow({ block, onClose }: CodeWindowProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getHighlightedCode = () => {
    try {
      if (block.language && block.language !== 'plaintext') {
        const result = hljs.highlight(block.code, { language: block.language, ignoreIllegals: true });
        return result.value;
      }
      return hljs.highlightAuto(block.code).value;
    } catch {
      return block.code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
  };

  const lines = block.code.split('\n');

  return (
    <>
      <div className="code-window-overlay" onClick={onClose} />
      <div className="code-window">
        <div className="code-window-header">
          <div className="code-window-title">
            <span style={{ color: 'var(--accent)' }}>{'\u{1F4C4}'}</span>
            {block.filename || `${block.language} code`}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className={`code-btn ${copied ? 'copied' : ''}`} onClick={handleCopy}>
              {copied ? 'Copied!' : 'Copy All'}
            </button>
            <button className="code-btn" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="code-window-body">
          <div style={{ display: 'flex' }}>
            <div style={{
              paddingRight: 16,
              color: 'var(--text-muted)',
              userSelect: 'none',
              textAlign: 'right',
              opacity: 0.5,
              borderRight: '1px solid var(--border)',
              marginRight: 16,
            }}>
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <pre
              style={{ flex: 1, margin: 0, whiteSpace: 'pre' }}
              dangerouslySetInnerHTML={{ __html: getHighlightedCode() }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
