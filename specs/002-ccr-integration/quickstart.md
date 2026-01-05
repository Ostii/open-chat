---
Date Created: 2026-01-05T18:21:00Z
Date Updated: 2026-01-05T18:21:00Z
---

# Quickstart: Claude Code IDE Integration Development

**Feature**: 002-ccr-integration
**Audience**: Developers implementing this feature

## Prerequisites

### Required Software

1. **Node.js** 20.x or later
   ```bash
   node --version  # Should be v20.x or later
   ```

2. **Claude Code CLI** (installed and in PATH)
   ```bash
   claude --version  # OR
   ccr code --version
   ```

   If not installed, see: https://claude.com/code

3. **Claude Code Router (CCR)** running on port 3456
   ```bash
   # Check if CCR is running
   curl http://127.0.0.1:3456/health
   ```

   If not running, start CCR:
   ```bash
   ccr start
   ```

4. **VS Code** 1.84.0 or later
   ```bash
   code --version
   ```

### Project Dependencies

Install Node.js packages:

```bash
cd /path/to/open-chat
npm install
```

Add new dependency for WebSocket:

```bash
npm install ws
npm install --save-dev @types/ws
```

---

## Project Structure

```
open-chat/
├── src/
│   ├── types.ts              # Type definitions (extend)
│   ├── claude-session.ts     # NEW: WebSocket + process management
│   ├── panel-manager.ts      # Update for new session class
│   └── extension.ts          # Minor updates
├── tests/
│   ├── unit/                 # NEW: Unit tests
│   └── integration/          # NEW: Integration tests
├── specs/002-ccr-integration/
│   ├── spec.md               # Feature specification
│   ├── plan.md               # This implementation plan
│   ├── research.md           # Research findings
│   ├── data-model.md         # Entity definitions
│   ├── contracts/            # JSON-RPC schemas
│   └── quickstart.md         # This guide
└── package.json
```

---

## Development Workflow

### Step 1: Extend Types

**File**: [src/types.ts](../../../src/types.ts)

Add new types from [data-model.md](./data-model.md):

```typescript
// Add these interfaces
interface ClaudeCodeSession { /* ... */ }
interface LockFile { /* ... */ }
interface JsonRpcMessage { /* ... */ }
interface SessionConfig { /* ... */ }

// Update ChatPanel
interface ChatPanel {
  panel: vscode.WebviewPanel;
  panelId: string;
  session: ClaudeCodeSession;  // NEW
  createdAt: number;            // NEW
}

// Remove StreamMessage (replaced by JsonRpcMessage)
```

### Step 2: Implement ClaudeCodeSession

**File**: [src/claude-session.ts](../../../src/claude-session.ts) (NEW)

Create the core session management class:

```typescript
import { spawn, ChildProcess } from 'child_process';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer, Server } from 'http';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';

export class ClaudeCodeSession {
  // Implementation based on research.md patterns
  // See data-model.md for full interface
}
```

**Key Methods to Implement**:
1. `constructor(webview: vscode.Webview, config: SessionConfig)`
2. `async start(): Promise<void>` - Spawn process, create WebSocket
3. `sendMessage(content: string): void` - Send user_message
4. `stop(): void` - Send stop_generation
5. `dispose(): Promise<void>` - Cleanup everything

Reference [research.md](./research.md) for implementation patterns.

### Step 3: Update Panel Manager

**File**: [src/panel-manager.ts](../../../src/panel-manager.ts)

Update to use `ClaudeCodeSession`:

```typescript
import { ClaudeCodeSession } from './claude-session';

export class PanelManager {
  private panels: Map<string, ChatPanel> = new Map();

  createPanel(): ChatPanel {
    const panelId = uuidv4();
    const panel = vscode.window.createWebviewPanel(/* ... */);

    // NEW: Create Claude Code session
    const session = new ClaudeCodeSession(panel.webview, getConfig());
    await session.start();

    const chatPanel: ChatPanel = {
      panel,
      panelId,
      session,  // NEW
      createdAt: Date.now()
    };

    // Cleanup on disposal
    panel.onDidDispose(() => {
      session.dispose();
      this.panels.delete(panelId);
    });

    this.panels.set(panelId, chatPanel);
    return chatPanel;
  }
}
```

### Step 4: Remove Old CCR Stream

**File**: [src/ccr-stream.ts](../../../src/ccr-stream.ts)

Delete this file entirely - replaced by `claude-session.ts`.

Update imports in other files to use `ClaudeCodeSession`.

### Step 5: Update Extension Entry Point

**File**: [src/extension.ts](../../../src/extension.ts)

Minor updates for new session class (most logic in PanelManager):

```typescript
export function activate(context: vscode.ExtensionContext) {
  const panelManager = new PanelManager();

  // Register command
  context.subscriptions.push(
    vscode.commands.registerCommand('openChat.newChat', async () => {
      try {
        await panelManager.createPanel();
      } catch (error) {
        vscode.window.showErrorMessage(
          `Failed to create chat: ${error.message}`
        );
      }
    })
  );

  // Cleanup on deactivation
  return {
    deactivate: async () => {
      await panelManager.disposeAll();
    }
  };
}
```

---

## Testing

### Unit Tests

**Location**: [tests/unit/](../../../tests/unit/)

Create test files:

```bash
mkdir -p tests/unit
touch tests/unit/lock-file.test.ts
touch tests/unit/websocket-auth.test.ts
touch tests/unit/message-protocol.test.ts
```

**Example Test** (lock-file.test.ts):

```typescript
import { describe, it } from 'mocha';
import { expect } from 'chai';
import { ClaudeCodeSession } from '../../src/claude-session';

describe('Lock File Management', () => {
  it('should create valid lock file', async () => {
    const session = new ClaudeCodeSession(/* ... */);
    const lockPath = path.join(os.homedir(), '.claude/ide/12345.lock');

    await session.writeLockFile(12345);

    const content = await fs.readFile(lockPath, 'utf-8');
    const lockFile = JSON.parse(content);

    expect(lockFile.pid).to.equal(process.pid);
    expect(lockFile.transport).to.equal('ws');
    expect(lockFile.authToken).to.match(/^[0-9a-f-]{36}$/);
  });
});
```

Run unit tests:

```bash
npm test
```

### Integration Tests

**Location**: [tests/integration/](../../../tests/integration/)

Test full lifecycle with real Claude Code process:

```bash
mkdir -p tests/integration
touch tests/integration/session-lifecycle.test.ts
```

**Example Integration Test**:

```typescript
import { describe, it } from 'mocha';
import { expect } from 'chai';
import * as vscode from 'vscode';

describe('Session Lifecycle', () => {
  it('should spawn Claude Code and establish connection', async function() {
    this.timeout(10000); // 10s timeout

    const session = new ClaudeCodeSession(/* mock webview */);
    await session.start();

    expect(session.status).to.equal('connected');
    expect(session.port).to.be.greaterThan(0);

    await session.dispose();
    expect(session.status).to.equal('disposed');
  });
});
```

Run integration tests:

```bash
npm run test:integration
```

---

## Debugging

### Enable Debug Logging

Add to [src/claude-session.ts](../../../src/claude-session.ts):

```typescript
const DEBUG = process.env.DEBUG_CLAUDE_SESSION === 'true';

function log(...args: any[]) {
  if (DEBUG) {
    console.log('[ClaudeSession]', ...args);
  }
}
```

Run with debugging:

```bash
DEBUG_CLAUDE_SESSION=true npm run watch
```

### Inspect Lock Files

```bash
# List all lock files
ls -la ~/.claude/ide/

# View lock file contents
cat ~/.claude/ide/12345.lock | jq .
```

### Monitor WebSocket Traffic

Add WebSocket message logging:

```typescript
ws.on('message', (data) => {
  console.log('→ Received:', data.toString());
});

ws.send(message);
console.log('← Sent:', message);
```

### Check Claude Code Process

```bash
# List Claude Code processes
ps aux | grep claude

# Monitor Claude Code logs
tail -f ~/.claude/logs/*.log  # If logs exist
```

### Common Issues

#### 1. "Claude Code CLI not found"

**Symptom**: Process spawn fails with ENOENT

**Solution**: Install Claude Code CLI and ensure it's in PATH:

```bash
which claude  # Should return path
echo $PATH     # Verify PATH includes Claude Code
```

#### 2. "Connection timeout"

**Symptom**: WebSocket never connects after 5s

**Possible Causes**:
- Lock file not written correctly
- Wrong port in environment variable
- Permissions issue on `~/.claude/ide/`

**Debug**:
```bash
# Check lock file exists
ls ~/.claude/ide/*.lock

# Verify environment variables in spawned process
ps aux | grep claude  # See env vars
```

#### 3. "Authentication failed"

**Symptom**: Claude Code connects but immediately disconnects

**Cause**: authToken mismatch between lock file and WebSocket header

**Debug**:
```typescript
// Log both tokens
console.log('Lock file token:', lockFile.authToken);
console.log('WebSocket token:', request.headers['x-claude-code-ide-authorization']);
```

#### 4. "Orphaned processes"

**Symptom**: Claude Code processes remain after closing panels

**Solution**: Ensure `dispose()` calls `kill()`:

```typescript
dispose() {
  if (this.claudeProcess) {
    this.claudeProcess.kill('SIGTERM');

    // Force kill after 5s
    setTimeout(() => {
      if (!this.claudeProcess.killed) {
        this.claudeProcess.kill('SIGKILL');
      }
    }, 5000);
  }
}
```

Check for orphans:
```bash
ps aux | grep claude | grep -v grep
```

---

## Development Commands

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Watch mode (auto-compile on save)
npm run watch

# Run all tests
npm test

# Run only unit tests
npm test -- --grep "Unit"

# Run only integration tests
npm test -- --grep "Integration"

# Lint code
npm run lint

# Package extension
npm run package
```

---

## Extension Testing in VS Code

### Launch Extension Development Host

1. Open project in VS Code
2. Press `F5` to start debugging
3. Extension Development Host window opens
4. Run command: "Open Chat: New Chat" (`Cmd/Ctrl+Shift+N`)

### Verify Functionality

- [ ] Chat panel opens
- [ ] Claude Code process spawns (check Activity Monitor/Task Manager)
- [ ] Lock file created at `~/.claude/ide/*.lock`
- [ ] Send message → Response streams back
- [ ] Click stop button → Generation stops
- [ ] Close panel → Process terminates, lock file removed
- [ ] Open 5+ panels → All work independently
- [ ] Reload window → No orphaned processes

---

## Performance Monitoring

Add performance tracking in [src/claude-session.ts](../../../src/claude-session.ts):

```typescript
private metrics = {
  spawnTime: 0,
  connectionTime: 0,
  firstTokenTime: 0,
};

async start() {
  const startTime = Date.now();

  await this.spawnProcess();
  this.metrics.spawnTime = Date.now() - startTime;

  await this.waitForConnection();
  this.metrics.connectionTime = Date.now() - startTime;
}

// Log metrics
console.log('Performance:', this.metrics);
```

**Success Criteria** (from spec):
- Process spawn: <3s
- First token: <1s
- Cleanup: <2s
- Memory per session: <100MB
- Concurrent sessions: 5+

---

## Next Steps

After implementing Claude Code integration:

1. **Run `/speckit.tasks`**: Generate task breakdown for implementation
2. **Create GitHub issues**: Convert tasks to issues with `/speckit.taskstoissues`
3. **Implement tasks**: Follow task order from tasks.md
4. **Test thoroughly**: Run unit + integration tests
5. **Create PR**: Document changes, reference spec

---

## References

- [Spec](./spec.md): Full feature specification
- [Research](./research.md): Technical research findings
- [Data Model](./data-model.md): Entity definitions
- [Contracts](./contracts/): JSON-RPC message schemas
- [Plan](./plan.md): Implementation plan

## Support

If blocked, check:
1. [Research findings](./research.md) for implementation patterns
2. [Data model](./data-model.md) for type definitions
3. [Contracts](./contracts/) for message formats
4. Claude Code Router documentation: https://github.com/flowji/ccr
