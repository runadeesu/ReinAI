import React, { useState } from 'react';
import type { Template } from '../types';

const isElectron = typeof window !== 'undefined' && window.reinai !== undefined;

interface TemplatesViewProps {
  templates: Template[];
  onReload: () => void;
  onSelect: (template: Template) => void;
}

export function TemplatesView({ templates, onReload, onSelect }: TemplatesViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!isElectron || !name.trim() || !content.trim()) return;
    await window.reinai.createTemplate(name.trim(), content.trim(), category);
    setName('');
    setContent('');
    setCategory('general');
    setShowCreate(false);
    onReload();
  };

  const handleUpdate = async () => {
    if (!isElectron || !editingId || !name.trim() || !content.trim()) return;
    await window.reinai.updateTemplate(editingId, name.trim(), content.trim(), category);
    setEditingId(null);
    setName('');
    setContent('');
    setCategory('general');
    onReload();
  };

  const handleDelete = async (id: string) => {
    if (!isElectron) return;
    await window.reinai.deleteTemplate(id);
    onReload();
  };

  const startEdit = (template: Template) => {
    setEditingId(template.id);
    setName(template.name);
    setContent(template.content);
    setCategory(template.category);
    setShowCreate(true);
  };

  const categories = ['general', 'code-review', 'generation', 'debugging', 'refactoring', 'documentation'];

  return (
    <div className="templates-container">
      <div className="templates-header">
        <h2 className="settings-title" style={{ marginBottom: 0 }}>Prompt Templates</h2>
        <button
          className="new-btn"
          style={{ width: 'auto', padding: '8px 16px' }}
          onClick={() => {
            setShowCreate(true);
            setEditingId(null);
            setName('');
            setContent('');
            setCategory('general');
          }}
        >
          + New Template
        </button>
      </div>

      {showCreate && (
        <div className="settings-section" style={{ marginBottom: 20 }}>
          <h3>{editingId ? 'Edit Template' : 'Create Template'}</h3>
          <div className="settings-row">
            <label>Name</label>
            <input
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Template name"
            />
          </div>
          <div className="settings-row">
            <label>Category</label>
            <select
              className="form-input"
              value={category}
              onChange={e => setCategory(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="settings-row">
            <label>Prompt Content</label>
            <textarea
              className="edit-textarea"
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Enter your prompt template..."
              style={{ minHeight: 120 }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="settings-save-btn" onClick={editingId ? handleUpdate : handleCreate}>
              {editingId ? 'Update' : 'Create'}
            </button>
            <button
              className="modal-btn secondary"
              onClick={() => { setShowCreate(false); setEditingId(null); }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="templates-grid">
        {templates.map(template => (
          <div key={template.id} className="template-card" onClick={() => onSelect(template)}>
            <div className="template-card-header">
              <span className="template-card-name">{template.name}</span>
              <span className="template-card-category">{template.category}</span>
            </div>
            <div className="template-card-content">{template.content}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button
                className="code-btn"
                style={{ fontSize: 11 }}
                onClick={e => { e.stopPropagation(); startEdit(template); }}
              >
                Edit
              </button>
              <button
                className="code-btn"
                style={{ fontSize: 11, color: 'var(--error)' }}
                onClick={e => { e.stopPropagation(); handleDelete(template.id); }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {templates.length === 0 && !showCreate && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          <p style={{ fontSize: 16, marginBottom: 8 }}>No templates yet</p>
          <p style={{ fontSize: 13 }}>Create templates to quickly reuse your favorite prompts</p>
        </div>
      )}
    </div>
  );
}
