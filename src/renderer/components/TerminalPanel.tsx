import React, { useState, useRef, useEffect } from 'react';

interface TerminalPanelProps {
  onExecute: (command: string) => Promise<{ stdout: string; stderr: string; exitCode: number } | undefined>;
}

interface TerminalLine {
  type: 'command' | 'output' | 'error';
  content: string;
}

export function TerminalPanel({ onExecute }: TerminalPanelProps) {
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [input, setInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo(0, bodyRef.current.scrollHeight);
  }, [lines]);

  const handleExecute = async () => {
    if (!input.trim() || isRunning) return;

    const cmd = input.trim();
    setHistory(prev => [cmd, ...prev]);
    setHistoryIndex(-1);
    setInput('');
    setIsRunning(true);

    setLines(prev => [...prev, { type: 'command', content: `$ ${cmd}` }]);

    const result = await onExecute(cmd);
    if (result) {
      if (result.stdout) {
        setLines(prev => [...prev, { type: 'output', content: result.stdout }]);
      }
      if (result.stderr) {
        setLines(prev => [...prev, { type: 'error', content: result.stderr }]);
      }
      if (result.exitCode !== 0) {
        setLines(prev => [...prev, { type: 'error', content: `Exit code: ${result.exitCode}` }]);
      }
    }

    setIsRunning(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleExecute();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const newIndex = Math.min(historyIndex + 1, history.length - 1);
        setHistoryIndex(newIndex);
        setInput(history[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(history[newIndex]);
      } else {
        setHistoryIndex(-1);
        setInput('');
      }
    }
  };

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <span className="terminal-title">
          {'>_'} Terminal (Codex Mode)
        </span>
        <button
          className="code-btn"
          onClick={() => setLines([])}
          style={{ fontSize: 11 }}
        >
          Clear
        </button>
      </div>
      <div className="terminal-body" ref={bodyRef} onClick={() => inputRef.current?.focus()}>
        {lines.map((line, i) => (
          <div key={i} style={{
            color: line.type === 'error' ? 'var(--error)' :
                   line.type === 'command' ? 'var(--success)' : '#e0e0e0',
            marginBottom: 2,
          }}>
            {line.content}
          </div>
        ))}
      </div>
      <div className="terminal-input-line">
        <span className="terminal-prompt">$</span>
        <input
          ref={inputRef}
          className="terminal-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isRunning ? 'Running...' : 'Enter command...'}
          disabled={isRunning}
          autoFocus
        />
        {isRunning && <div className="loading-spinner" style={{ width: 14, height: 14 }} />}
      </div>
    </div>
  );
}
