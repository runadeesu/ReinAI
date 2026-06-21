import React from 'react';

const isElectron = typeof window !== 'undefined' && window.reinai !== undefined;

export function TitleBar() {
  return (
    <div className="titlebar">
      <div className="titlebar-title">
        <div className="logo">R</div>
        <span>ReinAI</span>
      </div>
      {isElectron && (
        <div className="titlebar-controls">
          <button className="titlebar-btn" onClick={() => window.reinai.window.minimize()}>
            &#x2500;
          </button>
          <button className="titlebar-btn" onClick={() => window.reinai.window.maximize()}>
            &#x25A1;
          </button>
          <button className="titlebar-btn close" onClick={() => window.reinai.window.close()}>
            &#x2715;
          </button>
        </div>
      )}
    </div>
  );
}
