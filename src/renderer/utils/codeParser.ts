import { CodeBlock, DiffData } from '../types';

export function extractCodeBlocks(markdown: string): { text: string; codeBlocks: CodeBlock[] } {
  const codeBlocks: CodeBlock[] = [];
  const codeBlockRegex = /```(\w+)?(?::([^\n]+))?\n([\s\S]*?)```/g;

  let match;
  const textParts: string[] = [];
  let lastIndex = 0;

  while ((match = codeBlockRegex.exec(markdown)) !== null) {
    const beforeCode = markdown.slice(lastIndex, match.index);
    if (beforeCode.trim()) {
      textParts.push(beforeCode);
    }

    const language = match[1] || 'plaintext';
    const filename = match[2] || undefined;
    const code = match[3].trim();

    codeBlocks.push({ language, code, filename });
    textParts.push(`__CODE_BLOCK_${codeBlocks.length - 1}__`);
    lastIndex = match.index + match[0].length;
  }

  const remaining = markdown.slice(lastIndex);
  if (remaining.trim()) {
    textParts.push(remaining);
  }

  return { text: textParts.join(''), codeBlocks };
}

export function extractDiffData(codeBlock: CodeBlock): DiffData | null {
  if (codeBlock.language !== 'diff') return null;

  const lines = codeBlock.code.split('\n');
  const oldLines: string[] = [];
  const newLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith('-')) {
      oldLines.push(line.slice(1));
    } else if (line.startsWith('+')) {
      newLines.push(line.slice(1));
    } else {
      oldLines.push(line.startsWith(' ') ? line.slice(1) : line);
      newLines.push(line.startsWith(' ') ? line.slice(1) : line);
    }
  }

  return {
    oldCode: oldLines.join('\n'),
    newCode: newLines.join('\n'),
    language: 'text',
    filename: codeBlock.filename,
  };
}

export function detectLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const languageMap: Record<string, string> = {
    js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
    py: 'python', rb: 'ruby', go: 'go', rs: 'rust', java: 'java',
    c: 'c', cpp: 'cpp', h: 'c', hpp: 'cpp', cs: 'csharp',
    php: 'php', html: 'html', css: 'css', scss: 'scss',
    less: 'less', json: 'json', xml: 'xml', yaml: 'yaml', yml: 'yaml',
    md: 'markdown', sql: 'sql', sh: 'bash', bash: 'bash',
    ps1: 'powershell', swift: 'swift', kt: 'kotlin', scala: 'scala',
    r: 'r', lua: 'lua', pl: 'perl', dart: 'dart', vue: 'vue',
    svelte: 'svelte', toml: 'toml', ini: 'ini', dockerfile: 'dockerfile',
  };
  return languageMap[ext] || 'plaintext';
}
