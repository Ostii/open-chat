# Webview ↔ Extension Message Protocol

**Feature**: 001-core-chat
**Date**: 2026-01-04
**Purpose**: Define message passing contract between webview (React) and extension backend

## Overview

VS Code extensions use message passing for webview ↔ extension communication:
- **Webview → Extension**: `vscode.postMessage(message)`
- **Extension → Webview**: `webview.postMessage(message)`

This document defines the message types and payloads for session management.

---

## Message Types

### Client Messages (Webview → Extension)

Messages sent from webview to extension backend.

#### `SESSION_CREATE`

Create a new chat session.

```typescript
{
  type: 'SESSION_CREATE'
  data: null
}
```

**Response**: Extension creates session, sends `SESSION_CREATED` back

---

#### `SESSION_SWITCH`

Switch to a different active session.

```typescript
{
  type: 'SESSION_SWITCH'
  data: {
    sessionId: string
  }
}
```

**Response**: Extension updates active session, sends confirmation

---

####`SESSION_CLOSE`

Close/delete a session.

```typescript
{
  type: 'SESSION_CLOSE'
  data: {
    sessionId: string
  }
}
```

**Response**: Extension removes session, sends `SESSION_CLOSED`

---

#### `SESSION_SAVE`

Save session state to persistent storage.

```typescript
{
  type: 'SESSION_SAVE'
  data: {
    session: ChatSession
  }
}
```

**Response**: Extension persists to `globalState`

---

#### `SESSION_GET_ALL`

Request all sessions from extension.

```typescript
{
  type: 'SESSION_GET_ALL'
  data: null
}
```

**Response**: Extension sends `SESSION_LIST` with all sessions

---

### Server Messages (Extension → Webview)

Messages sent from extension backend to webview.

#### `SESSION_CREATED`

Notify webview that new session was created.

```typescript
{
  type: 'SESSION_CREATED'
  data: {
    session: ChatSession
  }
}
```

---

#### `SESSION_LIST`

Send all sessions to webview (usually in response to `SESSION_GET_ALL` or on init).

```typescript
{
  type: 'SESSION_LIST'
  data: {
    sessions: ChatSession[]
    activeSessionId: string | null
  }
}
```

---

#### `SESSION_CLOSED`

Confirm session was closed.

```typescript
{
  type: 'SESSION_CLOSED'
  data: {
    sessionId: string
  }
}
```

---

#### `SESSION_RESTORE`

Restore sessions from persistent storage (sent on webview init).

```typescript
{
  type: 'SESSION_RESTORE'
  data: {
    sessions: ChatSession[]
    activeSessionId: string | null
  }
}
```

---

## State Persistence Protocol

### Webview-Side Persistence

Uses VS Code's built-in state API:

```typescript
// Save state
const vscode = acquireVsCodeApi();
vscode.setState({
  sessions: ChatSession[],
  activeSessionId: string | null
});

// Restore state
const previousState = vscode.getState();
if (previousState) {
  this.sessions = previousState.sessions;
  this.activeSessionId = previousState.activeSessionId;
}
```

**When to persist**:
- After session creation
- After switching sessions
- After closing session
- After receiving new messages

---

### Extension-Side Persistence

Uses VS Code's `globalState` API:

```typescript
// Save to globalState
context.globalState.update('chatSessions', sessions);
context.globalState.update('activeSessionId', activeSessionId);

// Load from globalState
const sessions = context.globalState.get<ChatSession[]>('chatSessions', []);
const activeSessionId = context.globalState.get<string | null>('activeSessionId', null);
```

**When to persist**:
- On `SESSION_SAVE` message from webview
- Before extension deactivation
- Periodically (every 30 seconds if changes detected)

---

## Error Handling

### Invalid Session ID

**Scenario**: Webview requests session that doesn't exist

```typescript
{
  type: 'ERROR'
  data: {
    code: 'SESSION_NOT_FOUND'
    message: 'Session with ID ${sessionId} not found'
    sessionId: string
  }
}
```

**Webview action**: Remove session from local state, notify user

---

### Storage Failure

**Scenario**: Extension can't persist to storage

```typescript
{
  type: 'ERROR'
  data: {
    code: 'STORAGE_FAILED'
    message: 'Failed to save sessions to storage'
    details: string  // Error details
  }
}
```

**Webview action**: Show error notification, keep in-memory state

---

## Performance Requirements

From spec success criteria (SC-005):

- **Tab switching**: Session switch message + UI update MUST complete in <200ms
- **Restoration**: Loading all sessions on init SHOULD complete in <500ms
- **Persistence**: Saving to storage SHOULD be non-blocking (async)

---

## Backward Compatibility

**Version 1.0**: This initial contract
- Future versions MAY add new message types
- Existing message types MUST NOT change payload structure
- Use versioning in message if breaking changes needed:

```typescript
{
  type: 'SESSION_CREATE'
  version: '2.0'  // If payload structure changes
  data: { ... }
}
```

---

## Implementation Notes

### Twinny's Existing Pattern

Twinny already has conversation management messages. We're extending this pattern:

**Existing** (from `src/common/constants.ts`):
```typescript
export const CONVERSATION_EVENT_NAME = {
  getConversations: 'getConversations',
  getActiveConversation: 'getActiveConversation',
  setActiveConversation: 'setActiveConversation',
  removeConversation: 'removeConversation',
  saveConversation: 'saveConversation',
  clearAllConversations: 'clearAllConversations'
}
```

**Chat Flow extension**:
- Use existing event names where possible
- Add new events for multi-session management
- Maintain compatibility with Twinny's `ConversationHistory` class structure

---

## Testing Contract

### Unit Tests

- Mock `vscode.postMessage` and verify message payloads
- Test state persistence with mocked `globalState`
- Verify error handling for invalid session IDs

### Integration Tests

- Test full webview ↔ extension message flow
- Verify session persistence across reload
- Test concurrent session management
