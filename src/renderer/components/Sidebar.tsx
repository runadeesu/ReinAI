import React, { useState } from 'react';
import type { Project, Chat } from '../types';
import type { User } from 'firebase/auth';

interface SidebarProps {
  projects: Project[];
  activeProject: Project | null;
  chats: Chat[];
  activeChat: Chat | null;
  onSelectProject: (project: Project) => void;
  onSelectChat: (chat: Chat) => void;
  onCreateProject: (name: string) => void;
  onDeleteProject: (id: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onCreateChat: (title: string) => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onNavigate: (view: 'chat' | 'settings' | 'templates') => void;
  currentView: string;
  user: User | null;
  onLogout: () => void;
}

export function Sidebar({
  projects, activeProject, chats, activeChat,
  onSelectProject, onSelectChat,
  onCreateProject, onDeleteProject, onRenameProject,
  onCreateChat, onDeleteChat, onRenameChat,
  onNavigate, currentView, user, onLogout,
}: SidebarProps) {
  const [tab, setTab] = useState<'projects' | 'chats'>('projects');
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleCreateProject = () => {
    if (newProjectName.trim()) {
      onCreateProject(newProjectName.trim());
      setNewProjectName('');
      setShowNewProject(false);
    }
  };

  const handleStartRename = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const handleConfirmRename = (type: 'project' | 'chat') => {
    if (editingId && editName.trim()) {
      if (type === 'project') {
        onRenameProject(editingId, editName.trim());
      } else {
        onRenameChat(editingId, editName.trim());
      }
    }
    setEditingId(null);
    setEditName('');
  };

  return (
    <div className="sidebar">
      {/* Navigation tabs */}
      <div className="sidebar-tabs">
        <button
          className={`sidebar-tab ${tab === 'projects' ? 'active' : ''}`}
          onClick={() => setTab('projects')}
        >
          Projects
        </button>
        <button
          className={`sidebar-tab ${tab === 'chats' ? 'active' : ''}`}
          onClick={() => { setTab('chats'); }}
        >
          Chats
        </button>
      </div>

      <div className="sidebar-section">
        {tab === 'projects' && (
          <>
            <div style={{ marginBottom: 8 }}>
              {showNewProject ? (
                <div style={{ display: 'flex', gap: 4 }}>
                  <input
                    className="form-input"
                    style={{ flex: 1, padding: '6px 10px', fontSize: 13 }}
                    placeholder="Project name..."
                    value={newProjectName}
                    onChange={e => setNewProjectName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleCreateProject()}
                    autoFocus
                  />
                  <button className="modal-btn primary" style={{ padding: '6px 10px', fontSize: 12 }} onClick={handleCreateProject}>+</button>
                  <button className="modal-btn secondary" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => setShowNewProject(false)}>x</button>
                </div>
              ) : (
                <button className="new-btn" onClick={() => setShowNewProject(true)}>
                  + New Project
                </button>
              )}
            </div>

            {projects.map(project => (
              <div key={project.id}>
                <button
                  className={`sidebar-item ${activeProject?.id === project.id ? 'active' : ''}`}
                  onClick={() => onSelectProject(project)}
                >
                  <span className="sidebar-item-icon">{activeProject?.id === project.id ? '\u{1F4C2}' : '\u{1F4C1}'}</span>
                  {editingId === project.id ? (
                    <input
                      className="form-input"
                      style={{ flex: 1, padding: '2px 6px', fontSize: 13 }}
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') handleConfirmRename('project'); if (e.key === 'Escape') setEditingId(null); }}
                      onClick={e => e.stopPropagation()}
                      autoFocus
                    />
                  ) : (
                    <span className="sidebar-item-text">{project.name}</span>
                  )}
                  <span className="sidebar-item-actions">
                    <button className="sidebar-action-btn" onClick={e => { e.stopPropagation(); handleStartRename(project.id, project.name); }} title="Rename">
                      &#9998;
                    </button>
                    <button className="sidebar-action-btn delete" onClick={e => { e.stopPropagation(); onDeleteProject(project.id); }} title="Delete">
                      &#128465;
                    </button>
                  </span>
                </button>
              </div>
            ))}

            {projects.length === 0 && (
              <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                Create a project to get started
              </div>
            )}
          </>
        )}

        {tab === 'chats' && (
          <>
            {activeProject ? (
              <>
                <div style={{ marginBottom: 8 }}>
                  <button className="new-btn" onClick={() => onCreateChat('New Chat')}>
                    + New Chat
                  </button>
                </div>
                <div style={{ padding: '4px 8px', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                  {activeProject.name}
                </div>
                {chats.map(chat => (
                  <button
                    key={chat.id}
                    className={`sidebar-item ${activeChat?.id === chat.id ? 'active' : ''}`}
                    onClick={() => onSelectChat(chat)}
                  >
                    <span className="sidebar-item-icon">{'\u{1F4AC}'}</span>
                    {editingId === chat.id ? (
                      <input
                        className="form-input"
                        style={{ flex: 1, padding: '2px 6px', fontSize: 13 }}
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') handleConfirmRename('chat'); if (e.key === 'Escape') setEditingId(null); }}
                        onClick={e => e.stopPropagation()}
                        autoFocus
                      />
                    ) : (
                      <span className="sidebar-item-text">{chat.title}</span>
                    )}
                    <span className="sidebar-item-actions">
                      <button className="sidebar-action-btn" onClick={e => { e.stopPropagation(); handleStartRename(chat.id, chat.title); }} title="Rename">
                        &#9998;
                      </button>
                      <button className="sidebar-action-btn delete" onClick={e => { e.stopPropagation(); onDeleteChat(chat.id); }} title="Delete">
                        &#128465;
                      </button>
                    </span>
                  </button>
                ))}
                {chats.length === 0 && (
                  <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No chats yet. Create one!
                  </div>
                )}
              </>
            ) : (
              <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                Select a project first
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom navigation */}
      <div style={{ borderTop: '1px solid var(--border)', padding: 8 }}>
        <button
          className={`sidebar-item ${currentView === 'templates' ? 'active' : ''}`}
          onClick={() => onNavigate('templates')}
        >
          <span className="sidebar-item-icon">{'\u{1F4DD}'}</span>
          <span className="sidebar-item-text">Templates</span>
        </button>
        <button
          className={`sidebar-item ${currentView === 'settings' ? 'active' : ''}`}
          onClick={() => onNavigate('settings')}
        >
          <span className="sidebar-item-icon">{'\u2699'}</span>
          <span className="sidebar-item-text">Settings</span>
        </button>
        {user && (
          <button className="sidebar-item" onClick={onLogout}>
            <span className="sidebar-item-icon">{'\u{1F6AA}'}</span>
            <span className="sidebar-item-text">Logout ({user.email?.split('@')[0]})</span>
          </button>
        )}
      </div>
    </div>
  );
}
