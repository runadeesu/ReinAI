import React from 'react';

interface WelcomeScreenProps {
  onNewChat: () => void;
  onOpenSettings: () => void;
  onOpenTemplates: () => void;
  hasProject: boolean;
  apiKeySet: boolean;
}

export function WelcomeScreen({ onNewChat, onOpenSettings, onOpenTemplates, hasProject, apiKeySet }: WelcomeScreenProps) {
  return (
    <div className="welcome-screen">
      <div className="welcome-logo">ReinAI</div>
      <div className="welcome-subtitle">
        AI-powered code assistant specialized in code creation, modification, tool generation, and application development.
      </div>

      <div className="welcome-actions">
        {!apiKeySet && (
          <div className="welcome-action-card" onClick={onOpenSettings}>
            <div className="welcome-action-icon">{'\u2699'}</div>
            <div className="welcome-action-title">Setup API Key</div>
            <div className="welcome-action-desc">Configure OpenAI API to start chatting</div>
          </div>
        )}

        {hasProject && apiKeySet && (
          <div className="welcome-action-card" onClick={onNewChat}>
            <div className="welcome-action-icon">{'\u{1F4AC}'}</div>
            <div className="welcome-action-title">New Chat</div>
            <div className="welcome-action-desc">Start a new conversation with ReinAI</div>
          </div>
        )}

        {!hasProject && (
          <div className="welcome-action-card" style={{ cursor: 'default' }}>
            <div className="welcome-action-icon">{'\u{1F4C1}'}</div>
            <div className="welcome-action-title">Create Project</div>
            <div className="welcome-action-desc">Create a project from the sidebar to organize chats</div>
          </div>
        )}

        <div className="welcome-action-card" onClick={onOpenTemplates}>
          <div className="welcome-action-icon">{'\u{1F4DD}'}</div>
          <div className="welcome-action-title">Templates</div>
          <div className="welcome-action-desc">Save and reuse prompt templates</div>
        </div>

        <div className="welcome-action-card" onClick={onOpenSettings}>
          <div className="welcome-action-icon">{'\u{1F527}'}</div>
          <div className="welcome-action-title">Settings</div>
          <div className="welcome-action-desc">Configure AI model and preferences</div>
        </div>
      </div>

      <div style={{ marginTop: 40, color: 'var(--text-muted)', fontSize: 12 }}>
        <p>Supports all programming languages and file formats</p>
        <p style={{ marginTop: 4 }}>Built-in terminal for Codex-style PC operation</p>
      </div>
    </div>
  );
}
