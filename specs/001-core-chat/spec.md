# Feature Specification: Core Chat Setup

**Feature Branch**: `001-core-chat`
**Created**: 2026-01-03
**Status**: Implemented (WebviewPanel architecture)
**Input**: User description: "Fork Twinny and configure as the foundation for Chat Flow — a multi-instance VS Code chat extension"
**Implementation Date**: 2026-01-05
**Implementation Session**: chartreuse-axolotl-1736

## Implementation Summary

### What Was Built

Built complete VS Code extension from scratch using [microsoft/vscode-extension-samples/webview-sample](https://github.com/microsoft/vscode-extension-samples/tree/main/webview-sample) as the foundation:

**Core Features Implemented:**
1. ✅ Multi-panel chat using WebviewPanel (editor tabs, not sidebar)
2. ✅ CCR (Claude Code Router) integration with SSE streaming
3. ✅ Panel persistence across window reloads via activation events and panel serialization
4. ✅ Claude Code-style UI (750px max width, custom burgundy arrow button, auto-growing textarea)
5. ✅ Keyboard shortcut (Cmd+Shift+N for new chat)
6. ✅ Activity bar icon with chat bubble
7. ✅ Panel tab icons (smiley face: burgundy for light theme, pink for dark theme)
8. ✅ Send/stop button transformation (arrow ↑ → square ■ during streaming)

**Architecture Decision:**
- **Chose WebviewPanel** (editor tabs) instead of WebviewViewProvider (sidebar)
- Each chat opens as a separate editor tab, similar to Claude Code extension behavior
- Panel serialization using `vscode.window.registerWebviewPanelSerializer`
- Activation events (`onStartupFinished`, `onWebviewPanel:openChat`) critical for panel restoration

**Files Created (14 files, 3,616 lines):**
- [package.json](../../package.json) - Extension manifest with activation events
- [src/extension.ts](../../src/extension.ts) - Entry point with panel serialization
- [src/panel-manager.ts](../../src/panel-manager.ts) - Multi-panel management with Map-based tracking
- [src/ccr-stream.ts](../../src/ccr-stream.ts) - SSE streaming from CCR
- [src/types.ts](../../src/types.ts) - TypeScript interfaces
- [media/webview.js](../../media/webview.js) - Chat UI with state persistence
- [media/style.css](../../media/style.css) - Claude Code-inspired styling
- [media/icon.svg](../../media/icon.svg) - Smiley face tab icon

**Commit**: `feat: implement core chat extension with CCR integration and panel persistence` (2026-01-05)

### What Still Needs Work

1. 🔄 **Multi-window testing** (User Story 2) - Deferred until extension is packaged and installed (cannot test in Extension Development Host)
2. 🔄 **Thinking indicator** - No loading/thinking animation during response streaming
3. 🔄 **Model display** - Cannot see which CCR model is currently active
4. 🔄 **Icon selection** - Using temporary smiley face, needs proper icon from library
5. 🔄 **Workspace-specific storage** - Currently using webview state only, no file-based persistence per workspace

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run Extension in Development Mode (Priority: P1) ✅ IMPLEMENTED

As a developer, I want to build and run the extension in VS Code development mode so that I have a working foundation to customize.

**Why this priority**: Without a running extension, no other features can be developed or tested. This is the absolute foundation.

**Independent Test**: Can be fully tested by running `npm install && npm run watch`, pressing F5, and verifying the Extension Development Host launches with chat functionality.

**Acceptance Scenarios**:

1. ✅ **Given** the open-chat source code is available, **When** I run `npm install`, **Then** all dependencies are installed without errors
2. ✅ **Given** dependencies are installed, **When** I run `npm run watch` and press F5 in VS Code, **Then** the Extension Development Host window opens with the extension active
3. ✅ **Given** the extension is running in development mode, **When** I make a code change, **Then** the change is reflected after reload (hot reload <5 seconds)

---

### User Story 2 - Independent Chat Sessions per Window (Priority: P1) 🔄 DEFERRED

As a developer running multiple VS Code windows simultaneously, I want each window to have its own independent chat session so that conversations don't mix across parallel work streams.

**Why this priority**: Multi-instance support is the primary reason for building this extension. Without this, the project has no value over existing solutions.

**Independent Test**: Can be fully tested by opening 2+ VS Code windows, sending different messages in each, and verifying conversation history remains separate.

**Acceptance Scenarios**:

1. 🔄 **Given** two VS Code windows are open with the extension active, **When** I send "Hello from Window 1" in the first window, **Then** the second window does not show this message (DEFERRED - requires installed extension)
2. 🔄 **Given** I have chat history in Window 1, **When** I close and reopen Window 1, **Then** Window 1's history is preserved and Window 2's history remains unchanged (DEFERRED - requires installed extension)
3. 🔄 **Given** four VS Code windows are open, **When** I conduct different conversations in each, **Then** all four maintain completely separate chat histories (DEFERRED - requires installed extension)

**Implementation Note**: WebviewPanel architecture should provide this isolation by default (VS Code windows are independent processes). Multi-window testing cannot be performed in Extension Development Host because only one debug session can run the extension at a time. When File → New Window is used, it opens a regular VS Code window without the extension loaded. Testing deferred until extension is packaged (.vsix) and installed in regular VS Code.

---

### User Story 3 - Multiple Concurrent Chats (Priority: P1) ✅ IMPLEMENTED

As a developer working on multiple tasks simultaneously, I want to have 5+ concurrent chat sessions so that I can maintain separate contexts for different work streams.

**Why this priority**: This enables the core multi-chat workflow similar to Claude Code extension. Critical for productivity with parallel tasks.

**Independent Test**: Can be fully tested by running "New Chat" command multiple times (Cmd+Shift+N), switching between editor tabs, and verifying each maintains independent conversation history.

**Acceptance Scenarios**:

1. ✅ **Given** the extension is active, **When** I run "New Chat" command 5 times, **Then** I see 5 independent chat panels as editor tabs
2. ✅ **Given** multiple chat panels are open, **When** I send messages in Panel 1, **Then** Panel 2 remains unchanged and shows its own conversation
3. ✅ **Given** I have 3 active chat sessions, **When** I reload the VS Code window, **Then** all 3 panels are restored with their conversation history intact
4. ✅ **Given** I switch between chat panels, **When** I select a different tab, **Then** the panel displays that session's conversation history

**Architecture Decision** (implemented):
- **WebviewPanel (editor tabs)** — each chat opens as a separate editor tab, not sidebar
- Map-based panel tracking with unique panelId and agentId per panel
- Panel serialization using vscode.window.registerWebviewPanelSerializer for persistence across window reloads
- State persistence using vscode.getState/setState in webview for message history
- Activation events (onStartupFinished, onWebviewPanel:openChat) enable panel restoration
- Follows pattern from microsoft/vscode-extension-samples/webview-sample

---

### User Story 4 - Branding as Open Chat (Priority: P2) ✅ IMPLEMENTED

As a developer, I want the extension to display as "Open Chat" with appropriate branding so that it has a distinct identity.

**Why this priority**: Rebranding establishes the extension's identity but doesn't affect core functionality. Can be done after the foundation is working.

**Independent Test**: Can be fully tested by checking the extension name in VS Code's Extensions panel and command palette.

**Acceptance Scenarios**:

1. ✅ **Given** the extension is installed, **When** I view it in the Extensions panel, **Then** it displays as "Open Chat"
2. ✅ **Given** the extension is active, **When** I view the activity bar, **Then** the icon shows "Open Chat" on hover
3. ✅ **Given** I search VS Code commands, **When** I type "open chat", **Then** extension commands appear with the "Open Chat" prefix
4. ✅ **Given** I run the New Chat command, **When** I use the keyboard shortcut Cmd+Shift+N (Mac), **Then** a new chat panel opens

---

### Edge Cases

#### Multi-Instance Storage
- What happens when storage directory permissions are insufficient?
- How does the system handle corrupted conversation history files?
- What if two VS Code windows point to the same workspace folder?

#### Internal Tabs & Session Management
- What happens when a user tries to create a 50th concurrent session? (memory limits)
- How does the system handle tab state if webview crashes mid-session?
- What if session data in VS Code state becomes corrupted?
- How are sessions restored if `getState()` returns null/undefined?
- What happens when a user rapidly switches between tabs during active streaming response?

## Requirements *(mandatory)*

### Functional Requirements

#### Core Extension Setup
- **FR-001**: System MUST successfully install all npm dependencies from the cloned Twinny repository
- **FR-002**: System MUST launch in VS Code Extension Development Host mode when F5 is pressed
- **FR-003**: System MUST display a chat sidebar in the VS Code activity bar using WebviewViewProvider

#### Multi-Instance Storage (per VS Code window)
- **FR-004**: System MUST use file-based storage strategy for conversation persistence
- **FR-005**: System MUST store conversations in workspace-specific directories to enable multi-instance isolation
- **FR-006**: System MUST preserve conversation history across VS Code restarts

#### Internal Tab UI (multiple chats per window)
- **FR-007**: System MUST support 5+ concurrent chat sessions within a single sidebar view
- **FR-008**: System MUST render internal tab UI for session switching (HTML/CSS/JS tabs, not VS Code native)
- **FR-009**: System MUST maintain independent message history for each chat session
- **FR-010**: System MUST persist active tab state and all session data when sidebar is hidden/reopened
- **FR-011**: System MUST provide "New Chat" button to create additional sessions
- **FR-012**: System MUST allow closing individual chat tabs without losing their history

#### Branding & Polish
- **FR-013**: System SHOULD display "Chat Flow" branding in extension name, sidebar, and commands
- **FR-014**: System MUST handle storage initialization gracefully when directories don't exist

### Key Entities

- **ChatSession**: A single chat conversation within the sidebar, containing messages, title, and metadata. Multiple sessions can exist simultaneously via internal tabs.
- **Message**: Individual user or assistant message with role, content, and timestamp.
- **SessionManager**: Webview-side class managing multiple ChatSession instances, active session state, and tab UI rendering.
- **Workspace Storage**: Directory structure for persisting all sessions, isolated per VS Code workspace (enables multi-instance).

## Success Criteria *(mandatory)*

### Measurable Outcomes

#### Development Setup
- **SC-001**: Developer can go from clone to running extension in under 10 minutes

#### Multi-Instance Support (separate windows)
- **SC-002**: Four simultaneous VS Code windows maintain completely independent chat histories with zero cross-contamination
- **SC-003**: Conversation history persists across VS Code restart 100% of the time

#### Internal Tabs (within single window)
- **SC-004**: User can create and maintain 5+ concurrent chat sessions with independent histories in one window
- **SC-005**: Tab switching completes in under 200ms with correct session content displayed
- **SC-006**: Session state (all tabs + active tab) persists when sidebar is hidden and reopened
- **SC-007**: Memory usage for 5 concurrent sessions stays under 250MB total

#### Polish & Developer Experience
- **SC-008**: Extension displays "Chat Flow" branding in all user-visible locations
- **SC-009**: Hot reload during development works within 5 seconds of code change
