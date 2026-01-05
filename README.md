# Open Chat

Multi-instance VS Code chat extension with Claude Code Router (CCR) integration.

## Features

- **Multiple concurrent chat panels** - Open as many chat sessions as you need
- **Independent conversation histories** - Each panel maintains its own context
- **CCR integration** - Access multiple LLM providers (Gemini, Qwen, GLM) through CCR
- **Streaming responses** - Real-time streaming from LLM providers
- **State persistence** - Chat history preserved when panels are hidden/reopened

## Prerequisites

- VS Code 1.84.0 or higher
- Node.js and npm
- [Claude Code Router (CCR)](https://github.com/rijnb/claude-code-router) running on `http://127.0.0.1:3456`

## Development Setup

1. Clone the repository:
```bash
git clone <repo-url>
cd open-chat
```

2. Install dependencies:
```bash
npm install
```

3. Build the extension:
```bash
npm run compile
```

4. Start CCR (in a separate terminal):
```bash
ccr start
```

5. Open the project in VS Code and press `F5` to launch the Extension Development Host

## Usage

1. Open the command palette (`Cmd+Shift+P` / `Ctrl+Shift+P`)
2. Run "Open Chat: New Chat"
3. A new chat panel will open in the editor
4. Type your message and press Enter or click Send
5. Repeat step 2 to open additional chat panels

## Development Commands

- `npm run compile` - Compile TypeScript
- `npm run watch` - Watch mode for development
- `npm run lint` - Run ESLint

## Architecture

- **Extension Backend** (`src/extension.ts`) - VS Code extension entry point
- **Panel Manager** (`src/panel-manager.ts`) - Manages multiple webview panels
- **CCR Streaming** (`src/ccr-stream.ts`) - Handles streaming from CCR API
- **Webview UI** (`media/`) - Chat interface HTML/CSS/JS

## Configuration

The extension currently connects to CCR using:
- **Endpoint**: `http://127.0.0.1:3456/v1/chat/completions`
- **Model**: `gemini,gemini-2.0-flash-exp`

To change the model, edit [src/ccr-stream.ts:14](src/ccr-stream.ts#L14).

## License

MIT
