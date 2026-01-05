# Data Model: Core Chat Setup

**Feature**: 001-core-chat
**Date**: 2026-01-04
**Source**: Extracted from [spec.md](spec.md) Key Entities section

## Entities

### ChatSession

A single chat conversation within the sidebar.

**Fields**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | ✅ | Unique session identifier (UUID) |
| `title` | `string` | ✅ | Session display name (auto-generated or user-provided) |
| `messages` | `Message[]` | ✅ | Array of messages in this session |
| `createdAt` | `number` | ✅ | Unix timestamp of session creation |
| `updatedAt` | `number` | ✅ | Unix timestamp of last activity |
| `context` | `string[]` | ❌ | File/workspace context attached to session |
| `metadata` | `Record<string, any>` | ❌ | Additional session metadata |

**Validation Rules**:
- `id` MUST be unique across all sessions
- `title` MUST NOT be empty string
- `messages` array MAY be empty (new session)
- `createdAt` MUST be <= `updatedAt`

**State Transitions**:
1. **Created** → `messages` is empty array
2. **Active** → User is currently viewing/interacting with session
3. **Inactive** → Session exists but not currently active
4. **Persisted** → Session saved to storage (all states persisted)

**Relationships**:
- One ChatSession contains many Messages
- One SessionManager manages many ChatSessions

---

### Message

Individual message in a chat session.

**Fields**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | ✅ | Unique message identifier |
| `role` | `'user' \| 'assistant' \| 'system'` | ✅ | Message sender |
| `content` | `string` | ✅ | Message text content |
| `timestamp` | `number` | ✅ | Unix timestamp when message was created |

**Validation Rules**:
- `role` MUST be one of: `user`, `assistant`, `system`
- `content` MUST NOT be empty string
- `timestamp` MUST be monotonically increasing within a session

**Relationships**:
- One Message belongs to one ChatSession

---

### SessionManager (Webview-side)

Manages multiple ChatSession instances, active session state, and tab UI rendering.

**Fields/State**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sessions` | `ChatSession[]` | ✅ | Array of all chat sessions |
| `activeSessionId` | `string \| null` | ✅ | ID of currently active session (null if none) |

**Methods** (Conceptual):
- `createSession()` → Create new empty ChatSession
- `switchSession(id: string)` → Set active session
- `closeSession(id: string)` → Remove session (with confirmation)
- `persist()` → Save all sessions to VS Code state
- `restore()` → Load sessions from VS Code state
- `render()` → Update UI (tab bar + active chat area)

**State Persistence**:
- Stored in webview via `vscode.setState()` / `vscode.getState()`
- Also backed up to extension's `globalState` for cross-restart persistence

**Relationships**:
- One SessionManager manages many ChatSessions

---

### Workspace Storage (Extension-side)

Directory structure for persisting all sessions, isolated per VS Code workspace.

**Structure** (Conceptual):
```typescript
{
  workspaceId: string;           // Unique identifier for workspace
  sessionsPath: string;          // File path for session storage
  sessions: Record<string, ChatSession>; // All sessions by ID
}
```

**File Storage Pattern**:
- Path: `.chat-flow/sessions/<workspace-hash>.json` (or VS Code's storage API)
- Format: JSON serialization of `sessions` array
- Isolation: Each VS Code workspace has independent storage

**Validation Rules**:
- Storage directory MUST be created if doesn't exist (FR-014)
- Corrupted files SHOULD be logged and recovered (create new empty sessions)

---

## Relationships Diagram

```
SessionManager (webview)
    ├──> ChatSession 1
    │       ├──> Message 1
    │       ├──> Message 2
    │       └──> Message N
    ├──> ChatSession 2
    │       └──> Message(s)
    └──> ChatSession N
            └──> Message(s)

Extension Backend
    └──> Workspace Storage
            └──> Persisted sessions JSON
```

---

## State Flow

### Session Creation (FR-011)
1. User clicks "New Chat" button
2. SessionManager.createSession() generates UUID
3. New ChatSession added to `sessions` array
4. `activeSessionId` set to new session ID
5. SessionManager.persist() saves state
6. SessionManager.render() updates UI

### Tab Switching (FR-008, SC-005)
1. User clicks tab
2. SessionManager.switchSession(id) called
3. `activeSessionId` updated
4. SessionManager.persist() saves state
5. SessionManager.render() updates active chat area
6. **Performance**: Must complete in <200ms (SC-005)

### Sidebar Hide/Reopen (FR-010, SC-006)
1. User hides sidebar → webview deallocated
2. On reopen: webview recreated
3. SessionManager constructor calls restore()
4. `vscode.getState()` retrieves persisted state
5. `sessions` and `activeSessionId` restored
6. SessionManager.render() reconstructs UI

### VS Code Restart (FR-006, SC-003)
1. Before exit: SessionManager.persist() → `globalState`
2. On restart: Extension re-activates
3. ConversationHistory reads from `globalState`
4. Sends restore message to webview
5. SessionManager.restore() rebuilds state

---

## Edge Case Handling

### Corrupted State (from spec edge cases)
- **Scenario**: `getState()` returns invalid/corrupted data
- **Handling**: Log error, initialize with empty sessions array, notify user

### Memory Limits (SC-007)
- **Scenario**: User creates 50th session
- **Handling**: Warn at 10 sessions, block at 20 sessions, suggest closing old sessions

### Webview Crash (from spec edge cases)
- **Scenario**: Webview crashes mid-session
- **Handling**: Extension-side backup in `globalState` survives crash, restore on webview recreation
