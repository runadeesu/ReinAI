import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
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
  private db!: SqlJsDatabase;
  private dbPath: string;

  constructor() {
    this.dbPath = path.join(app.getPath('userData'), 'reinai.db');
  }

  async init(): Promise<void> {
    const SQL = await initSqlJs();

    if (fs.existsSync(this.dbPath)) {
      const buffer = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(buffer);
    } else {
      this.db = new SQL.Database();
    }

    this.db.run('PRAGMA foreign_keys = ON');
    this.initializeTables();
  }

  private save(): void {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this.dbPath, buffer);
  }

  private queryAll<T>(sql: string, params?: unknown[]): T[] {
    const stmt = this.db.prepare(sql);
    if (params) stmt.bind(params);
    const results: T[] = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject() as T);
    }
    stmt.free();
    return results;
  }

  private queryOne<T>(sql: string, params?: unknown[]): T | undefined {
    const stmt = this.db.prepare(sql);
    if (params) stmt.bind(params);
    let result: T | undefined;
    if (stmt.step()) {
      result = stmt.getAsObject() as T;
    }
    stmt.free();
    return result;
  }

  private execute(sql: string, params?: unknown[]): void {
    this.db.run(sql, params);
    this.save();
  }

  private initializeTables() {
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
    this.save();
  }

  // Projects
  getProjects(): Project[] {
    return this.queryAll<Project>('SELECT * FROM projects ORDER BY updated_at DESC');
  }

  createProject(name: string): Project {
    const id = uuidv4();
    this.execute('INSERT INTO projects (id, name) VALUES (?, ?)', [id, name]);
    return this.queryOne<Project>('SELECT * FROM projects WHERE id = ?', [id])!;
  }

  deleteProject(id: string): void {
    this.execute('DELETE FROM projects WHERE id = ?', [id]);
  }

  renameProject(id: string, name: string): void {
    this.execute("UPDATE projects SET name = ?, updated_at = datetime('now') WHERE id = ?", [name, id]);
  }

  // Chats
  getChats(projectId: string): Chat[] {
    return this.queryAll<Chat>('SELECT * FROM chats WHERE project_id = ? ORDER BY updated_at DESC', [projectId]);
  }

  createChat(projectId: string, title: string): Chat {
    const id = uuidv4();
    this.execute('INSERT INTO chats (id, project_id, title) VALUES (?, ?, ?)', [id, projectId, title]);
    this.execute("UPDATE projects SET updated_at = datetime('now') WHERE id = ?", [projectId]);
    return this.queryOne<Chat>('SELECT * FROM chats WHERE id = ?', [id])!;
  }

  deleteChat(id: string): void {
    this.execute('DELETE FROM chats WHERE id = ?', [id]);
  }

  renameChat(id: string, title: string): void {
    this.execute("UPDATE chats SET title = ?, updated_at = datetime('now') WHERE id = ?", [title, id]);
  }

  // Messages
  getMessages(chatId: string): Message[] {
    return this.queryAll<Message>('SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC', [chatId]);
  }

  addMessage(chatId: string, role: string, content: string): Message {
    const id = uuidv4();
    this.execute('INSERT INTO messages (id, chat_id, role, content) VALUES (?, ?, ?, ?)', [id, chatId, role, content]);
    this.execute("UPDATE chats SET updated_at = datetime('now') WHERE id = ?", [chatId]);
    return this.queryOne<Message>('SELECT * FROM messages WHERE id = ?', [id])!;
  }

  updateMessage(id: string, content: string): void {
    this.execute('UPDATE messages SET content = ? WHERE id = ?', [content, id]);
  }

  deleteMessage(id: string): void {
    this.execute('DELETE FROM messages WHERE id = ?', [id]);
  }

  // Templates
  getTemplates(): Template[] {
    return this.queryAll<Template>('SELECT * FROM templates ORDER BY created_at DESC');
  }

  createTemplate(name: string, content: string, category: string): Template {
    const id = uuidv4();
    this.execute('INSERT INTO templates (id, name, content, category) VALUES (?, ?, ?, ?)', [id, name, content, category]);
    return this.queryOne<Template>('SELECT * FROM templates WHERE id = ?', [id])!;
  }

  deleteTemplate(id: string): void {
    this.execute('DELETE FROM templates WHERE id = ?', [id]);
  }

  updateTemplate(id: string, name: string, content: string, category: string): void {
    this.execute('UPDATE templates SET name = ?, content = ?, category = ? WHERE id = ?', [name, content, category, id]);
  }

  // Settings
  getSetting(key: string): string | null {
    const row = this.queryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
    return row ? row.value : null;
  }

  setSetting(key: string, value: string): void {
    this.execute('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  }
}
