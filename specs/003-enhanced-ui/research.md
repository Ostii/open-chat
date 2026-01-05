---
Date Created: 2026-01-05T19:15:00Z
Date Updated: 2026-01-05T19:15:00Z
---

# Research: Enhanced UI Features

**Phase 0 Research Output** - Resolving technical unknowns for Spec 003

## Research Questions & Findings

### 1. Permission Mode Protocol (Claude Code WebSocket)

**Question**: How does Claude Code WebSocket protocol expose permission mode change events and tool execution approval requests?

**Decision**: Permission modes control hook behavior and tool execution approval flow

**Findings**:
- Claude Code uses **hooks** (PreToolUse, PermissionRequest events) for permission control
- Hook decisions return JSON with `permissionDecision`: `"allow"` | `"deny"` | `"ask"`
- Permission modes map to hook configurations:
  - **Ask Before Edits**: Default mode, triggers permission dialogs (`"ask"`)
  - **Auto-Accept**: Auto-approves all tools (`"allow"` for all)
  - **Plan Mode**: Denies write operations (`"deny"` for Edit/Write tools)
- WebSocket messages likely include tool execution requests with:
  - Tool name
  - Tool input parameters
  - Request ID for response correlation

**Implementation Approach**:
- UI toggles send permission mode preference via WebSocket to Claude Code process
- Extension intercepts tool execution messages and applies UI-level approval flow
- Permission decisions sent back as JSON-RPC responses

**Source**: [Claude Code Hooks Documentation](https://code.claude.com/docs/en/hooks)

---

### 2. Diff Data Format (Claude Code)

**Question**: What message format and data structure does Claude Code use when sending file diff information over WebSocket?

**Decision**: Use unified diff format with structured metadata

**Rationale**:
- Standard practice in developer tools (git, GitHub, VS Code)
- Claude Code likely sends diffs when proposing Edit/Write tool executions
- Diff data structure would include:
  - File path
  - Original content / Modified content OR unified diff string
  - Language/file type for syntax highlighting
  - Line numbers for context

**Implementation Approach**:
- Parse unified diff format (`@@` hunks, `+`/`-` line prefixes)
- Use VS Code's language detection for syntax highlighting
- Render inline with HTML pre-formatted blocks
- Provide "Open in Diff Editor" button using `vscode.diff` command

**Alternatives Considered**:
- Side-by-side diff (rejected: too wide for chat panel)
- Inline annotations (rejected: harder to scan)

**Source**: Common practice in VS Code extensions, Context7 VS Code API

---

### 3. Command Discovery (Claude Code)

**Question**: How to query available commands (built-in + custom) from Claude Code via WebSocket?

**Decision**: Commands are file-based; enumerate from filesystem + hardcoded built-ins

**Findings**:
- Claude Code commands stored in:
  - `~/.claude/commands/` (global)
  - `.claude/commands/` (workspace)
  - Built-in commands (23+ hardcoded in Claude Code CLI)
- Commands are markdown files with YAML frontmatter containing:
  - `description`: Command description
  - `allowed-tools`: Tool restrictions
  - `argument-hint`: Usage syntax

**Implementation Approach**:
1. At extension startup, read command directories via Node.js fs
2. Parse markdown frontmatter for metadata
3. Send list of available commands to webview
4. Webview renders command palette from this list
5. On selection, insert command text into input (e.g., `/commit`)

**Alternatives Considered**:
- Query Claude Code via JSON-RPC (rejected: no documented method)
- Parse from Claude Code's internal state (rejected: too coupled)

**Source**: Context7 Claude Code documentation, Spec 002 dependencies

---

### 4. Model Selection Protocol (Claude Code)

**Question**: How does model selection work via WebSocket protocol vs the `/model` command approach?

**Decision**: Use `/model` command approach (send as user message)

**Findings**:
- Claude Code exposes `/model` command for interactive model selection
- Model selection via command triggers Claude Code's built-in menu
- Available models: `default`, `sonnet`, `opus`, `haiku`, `sonnet[1m]`, `opusplan`
- Model selection persists for the session

**Implementation Approach**:
- UI dropdown displays available models
- On selection, send `/model <name>` as message via WebSocket
- OR set model preference via environment variable before spawning Claude Code
- Display current model in UI (track via session state)

**Alternatives Considered**:
- Direct WebSocket model switch message (rejected: not documented)
- Restart Claude Code process with new model env var (rejected: loses conversation)

**Source**: [Claude Code Model Configuration](https://code.claude.com/docs/en/model-config), enhancement features research

---

### 5. VS Code Webview Modals (Best Practices)

**Question**: Best practices for implementing modal popups/popovers in VS Code webviews (command palette, file picker)?

**Decision**: Use CSS-based modals with JavaScript overlay management

**Findings**:
- VS Code webviews support standard HTML/CSS
- No built-in modal API; implement using web standards
- Best practices:
  - Overlay div with semi-transparent background
  - Modal container with z-index layering
  - Keyboard navigation (Tab, Enter, Escape)
  - Focus management (trap focus within modal)
  - Accessibility (ARIA attributes)

**Implementation Approach**:
```html
<div class="modal-overlay" style="display: none;">
  <div class="modal-container">
    <input type="text" class="modal-search" placeholder="Type to filter...">
    <ul class="modal-results">
      <!-- Dynamic items -->
    </ul>
  </div>
</div>
```

**CSS**:
- Overlay: `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000;`
- Container: `position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: var(--vscode-editor-background); border: 1px solid var(--vscode-panel-border);`

**Source**: Context7 VS Code Extension API, standard web development practices

---

### 6. File Drag-and-Drop (VS Code Explorer to Webview)

**Question**: How to implement drag-and-drop from VS Code file explorer into webview chat input?

**Decision**: Use webview `ondrop` event with VS Code URI message passing

**Findings**:
- Webview receives drop events with file URIs
- Extension has access to workspace file system
- Flow:
  1. Webview receives `drop` event with `dataTransfer.files` or VS Code URIs
  2. Webview sends message to extension with file paths
  3. Extension reads file metadata (path, size, language)
  4. Extension sends file reference data back to webview
  5. Webview renders file reference as "pill" badge

**Implementation Approach**:
```javascript
// Webview side (media/webview.js)
chatInput.addEventListener('drop', (e) => {
  e.preventDefault();
  const files = Array.from(e.dataTransfer.files);
  vscode.postMessage({
    type: 'filesDropped',
    files: files.map(f => f.path)
  });
});

// Extension side (src/panel-manager.ts)
webviewPanel.webview.onDidReceiveMessage((message) => {
  if (message.type === 'filesDropped') {
    const fileRefs = message.files.map(resolveFil eReference);
    webviewPanel.webview.postMessage({
      type: 'fileReferencesResolved',
      files: fileRefs
    });
  }
});
```

**Source**: Context7 VS Code Extension API (DocumentDropEditProvider), webview messaging patterns

---

### 7. VS Code Diff Integration (Open in Diff Editor)

**Question**: API for opening files in VS Code's native diff editor from webview button click?

**Decision**: Use `vscode.diff` command via extension message passing

**Findings**:
- `vscode.diff` command opens diff editor with two resources
- Command accepts:
  - `left`: Original file URI
  - `right`: Modified file URI or in-memory document
  - `title`: Human-readable title
  - `options`: Column, pinned, preview settings

**Implementation Approach**:
```typescript
// Extension side
import * as vscode from 'vscode';

async function openDiffEditor(originalPath: string, modifiedContent: string) {
  const originalUri = vscode.Uri.file(originalPath);

  // Create in-memory document for modified content
  const modifiedUri = originalUri.with({
    scheme: 'untitled',
    path: originalPath + '.modified'
  });

  await vscode.workspace.openTextDocument(modifiedUri).then(doc => {
    return vscode.window.showTextDocument(doc, { preview: false }).then(editor => {
      return editor.edit(edit => {
        edit.insert(new vscode.Position(0, 0), modifiedContent);
      });
    });
  });

  await vscode.commands.executeCommand(
    'vscode.diff',
    originalUri,
    modifiedUri,
    `${path.basename(originalPath)} ↔ Modified`,
    { preview: false }
  );
}
```

**Source**: Context7 VS Code Extension API (`vscode.diff` command documentation)

---

## Technology Stack Decisions

### UI Component Library
**Decision**: Vanilla JavaScript with CSS variables (no framework)

**Rationale**:
- Existing codebase uses vanilla JS (media/webview.js)
- Webview size constraints favor lightweight approach
- VS Code theme integration via CSS variables
- No build step complexity

**Alternatives Considered**:
- React/Vue (rejected: bundle size, build complexity)
- Web Components (rejected: browser compatibility in older VS Code)

---

### Syntax Highlighting for Diffs
**Decision**: Use Prism.js or Highlight.js (client-side)

**Rationale**:
- Works in webview without VS Code API access
- Supports 200+ languages
- Minimal bundle size (<50KB gzipped)
- Compatible with existing CSS architecture

**Implementation**:
- Load library in webview HTML
- Apply highlighting to code blocks in diffs
- Use VS Code theme colors via CSS variables

**Source**: Common practice in VS Code webview extensions

---

### State Management
**Decision**: Extension-side state with webview sync

**Rationale**:
- Permission mode, model preference stored in workspace state
- Webview state for UI-only concerns (modal open/close)
- Single source of truth in extension for persistence

**Implementation**:
- `vscode.workspace.getConfiguration()` for persistence
- `webview.postMessage()` for state sync
- Webview requests state on load/restore

---

## Performance Considerations

### Diff Rendering
- **Threshold**: Truncate diffs >500 lines (configurable)
- **Strategy**: Render first 250 + last 250 lines with "Show More" expansion
- **Syntax Highlighting**: Lazy-load only visible code blocks

### Command Palette
- **Threshold**: Filter results client-side for <100 commands
- **Strategy**: Debounce search input (150ms) for smooth typing
- **Rendering**: Virtual scrolling if >50 results

### File Picker
- **Threshold**: Index workspace files at extension startup (<10,000 files)
- **Strategy**: Fuzzy search with fzf-like ranking
- **Rendering**: Limit results to 50, scroll for more

---

## Security Considerations

### Webview Content Security Policy
- Restrict script sources to nonce-based inline scripts
- Allow VS Code theme resources (vscode-resource:// scheme)
- Block external resources (images, fonts, scripts)

### File Reference Validation
- Validate file paths are within workspace
- Prevent directory traversal attacks (../ patterns)
- Check file exists before adding reference

### Command Execution
- Commands execute via Claude Code, not extension directly
- No shell execution from webview
- Validate command syntax before sending

---

## Open Questions (For Implementation Phase)

1. **Diff Conflict Resolution**: How to handle concurrent edits when user modifies file while diff is displayed?
   - *Recommendation*: Show warning, offer refresh option

2. **Permission Mode Persistence**: Global vs per-workspace preference?
   - *Recommendation*: Workspace-level (respects project-specific workflows)

3. **Command Palette Shortcuts**: Support keyboard shortcuts (Ctrl+P style navigation)?
   - *Recommendation*: Yes, arrow keys + Enter + Escape minimum

4. **Model Selection Feedback**: How to confirm model switch succeeded?
   - *Recommendation*: Toast notification + visual indicator in UI

---

## Summary of Decisions

| Unknown | Decision | Implementation Method |
|---------|----------|----------------------|
| Permission Mode Protocol | Hook-based with JSON decisions | WebSocket messages + hook intercept |
| Diff Data Format | Unified diff format | Parse diff string, render HTML |
| Command Discovery | Filesystem enumeration | Read .md files from command dirs |
| Model Selection Protocol | `/model` command approach | Send as message via WebSocket |
| VS Code Webview Modals | CSS-based overlay modals | HTML/CSS with JS state management |
| File Drag-and-Drop | Webview drop events | Message passing to extension |
| VS Code Diff Integration | `vscode.diff` command | Execute command from extension |

---

## References

- [Claude Code Hooks Documentation](https://code.claude.com/docs/en/hooks)
- [Claude Code Model Configuration](https://code.claude.com/docs/en/model-config)
- [VS Code Extension API - vscode.diff](https://code.visualstudio.com/api/references/commands#vscode.diff)
- [VS Code Extension API - Webview](https://code.visualstudio.com/api/extension-guides/webview)
- [MCP Protocol Specification](https://www.claudemcp.com/specification)
- [JSON-RPC 2.0 Specification](https://www.jsonrpc.org/specification)
- Context7 Query Results: VS Code Extension API, Claude Code Documentation
- Enhancement Features Research Document (docs/enhancement-features-available.md)
- Spec 002: Claude Code Integration (specs/002-ccr-integration/spec.md)
