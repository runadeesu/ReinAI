import React, { useState, useEffect } from 'react';
import { initOpenAI, initGemini, setProvider } from '../utils/openai';
import { initFirebase } from '../utils/firebase';

const isElectron = typeof window !== 'undefined' && window.reinai !== undefined;

interface SettingsViewProps {
  onApiKeySet: () => void;
  onFirebaseConfigured: () => void;
}

export function SettingsView({ onApiKeySet, onFirebaseConfigured }: SettingsViewProps) {
  const [provider, setProviderState] = useState<'gemini' | 'openai'>('gemini');
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-2.0-flash');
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
      const p = await window.reinai.getSetting('ai_provider');
      if (p === 'openai' || p === 'gemini') setProviderState(p);

      const gKey = await window.reinai.getSetting('gemini_api_key');
      if (gKey) setGeminiKey(gKey);
      const gModel = await window.reinai.getSetting('gemini_model');
      if (gModel) setGeminiModel(gModel);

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

  const handleSaveAI = async () => {
    if (!isElectron) return;
    await window.reinai.setSetting('ai_provider', provider);
    setProvider(provider);

    if (provider === 'gemini') {
      await window.reinai.setSetting('gemini_api_key', geminiKey);
      await window.reinai.setSetting('gemini_model', geminiModel);
      if (geminiKey) {
        initGemini(geminiKey);
        onApiKeySet();
      }
    } else {
      await window.reinai.setSetting('openai_api_key', apiKey);
      await window.reinai.setSetting('openai_model', model);
      if (apiKey) {
        initOpenAI(apiKey);
        onApiKeySet();
      }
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
      <h2 className="settings-title">設定</h2>

      <div className="settings-section">
        <h3>AI設定</h3>

        <div className="settings-row">
          <label>AIプロバイダー</label>
          <select
            className="form-input"
            value={provider}
            onChange={e => setProviderState(e.target.value as 'gemini' | 'openai')}
            style={{ cursor: 'pointer' }}
          >
            <option value="gemini">Google Gemini（無料）</option>
            <option value="openai">OpenAI（有料）</option>
          </select>
        </div>

        {provider === 'gemini' ? (
          <>
            <div className="settings-row">
              <label>Gemini APIキー</label>
              <input
                className="form-input"
                type="password"
                value={geminiKey}
                onChange={e => setGeminiKey(e.target.value)}
                placeholder="AIza..."
              />
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                無料で取得: <a href="#" onClick={(e) => { e.preventDefault(); window.reinai?.openExternal('https://aistudio.google.com/apikey'); }} style={{ color: 'var(--accent)' }}>Google AI Studio</a>
              </p>
            </div>
            <div className="settings-row">
              <label>モデル</label>
              <select
                className="form-input"
                value={geminiModel}
                onChange={e => setGeminiModel(e.target.value)}
                style={{ cursor: 'pointer' }}
              >
                <option value="gemini-2.0-flash">Gemini 2.0 Flash（おすすめ・無料）</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash（高速・無料）</option>
                <option value="gemini-1.5-pro">Gemini 1.5 Pro（高性能・無料）</option>
              </select>
            </div>
          </>
        ) : (
          <>
            <div className="settings-row">
              <label>OpenAI APIキー</label>
              <input
                className="form-input"
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk-..."
              />
            </div>
            <div className="settings-row">
              <label>モデル</label>
              <select
                className="form-input"
                value={model}
                onChange={e => setModel(e.target.value)}
                style={{ cursor: 'pointer' }}
              >
                <option value="gpt-4o">GPT-4o（おすすめ）</option>
                <option value="gpt-4o-mini">GPT-4o Mini（高速）</option>
                <option value="gpt-4-turbo">GPT-4 Turbo</option>
                <option value="o1-preview">o1-preview（高度な推論）</option>
                <option value="o1-mini">o1-mini</option>
              </select>
            </div>
          </>
        )}

        <button className="settings-save-btn" onClick={handleSaveAI}>
          {saved ? '保存しました！' : 'AI設定を保存'}
        </button>
      </div>

      <div className="settings-section">
        <h3>Firebase認証（オプション）</h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
          Firebaseでユーザー認証を設定。空欄のままで認証をスキップ。
        </p>
        <div className="settings-row">
          <label>APIキー</label>
          <input
            className="form-input"
            type="text"
            value={fbApiKey}
            onChange={e => setFbApiKey(e.target.value)}
            placeholder="AIza..."
          />
        </div>
        <div className="settings-row">
          <label>認証ドメイン</label>
          <input
            className="form-input"
            type="text"
            value={fbAuthDomain}
            onChange={e => setFbAuthDomain(e.target.value)}
            placeholder="your-app.firebaseapp.com"
          />
        </div>
        <div className="settings-row">
          <label>プロジェクトID</label>
          <input
            className="form-input"
            type="text"
            value={fbProjectId}
            onChange={e => setFbProjectId(e.target.value)}
            placeholder="your-project-id"
          />
        </div>
        <button className="settings-save-btn" onClick={handleSaveFirebase}>
          {fbSaved ? '保存しました！' : 'Firebase設定を保存'}
        </button>
      </div>
    </div>
  );
}
