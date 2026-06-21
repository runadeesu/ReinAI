import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import path from 'path';
import { DatabaseManager } from './database';
import { FileReader } from './fileReader';
import { TerminalManager } from './terminal';

let mainWindow: BrowserWindow | null = null;
let db: DatabaseManager;
let fileReader: FileReader;
let terminalManager: TerminalManager;

const isDev = !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'ReinAI',
    backgroundColor: '#0a0a0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    frame: false,
    titleBarStyle: 'hidden',
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  db = new DatabaseManager();
  await db.init();
  fileReader = new FileReader();
  terminalManager = new TerminalManager();

  createWindow();
  registerIpcHandlers();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  terminalManager.dispose();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

function registerIpcHandlers() {
  // Window controls
  ipcMain.on('window:minimize', () => mainWindow?.minimize());
  ipcMain.on('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });
  ipcMain.on('window:close', () => mainWindow?.close());

  // Chat history
  ipcMain.handle('db:getProjects', () => db.getProjects());
  ipcMain.handle('db:createProject', (_e, name: string) => db.createProject(name));
  ipcMain.handle('db:deleteProject', (_e, id: string) => db.deleteProject(id));
  ipcMain.handle('db:renameProject', (_e, id: string, name: string) => db.renameProject(id, name));

  ipcMain.handle('db:getChats', (_e, projectId: string) => db.getChats(projectId));
  ipcMain.handle('db:createChat', (_e, projectId: string, title: string) => db.createChat(projectId, title));
  ipcMain.handle('db:deleteChat', (_e, id: string) => db.deleteChat(id));
  ipcMain.handle('db:renameChat', (_e, id: string, title: string) => db.renameChat(id, title));

  ipcMain.handle('db:getMessages', (_e, chatId: string) => db.getMessages(chatId));
  ipcMain.handle('db:addMessage', (_e, chatId: string, role: string, content: string) =>
    db.addMessage(chatId, role, content)
  );
  ipcMain.handle('db:updateMessage', (_e, id: string, content: string) => db.updateMessage(id, content));
  ipcMain.handle('db:deleteMessage', (_e, id: string) => db.deleteMessage(id));

  // Templates
  ipcMain.handle('db:getTemplates', () => db.getTemplates());
  ipcMain.handle('db:createTemplate', (_e, name: string, content: string, category: string) =>
    db.createTemplate(name, content, category)
  );
  ipcMain.handle('db:deleteTemplate', (_e, id: string) => db.deleteTemplate(id));
  ipcMain.handle('db:updateTemplate', (_e, id: string, name: string, content: string, category: string) =>
    db.updateTemplate(id, name, content, category)
  );

  // Settings
  ipcMain.handle('db:getSetting', (_e, key: string) => db.getSetting(key));
  ipcMain.handle('db:setSetting', (_e, key: string, value: string) => db.setSetting(key, value));

  // File operations
  ipcMain.handle('file:read', async (_e, filePath: string) => fileReader.readFile(filePath));
  ipcMain.handle('file:openDialog', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'All Files', extensions: ['*'] }],
    });
    if (result.canceled) return [];
    const files = [];
    for (const fp of result.filePaths) {
      const content = await fileReader.readFile(fp);
      files.push(content);
    }
    return files;
  });

  // Terminal (Codex-style PC operation)
  ipcMain.handle('terminal:create', () => terminalManager.create());
  ipcMain.handle('terminal:write', (_e, id: string, data: string) => terminalManager.write(id, data));
  ipcMain.handle('terminal:resize', (_e, id: string, cols: number, rows: number) =>
    terminalManager.resize(id, cols, rows)
  );
  ipcMain.handle('terminal:dispose', (_e, id: string) => terminalManager.disposeTerminal(id));
  ipcMain.handle('terminal:executeCommand', (_e, command: string) => terminalManager.executeCommand(command));

  // Shell open
  ipcMain.handle('shell:openExternal', (_e, url: string) => shell.openExternal(url));
}
