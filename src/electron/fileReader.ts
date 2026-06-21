import fs from 'fs';
import path from 'path';
import AdmZip from 'adm-zip';

export interface FileReadResult {
  name: string;
  path: string;
  extension: string;
  size: number;
  content: string;
  type: 'text' | 'binary' | 'archive' | 'image';
  children?: FileReadResult[];
}

const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.json', '.js', '.ts', '.tsx', '.jsx', '.py', '.rb', '.go',
  '.rs', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.html', '.css',
  '.scss', '.less', '.sass', '.xml', '.yaml', '.yml', '.toml', '.ini', '.cfg',
  '.conf', '.sh', '.bash', '.zsh', '.fish', '.bat', '.cmd', '.ps1', '.psm1',
  '.sql', '.graphql', '.gql', '.r', '.R', '.swift', '.kt', '.kts', '.scala',
  '.clj', '.cljs', '.ex', '.exs', '.erl', '.hrl', '.lua', '.pl', '.pm',
  '.vue', '.svelte', '.astro', '.prisma', '.proto', '.tf', '.hcl',
  '.dockerfile', '.dockerignore', '.gitignore', '.env', '.env.example',
  '.editorconfig', '.prettierrc', '.eslintrc', '.babelrc', '.makefile',
  '.cmake', '.gradle', '.sbt', '.pom', '.cabal', '.hs', '.lhs',
  '.ml', '.mli', '.fs', '.fsx', '.fsi', '.v', '.sv', '.vhd', '.vhdl',
  '.asm', '.s', '.d', '.nim', '.zig', '.odin', '.cr', '.dart', '.jl',
  '.m', '.mm', '.plist', '.storyboard', '.xib', '.lock', '.log',
  '.csv', '.tsv', '.tex', '.bib', '.rst', '.adoc', '.org',
]);

const IMAGE_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.svg', '.webp', '.ico', '.tiff',
]);

const ARCHIVE_EXTENSIONS = new Set(['.zip', '.jar', '.war', '.ear', '.apk', '.ipa', '.nupkg']);

export class FileReader {
  async readFile(filePath: string): Promise<FileReadResult> {
    const ext = path.extname(filePath).toLowerCase();
    const name = path.basename(filePath);
    const stats = fs.statSync(filePath);
    const base: FileReadResult = {
      name,
      path: filePath,
      extension: ext,
      size: stats.size,
      content: '',
      type: 'text',
    };

    if (ARCHIVE_EXTENSIONS.has(ext)) {
      return this.readArchive(filePath, base);
    }

    if (IMAGE_EXTENSIONS.has(ext)) {
      const buffer = fs.readFileSync(filePath);
      return {
        ...base,
        type: 'image',
        content: `data:image/${ext.slice(1)};base64,${buffer.toString('base64')}`,
      };
    }

    if (ext === '.dll' || ext === '.exe' || ext === '.so' || ext === '.dylib') {
      return this.readBinaryInfo(filePath, base);
    }

    if (TEXT_EXTENSIONS.has(ext) || ext === '' || this.isLikelyText(filePath)) {
      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        return { ...base, type: 'text', content };
      } catch {
        return this.readBinaryInfo(filePath, base);
      }
    }

    return this.readBinaryInfo(filePath, base);
  }

  private readArchive(filePath: string, base: FileReadResult): FileReadResult {
    try {
      const zip = new AdmZip(filePath);
      const entries = zip.getEntries();
      const children: FileReadResult[] = [];

      for (const entry of entries) {
        if (entry.isDirectory) continue;
        const entryExt = path.extname(entry.entryName).toLowerCase();
        const entryName = path.basename(entry.entryName);

        if (TEXT_EXTENSIONS.has(entryExt) || entryExt === '') {
          try {
            const content = entry.getData().toString('utf-8');
            children.push({
              name: entryName,
              path: `${filePath}/${entry.entryName}`,
              extension: entryExt,
              size: entry.header.size,
              content,
              type: 'text',
            });
          } catch {
            children.push({
              name: entryName,
              path: `${filePath}/${entry.entryName}`,
              extension: entryExt,
              size: entry.header.size,
              content: `[Binary file: ${entry.header.size} bytes]`,
              type: 'binary',
            });
          }
        } else {
          children.push({
            name: entryName,
            path: `${filePath}/${entry.entryName}`,
            extension: entryExt,
            size: entry.header.size,
            content: `[Binary file: ${entry.header.size} bytes]`,
            type: 'binary',
          });
        }
      }

      const summary = entries.map(e => `${e.isDirectory ? '[DIR] ' : '      '}${e.entryName} (${e.header.size} bytes)`).join('\n');

      return {
        ...base,
        type: 'archive',
        content: `Archive: ${base.name}\nEntries: ${entries.length}\n\n${summary}`,
        children,
      };
    } catch (err) {
      return {
        ...base,
        type: 'binary',
        content: `[Failed to read archive: ${err instanceof Error ? err.message : 'Unknown error'}]`,
      };
    }
  }

  private readBinaryInfo(filePath: string, base: FileReadResult): FileReadResult {
    try {
      const buffer = fs.readFileSync(filePath);
      const header = buffer.slice(0, 64);
      const hexDump = Array.from(header).map(b => b.toString(16).padStart(2, '0')).join(' ');

      let info = `Binary file: ${base.name}\nSize: ${base.size} bytes\nExtension: ${base.extension}\n\nHex header (first 64 bytes):\n${hexDump}`;

      if (base.extension === '.dll' || base.extension === '.exe') {
        if (buffer[0] === 0x4d && buffer[1] === 0x5a) {
          info += '\n\nFormat: PE (Portable Executable)';
          info += '\nMagic: MZ';
        }
      }

      if (base.extension === '.so' || base.extension === '.dylib') {
        if (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
          info += '\n\nFormat: ELF (Executable and Linkable Format)';
        }
      }

      return { ...base, type: 'binary', content: info };
    } catch (err) {
      return { ...base, type: 'binary', content: `[Error reading file: ${err instanceof Error ? err.message : 'Unknown error'}]` };
    }
  }

  private isLikelyText(filePath: string): boolean {
    try {
      const buffer = fs.readFileSync(filePath, { encoding: null });
      const sample = buffer.slice(0, Math.min(8192, buffer.length));
      let nullCount = 0;
      for (const byte of sample) {
        if (byte === 0) nullCount++;
      }
      return nullCount / sample.length < 0.01;
    } catch {
      return false;
    }
  }
}
