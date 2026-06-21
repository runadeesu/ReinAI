import React, { useState, useEffect } from 'react';
import { initOpenAI } from '../utils/openai';
import { initFirebase } from '../utils/firebase';

const isElectron = typeof window !== 'undefined' && window.reinai !== undefined;

interface SettingsViewProps {
  onApiKeySet: () => void;
  onFirebaseConfigured: () => void;
}

export function SettingsView({ onApiKeySet, onFirebaseConfigured }: SettingsViewProps) {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o');
  const [fbApiKey, setFbApiKey] = useState('');
  const [fbAuthDomain, setFbAuthDomain] = useState('');
  const [fbProjectId, setFbProjectId] = useState('');
  const [saved, setSaved] = useState(false);
  const [fbSaved, setFbSaved] = useState(false);

  useEffect(() => {
    if (!isElectron) return;
    const load = async () => {
      const key = await window.reinai.getSetting('openai_api_key');
      if (key) setApiKey(key);
      const m = await window.reinai.getSetting('openai_model');
      if (m) setModel(m);

      const fbConfig = await window.reinai.getSetting('firebase_config');
      if (fbConfig) {
        try {
          const config = JSON.parse(fbConfig);
          setFbApiKey(config.apiKey || '');
          setFbAuthDomain(config.authDomain || '');
          setFbProjectId(config.projectId || '');
        } catch { /* empty */ }
      }
    };
    load();
  }, []);

  const handleSaveOpenAI = async () => {
    if (!isElectron) return;
    await window.reinai.setSetting('openai_api_key', apiKey);
    await window.reinai.setSetting('openai_model', model);
    if (apiKey) {
      initOpenAI(apiKey);
      onApiKeySet();
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSaveFirebase = async () => {
    if (!isElectron) return;
    const config = {
      apiKey: fbApiKey,
      authDomain: fbAuthDomain,
      projectId: fbProjectId,
      storageBucket: '',
      messagingSenderId: '',
      appId: '',
    };
    await window.reinai.setSetting('firebase_config', JSON.stringify(config));
    if (fbApiKey) {
      initFirebase(config);
      onFirebaseConfigured();
    }
    setFbSaved(true);
    setTimeout(() => setFbSaved(false), 2000);
  };

  return (
    <div className="settings-container">
      <h2 className="settings-title">Settings</h2>

      <div className="settings-section">
        <h3>OpenAI API Configuration</h3>
        <div className="settings-row">
          <label>API Key</label>
          <input
            className="form-input"
            type="password"
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder="sk-..."
          />
        </div>
        <div className="settings-row">
          <label>Model</label>
          <select
            className="form-input"
            value={model}
            onChange={e => setModel(e.target.value)}
            style={{ cursor: 'pointer' }}
          >
            <option value="gpt-4o">GPT-4o (Recommended)</option>
            <option value="gpt-4o-mini">GPT-4o Mini (Faster)</option>
            <option value="gpt-4-turbo">GPT-4 Turbo</option>
            <option value="o1-preview">o1-preview (Advanced Reasoning)</option>
            <option value="o1-mini">o1-mini</option>
          </select>
        </div>
        <button className="settings-save-btn" onClick={handleSaveOpenAI}>
          {saved ? 'Saved!' : 'Save API Settings'}
        </button>
      </div>

      <div className="settings-section">
        <h3>Firebase Authentication (Optional)</h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
          Configure Firebase for user authentication. Leave empty to skip auth.
        </p>
        <div className="settings-row">
          <label>API Key</label>
          <input
            className="form-input"
            type="text"
            value={fbApiKey}
            onChange={e => setFbApiKey(e.target.value)}
            placeholder="AIza..."
          />
        </div>
        <div className="settings-row">
          <label>Auth Domain</label>
          <input
            className="form-input"
            type="text"
            value={fbAuthDomain}
            onChange={e => setFbAuthDomain(e.target.value)}
            placeholder="your-app.firebaseapp.com"
          />
        </div>
        <div className="settings-row">
          <label>Project ID</label>
          <input
            className="form-input"
            type="text"
            value={fbProjectId}
            onChange={e => setFbProjectId(e.target.value)}
            placeholder="your-project-id"
          />
        </div>
        <button className="settings-save-btn" onClick={handleSaveFirebase}>
          {fbSaved ? 'Saved!' : 'Save Firebase Settings'}
        </button>
      </div>
    </div>
  );
}
