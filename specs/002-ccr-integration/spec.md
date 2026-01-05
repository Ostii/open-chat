# Feature Specification: Claude Code Integration

**Feature Branch**: `002-claude-code-integration`
**Created**: 2026-01-03
**Updated**: 2026-01-05
**Status**: Draft (Architecture Revision)
**Input**: User description: "Integrate full Claude Code CLI via WebSocket protocol so Open Chat provides a VS Code UI wrapper around Claude Code with all features (commands, skills, MCP, tools) while using CCR for multi-LLM routing"

## Context & Architecture Decision

### Previous Approach (INCORRECT ❌)
The initial implementation made direct HTTP requests to CCR's `/v1/chat/completions` endpoint, treating CCR as a simple API gateway. This bypassed Claude Code entirely, resulting in:
- ❌ No access to Claude Code commands (`/commit`, `/help`, etc.)
- ❌ No skills or hooks functionality
- ❌ No MCP server integration
- ❌ No tool use capabilities
- ❌ No access to user's Claude Code configurations

### Correct Approach (WebSocket IDE Integration ✅)
Claude Code provides an **IDE Integration Protocol** using WebSocket transport (documented in claudecode.nvim). This allows IDEs to:
1. Spawn Claude Code CLI processes
2. Create WebSocket servers for bidirectional communication
3. Maintain full Claude Code functionality (commands, skills, MCP, tools)
4. Use CCR transparently for LLM provider routing

**Key insight**: When you run `ccr code` in terminal, you get full Claude Code features because CCR is just a proxy for API calls. The extension should spawn Claude Code processes the same way, not bypass Claude Code with HTTP calls.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Full Claude Code Feature Access (Priority: P1)

As a developer using Open Chat, I want to use all Claude Code commands (like `/commit`, `/help`), skills, and MCP servers so that I get the same powerful experience as terminal Claude Code but in a VS Code webview interface.

**Why this priority**: This is the core value proposition. Without Claude Code features, Open Chat is just another basic chat extension with no competitive advantage.

**Independent Test**: Can be fully tested by opening a chat panel, typing `/commit` or other commands, and verifying Claude Code processes and executes them correctly.

**Acceptance Scenarios**:

1. **Given** I have a chat panel open with Claude Code integrated, **When** I type `/commit`, **Then** Claude Code generates a commit message based on git changes
2. **Given** I have custom commands in `~/.claude/commands/` or `.claude/commands/`, **When** I type the command (e.g., `/mycommand`), **Then** Claude Code executes it correctly
3. **Given** I have skills configured, **When** conditions match skill triggers, **Then** Claude Code automatically applies the skill
4. **Given** I have MCP servers configured, **When** Claude Code needs tool access, **Then** MCP servers are available and functional
5. **Given** I have hooks configured in `~/.claude/settings.json`, **When** trigger events occur, **Then** hooks execute normally

---

### User Story 2 - Multiple Concurrent Claude Code Sessions (Priority: P1)

As a developer working on multiple tasks, I want each chat panel to run its own independent Claude Code process so that I can maintain separate conversation contexts with full Claude Code features in each.

**Why this priority**: Multi-session support is a core requirement from spec-001. Each session needs its own Claude Code process to maintain independent state.

**Independent Test**: Can be fully tested by opening 3+ chat panels, sending different prompts with commands/tools to each, and verifying complete isolation between sessions.

**Acceptance Scenarios**:

1. **Given** I have 3 chat panels open, **When** I send different prompts to each panel, **Then** each runs in its own Claude Code process with independent conversation history
2. **Given** one panel is running a long-running command, **When** I use another panel, **Then** the second panel is not blocked or affected
3. **Given** I close a chat panel, **When** the panel closes, **Then** its Claude Code process terminates cleanly
4. **Given** I have 5 concurrent panels open, **When** I check system resources, **Then** memory usage remains reasonable (<500MB total for all processes)

---

### User Story 3 - CCR Multi-LLM Routing (Priority: P1)

As a developer, I want Claude Code to route requests through CCR so that I can use multiple LLM providers (Gemini, Qwen, GLM) without multiple API keys, while keeping all Claude Code features functional.

**Why this priority**: CCR routing is the reason for building this extension - access to multiple LLMs. But it must work transparently with full Claude Code features, not replace them.

**Independent Test**: Can be fully tested by configuring CCR with multiple providers, spawning Claude Code with CCR environment variables, and verifying responses come from the configured provider.

**Acceptance Scenarios**:

1. **Given** CCR is running with Gemini and Qwen configured, **When** Claude Code spawns with `ANTHROPIC_BASE_URL=http://127.0.0.1:3456`, **Then** requests are routed through CCR to the configured provider
2. **Given** CCR routing is active, **When** I use Claude Code commands like `/commit`, **Then** commands work normally with responses from CCR-routed LLMs
3. **Given** Claude Code is using CCR routing, **When** I check chat history, **Then** conversations are saved to standard `~/.claude/` storage location
4. **Given** CCR routing fails, **When** the connection drops, **Then** I see a clear error message and can retry

---

### User Story 4 - Streaming Responses (Priority: P1)

As a developer, I want to see Claude Code responses stream in real-time through the WebSocket connection so that I can follow the AI's reasoning without waiting for complete responses.

**Why this priority**: Streaming is essential for user experience and is a native capability of the WebSocket integration protocol.

**Independent Test**: Can be fully tested by sending a message that generates a long response and observing text appearing incrementally via WebSocket messages.

**Acceptance Scenarios**:

1. **Given** I have sent a message to Claude Code, **When** the response generates, **Then** I see text appearing incrementally through WebSocket stream events
2. **Given** a response is streaming, **When** I click the stop button, **Then** the WebSocket sends a stop message and streaming halts
3. **Given** streaming is in progress, **When** I observe the UI, **Then** there is a visual indicator showing response generation

---

### User Story 5 - Process Lifecycle Management (Priority: P1)

As a developer, I want Claude Code processes to start automatically when I open chat panels and terminate cleanly when I close them, so that system resources are managed efficiently.

**Why this priority**: Poor process management leads to resource leaks, zombie processes, and system instability.

**Independent Test**: Can be fully tested by opening/closing panels, checking running processes, and verifying clean startup and shutdown.

**Acceptance Scenarios**:

1. **Given** I run "Open Chat: New Chat" command, **When** the panel opens, **Then** a Claude Code process spawns, WebSocket server starts, and lock file is created
2. **Given** a chat panel is open, **When** I close the panel, **Then** the Claude Code process terminates, WebSocket server closes, and lock file is removed
3. **Given** VS Code reloads, **When** serialized panels restore, **Then** new Claude Code processes spawn for each restored panel
4. **Given** a Claude Code process crashes, **When** the crash is detected, **Then** I see an error message with option to restart the session

---

### Edge Cases

#### WebSocket Communication
- What happens if WebSocket connection drops mid-conversation?
- How does the system handle malformed JSON-RPC messages from Claude Code?
- What if Claude Code process starts but WebSocket connection never establishes?
- How does authentication work if lock file is corrupted or missing?

#### Process Management
- What happens if port allocation fails (port already in use)?
- How does the system handle Claude Code CLI not being installed?
- What if CCR is not running when Claude Code tries to make API calls?
- How are orphaned processes cleaned up if extension crashes?

#### Multi-Session Scenarios
- What happens if two panels try to bind to the same port?
- How does the system handle 10+ concurrent Claude Code processes?
- What if available ports are exhausted?

## Requirements *(mandatory)*

### Functional Requirements

#### WebSocket IDE Integration
- **FR-001**: System MUST implement Claude Code IDE Protocol using WebSocket transport
- **FR-002**: System MUST create a WebSocket server on localhost with random available port for each chat panel
- **FR-003**: System MUST generate UUID authentication tokens and write lock files to `~/.claude/ide/[port].lock`
- **FR-004**: System MUST validate `x-claude-code-ide-authorization` header matches lock file authToken
- **FR-005**: System MUST handle JSON-RPC 2.0 message format for bidirectional communication
- **FR-006**: System MUST support all standard MCP WebSocket protocol messages (from Claude Code IDE Protocol spec)

#### Claude Code Process Management
- **FR-007**: System MUST spawn Claude Code CLI processes with environment variables:
  - `CLAUDE_CODE_SSE_PORT=[port]`
  - `ENABLE_IDE_INTEGRATION=true`
  - `ANTHROPIC_BASE_URL=http://127.0.0.1:3456` (for CCR routing)
- **FR-008**: System MUST use `ccr code` command if available, fallback to `claude` if not
- **FR-009**: System MUST track Claude Code process lifecycle (PID, startup, shutdown)
- **FR-010**: System MUST terminate Claude Code processes when chat panels close
- **FR-011**: System MUST clean up lock files on process termination

#### Multi-Session Support
- **FR-012**: System MUST support 5+ concurrent Claude Code processes (one per chat panel)
- **FR-013**: System MUST allocate unique ports for each WebSocket server instance
- **FR-014**: System MUST maintain Map of panelId → ClaudeCodeSession for tracking
- **FR-015**: System MUST restore Claude Code sessions when panels are serialized/deserialized

#### Error Handling & Resilience
- **FR-016**: System MUST display clear error if Claude Code CLI is not installed
- **FR-017**: System MUST display clear error if CCR is not running (when Claude Code tries API calls)
- **FR-018**: System MUST handle Claude Code process crashes with error message and restart option
- **FR-019**: System MUST handle WebSocket connection failures gracefully
- **FR-020**: System MUST validate lock file structure before attempting connection

#### CCR Integration
- **FR-021**: System MUST configure Claude Code to use CCR via `ANTHROPIC_BASE_URL` environment variable
- **FR-022**: System SHOULD detect if CCR is running before spawning Claude Code
- **FR-023**: System MUST preserve all Claude Code features while routing through CCR

### Key Entities

- **ClaudeCodeSession**: Manages one Claude Code process, WebSocket server, lock file, and communication for a single chat panel
- **WebSocketServer**: Node.js WebSocket server listening on localhost for Claude Code connection
- **LockFile**: JSON file at `~/.claude/ide/[port].lock` containing connection info and authToken
- **ClaudeProcess**: Child process running `ccr code` or `claude` with IDE integration enabled
- **JSON-RPC Message**: Bidirectional messages following JSON-RPC 2.0 format for WebSocket communication

### Technical Implementation Notes

#### Lock File Format
```json
{
  "pid": 12345,
  "workspaceFolders": ["/path/to/workspace"],
  "ideName": "Open Chat",
  "transport": "ws",
  "authToken": "550e8400-e29b-41d4-a716-446655440000"
}
```

#### Process Spawn Command
```bash
CLAUDE_CODE_SSE_PORT=12345 \
ENABLE_IDE_INTEGRATION=true \
ANTHROPIC_BASE_URL=http://127.0.0.1:3456 \
ccr code
```

#### Architecture Overview
```
Chat Panel 1 → WebSocket Server (port 12001) → Lock File → Claude Code Process 1
                                                              ↓ (via CCR)
                                                           Gemini/Qwen/GLM

Chat Panel 2 → WebSocket Server (port 12002) → Lock File → Claude Code Process 2
                                                              ↓ (via CCR)
                                                           Gemini/Qwen/GLM
```

## Success Criteria *(mandatory)*

### Measurable Outcomes

#### Feature Completeness
- **SC-001**: User can execute all standard Claude Code commands (e.g., `/commit`, `/help`) from Open Chat panels
- **SC-002**: User's custom commands from `~/.claude/commands/` and `.claude/commands/` work correctly
- **SC-003**: Skills and hooks configured in user's Claude Code setup trigger and execute normally
- **SC-004**: MCP servers configured in user's Claude Code are accessible and functional

#### Performance & Reliability
- **SC-005**: Claude Code process spawns and WebSocket connection establishes within 3 seconds of panel creation
- **SC-006**: Streaming responses display first token within 1 second of Claude Code response start
- **SC-007**: Process cleanup completes within 2 seconds of panel closure
- **SC-008**: System supports 5+ concurrent Claude Code sessions with <500MB total memory usage
- **SC-009**: 99% of WebSocket messages are delivered successfully (no message loss)

#### Error Handling
- **SC-010**: Clear error message appears within 3 seconds if Claude Code CLI is not installed
- **SC-011**: Clear error message appears within 3 seconds if CCR is not running
- **SC-012**: Process crash detection and error notification appears within 5 seconds
- **SC-013**: Zero orphaned Claude Code processes after extension shutdown

#### User Experience
- **SC-014**: Chat history saves to standard `~/.claude/` location and persists across sessions
- **SC-015**: All Claude Code features work identically to terminal usage (command parity)
- **SC-016**: CCR routing works transparently without affecting Claude Code functionality

## Dependencies & Prerequisites

- Claude Code CLI installed and accessible in PATH (`claude` or `ccr code` command available)
- Claude Code Router (CCR) running on `http://127.0.0.1:3456` (if multi-LLM routing desired)
- Node.js WebSocket library (ws package or similar)
- User has `~/.claude/` directory with appropriate permissions

## Migration from Previous Implementation

The current HTTP-based implementation in [src/ccr-stream.ts](../../src/ccr-stream.ts) will be replaced with WebSocket-based Claude Code session management. No changes required to UI components, panel management, or state persistence - only the communication layer changes.

**Files to replace:**
- `src/ccr-stream.ts` → `src/claude-session.ts` (WebSocket + process management)

**Files to keep:**
- All UI files (media/*)
- Panel management (src/panel-manager.ts)
- Extension entry point (src/extension.ts) - minor updates for new session class
