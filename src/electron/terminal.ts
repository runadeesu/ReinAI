import { spawn, ChildProcess, exec } from 'child_process';
import { BrowserWindow } from 'electron';
import { v4 as uuidv4 } from 'uuid';

interface TerminalSession {
  id: string;
  process: ChildProcess;
}

export class TerminalManager {
  private terminals: Map<string, TerminalSession> = new Map();

  create(): string {
    const id = uuidv4();
    const shellPath = process.platform === 'win32' ? 'cmd.exe' : '/bin/bash';
    const shellArgs = process.platform === 'win32' ? [] : ['-l'];

    const proc = spawn(shellPath, shellArgs, {
      env: { ...process.env, TERM: 'xterm-256color' },
      cwd: process.env.HOME || process.env.USERPROFILE,
    });

    proc.stdout?.on('data', (data: Buffer) => {
      const windows = BrowserWindow.getAllWindows();
      windows.forEach(win => {
        win.webContents.send('terminal:data', id, data.toString());
      });
    });

    proc.stderr?.on('data', (data: Buffer) => {
      const windows = BrowserWindow.getAllWindows();
      windows.forEach(win => {
        win.webContents.send('terminal:data', id, data.toString());
      });
    });

    proc.on('exit', () => {
      this.terminals.delete(id);
    });

    this.terminals.set(id, { id, process: proc });
    return id;
  }

  write(id: string, data: string): void {
    const terminal = this.terminals.get(id);
    if (terminal?.process.stdin) {
      terminal.process.stdin.write(data);
    }
  }

  resize(_id: string, _cols: number, _rows: number): void {
    // Resize is handled by the renderer terminal emulator
  }

  disposeTerminal(id: string): void {
    const terminal = this.terminals.get(id);
    if (terminal) {
      terminal.process.kill();
      this.terminals.delete(id);
    }
  }

  executeCommand(command: string): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    return new Promise((resolve) => {
      exec(command, { timeout: 30000, maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
        resolve({
          stdout: stdout || '',
          stderr: stderr || '',
          exitCode: error ? (typeof error.code === 'number' ? error.code : 1) : 0,
        });
      });
    });
  }

  dispose(): void {
    for (const [id] of this.terminals) {
      this.disposeTerminal(id);
    }
  }
}
