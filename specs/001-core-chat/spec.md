# Feature Specification: Core Chat Setup

**Feature Branch**: `001-core-chat`
**Created**: 2026-01-03
**Status**: Draft
**Input**: User description: "Fork Twinny and configure as the foundation for Chat Flow — a multi-instance VS Code chat extension"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run Extension in Development Mode (Priority: P1)

As a developer, I want to clone the Twinny codebase and run it in VS Code development mode so that I have a working foundation to customize.

**Why this priority**: Without a running extension, no other features can be developed or tested. This is the absolute foundation.

**Independent Test**: Can be fully tested by running `npm install && npm run watch`, pressing F5, and verifying the Extension Development Host launches with a visible chat sidebar.

**Acceptance Scenarios**:

1. **Given** Twinny source is cloned into the chat-flow repository, **When** I run `npm install`, **Then** all dependencies are installed without errors
2. **Given** dependencies are installed, **When** I run `npm run watch` and press F5 in VS Code, **Then** the Extension Development Host window opens with the chat sidebar visible
3. **Given** the extension is running in development mode, **When** I make a code change, **Then** the change is reflected after reload

---

### User Story 2 - Independent Chat Sessions per Window (Priority: P1)

As a developer running multiple VS Code windows simultaneously, I want each window to have its own independent chat session so that conversations don't mix across parallel work streams.

**Why this priority**: Multi-instance support is the primary reason for forking Twinny over using other extensions. Without this, the project has no value over existing solutions.

**Independent Test**: Can be fully tested by opening 2+ VS Code windows, sending different messages in each, and verifying conversation history remains separate.

**Acceptance Scenarios**:

1. **Given** two VS Code windows are open with the extension active, **When** I send "Hello from Window 1" in the first window, **Then** the second window does not show this message
2. **Given** I have chat history in Window 1, **When** I close and reopen Window 1, **Then** Window 1's history is preserved and Window 2's history remains unchanged
3. **Given** four VS Code windows are open, **When** I conduct different conversations in each, **Then** all four maintain completely separate chat histories

---

### User Story 3 - Multiple Concurrent Chats within Single Window (Priority: P1)

As a developer working on multiple tasks simultaneously, I want to have 5+ concurrent chat sessions with internal tab UI within a single VS Code window so that I can maintain separate contexts without opening multiple windows.

**Why this priority**: This enables the core multi-chat workflow similar to Claude Code extension but contained in the sidebar. Critical for productivity with parallel tasks.

**Independent Test**: Can be fully tested by clicking "New Chat" multiple times, switching between tabs, and verifying each maintains independent conversation history.

**Acceptance Scenarios**:

1. **Given** the extension is active, **When** I click "New Chat" 5 times, **Then** I see 5 independent chat tabs in the sidebar
2. **Given** multiple chat tabs are open, **When** I send messages in Tab 1, **Then** Tab 2 remains unchanged and shows its own conversation
3. **Given** I have 3 active chat sessions, **When** I close the sidebar and reopen it, **Then** all 3 sessions are restored with their tab state intact
4. **Given** I switch between chat tabs, **When** I select a different tab, **Then** the active chat area updates to show that session's conversation history

**Architecture Decision** (based on research):
- Uses WebviewViewProvider (sidebar) with internal tab UI (HTML/CSS/JS)
- NOT WebviewPanel (editor tabs) — preserves sidebar containment
- Session management layer in webview state (~200-400 lines)
- Follows pattern used by Continue.dev, Cody, Twinny

---

### User Story 4 - Rebrand to Chat Flow (Priority: P2)

As a developer, I want the extension to display as "Chat Flow" with appropriate branding so that it has a distinct identity from the archived Twinny project.

**Why this priority**: Rebranding establishes the fork's identity but doesn't affect core functionality. Can be done after the foundation is working.

**Independent Test**: Can be fully tested by checking the extension name in VS Code's Extensions panel and sidebar.

**Acceptance Scenarios**:

1. **Given** the extension is installed, **When** I view it in the Extensions panel, **Then** it displays as "Chat Flow" (not "Twinny")
2. **Given** the extension is active, **When** I view the sidebar, **Then** the panel header shows "Chat Flow"
3. **Given** I search VS Code commands, **When** I type "chat flow", **Then** extension commands appear with the "Chat Flow" prefix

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
