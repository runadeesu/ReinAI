import React, { useState, useEffect, useCallback } from 'react';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { ChatView } from './components/ChatView';
import { SettingsView } from './components/SettingsView';
import { TemplatesView } from './components/TemplatesView';
import { AuthView } from './components/AuthView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { initFirebase, onAuthChange, logoutUser } from './utils/firebase';
import { initOpenAI, initGemini, setProvider } from './utils/openai';
import type { Project, Chat, Template } from './types';
import type { User } from 'firebase/auth';

type MainView = 'chat' | 'settings' | 'templates';

const isElectron = typeof window !== 'undefined' && window.reinai !== undefined;

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [skipAuth, setSkipAuth] = useState(false);
  const [mainView, setMainView] = useState<MainView>('chat');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [apiKeySet, setApiKeySet] = useState(false);
  const [firebaseConfigured, setFirebaseConfigured] = useState(false);

  // Initialize Firebase and check settings
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    const init = async () => {
      if (!isElectron) {
        setAuthChecked(true);
        return;
      }

      try {
        const fbConfig = await window.reinai.getSetting('firebase_config');
        if (fbConfig) {
          const config = JSON.parse(fbConfig);
          if (config.apiKey) {
            const auth = initFirebase(config);
            setFirebaseConfigured(true);
            if (auth) {
              unsubscribe = onAuthChange((u) => {
                setUser(u);
                setAuthChecked(true);
              });
              return;
            }
          }
        }
      } catch (e) {
        console.error('Firebase init error:', e);
      }
      setAuthChecked(true);
    };

    init();
    return () => { unsubscribe?.(); };
  }, []);

  // Load AI provider and API key
  useEffect(() => {
    if (!isElectron) return;
    const loadApiKey = async () => {
      const provider = await window.reinai.getSetting('ai_provider');
      if (provider === 'openai' || provider === 'gemini') {
        setProvider(provider);
      } else {
        setProvider('gemini');
      }

      if (provider === 'openai') {
        const apiKey = await window.reinai.getSetting('openai_api_key');
        if (apiKey) {
          initOpenAI(apiKey);
          setApiKeySet(true);
        }
      } else {
        const geminiKey = await window.reinai.getSetting('gemini_api_key');
        if (geminiKey) {
          initGemini(geminiKey);
          setApiKeySet(true);
        }
      }
    };
    loadApiKey();
  }, []);

  // Load projects
  const loadProjects = useCallback(async () => {
    if (!isElectron) return;
    const p = await window.reinai.getProjects();
    setProjects(p);
  }, []);

  useEffect(() => {
    if (authChecked && (user || skipAuth || !firebaseConfigured)) {
      loadProjects();
    }
  }, [authChecked, user, skipAuth, firebaseConfigured, loadProjects]);

  // Load chats when project changes
  useEffect(() => {
    if (!isElectron || !activeProject) {
      setChats([]);
      setActiveChat(null);
      return;
    }
    const loadChats = async () => {
      const c = await window.reinai.getChats(activeProject.id);
      setChats(c);
    };
    loadChats();
  }, [activeProject]);

  // Load templates
  const loadTemplates = useCallback(async () => {
    if (!isElectron) return;
    const t = await window.reinai.getTemplates();
    setTemplates(t);
  }, []);

  useEffect(() => {
    if (authChecked) loadTemplates();
  }, [authChecked, loadTemplates]);

  const handleCreateProject = async (name: string) => {
    if (!isElectron) return;
    const project = await window.reinai.createProject(name);
    setProjects(prev => [project, ...prev]);
    setActiveProject(project);
  };

  const handleDeleteProject = async (id: string) => {
    if (!isElectron) return;
    await window.reinai.deleteProject(id);
    setProjects(prev => prev.filter(p => p.id !== id));
    if (activeProject?.id === id) {
      setActiveProject(null);
      setActiveChat(null);
    }
  };

  const handleRenameProject = async (id: string, name: string) => {
    if (!isElectron) return;
    await window.reinai.renameProject(id, name);
    setProjects(prev => prev.map(p => p.id === id ? { ...p, name } : p));
    if (activeProject?.id === id) {
      setActiveProject(prev => prev ? { ...prev, name } : null);
    }
  };

  const handleCreateChat = async (title: string) => {
    if (!isElectron || !activeProject) return;
    const chat = await window.reinai.createChat(activeProject.id, title);
    setChats(prev => [chat, ...prev]);
    setActiveChat(chat);
    setMainView('chat');
  };

  const handleDeleteChat = async (id: string) => {
    if (!isElectron) return;
    await window.reinai.deleteChat(id);
    setChats(prev => prev.filter(c => c.id !== id));
    if (activeChat?.id === id) {
      setActiveChat(null);
    }
  };

  const handleRenameChat = async (id: string, title: string) => {
    if (!isElectron) return;
    await window.reinai.renameChat(id, title);
    setChats(prev => prev.map(c => c.id === id ? { ...c, title } : c));
    if (activeChat?.id === id) {
      setActiveChat(prev => prev ? { ...prev, title } : null);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      setUser(null);
    }
  };

  const handleTemplateSelect = (template: Template) => {
    setMainView('chat');
    // Template content will be passed to the chat input
    if (activeChat) {
      // Store in a way that ChatView can pick up
      window.dispatchEvent(new CustomEvent('template-selected', { detail: template }));
    }
  };

  // Show auth if Firebase is configured and user not logged in
  if (authChecked && firebaseConfigured && !user && !skipAuth) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <TitleBar />
        <AuthView onSkip={() => setSkipAuth(true)} />
      </div>
    );
  }

  if (!authChecked) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <TitleBar />
      <div className="app-layout">
        <Sidebar
          projects={projects}
          activeProject={activeProject}
          chats={chats}
          activeChat={activeChat}
          onSelectProject={setActiveProject}
          onSelectChat={(chat) => { setActiveChat(chat); setMainView('chat'); }}
          onCreateProject={handleCreateProject}
          onDeleteProject={handleDeleteProject}
          onRenameProject={handleRenameProject}
          onCreateChat={handleCreateChat}
          onDeleteChat={handleDeleteChat}
          onRenameChat={handleRenameChat}
          onNavigate={setMainView}
          currentView={mainView}
          user={user}
          onLogout={handleLogout}
        />
        <div className="main-content">
          {mainView === 'chat' && activeChat ? (
            <ChatView
              chat={activeChat}
              apiKeySet={apiKeySet}
              templates={templates}
            />
          ) : mainView === 'settings' ? (
            <SettingsView
              onApiKeySet={() => setApiKeySet(true)}
              onFirebaseConfigured={() => setFirebaseConfigured(true)}
            />
          ) : mainView === 'templates' ? (
            <TemplatesView
              templates={templates}
              onReload={loadTemplates}
              onSelect={handleTemplateSelect}
            />
          ) : (
            <WelcomeScreen
              onNewChat={() => {
                if (activeProject) {
                  handleCreateChat('\u65b0\u898f\u30c1\u30e3\u30c3\u30c8');
                }
              }}
              onOpenSettings={() => setMainView('settings')}
              onOpenTemplates={() => setMainView('templates')}
              hasProject={!!activeProject}
              apiKeySet={apiKeySet}
            />
          )}
        </div>
      </div>
    </div>
  );
}
