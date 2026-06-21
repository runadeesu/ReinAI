import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import { v4 as uuidv4 } from 'uuid';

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

export interface Message {
  id: string;
  chat_id: string;
  role: string;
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

export class DatabaseManager {
  private db: Database.Database;

  constructor() {
    const dbPath = path.join(app.getPath('userData'), 'reinai.db');
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.initialize();
  }

  private initialize() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS chats (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        title TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        chat_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT DEFAULT 'general',
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  }

  // Projects
  getProjects(): Project[] {
    return this.db.prepare('SELECT * FROM projects ORDER BY updated_at DESC').all() as Project[];
  }

  createProject(name: string): Project {
    const id = uuidv4();
    this.db.prepare('INSERT INTO projects (id, name) VALUES (?, ?)').run(id, name);
    return this.db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Project;
  }

  deleteProject(id: string): void {
    this.db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  }

  renameProject(id: string, name: string): void {
    this.db.prepare('UPDATE projects SET name = ?, updated_at = datetime(\'now\') WHERE id = ?').run(name, id);
  }

  // Chats
  getChats(projectId: string): Chat[] {
    return this.db.prepare('SELECT * FROM chats WHERE project_id = ? ORDER BY updated_at DESC').all(projectId) as Chat[];
  }

  createChat(projectId: string, title: string): Chat {
    const id = uuidv4();
    this.db.prepare('INSERT INTO chats (id, project_id, title) VALUES (?, ?, ?)').run(id, projectId, title);
    this.db.prepare('UPDATE projects SET updated_at = datetime(\'now\') WHERE id = ?').run(projectId);
    return this.db.prepare('SELECT * FROM chats WHERE id = ?').get(id) as Chat;
  }

  deleteChat(id: string): void {
    this.db.prepare('DELETE FROM chats WHERE id = ?').run(id);
  }

  renameChat(id: string, title: string): void {
    this.db.prepare('UPDATE chats SET title = ?, updated_at = datetime(\'now\') WHERE id = ?').run(title, id);
  }

  // Messages
  getMessages(chatId: string): Message[] {
    return this.db.prepare('SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC').all(chatId) as Message[];
  }

  addMessage(chatId: string, role: string, content: string): Message {
    const id = uuidv4();
    this.db.prepare('INSERT INTO messages (id, chat_id, role, content) VALUES (?, ?, ?, ?)').run(id, chatId, role, content);
    this.db.prepare('UPDATE chats SET updated_at = datetime(\'now\') WHERE id = ?').run(chatId);
    return this.db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as Message;
  }

  updateMessage(id: string, content: string): void {
    this.db.prepare('UPDATE messages SET content = ? WHERE id = ?').run(content, id);
  }

  deleteMessage(id: string): void {
    this.db.prepare('DELETE FROM messages WHERE id = ?').run(id);
  }

  // Templates
  getTemplates(): Template[] {
    return this.db.prepare('SELECT * FROM templates ORDER BY created_at DESC').all() as Template[];
  }

  createTemplate(name: string, content: string, category: string): Template {
    const id = uuidv4();
    this.db.prepare('INSERT INTO templates (id, name, content, category) VALUES (?, ?, ?, ?)').run(id, name, content, category);
    return this.db.prepare('SELECT * FROM templates WHERE id = ?').get(id) as Template;
  }

  deleteTemplate(id: string): void {
    this.db.prepare('DELETE FROM templates WHERE id = ?').run(id);
  }

  updateTemplate(id: string, name: string, content: string, category: string): void {
    this.db.prepare('UPDATE templates SET name = ?, content = ?, category = ? WHERE id = ?').run(name, content, category, id);
  }

  // Settings
  getSetting(key: string): string | null {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
    return row ? row.value : null;
  }

  setSetting(key: string, value: string): void {
    this.db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
  }
}
