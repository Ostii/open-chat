---
Date Created: 2026-01-05T18:21:00Z
Date Updated: 2026-01-05T18:21:00Z
---

# Data Model: Claude Code IDE Integration

**Feature**: 002-ccr-integration
**Phase**: Phase 1 - Design
**Status**: Complete

## Overview

This document defines all data structures required for WebSocket-based Claude Code IDE Integration. The model supports multi-session management with independent Claude Code processes per chat panel.

---

## Core Entities

### ClaudeCodeSession

**Purpose**: Manages the complete lifecycle of one Claude Code process, including WebSocket server, lock file, and communication

**Location**: `src/claude-session.ts`

```typescript
interface ClaudeCodeSession {
  // Identifiers
  sessionId: string;              // Unique session ID (UUID)
  panelId: string;                // Associated webview panel ID

  // Process Management
  claudeProcess: ChildProcess | null;
  processStartTime: number;       // Timestamp of process spawn
  processExitCode: number | null;

  // WebSocket Server
  wsServer: WebSocket.Server | null;
  wsConnection: WebSocket | null; // Active Claude Code connection
  port: number;                   // Assigned port (0 = not started)

  // Authentication
  authToken: string;              // UUID for WebSocket authentication

  // State
  status: SessionStatus;          // Current lifecycle state
  errorMessage?: string;          // Last error if status = 'error'
}

enum SessionStatus {
  INITIALIZING = 'initializing',   // Creating WebSocket server
  WAITING_CONNECTION = 'waiting',  // Lock file written, waiting for Claude
  CONNECTED = 'connected',         // Claude Code connected
  DISCONNECTED = 'disconnected',   // Connection lost
  ERROR = 'error',                 // Failed to start or crashed
  DISPOSED = 'disposed'            // Cleanup complete
}
```

**State Transitions**:
```
INITIALIZING → WAITING_CONNECTION → CONNECTED → DISPOSED
     ↓                ↓                  ↓
   ERROR            ERROR             DISCONNECTED → CONNECTED (reconnect)
                                           ↓
                                        DISPOSED
```

**Validation Rules**:
- `sessionId` MUST be unique across all active sessions
- `port` MUST be in range 10000-65535 when status != INITIALIZING
- `authToken` MUST be valid UUID v4
- `processExitCode` only set when process exits
- `wsConnection` only non-null when status = CONNECTED

---

### LockFile

**Purpose**: Discovery file enabling Claude Code to locate and authenticate with WebSocket server

**Location**: `~/.claude/ide/[port].lock`

```typescript
interface LockFile {
  pid: number;                    // Extension process PID
  workspaceFolders: string[];     // Absolute paths to open workspaces
  ideName: string;                // Always "Open Chat"
  transport: 'ws';                // Always WebSocket transport
  authToken: string;              // UUID for authentication
}
```

**File Operations**:

```typescript
interface LockFileManager {
  writeLockFile(port: number, authToken: string): Promise<void>;
  readLockFile(port: number): Promise<LockFile | null>;
  deleteLockFile(port: number): Promise<void>;
  cleanupStaleLockFiles(): Promise<void>; // Remove files with dead PIDs
}
```

**Validation Rules**:
- `pid` MUST match current extension process ID
- `workspaceFolders` MUST contain absolute paths
- `authToken` MUST be valid UUID v4
- File MUST be deleted when session disposed
- File permissions: 0644 (readable by Claude Code process)

---

### JsonRpcMessage

**Purpose**: Structured messages following JSON-RPC 2.0 protocol for IDE ↔ Claude Code communication

**Location**: `src/types.ts`

```typescript
// Base JSON-RPC 2.0 structure
interface JsonRpcMessage {
  jsonrpc: '2.0';
  id?: string | number;  // Optional for notifications
}

// Request from IDE to Claude Code
interface JsonRpcRequest extends JsonRpcMessage {
  method: string;
  params?: unknown;
  id: string | number;   // Required for requests
}

// Response from Claude Code to IDE
interface JsonRpcResponse extends JsonRpcMessage {
  result?: unknown;
  error?: JsonRpcError;
  id: string | number;
}

// Error structure
interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

// Notification (no response expected)
interface JsonRpcNotification extends JsonRpcMessage {
  method: string;
  params?: unknown;
  // id intentionally omitted
}
```

**Message Types**:

```typescript
// User sends message to Claude
interface UserMessageRequest extends JsonRpcRequest {
  method: 'user_message';
  params: {
    content: ContentBlock[];
  };
}

// Claude streams response back
interface StreamChunkNotification extends JsonRpcNotification {
  method: 'stream_chunk';
  params: {
    content: string;
  };
}

// Stream complete
interface StreamEndNotification extends JsonRpcNotification {
  method: 'stream_end';
  params: {
    messageId: string;
  };
}

// User stops generation
interface StopGenerationRequest extends JsonRpcRequest {
  method: 'stop_generation';
  params: Record<string, never>; // Empty params
}

// Content block structure (MCP format)
interface ContentBlock {
  type: 'text' | 'image' | 'tool_use' | 'tool_result';
  text?: string;
  // Additional fields based on type
}
```

**Validation Rules**:
- `jsonrpc` MUST be exactly "2.0"
- Requests MUST have `id` field
- Responses MUST have matching `id` from request
- Notifications MUST NOT have `id` field
- Either `result` or `error` MUST be present in response (not both)

---

### ChatPanel (Existing - Updated)

**Purpose**: Represents webview panel with associated Claude Code session

**Location**: `src/types.ts`

```typescript
interface ChatPanel {
  panel: vscode.WebviewPanel;
  panelId: string;                // Unique panel ID
  session: ClaudeCodeSession;     // UPDATED: Associated Claude session
  createdAt: number;              // Timestamp
}
```

**Changes from current**:
- **Removed**: `agentId` (no longer needed, session manages identity)
- **Added**: `session` (reference to ClaudeCodeSession)
- **Added**: `createdAt` (for debugging/monitoring)

---

### Message (Existing - Kept Unchanged)

**Purpose**: Represents stored chat message for history

**Location**: `src/types.ts`

```typescript
interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}
```

**No changes required** - Chat history is managed by Claude Code, extension only handles display.

---

### SessionConfig

**Purpose**: Configuration parameters for spawning Claude Code sessions

**Location**: `src/types.ts`

```typescript
interface SessionConfig {
  // CCR Configuration
  ccrBaseUrl: string;             // Default: 'http://127.0.0.1:3456'

  // Process Configuration
  claudeCommand: string;          // 'ccr code' or 'claude'
  spawnTimeout: number;           // Max time to wait for process start (ms)
  connectionTimeout: number;      // Max time to wait for WebSocket connection (ms)

  // Workspace Configuration
  workspaceFolders: string[];     // Open workspace paths

  // Performance
  maxConcurrentSessions: number;  // Default: 10
}
```

**Validation Rules**:
- `ccrBaseUrl` MUST be valid HTTP URL
- `claudeCommand` MUST be executable in PATH
- `spawnTimeout` and `connectionTimeout` MUST be positive integers
- `workspaceFolders` MUST contain absolute paths

---

## Removed Entities

### StreamMessage (Removed)

**Reason**: Replaced by `JsonRpcNotification` for protocol compliance

**Old Definition** (from current code):
```typescript
interface StreamMessage {
  type: 'streamChunk' | 'streamEnd' | 'streamError';
  content?: string;
  error?: string;
}
```

**Migration**: All streaming logic moves to JSON-RPC 2.0 notifications (see `StreamChunkNotification`, `StreamEndNotification` above).

---

## Relationships

```
ChatPanel
   ↓ owns
ClaudeCodeSession
   ↓ manages
   ├─ Child Process (Claude Code CLI)
   ├─ WebSocket Server
   │    ↓ writes
   ├─ Lock File (~/.claude/ide/[port].lock)
   └─ WebSocket Connection
        ↓ exchanges
      JsonRpcMessage (requests/responses/notifications)
```

**Lifecycle**:
1. `ChatPanel` created → spawns `ClaudeCodeSession`
2. `ClaudeCodeSession` creates WebSocket server → assigns port
3. `ClaudeCodeSession` writes `LockFile` with port and authToken
4. `ClaudeCodeSession` spawns Claude Code process with environment vars
5. Claude Code reads `LockFile`, connects to WebSocket with authToken
6. `ClaudeCodeSession` validates authToken, accepts connection
7. Bidirectional `JsonRpcMessage` exchange begins
8. `ChatPanel` disposed → `ClaudeCodeSession.dispose()` → cleanup

---

## Storage & Persistence

### Lock Files
- **Location**: `~/.claude/ide/*.lock`
- **Format**: JSON
- **Lifecycle**: Created on session start, deleted on disposal
- **Permissions**: 0644 (world-readable)
- **Cleanup**: Stale files (dead PID) removed on extension activation

### Chat History
- **Location**: `~/.claude/` (managed by Claude Code, not extension)
- **Format**: Internal Claude Code format
- **Access**: Read-only from extension perspective
- **Persistence**: Survives extension reload, panel close

### Extension State
- **Location**: VS Code workspace state API
- **Stored**: Panel IDs for serialization/deserialization
- **Format**: `{ panelId: string, sessionId: string }[]`
- **Usage**: Restore panels on window reload

---

## Error States

### Session Errors

```typescript
enum SessionErrorCode {
  COMMAND_NOT_FOUND = 'COMMAND_NOT_FOUND',       // Claude CLI not installed
  SPAWN_FAILED = 'SPAWN_FAILED',                 // Process spawn error
  PORT_ALLOCATION_FAILED = 'PORT_ALLOCATION_FAILED',
  LOCK_FILE_WRITE_FAILED = 'LOCK_FILE_WRITE_FAILED',
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',      // Claude didn't connect
  AUTH_FAILED = 'AUTH_FAILED',                   // Invalid authToken
  UNEXPECTED_DISCONNECT = 'UNEXPECTED_DISCONNECT',
  PROCESS_CRASHED = 'PROCESS_CRASHED'            // Non-zero exit code
}

interface SessionError {
  code: SessionErrorCode;
  message: string;
  timestamp: number;
  retryable: boolean;  // Can user retry?
}
```

**Error Handling**:
- `COMMAND_NOT_FOUND`: Show error, link to installation instructions
- `SPAWN_FAILED`, `LOCK_FILE_WRITE_FAILED`: Show error, suggest checking permissions
- `CONNECTION_TIMEOUT`: Retry once, then show error
- `AUTH_FAILED`: Log error, should never happen (internal bug)
- `PROCESS_CRASHED`: Show error with exit code, offer restart

---

## Performance Constraints

From spec success criteria:

| Metric | Target | Enforcement |
|--------|--------|-------------|
| Process spawn time | <3s | Spawn timeout configured in SessionConfig |
| First token latency | <1s | Measured from request to first stream_chunk |
| Cleanup time | <2s | Dispose timeout, force kill after 5s |
| Memory per session | <100MB | Monitored via process.memoryUsage() |
| Concurrent sessions | 5+ | Validated via maxConcurrentSessions config |
| Message delivery | 99%+ | WebSocket ACK tracking |

---

## Type Safety

All types defined in TypeScript with strict mode enabled:
- No `any` types (use `unknown` for JSON-RPC params)
- All fields explicitly typed
- Discriminated unions for message types (via `method` field)
- Runtime validation for external data (lock files, WebSocket messages)

---

## Next Steps

With data model complete, Phase 1 continues with:
1. **contracts/**: JSON-RPC 2.0 message schemas (OpenAPI format)
2. **quickstart.md**: Development setup guide
3. **Update agent context**: Add ws library, WebSocket patterns to agent knowledge
