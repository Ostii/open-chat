---
Date Created: 2026-01-05T19:20:00Z
Date Updated: 2026-01-05T19:20:00Z
---

# Data Model: Enhanced UI Features

**Phase 1 Design Output** - Entity definitions and relationships for Spec 003

## Overview

This document defines the data structures for UI state, preferences, and message payloads used in the Enhanced UI Features. All entities are implemented in TypeScript and persisted using VS Code's workspace state or session memory.

---

## Core Entities

### 1. Permission Mode Configuration

Represents user's permission preferences for controlling file modifications and tool execution.

**Properties**:
- `mode`: `'ask' | 'auto' | 'plan'` - Active permission mode
- `alwaysAllowPatterns`: `string[]` - Tool command patterns that bypass permissions (e.g., `"Bash(git:*)"`, `"Read"`)
- `yoloMode`: `boolean` - Ultra-permissive mode (auto-accepts everything)
- `lastModified`: `Date` - Timestamp of last mode change

**Persistence**: Workspace state (`vscode.workspace.getConfiguration('openChat').permissionMode`)

**Validation Rules**:
- `mode` must be one of three valid values
- `alwaysAllowPatterns` must be valid glob patterns
- `yoloMode` overrides `mode` when true

**State Transitions**:
```
ask ⟷ auto ⟷ plan
  ↓       ↓       ↓
     yoloMode (on)
```

**TypeScript Interface**:
```typescript
interface PermissionModeConfig {
  mode: 'ask' | 'auto' | 'plan';
  alwaysAllowPatterns: string[];
  yoloMode: boolean;
  lastModified: Date;
}
```

---

### 2. File Reference

Represents a reference to a workspace file with optional line range, used for @ mentions in chat.

**Properties**:
- `filePath`: `string` - Absolute file path within workspace
- `relativePath`: `string` - Workspace-relative path (for display)
- `lineStart`: `number | null` - Starting line number (1-indexed)
- `lineEnd`: `number | null` - Ending line number (1-indexed)
- `language`: `string` - File language/type (e.g., `"typescript"`, `"python"`)
- `content`: `string` - File content (full or line range)
- `exists`: `boolean` - Whether file currently exists

**Persistence**: Transient (created per message, not stored)

**Validation Rules**:
- `filePath` must be within workspace root
- `lineStart` ≤ `lineEnd` if both specified
- `lineStart` and `lineEnd` must be > 0
- `content` resolves to empty string if file doesn't exist

**TypeScript Interface**:
```typescript
interface FileReference {
  filePath: string;
  relativePath: string;
  lineStart: number | null;
  lineEnd: number | null;
  language: string;
  content: string;
  exists: boolean;
}
```

**Parsing Example**:
```typescript
// Input: "@src/extension.ts:10-20"
// Output: {
//   filePath: "/workspace/src/extension.ts",
//   relativePath: "src/extension.ts",
//   lineStart: 10,
//   lineEnd: 20,
//   language: "typescript",
//   content: "... lines 10-20 ...",
//   exists: true
// }
```

---

### 3. Command Definition

Represents an available slash command (built-in or custom) for the command palette.

**Properties**:
- `name`: `string` - Command name (e.g., `"commit"`, `"help"`)
- `description`: `string` - Human-readable description
- `usage`: `string` - Usage syntax with argument hints
- `category`: `'builtin' | 'global' | 'workspace'` - Command source
- `allowedTools`: `string[]` - Tool restrictions from frontmatter
- `model`: `string | null` - Preferred model override

**Persistence**: Loaded at extension startup, cached in memory

**Data Sources**:
- Built-in: Hardcoded list in extension
- Global: `~/.claude/commands/*.md`
- Workspace: `.claude/commands/*.md`

**TypeScript Interface**:
```typescript
interface CommandDefinition {
  name: string;
  description: string;
  usage: string;
  category: 'builtin' | 'global' | 'workspace';
  allowedTools: string[];
  model: string | null;
}
```

**Example**:
```typescript
{
  name: "commit",
  description: "Generate a commit message from git changes",
  usage: "/commit [--no-push]",
  category: "builtin",
  allowedTools: ["Bash(git:*)", "Read"],
  model: null
}
```

---

### 4. Model Preference

Represents user's selected model for a chat session.

**Properties**:
- `modelId`: `string` - Model identifier (e.g., `"sonnet"`, `"opus"`, `"haiku"`, `"default"`)
- `displayName`: `string` - Human-readable name (e.g., `"Claude Sonnet 4.5"`)
- `selectionTime`: `Date` - When model was selected
- `sessionId`: `string` - Chat panel ID this preference applies to

**Persistence**: Workspace state per panel session

**Available Models** (from research):
- `default` - Recommended for account type
- `sonnet` - Claude Sonnet 4.5
- `opus` - Claude Opus 4.5
- `haiku` - Fast, efficient model
- `sonnet[1m]` - Sonnet with 1M token context
- `opusplan` - Opus for planning, Sonnet for execution

**TypeScript Interface**:
```typescript
interface ModelPreference {
  modelId: string;
  displayName: string;
  selectionTime: Date;
  sessionId: string;
}
```

---

### 5. Diff Display Data

Represents file modification information for inline diff rendering.

**Properties**:
- `filePath`: `string` - Absolute file path
- `relativePath`: `string` - Workspace-relative path (for display)
- `language`: `string` - File language for syntax highlighting
- `diffString`: `string` - Unified diff format content
- `hunks`: `DiffHunk[]` - Parsed diff hunks
- `truncated`: `boolean` - Whether diff was truncated
- `totalLines`: `number` - Total lines in diff
- `displayedLines`: `number` - Number of lines shown (if truncated)

**Persistence**: Transient (rendered per message, not stored)

**Sub-Entity: DiffHunk**:
```typescript
interface DiffHunk {
  oldStart: number;      // @@ -oldStart,oldLines +newStart,newLines @@
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: DiffLine[];
}

interface DiffLine {
  type: 'context' | 'add' | 'remove';
  content: string;
  oldLineNo: number | null;
  newLineNo: number | null;
}
```

**TypeScript Interface**:
```typescript
interface DiffDisplayData {
  filePath: string;
  relativePath: string;
  language: string;
  diffString: string;
  hunks: DiffHunk[];
  truncated: boolean;
  totalLines: number;
  displayedLines: number;
}
```

**Truncation Strategy**:
- If `totalLines` > 500: truncate to first 250 + last 250 lines
- Preserve hunk boundaries (don't split mid-hunk)
- Add "Show More" expansion UI

---

## Message Payloads

### Webview → Extension Messages

#### 1. Permission Mode Changed
```typescript
interface PermissionModeChangedMessage {
  type: 'permissionModeChanged';
  mode: 'ask' | 'auto' | 'plan';
  yoloMode: boolean;
}
```

#### 2. Files Dropped
```typescript
interface FilesDroppedMessage {
  type: 'filesDropped';
  filePaths: string[];
}
```

#### 3. Open Diff Editor
```typescript
interface OpenDiffEditorMessage {
  type: 'openDiffEditor';
  originalPath: string;
  modifiedContent: string;
}
```

#### 4. Model Selected
```typescript
interface ModelSelectedMessage {
  type: 'modelSelected';
  modelId: string;
}
```

#### 5. Command Selected
```typescript
interface CommandSelectedMessage {
  type: 'commandSelected';
  commandName: string;
}
```

---

### Extension → Webview Messages

#### 1. Permission Mode State
```typescript
interface PermissionModeStateMessage {
  type: 'permissionModeState';
  config: PermissionModeConfig;
}
```

#### 2. File References Resolved
```typescript
interface FileReferencesResolvedMessage {
  type: 'fileReferencesResolved';
  files: FileReference[];
}
```

#### 3. Commands List
```typescript
interface CommandsListMessage {
  type: 'commandsList';
  commands: CommandDefinition[];
}
```

#### 4. Model State
```typescript
interface ModelStateMessage {
  type: 'modelState';
  preference: ModelPreference;
  availableModels: Array<{
    id: string;
    displayName: string;
  }>;
}
```

#### 5. Diff Data
```typescript
interface DiffDataMessage {
  type: 'diffData';
  diff: DiffDisplayData;
}
```

---

## Relationships

```
┌─────────────────────────┐
│  PermissionModeConfig   │
│  (workspace state)      │
└────────┬────────────────┘
         │
         │ influences
         ↓
┌─────────────────────────┐
│  Tool Execution         │
│  (Claude Code WS)       │
└─────────────────────────┘


┌─────────────────────────┐
│  FileReference          │
│  (transient)            │
└────────┬────────────────┘
         │
         │ attached to
         ↓
┌─────────────────────────┐
│  User Message           │
│  (sent via WebSocket)   │
└─────────────────────────┘


┌─────────────────────────┐
│  CommandDefinition      │
│  (loaded at startup)    │
└────────┬────────────────┘
         │
         │ displayed in
         ↓
┌─────────────────────────┐
│  Command Palette UI     │
│  (webview modal)        │
└─────────────────────────┘


┌─────────────────────────┐
│  ModelPreference        │
│  (per session)          │
└────────┬────────────────┘
         │
         │ persisted in
         ↓
┌─────────────────────────┐
│  Workspace State        │
│  (VS Code API)          │
└─────────────────────────┘


┌─────────────────────────┐
│  DiffDisplayData        │
│  (transient)            │
└────────┬────────────────┘
         │
         │ rendered in
         ↓
┌─────────────────────────┐
│  Assistant Message      │
│  (webview HTML)         │
└─────────────────────────┘
```

---

## Storage Strategy

| Entity | Storage Location | Lifetime | Size Estimate |
|--------|------------------|----------|---------------|
| PermissionModeConfig | Workspace state | Persistent (workspace) | <1KB |
| FileReference | Memory | Transient (per message) | 1-100KB per file |
| CommandDefinition | Memory cache | Session (reload on startup) | 5-50KB total |
| ModelPreference | Workspace state | Persistent (per session) | <1KB |
| DiffDisplayData | Memory | Transient (per message) | 1-500KB per diff |

**Total Memory Impact**: <1MB for typical usage, <5MB for heavy usage (multiple large diffs)

---

## Validation & Error Handling

### Permission Mode Configuration
- **Invalid mode**: Default to `'ask'`
- **Invalid patterns**: Warn user, ignore invalid entries
- **Corrupted state**: Reset to defaults

### File Reference
- **File not found**: Set `exists: false`, `content: ""`
- **Invalid line range**: Ignore range, use full file
- **Path traversal**: Reject reference, show error

### Command Definition
- **Missing frontmatter**: Use filename as description
- **Invalid YAML**: Skip command, log warning
- **Duplicate names**: Workspace > Global > Built-in (priority order)

### Model Preference
- **Invalid model ID**: Fall back to `'default'`
- **Model unavailable**: Show warning, keep preference

### Diff Display Data
- **Parse error**: Fall back to plain text display
- **Truncation needed**: Show visual indicator with "Expand" option

---

## Future Considerations

1. **Permission Patterns**: Support regex patterns in addition to globs
2. **File Reference Caching**: Cache file content for repeated @ mentions
3. **Command Favorites**: Track frequently-used commands for priority sorting
4. **Model History**: Track model performance/usage for recommendations
5. **Diff Annotations**: Add inline comments/notes on diffs before applying

---

## References

- [spec.md](spec.md) - Feature requirements
- [research.md](research.md) - Technical decisions
- TypeScript Handbook - Type definitions
- VS Code Extension API - Workspace state
