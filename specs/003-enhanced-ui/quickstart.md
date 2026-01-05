---
Date Created: 2026-01-05T19:30:00Z
Date Updated: 2026-01-05T19:30:00Z
---

# Quickstart: Enhanced UI Features

Fast-track guide for implementing Spec 003 UI enhancements

## Prerequisites

- ✅ Spec 002 (Claude Code Integration) must be complete
- ✅ Current Open Chat extension is running with basic chat functionality
- ✅ Familiarity with VS Code Extension API
- ✅ TypeScript 5.3.3 and Node.js 20.x installed

## Implementation Order (by Priority)

Follow this sequence to deliver value incrementally:

### Phase 1: P1 Features (Core Functionality)
1. **Permission Modes UI** (2-3 hours) - Critical for user trust
2. **Inline Diff Viewer** (3-4 hours) - Essential for code review

### Phase 2: P2 Features (Enhanced UX)
3. **Thinking Indicator** (1 hour) - Quick win, pure UI
4. **Slash Commands Modal** (2-3 hours) - Improves discoverability
5. **@ File Mentions** (2-3 hours) - Streamlines file referencing

### Phase 3: P3 Features (Advanced)
6. **Model Selection** (1-2 hours) - Power user feature

**Total Estimated Time**: 11-18 hours

---

## Quick Setup

### 1. Copy Contract Types

```bash
# From specs/003-enhanced-ui/contracts/
cp contracts/data-model.ts ../../src/types/ui-types.ts
cp contracts/webview-messages.ts ../../src/types/webview-messages.ts
cp contracts/extension-messages.ts ../../src/types/extension-messages.ts
```

### 2. Create UI Component Files

```bash
mkdir -p src/ui
touch src/ui/permission-modes.ts
touch src/ui/diff-viewer.ts
touch src/ui/command-palette.ts
touch src/ui/file-picker.ts
touch src/ui/model-selector.ts
touch src/ui/thinking-indicator.ts
```

### 3. Create Webview Component Templates

```bash
mkdir -p media/ui-components
touch media/ui-components/modal.css
touch media/ui-components/permission-toggle.html
touch media/ui-components/command-palette.html
touch media/ui-components/file-picker.html
```

---

## Feature Implementation Guides

### Feature 1: Permission Modes UI (P1)

**Time**: 2-3 hours | **Files**: `src/ui/permission-modes.ts`, `media/webview.js`, `media/style.css`

#### Step 1: Add UI Toggle (15 min)

```html
<!-- Add to media/webview.js template -->
<div class="permission-mode-toggle">
  <button id="mode-ask" class="mode-btn active" title="Ask Before Edits">
    <span class="icon">🛡️</span>
    <span class="label">Ask</span>
  </button>
  <button id="mode-auto" class="mode-btn" title="Auto-Accept">
    <span class="icon">⚡</span>
    <span class="label">Auto</span>
  </button>
  <button id="mode-plan" class="mode-btn" title="Plan Mode">
    <span class="icon">📋</span>
    <span class="label">Plan</span>
  </button>
  <button id="mode-yolo" class="mode-btn yolo" title="YOLO Mode">
    <span class="icon">🚀</span>
    <span class="label">YOLO</span>
  </button>
</div>
```

#### Step 2: Handle Mode Changes (30 min)

```javascript
// In media/webview.js
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.id.replace('mode-', '');
    const yoloMode = mode === 'yolo';

    vscode.postMessage({
      type: 'permissionModeChanged',
      mode: yoloMode ? 'auto' : mode,
      yoloMode: yoloMode
    });

    // Update active state
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});
```

#### Step 3: Extension-Side Handler (1 hour)

```typescript
// src/ui/permission-modes.ts
import * as vscode from 'vscode';
import { PermissionModeConfig } from '../types/ui-types';

export class PermissionModeManager {
  private config: PermissionModeConfig;

  constructor(private context: vscode.ExtensionContext) {
    this.config = this.loadConfig();
  }

  private loadConfig(): PermissionModeConfig {
    const config = vscode.workspace.getConfiguration('openChat');
    return {
      mode: config.get('permissionMode', 'ask'),
      alwaysAllowPatterns: config.get('alwaysAllowPatterns', []),
      yoloMode: config.get('yoloMode', false),
      lastModified: new Date()
    };
  }

  async setMode(mode: 'ask' | 'auto' | 'plan', yoloMode: boolean) {
    this.config = { ...this.config, mode, yoloMode, lastModified: new Date() };

    const config = vscode.workspace.getConfiguration('openChat');
    await config.update('permissionMode', mode, vscode.ConfigurationTarget.Workspace);
    await config.update('yoloMode', yoloMode, vscode.ConfigurationTarget.Workspace);
  }

  getConfig(): PermissionModeConfig {
    return this.config;
  }
}
```

#### Step 4: Wire Up Messaging (30 min)

```typescript
// In src/panel-manager.ts or wherever webview messages are handled
webviewPanel.webview.onDidReceiveMessage(async (message) => {
  if (message.type === 'permissionModeChanged') {
    await permissionModeManager.setMode(message.mode, message.yoloMode);

    // Send confirmation back to webview
    webviewPanel.webview.postMessage({
      type: 'permissionModeState',
      config: permissionModeManager.getConfig()
    });
  }
});
```

**Testing**:
- Toggle between modes, verify VS Code settings update
- Reload window, verify mode persists
- Verify visual indicator shows active mode

---

### Feature 2: Inline Diff Viewer (P1)

**Time**: 3-4 hours | **Files**: `src/ui/diff-viewer.ts`, `media/webview.js`

#### Step 1: Parse Diff Format (1 hour)

```typescript
// src/ui/diff-viewer.ts
import { DiffDisplayData, DiffHunk, DiffLine } from '../types/ui-types';

export function parseDiff(diffString: string, filePath: string, language: string): DiffDisplayData {
  const hunks: DiffHunk[] = [];
  const lines = diffString.split('\n');

  let currentHunk: DiffHunk | null = null;
  let oldLineNo = 0;
  let newLineNo = 0;

  for (const line of lines) {
    // Parse hunk header: @@ -10,5 +12,6 @@
    if (line.startsWith('@@')) {
      const match = line.match(/@@ -(\d+),(\d+) \+(\d+),(\d+) @@/);
      if (match) {
        if (currentHunk) hunks.push(currentHunk);

        oldLineNo = parseInt(match[1]);
        newLineNo = parseInt(match[3]);

        currentHunk = {
          oldStart: oldLineNo,
          oldLines: parseInt(match[2]),
          newStart: newLineNo,
          newLines: parseInt(match[4]),
          lines: []
        };
      }
      continue;
    }

    if (!currentHunk) continue;

    const diffLine: DiffLine = {
      type: line.startsWith('+') ? 'add' : line.startsWith('-') ? 'remove' : 'context',
      content: line.slice(1),  // Remove +/- prefix
      oldLineNo: null,
      newLineNo: null
    };

    if (diffLine.type === 'remove' || diffLine.type === 'context') {
      diffLine.oldLineNo = oldLineNo++;
    }
    if (diffLine.type === 'add' || diffLine.type === 'context') {
      diffLine.newLineNo = newLineNo++;
    }

    currentHunk.lines.push(diffLine);
  }

  if (currentHunk) hunks.push(currentHunk);

  const totalLines = lines.length;
  const truncated = totalLines > 500;

  return {
    filePath,
    relativePath: filePath.split('/').slice(-3).join('/'),  // Last 3 segments
    language,
    diffString,
    hunks: truncated ? truncateHunks(hunks) : hunks,
    truncated,
    totalLines,
    displayedLines: truncated ? 500 : totalLines
  };
}

function truncateHunks(hunks: DiffHunk[]): DiffHunk[] {
  // Keep first 250 + last 250 lines while preserving hunk boundaries
  // Implementation left as exercise
  return hunks;
}
```

#### Step 2: Render Diff HTML (1-2 hours)

```javascript
// In media/webview.js
function renderDiff(diffData) {
  const container = document.createElement('div');
  container.className = 'diff-container';

  // Header
  const header = document.createElement('div');
  header.className = 'diff-header';
  header.innerHTML = `
    <span class="diff-file-path">${diffData.relativePath}</span>
    <button class="diff-action-btn" onclick="openInDiffEditor('${diffData.filePath}')">
      Open in Diff Editor
    </button>
  `;
  container.appendChild(header);

  // Diff content
  const diffContent = document.createElement('pre');
  diffContent.className = `diff-content language-${diffData.language}`;

  for (const hunk of diffData.hunks) {
    for (const line of hunk.lines) {
      const lineDiv = document.createElement('div');
      lineDiv.className = `diff-line diff-${line.type}`;
      lineDiv.innerHTML = `
        <span class="line-no old">${line.oldLineNo || ''}</span>
        <span class="line-no new">${line.newLineNo || ''}</span>
        <span class="line-content">${escapeHtml(line.content)}</span>
      `;
      diffContent.appendChild(lineDiv);
    }
  }

  container.appendChild(diffContent);

  if (diffData.truncated) {
    const expandBtn = document.createElement('button');
    expandBtn.className = 'diff-expand-btn';
    expandBtn.textContent = `Show all ${diffData.totalLines} lines`;
    expandBtn.onclick = () => expandDiff(diffData.filePath);
    container.appendChild(expandBtn);
  }

  return container;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
```

#### Step 3: Add Syntax Highlighting (30 min)

Include Prism.js or Highlight.js in webview HTML, apply to code blocks after rendering.

#### Step 4: Open in Diff Editor (30 min)

```typescript
// src/ui/diff-viewer.ts
import * as vscode from 'vscode';

export async function openInDiffEditor(originalPath: string, modifiedContent: string) {
  const originalUri = vscode.Uri.file(originalPath);

  // Create temporary file for modified content
  const tempUri = originalUri.with({
    scheme: 'untitled',
    path: originalPath + '.modified'
  });

  const doc = await vscode.workspace.openTextDocument(tempUri);
  const editor = await vscode.window.showTextDocument(doc, { preview: false });
  await editor.edit(edit => {
    edit.insert(new vscode.Position(0, 0), modifiedContent);
  });

  await vscode.commands.executeCommand(
    'vscode.diff',
    originalUri,
    tempUri,
    `${path.basename(originalPath)} ↔ Modified`
  );
}
```

**Testing**:
- Display diffs with various sizes (<100 lines, 200 lines, >500 lines)
- Verify syntax highlighting works
- Click "Open in Diff Editor", verify VS Code diff opens

---

### Feature 3: Thinking Indicator (P2)

**Time**: 1 hour | **Files**: `media/webview.js`, `media/style.css`

#### Quick Implementation (Pure CSS + JS)

```html
<!-- Add to webview -->
<div id="thinking-indicator" class="thinking-indicator" style="display: none;">
  <div class="thinking-dots">
    <span></span><span></span><span></span>
  </div>
  <span class="thinking-text">Claude is thinking...</span>
</div>
```

```css
/* media/style.css */
.thinking-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--vscode-editor-inactiveSelectionBackground);
  border-radius: 4px;
  margin: 8px 0;
}

.thinking-dots span {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--vscode-progressBar-background);
  animation: thinking-pulse 1.4s infinite ease-in-out;
}

.thinking-dots span:nth-child(1) { animation-delay: -0.32s; }
.thinking-dots span:nth-child(2) { animation-delay: -0.16s; }

@keyframes thinking-pulse {
  0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1); }
}
```

```javascript
// Toggle thinking state
function setThinking State(isThinking) {
  const indicator = document.getElementById('thinking-indicator');
  indicator.style.display = isThinking ? 'flex' : 'none';
}
```

---

## Common Patterns

### Message Passing Template

```typescript
// Extension → Webview
webviewPanel.webview.postMessage({
  type: 'messageType',
  payload: data
});

// Webview → Extension
vscode.postMessage({
  type: 'messageType',
  payload: data
});

// Webview listener
window.addEventListener('message', (event) => {
  const message = event.data;
  switch (message.type) {
    case 'messageType':
      handleMessage(message);
      break;
  }
});
```

### State Persistence Pattern

```typescript
// Save to workspace state
await context.workspaceState.update('key', value);

// Load from workspace state
const value = context.workspaceState.get('key', defaultValue);

// Listen for config changes
vscode.workspace.onDidChangeConfiguration((e) => {
  if (e.affectsConfiguration('openChat.permissionMode')) {
    reloadPermissionMode();
  }
});
```

---

## Testing Checklist

### Permission Modes
- [ ] Toggle between Ask/Auto/Plan modes
- [ ] YOLO mode activates
- [ ] Mode persists after reload
- [ ] Visual indicator shows correct mode
- [ ] Always Allow patterns work

### Diff Viewer
- [ ] Diffs render with syntax highlighting
- [ ] Truncation works for >500 lines
- [ ] Expand button shows full diff
- [ ] Open in Diff Editor works
- [ ] Multiple file diffs display correctly

### Command Palette
- [ ] Opens on "/" key
- [ ] Filters commands in real-time
- [ ] Shows built-in + custom commands
- [ ] Inserts command on selection
- [ ] Closes on Escape

### File Mentions
- [ ] Opens on "@" key
- [ ] Filters files in real-time
- [ ] Drag-and-drop works
- [ ] Line ranges parse correctly
- [ ] File content resolves

### Model Selection
- [ ] Dropdown shows available models
- [ ] Selection sends /model command
- [ ] Visual confirmation appears
- [ ] Preference persists per session

### Thinking Indicator
- [ ] Shows during processing
- [ ] Hides when complete
- [ ] Animation is smooth

---

## Troubleshooting

### Issue: Webview messages not receiving
**Solution**: Check CSP, ensure vscode API is acquired:
```javascript
const vscode = acquireVsCodeApi();
```

### Issue: State not persisting
**Solution**: Use workspace state, not global state:
```typescript
context.workspaceState.update('key', value);  // ✅
context.globalState.update('key', value);     // ❌ (wrong scope)
```

### Issue: Diff syntax highlighting not working
**Solution**: Ensure language class matches Prism.js format:
```html
<pre class="language-typescript">  <!-- ✅ -->
<pre class="lang-ts">                 <!-- ❌ -->
```

---

## Performance Tips

1. **Debounce Search Inputs**: 150ms for smooth typing
2. **Virtual Scrolling**: For lists >100 items
3. **Lazy Load**: Only render visible diff hunks
4. **Cache Commands**: Load once at startup, not per palette open
5. **Batch State Updates**: Update UI once per message, not per field

---

## Next Steps

After completing this spec:
1. Proceed to `/speckit.tasks` to generate implementation tasks
2. Review [../plan.md](../plan.md) for full architecture
3. Check [../research.md](../research.md) for implementation decisions
4. Run multi-window tests from Spec 001

---

## References

- [spec.md](spec.md) - Feature requirements
- [data-model.md](data-model.md) - Entity definitions
- [research.md](research.md) - Technical decisions
- [contracts/](contracts/) - Type definitions
- [VS Code Extension API](https://code.visualstudio.com/api)
- [Claude Code Docs](https://code.claude.com/docs/en)
