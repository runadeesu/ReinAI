# ReinAI

AI-powered code assistant desktop application specialized in code creation, modification, tool generation, and application development.

## Features

- **AI Chat** - GPT-4o powered code assistant with streaming responses
- **Code Display** - Syntax-highlighted code blocks with copy button, separate from chat text
- **Code Window** - Detached code viewer with line numbers for focused code review
- **Diff View** - Color-coded before/after comparison of code changes
- **Project Management** - Organize chat history by project folders
- **Prompt Templates** - Save and reuse frequently used prompts
- **File Reading** - Read any file type including .zip, .dll, and all text formats
- **Terminal** - Built-in terminal for Codex-style PC operation
- **Authentication** - Firebase email/password auth with email verification and auto-login
- **Cross-platform** - Windows, Mac, and Linux support

## Tech Stack

- **Desktop**: Electron
- **Frontend**: React + TypeScript
- **Build**: Vite
- **Database**: SQLite (local)
- **Auth**: Firebase (optional)
- **AI**: OpenAI API

## Setup

```bash
# Install dependencies
npm install

# Development
npm run dev

# Build
npm run build

# Package for distribution
npm run dist:win    # Windows
npm run dist:mac    # macOS
npm run dist:linux  # Linux
```

## Configuration

1. Launch the app
2. Go to Settings
3. Enter your OpenAI API key
4. (Optional) Configure Firebase for authentication

## Project Structure

```
src/
  electron/          # Main process
    main.ts          # App entry, window management, IPC handlers
    preload.ts       # Context bridge API
    database.ts      # SQLite database manager
    fileReader.ts    # File reading (all formats, .zip, .dll)
    terminal.ts      # Terminal/command execution
  renderer/          # Renderer process (React)
    components/      # React components
    utils/           # Firebase, OpenAI, code parsing utilities
    styles/          # CSS styles
    types.ts         # TypeScript types
```
