---
Date Created: 2026-01-05T19:25:00Z
Date Updated: 2026-01-05T19:25:00Z
---

# Contracts: Enhanced UI Features

TypeScript interface definitions for webview-extension communication and data models.

## Files

- **[data-model.ts](data-model.ts)** - Core entity type definitions
- **[webview-messages.ts](webview-messages.ts)** - Messages sent from webview to extension
- **[extension-messages.ts](extension-messages.ts)** - Messages sent from extension to webview

## Usage

These TypeScript files serve as the **contract** between the webview UI and the VS Code extension backend. They define:

1. **Data structures** for UI state and preferences
2. **Message formats** for bidirectional communication
3. **Type safety** for message passing

### In Extension Code (src/)

```typescript
import { WebviewMessage } from '../specs/003-enhanced-ui/contracts/webview-messages';
import { PermissionModeConfig } from '../specs/003-enhanced-ui/contracts/data-model';

webviewPanel.webview.onDidReceiveMessage((message: WebviewMessage) => {
  switch (message.type) {
    case 'permissionModeChanged':
      handlePermissionModeChange(message.mode, message.yoloMode);
      break;
    // ... other cases
  }
});
```

### In Webview Code (media/webview.js)

Since webview runs in browser context (no TypeScript), these contracts serve as documentation:

```javascript
// Send message to extension (matches PermissionModeChangedMessage interface)
vscode.postMessage({
  type: 'permissionModeChanged',
  mode: 'auto',
  yoloMode: false
});

// Receive message from extension (matches PermissionModeStateMessage interface)
window.addEventListener('message', (event) => {
  const message = event.data;
  if (message.type === 'permissionModeState') {
    updateUI(message.config);
  }
});
```

## Message Flow Examples

### Permission Mode Change

```
Webview                          Extension
  │                                  │
  ├─ permissionModeChanged ─────────>│
  │  { mode: 'auto', yoloMode: false} │
  │                                  │
  │<──────── permissionModeState ────┤
  │  { config: { mode: 'auto', ... }}│
```

### File Reference Resolution

```
Webview                          Extension
  │                                  │
  ├─ filesDropped ──────────────────>│
  │  { filePaths: ['./src/foo.ts'] } │
  │                                  │
  │                         (reads file, resolves metadata)
  │                                  │
  │<─── fileReferencesResolved ──────┤
  │  { files: [{ path, content, ... }]}
```

### Command Discovery

```
Webview                          Extension
  │                                  │
  ├─ requestCommands ───────────────>│
  │                                  │
  │                       (scans ~/.claude/commands/)
  │                                  │
  │<──────── commandsList ───────────┤
  │  { commands: [{ name, desc, ...}]}
```

## Type Safety

To ensure type safety across the extension:

1. **Copy these contracts** to `src/types.ts` (or import directly)
2. **Use discriminated unions** for message handling
3. **Validate messages** at runtime (especially from webview)

Example validation:

```typescript
function isPermissionModeChangedMessage(msg: any): msg is PermissionModeChangedMessage {
  return msg.type === 'permissionModeChanged'
    && ['ask', 'auto', 'plan'].includes(msg.mode)
    && typeof msg.yoloMode === 'boolean';
}
```

## References

- [../data-model.md](../data-model.md) - Detailed entity documentation
- [../spec.md](../spec.md) - Functional requirements
- [../research.md](../research.md) - Implementation decisions
