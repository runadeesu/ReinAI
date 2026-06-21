import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // Window controls
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },

  // Database - Projects
  getProjects: () => ipcRenderer.invoke('db:getProjects'),
  createProject: (name: string) => ipcRenderer.invoke('db:createProject', name),
  deleteProject: (id: string) => ipcRenderer.invoke('db:deleteProject', id),
  renameProject: (id: string, name: string) => ipcRenderer.invoke('db:renameProject', id, name),

  // Database - Chats
  getChats: (projectId: string) => ipcRenderer.invoke('db:getChats', projectId),
  createChat: (projectId: string, title: string) => ipcRenderer.invoke('db:createChat', projectId, title),
  deleteChat: (id: string) => ipcRenderer.invoke('db:deleteChat', id),
  renameChat: (id: string, title: string) => ipcRenderer.invoke('db:renameChat', id, title),

  // Database - Messages
  getMessages: (chatId: string) => ipcRenderer.invoke('db:getMessages', chatId),
  addMessage: (chatId: string, role: string, content: string) =>
    ipcRenderer.invoke('db:addMessage', chatId, role, content),
  updateMessage: (id: string, content: string) => ipcRenderer.invoke('db:updateMessage', id, content),
  deleteMessage: (id: string) => ipcRenderer.invoke('db:deleteMessage', id),

  // Database - Templates
  getTemplates: () => ipcRenderer.invoke('db:getTemplates'),
  createTemplate: (name: string, content: string, category: string) =>
    ipcRenderer.invoke('db:createTemplate', name, content, category),
  deleteTemplate: (id: string) => ipcRenderer.invoke('db:deleteTemplate', id),
  updateTemplate: (id: string, name: string, content: string, category: string) =>
    ipcRenderer.invoke('db:updateTemplate', id, name, content, category),

  // Database - Settings
  getSetting: (key: string) => ipcRenderer.invoke('db:getSetting', key),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('db:setSetting', key, value),

  // File operations
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),
  openFileDialog: () => ipcRenderer.invoke('file:openDialog'),

  // Terminal
  createTerminal: () => ipcRenderer.invoke('terminal:create'),
  writeTerminal: (id: string, data: string) => ipcRenderer.invoke('terminal:write', id, data),
  resizeTerminal: (id: string, cols: number, rows: number) =>
    ipcRenderer.invoke('terminal:resize', id, cols, rows),
  disposeTerminal: (id: string) => ipcRenderer.invoke('terminal:dispose', id),
  executeCommand: (command: string) => ipcRenderer.invoke('terminal:executeCommand', command),

  // Terminal output listener
  onTerminalData: (callback: (id: string, data: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, id: string, data: string) => callback(id, data);
    ipcRenderer.on('terminal:data', handler);
    return () => ipcRenderer.removeListener('terminal:data', handler);
  },

  // Shell
  openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
};

contextBridge.exposeInMainWorld('reinai', api);

export type ReinAIAPI = typeof api;
