---
Date Created: 2026-01-05T18:21:00Z
Date Updated: 2026-01-05T18:21:00Z
---

# Research: Claude Code IDE Integration

**Feature**: 002-ccr-integration
**Research Phase**: Phase 0
**Status**: Complete

## Overview

This document consolidates research findings for implementing WebSocket-based Claude Code IDE Integration Protocol in the Open Chat VS Code extension. Research focused on resolving unknowns identified in Technical Context and Constitution Check.

## 1. WebSocket Server Implementation (ws library)

**Decision**: Use `ws` library (version 8.18.3) for WebSocket server implementation

**Rationale**:
- Official Node.js WebSocket library with high adoption (8289+ code snippets, benchmark 88.6)
- Native support for custom authentication via HTTP upgrade handler
- Built-in protocol negotiation for JSON-RPC 2.0
- Clean API for bidirectional messaging patterns required for IDE integration
- Well-documented patterns for handling connection lifecycle

**Alternatives Considered**:
1. **socket.io**: Rejected - adds unnecessary abstraction layer and fallback mechanisms not needed for localhost communication
2. **uWebSockets.js**: Rejected - C++ bindings add complexity, ws library sufficient for our scale (5-10 connections max)

**Key Implementation Patterns**:

### Authentication via HTTP Upgrade
```typescript
import { WebSocketServer } from 'ws';
import { createServer } from 'http';

const server = createServer();
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const authToken = request.headers['x-claude-code-ide-authorization'];

  if (!validateToken(authToken)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }

  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});
```

### Protocol Negotiation for JSON-RPC
```typescript
const wss = new WebSocketServer({
  port: dynamicPort,
  handleProtocols: (protocols) => {
    if (protocols.has('json-rpc')) {
      return 'json-rpc';
    }
    return false; // Reject non-JSON-RPC clients
  }
});
```

**Source**: Context7 `/websockets/ws` - "Authenticate WebSocket Connections with HTTP Upgrade", "Negotiate WebSocket Subprotocols"

---

## 2. VS Code Extension API - Process & Webview Management

**Decision**: Use VS Code Extension API patterns for managing child processes alongside webview panels

**Rationale**:
- VS Code provides clean disposal patterns via `Disposable` subscriptions
- Webview `onDidDispose` event enables automatic cleanup when panels close
- `context.subscriptions` ensures cleanup on extension deactivation
- Built-in messaging between extension and webview via `postMessage`/`onDidReceiveMessage`

**Alternatives Considered**:
1. **Manual process tracking in global Map**: Rejected - VS Code subscription pattern provides automatic cleanup guarantees
2. **Single global process manager**: Rejected - violates extension activation patterns, harder to test

**Key Implementation Patterns**:

### Panel Disposal Triggers Process Cleanup
```typescript
export function createChatPanel(context: vscode.ExtensionContext) {
  const panel = vscode.window.createWebviewPanel(
    'openChat',
    'Chat',
    vscode.ViewColumn.One,
    { enableScripts: true }
  );

  // Spawn Claude Code process
  const claudeSession = new ClaudeCodeSession(panel.webview);

  // Cleanup on panel disposal
  panel.onDidDispose(
    () => {
      claudeSession.dispose(); // Terminate process, close WebSocket
    },
    undefined,
    context.subscriptions
  );

  return panel;
}
```

### Bidirectional Messaging
```typescript
// Extension → Webview
panel.webview.postMessage({
  type: 'claude-response',
  content: data
});

// Webview → Extension
panel.webview.onDidReceiveMessage(
  message => {
    switch (message.command) {
      case 'send-message':
        claudeSession.sendMessage(message.text);
        break;
      case 'stop-generation':
        claudeSession.stop();
        break;
    }
  },
  undefined,
  context.subscriptions
);
```

**Source**: Context7 `/microsoft/vscode-docs` - "Pass Messages from Extension to VS Code Webview", "Send messages from webview to extension"

---

## 3. Node.js child_process - Lifecycle Management

**Decision**: Use `child_process.spawn()` for launching Claude Code CLI with proper lifecycle management

**Rationale**:
- Asynchronous, non-blocking design matches VS Code extension requirements
- Direct access to stdout/stderr streams for error monitoring
- Environment variable support for CLAUDE_CODE_SSE_PORT, ENABLE_IDE_INTEGRATION
- 'close' event provides reliable cleanup detection
- 'error' event catches spawn failures (command not found)

**Alternatives Considered**:
1. **exec()**: Rejected - buffers entire output, not suitable for long-running processes
2. **fork()**: Rejected - designed for Node.js child processes, Claude Code is external CLI
3. **spawnSync()**: Rejected - blocking, would freeze extension UI

**Key Implementation Patterns**:

### Process Spawn with Environment Variables
```typescript
import { spawn } from 'node:child_process';

const claudeProcess = spawn('ccr', ['code'], {
  env: {
    ...process.env,
    CLAUDE_CODE_SSE_PORT: port.toString(),
    ENABLE_IDE_INTEGRATION: 'true',
    ANTHROPIC_BASE_URL: 'http://127.0.0.1:3456'
  },
  stdio: ['ignore', 'pipe', 'pipe'] // stdin ignored, capture stdout/stderr
});
```

### Lifecycle Management
```typescript
// Monitor startup
claudeProcess.on('error', (err) => {
  if (err.code === 'ENOENT') {
    vscode.window.showErrorMessage(
      'Claude Code CLI not found. Please install it first.'
    );
  }
});

// Monitor stderr for errors
claudeProcess.stderr.on('data', (data) => {
  console.error(`Claude Code error: ${data}`);
});

// Cleanup on exit
claudeProcess.on('close', (code, signal) => {
  console.log(`Claude Code exited with code ${code}, signal ${signal}`);
  this.cleanupLockFile();
  this.closeWebSocket();
});
```

### Preventing Orphaned Processes
```typescript
// Cleanup on extension deactivation
export function deactivate() {
  // Terminate all Claude Code processes
  for (const session of activeSessions.values()) {
    session.dispose();
  }
}

dispose() {
  if (this.claudeProcess && !this.claudeProcess.killed) {
    this.claudeProcess.kill('SIGTERM');

    // Force kill if not dead in 5s
    setTimeout(() => {
      if (!this.claudeProcess.killed) {
        this.claudeProcess.kill('SIGKILL');
      }
    }, 5000);
  }
}
```

**Source**: Context7 `/websites/nodejs_api` - "Spawning a Subprocess with spawn()", "child_process > spawn > env"

---

## 4. Claude Code IDE Integration Protocol

**Decision**: Implement WebSocket-based MCP protocol with lock file discovery mechanism

**Rationale**:
- Protocol is officially documented by claudecode.nvim (reverse-engineered from Claude Code)
- Lock file mechanism enables automatic IDE detection without configuration
- JSON-RPC 2.0 provides structured request/response patterns
- Custom authentication header (`x-claude-code-ide-authorization`) prevents unauthorized connections
- Environment variables create clean separation between IDE and CLI

**Alternatives Considered**:
1. **Stdio-based MCP**: Rejected - requires piping stdin/stdout, more fragile than WebSocket
2. **HTTP polling**: Rejected - WebSocket provides lower latency streaming required for real-time chat

**Protocol Specification**:

### Lock File Format
Location: `~/.claude/ide/[port].lock`

```json
{
  "pid": 12345,
  "workspaceFolders": ["/absolute/path/to/workspace"],
  "ideName": "Open Chat",
  "transport": "ws",
  "authToken": "550e8400-e29b-41d4-a716-446655440000"
}
```

Fields:
- **pid**: Extension process ID (for stale file detection)
- **workspaceFolders**: Array of open workspace paths
- **ideName**: Display name for this IDE instance
- **transport**: Always "ws" for WebSocket
- **authToken**: UUID v4 for authentication (generated per session)

### Environment Variables
Set before spawning Claude Code CLI:

```bash
CLAUDE_CODE_SSE_PORT=12345      # WebSocket server port
ENABLE_IDE_INTEGRATION=true     # Activates IDE integration mode
ANTHROPIC_BASE_URL=http://127.0.0.1:3456  # CCR routing
```

### WebSocket Authentication
Claude Code connects with custom header:

```
GET ws://localhost:12345/ HTTP/1.1
x-claude-code-ide-authorization: 550e8400-e29b-41d4-a716-446655440000
```

Server validates header matches `authToken` from lock file.

### Message Format (JSON-RPC 2.0)
All messages follow JSON-RPC 2.0 structure:

```json
{
  "jsonrpc": "2.0",
  "method": "user_message",
  "params": {
    "content": [{
      "type": "text",
      "text": "User's chat message"
    }]
  },
  "id": "msg-123"
}
```

Response:
```json
{
  "jsonrpc": "2.0",
  "result": {
    "content": [{
      "type": "text",
      "text": "Claude's response"
    }]
  },
  "id": "msg-123"
}
```

### Connection Flow
1. **IDE**: Create WebSocket server on random port (10000-65535)
2. **IDE**: Generate UUID authToken
3. **IDE**: Write lock file to `~/.claude/ide/[port].lock`
4. **IDE**: Set environment variables (CLAUDE_CODE_SSE_PORT, ENABLE_IDE_INTEGRATION)
5. **IDE**: Spawn Claude Code CLI process
6. **Claude Code**: Read lock files from `~/.claude/ide/*.lock`
7. **Claude Code**: Match port from `CLAUDE_CODE_SSE_PORT` environment variable
8. **Claude Code**: Connect to WebSocket with `x-claude-code-ide-authorization` header
9. **IDE**: Validate authToken and accept connection
10. **Both**: Exchange JSON-RPC 2.0 messages bidirectionally

**Source**: GitHub coder/claudecode.nvim PROTOCOL.md, Brave search results

---

## 5. Testing Strategy

**Decision**: Use Mocha + @vscode/test-electron for VS Code extension testing

**Rationale**:
- Already configured in project (package.json has Mocha 10.x)
- @vscode/test-electron provides VS Code Extension Host environment for integration tests
- Enables testing actual WebSocket connections and process spawning
- Mocha's async/await support matches our asynchronous process management

**Test Structure**:

```
tests/
├── unit/
│   ├── lock-file.test.ts       # Lock file creation/parsing
│   ├── websocket-auth.test.ts  # Authentication logic
│   └── message-protocol.test.ts # JSON-RPC message handling
└── integration/
    ├── session-lifecycle.test.ts   # Full spawn → connect → cleanup
    ├── multi-session.test.ts       # 5+ concurrent sessions
    └── error-handling.test.ts      # Process crashes, connection failures
```

**Key Test Scenarios**:
1. **Unit**: Lock file creation with correct format
2. **Unit**: WebSocket authentication (valid/invalid tokens)
3. **Unit**: JSON-RPC message serialization/deserialization
4. **Integration**: Full session lifecycle (spawn → connect → message → cleanup)
5. **Integration**: 5+ concurrent sessions with independent state
6. **Integration**: Process crash detection and error reporting
7. **Integration**: Cleanup on extension deactivation (no orphaned processes)

**Alternatives Considered**:
1. **Jest**: Rejected - VS Code extensions require @vscode/test-electron, Jest integration complex
2. **Manual testing only**: Rejected - multi-session and cleanup scenarios too error-prone

---

## 6. Port Allocation Strategy

**Decision**: Use dynamic port allocation from OS (ephemeral port range 10000-65535)

**Rationale**:
- Prevents port conflicts between multiple chat panels
- OS handles port availability automatically
- No need for manual port management or collision detection
- Matches Node.js `server.listen(0)` pattern for random available port

**Implementation**:
```typescript
const server = createServer();
const wss = new WebSocketServer({ noServer: true });

server.listen(0, 'localhost', () => {
  const address = server.address() as AddressInfo;
  const port = address.port; // OS-assigned port
  console.log(`WebSocket server listening on port ${port}`);
  this.writeLockFile(port);
});
```

**Alternatives Considered**:
1. **Fixed port range with manual allocation**: Rejected - adds complexity, race conditions
2. **Single shared port with session IDs**: Rejected - violates separate process architecture

---

## Summary of Technical Decisions

| Component | Decision | Key Benefit |
|-----------|----------|-------------|
| **WebSocket Library** | ws 8.18.3 | Native auth, protocol negotiation, proven at scale |
| **Process Management** | child_process.spawn() | Async, stream access, clean lifecycle |
| **IDE Integration** | WebSocket MCP + Lock Files | Automatic discovery, secure auth, real-time |
| **Testing Framework** | Mocha + VS Code Test | Already configured, extension host support |
| **Port Allocation** | OS dynamic (ephemeral) | Zero conflicts, OS-managed availability |

## Next Steps (Phase 1)

With research complete, Phase 1 will:
1. Define data model entities (ClaudeCodeSession, LockFile, WebSocketMessage)
2. Generate API contracts for JSON-RPC messages
3. Create quickstart guide for development setup
4. Update agent context with new technology stack

All NEEDS CLARIFICATION items from Technical Context have been resolved.
