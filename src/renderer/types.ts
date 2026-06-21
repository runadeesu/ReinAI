export interface Project {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Chat {
  id: string;
  project_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
}

export interface Template {
  id: string;
  name: string;
  content: string;
  category: string;
  created_at: string;
}

export interface FileReadResult {
  name: string;
  path: string;
  extension: string;
  size: number;
  content: string;
  type: 'text' | 'binary' | 'archive' | 'image';
  children?: FileReadResult[];
}

export interface CodeBlock {
  language: string;
  code: string;
  filename?: string;
}

export interface DiffData {
  oldCode: string;
  newCode: string;
  language: string;
  filename?: string;
}

declare global {
  interface Window {
    reinai: {
      window: {
        minimize: () => void;
        maximize: () => void;
        close: () => void;
      };
      getProjects: () => Promise<Project[]>;
      createProject: (name: string) => Promise<Project>;
      deleteProject: (id: string) => Promise<void>;
      renameProject: (id: string, name: string) => Promise<void>;
      getChats: (projectId: string) => Promise<Chat[]>;
      createChat: (projectId: string, title: string) => Promise<Chat>;
      deleteChat: (id: string) => Promise<void>;
      renameChat: (id: string, title: string) => Promise<void>;
      getMessages: (chatId: string) => Promise<ChatMessage[]>;
      addMessage: (chatId: string, role: string, content: string) => Promise<ChatMessage>;
      updateMessage: (id: string, content: string) => Promise<void>;
      deleteMessage: (id: string) => Promise<void>;
      getTemplates: () => Promise<Template[]>;
      createTemplate: (name: string, content: string, category: string) => Promise<Template>;
      deleteTemplate: (id: string) => Promise<void>;
      updateTemplate: (id: string, name: string, content: string, category: string) => Promise<void>;
      getSetting: (key: string) => Promise<string | null>;
      setSetting: (key: string, value: string) => Promise<void>;
      readFile: (filePath: string) => Promise<FileReadResult>;
      openFileDialog: () => Promise<FileReadResult[]>;
      createTerminal: () => Promise<string>;
      writeTerminal: (id: string, data: string) => Promise<void>;
      resizeTerminal: (id: string, cols: number, rows: number) => Promise<void>;
      disposeTerminal: (id: string) => Promise<void>;
      executeCommand: (command: string) => Promise<{ stdout: string; stderr: string; exitCode: number }>;
      onTerminalData: (callback: (id: string, data: string) => void) => () => void;
      openExternal: (url: string) => Promise<void>;
    };
  }
}
