---
Date Created: 2026-01-05T18:30:00Z
Date Updated: 2026-01-05T18:30:00Z
---

# Open Chat - Development Roadmap

## Overview

Open Chat is a VS Code extension providing a UI wrapper around Claude Code CLI with full feature access (commands, skills, MCP, tools) while using CCR (Claude Code Router) for multi-LLM routing.

## Completed Specs

### ✅ Spec 001: Core Chat Setup
**Status**: Implemented (2026-01-05)
**Branch**: `001-core-chat`

Built complete WebviewPanel-based extension with:
- Multi-panel chat (editor tabs)
- CCR integration with SSE streaming
- Panel persistence across window reloads
- Claude Code-style UI
- Keyboard shortcuts and activity bar integration

**Remaining**: Multi-window isolation testing

---

## Active Development

### 🔄 Spec 002: Claude Code Integration
**Status**: Draft (Architecture Revision)
**Branch**: `002-claude-code-integration`
**Priority**: P1 (Next)

Replace current HTTP-based CCR calls with full Claude Code WebSocket integration.

**Key Features**:
- WebSocket IDE Protocol implementation
- Spawn Claude Code CLI processes per panel
- Full access to commands (`/commit`, `/help`, etc.)
- Skills and hooks functionality
- MCP server integration
- CCR routing for multi-LLM access (Gemini, Qwen, GLM)
- Process lifecycle management

**Why Critical**: Current implementation bypasses Claude Code, losing access to commands, skills, and MCP servers. This spec restores full Claude Code feature parity.

**Estimated Effort**: 2-3 days

---

## Planned Specs

### 📋 Spec 003: Enhanced UI Features
**Status**: Planned
**Branch**: `003-enhanced-ui`
**Priority**: P2

Add rich UI components for Claude Code features and user experience enhancements.

**Features**:
1. **Permission Modes UI**
   - Ask Before Edits / Auto-Accept / Plan Mode toggles
   - Always Allow patterns configuration
   - YOLO mode option
   - Visual mode indicator

2. **Inline Diff Viewer**
   - Full diff display in messages
   - Open in VS Code diff editor button
   - Syntax highlighting in diffs
   - Smart truncation for long diffs

3. **@ File Mentions**
   - Type @ to search and reference files
   - Line range support
   - Drag-and-drop file attachment
   - Multi-file picker

4. **Slash Commands Modal**
   - Interactive command palette (type `/`)
   - Show all available commands
   - Custom command support
   - Command descriptions and usage

5. **Model Selection**
   - Dropdown for Opus/Sonnet/Haiku/Default
   - Persistent preference per session
   - Visual confirmation on switch
   - Model configuration link

6. **Thinking Indicator**
   - Loading animation during streaming
   - Progress feedback
   - Configurable intensity levels

**Dependencies**: Requires Spec 002 (Claude Code integration) for commands/permissions

**Estimated Effort**: 3-4 days

---

### 📊 Spec 004: Advanced Session Management
**Status**: Planned
**Branch**: `004-session-management`
**Priority**: P3

Add sophisticated session handling, history, and cost tracking.

**Features**:
1. **Checkpoint & Restore**
   - Restore to previous conversation states
   - Git-based backup system
   - Browse and restore from any checkpoint
   - Undo changes functionality

2. **Session Statistics**
   - Real-time cost tracking
   - Token usage display
   - Performance metrics
   - Session duration

3. **Conversation Management**
   - Automatic conversation saving
   - Search conversation history
   - Export conversations
   - Conversation tags/labels

4. **Workspace-Specific Storage**
   - File-based persistence per workspace
   - Isolated storage directories
   - Backup and restore

**Dependencies**: Spec 002, Spec 003

---

### 🎨 Spec 005: Media & Advanced Features
**Status**: Planned
**Branch**: `005-media-advanced`
**Priority**: P3

Add media support, advanced AI modes, and MCP server management.

**Features**:
1. **Image Support**
   - Drag-and-drop images into chat
   - Clipboard paste (Ctrl+V screenshots)
   - Multiple image selection
   - Format support: PNG, JPG, JPEG, GIF, SVG, WebP, BMP
   - Organized storage in `.claude/open-chat-images/`

2. **MCP Server Management UI**
   - Popular servers gallery (one-click install)
   - Custom server creation wizard
   - Enable/disable servers through UI
   - Server configuration editor
   - Cross-platform support (WSL compatibility)

3. **Advanced AI Modes**
   - Plan First toggle
   - Thinking intensity selector (Think, Think Hard, Think Harder, Ultrathink)
   - Mode indicators and badges
   - Token-aware prompting

4. **Enhanced Markdown**
   - Syntax highlighting in code blocks
   - Copy-to-clipboard for code
   - Collapsible sections
   - Math rendering (if needed)

**Dependencies**: Spec 002, Spec 003

**Estimated Effort**: 3-4 days

---

## Future Considerations

### Potential Spec 006: Collaboration Features
- Share conversations
- Team workspaces
- Conversation templates
- Shared checkpoints

### Potential Spec 007: Performance Optimizations
- Lazy loading for long conversations
- Message virtualization
- Indexed search
- Memory usage optimization

---

## Development Timeline

| Spec | Status | Priority | Estimated Effort | Dependencies |
|------|--------|----------|------------------|--------------|
| 001 - Core Chat | ✅ Implemented | P1 | - | None |
| 002 - Claude Code Integration | 🔄 In Progress | P1 | 2-3 days | Spec 001 |
| 003 - Enhanced UI | 📋 Planned | P2 | 3-4 days | Spec 002 |
| 004 - Session Management | 📋 Planned | P3 | 2-3 days | Spec 002, 003 |
| 005 - Media & Advanced | 📋 Planned | P3 | 3-4 days | Spec 002, 003 |

**Total Estimated Effort**: 10-14 days for Specs 002-005

---

## Success Metrics

- **Feature Parity**: All Claude Code CLI features accessible via UI
- **Multi-LLM Access**: Seamless routing through CCR to Gemini, Qwen, GLM
- **User Experience**: Matches or exceeds Claude Code CLI usability
- **Performance**: <3s panel creation, <1s first token, <500MB for 5 concurrent sessions
- **Stability**: Zero orphaned processes, 99% message delivery success

---

## Contributing

See [AGENTS.md](AGENTS.md) for development guidelines and architecture details.

## References

- [Claude Code Documentation](https://code.claude.com/docs/en/vs-code)
- [Claude Code Router (CCR)](https://github.com/cloudflare/claude-code-router)
- [Andre Pimenta's Chat Extension](https://marketplace.visualstudio.com/items?itemName=andrepimenta.claude-code-chat)
- [Enhancement Features Research](docs/enhancement-features-available.md)
