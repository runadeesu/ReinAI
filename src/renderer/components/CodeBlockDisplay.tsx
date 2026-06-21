import React, { useState } from 'react';
import hljs from 'highlight.js';
import type { CodeBlock } from '../types';

interface CodeBlockDisplayProps {
  block: CodeBlock;
  onOpenWindow: () => void;
}

export function CodeBlockDisplay({ block, onOpenWindow }: CodeBlockDisplayProps) {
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
      const result = hljs.highlightAuto(block.code);
      return result.value;
    } catch {
      return escapeHtml(block.code);
    }
  };

  const escapeHtml = (text: string) => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <span className="code-block-lang">
          {block.filename || block.language}
        </span>
        <div className="code-block-actions">
          <button className={`code-btn ${copied ? 'copied' : ''}`} onClick={handleCopy}>
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button className="code-btn" onClick={onOpenWindow}>
            Open
          </button>
        </div>
      </div>
      <div className="code-block-content">
        <pre dangerouslySetInnerHTML={{ __html: getHighlightedCode() }} />
      </div>
    </div>
  );
}
