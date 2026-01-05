# Tasks: Core Chat Setup

**Input**: Design documents from `/specs/001-core-chat/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md, contracts/webview-extension-protocol.md

**Tests**: Not requested in specification - test tasks omitted

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

VS Code extension structure (from plan.md):
- `src/extension/` - Extension backend
- `src/webview/` - React webview frontend
- `src/common/` - Shared types and constants
- `tests/` - Mocha test suites

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Bootstrap extension from microsoft/vscode-extension-samples/webview-sample pattern

- [ ] T001 Copy microsoft/vscode-extension-samples/webview-sample as starting point
- [ ] T002 [P] Create src/ directory for extension source files
- [ ] T003 [P] Create media/ directory for webview assets
- [ ] T004 [P] Create tests/ directory for test suites
- [ ] T005 [P] Create package.json with extension metadata (name: "open-chat", displayName: "Open Chat")
- [ ] T006 [P] Create tsconfig.json targeting ES2020 with VS Code types
- [ ] T007 [P] Create esbuild.config.js with two entry points (extension.ts, webview.js)
- [ ] T008 [P] Create .vscode/launch.json for Extension Development Host debugging
- [ ] T009 Install npm dependencies (vscode, esbuild, typescript, mocha, @vscode/test-electron)
- [ ] T010 Verify build succeeds with npm run compile

**Checkpoint**: Extension scaffolding complete and builds successfully

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core type definitions that all implementation depends on

**⚠️ CRITICAL**: No implementation work can begin until this phase is complete

- [ ] T011 [P] Add ChatPanel interface to src/types.ts (panel: WebviewPanel, panelId: string, agentId: string)
- [ ] T012 [P] Add Message interface to src/types.ts (role: 'user' | 'assistant', content: string, timestamp: number)
- [ ] T013 [P] Add StreamMessage interface to src/types.ts (type: 'streamChunk' | 'streamEnd' | 'streamError', content?: string, error?: string)

**Checkpoint**: Type definitions complete - ready for extension implementation

---

## Phase 2.5: Core Extension Implementation

**Purpose**: Implement ChatPanelManager, message passing, and CCR streaming

**⚠️ CRITICAL**: This phase implements the core multi-panel architecture

### Implement ChatPanelManager Class

Based on docs/research/chat-extension-architecture-research-claude-desktop pattern

- [ ] T014 Create ChatPanelManager class in src/panel-manager.ts with private static Map to track panels
- [ ] T015 Implement createPanel method (generate panelId, create WebviewPanel, inject panelId into HTML, register message handlers, track in Map)
- [ ] T016 Implement postToPanel method (retrieve panel from Map by panelId, call webview.postMessage)
- [ ] T017 Implement getAll method (return panels Map for debugging/monitoring)
- [ ] T018 Implement panel disposal handler (onDidDispose → remove from Map, cleanup resources)
- [ ] T019 Implement getHtml method (return HTML template with injected PANEL_ID and AGENT_ID script variables)

### Implement Message Passing

- [ ] T020 [P] Add onDidReceiveMessage listener in createPanel for webview → extension messages
- [ ] T021 Implement handleMessage method (route messages by command type: 'chat', 'stop', etc.)
- [ ] T022 Connect 'chat' command to streamChatCompletion function with panelId routing

### Implement CCR Streaming Integration

Based on docs/research/chat-extension-architecture-research-claude-desktop SSE pattern

- [ ] T023 Create streamChatCompletion function in src/ccr-stream.ts
- [ ] T024 Implement fetch to http://127.0.0.1:3456/v1/chat/completions with stream: true
- [ ] T025 Implement SSE parsing with getReader() and TextDecoder
- [ ] T026 Implement line buffering (split on \n, keep incomplete line)
- [ ] T027 Parse data: JSON lines, extract choices[0].delta.content
- [ ] T028 Send streamChunk messages to panel via ChatPanelManager.postToPanel
- [ ] T029 Send streamEnd message on completion
- [ ] T030 Implement error handling (send streamError message to panel)
- [ ] T031 Add AbortController support for stop functionality

### Implement Extension Entry Point

- [ ] T032 Create activate function in src/extension.ts
- [ ] T033 Register 'openChat.newChat' command that calls ChatPanelManager.createPanel
- [ ] T034 Add command to package.json contributes.commands
- [ ] T035 Implement deactivate function (cleanup if needed)

**Checkpoint**: Extension backend complete - panels can be created, messages routed, CCR streaming works

---

## Phase 3: User Story 1 - Run Extension in Development Mode (Priority: P1) 🎯 MVP

**Goal**: Developer can build extension, launch Extension Development Host, and open chat panel

**Independent Test**: Run `npm run compile`, press F5, run "Open Chat: New Chat" command, verify panel opens in editor (quickstart.md validation)

### Implementation for User Story 1

- [ ] T036 [US1] Configure package.json engines to require VS Code ^1.84.0
- [ ] T037 [US1] Add npm scripts to package.json (compile, watch, test, lint)
- [ ] T038 [US1] Test Extension Development Host launch (F5) and verify extension activates
- [ ] T039 [US1] Test command palette → "Open Chat: New Chat" → verify panel opens as editor tab
- [ ] T040 [US1] Verify hot reload works by changing src/extension.ts and checking rebuild time <5 seconds
- [ ] T041 [US1] Test multiple panel creation (run "New Chat" 3 times, verify 3 editor tabs)

**Checkpoint**: Extension runs in development mode, hot reload works, chat panels open as editor tabs (FR-001, FR-002, SC-001, SC-009)

---

## Phase 4: Webview UI Implementation (Priority: P1)

**Goal**: Implement chat UI in webview with message list, input field, and send button

**Independent Test**: Open chat panel, type message, click send, verify message appears and streaming response displays

### Implementation for Webview UI

- [ ] T042 [P] Create HTML template in ChatPanelManager.getHtml with message list container, input field, send button
- [ ] T043 [P] Add VS Code CSS variables for theme compatibility (--vscode-foreground, --vscode-background, etc.)
- [ ] T044 Create media/webview.js with acquireVsCodeApi() call (call once, store reference)
- [ ] T045 Implement postMessage for sending chat messages (command: 'chat', prompt: string)
- [ ] T046 Implement addEventListener('message') for receiving streamChunk/streamEnd/streamError
- [ ] T047 Implement appendMessage function (create message div, add to container, scroll to bottom)
- [ ] T048 Implement updateLastMessage function (for streaming: update last assistant message content)
- [ ] T049 Add send button click handler (read input value, postMessage, clear input, disable button)
- [ ] T050 Add Enter key handler on input field (submit on Enter, Shift+Enter for newline)
- [ ] T051 Implement button state management (disable during streaming, enable on streamEnd/streamError)
- [ ] T052 Add basic CSS styling (message bubbles, user vs assistant colors, input styling)

**Checkpoint**: Chat UI works, messages send/receive, streaming displays correctly (FR-007, FR-008)

---

## Phase 5: Multi-Panel Features & Polish (Priority: P1)

**Goal**: Enhance multi-panel experience with titles, persistence, and panel management

**Independent Test**: Open 5+ chat panels, send different messages, verify independent histories, close/reopen VS Code, verify panels don't auto-restore (expected behavior)

### Implementation for Multi-Panel Features

- [ ] T053 [P] Implement dynamic panel titles in ChatPanelManager.createPanel (e.g., "Chat 1", "Chat 2", or extract from first message)
- [ ] T054 [P] Add panel counter to ChatPanelManager (increment on each createPanel call)
- [ ] T055 Implement webview state persistence using vscode.getState()/setState() in media/webview.js
- [ ] T056 Save message history to state on each new message (in appendMessage function)
- [ ] T057 Restore message history from state on webview load (in window.addEventListener('load'))
- [ ] T058 Test creating 5+ panels and verify each maintains independent conversation history
- [ ] T059 Test panel switching (click between tabs) and verify no cross-contamination of messages
- [ ] T060 Add stop button to webview UI (send 'stop' command to extension)
- [ ] T061 Implement stop handler in ChatPanelManager (abort ongoing fetch via AbortController)
- [ ] T062 Test stop functionality during streaming response

**Checkpoint**: Multiple panels work independently, state persists within session, stop functionality works (FR-007, FR-009, SC-004)

---

## Phase 6: Branding & Documentation (Priority: P2)

**Goal**: Ensure "Open Chat" branding is consistent and documentation is complete

**Independent Test**: Check Extensions panel, command palette, and webview UI for "Open Chat" branding

### Implementation for Branding

- [ ] T063 [P] Verify displayName is "Open Chat" in package.json
- [ ] T064 [P] Verify extension description is clear and accurate in package.json
- [ ] T065 [P] Verify command title is "Open Chat: New Chat" in package.json
- [ ] T066 Add extension icon (create icon.png or use default)
- [ ] T067 Add README.md with installation and usage instructions
- [ ] T068 Verify branding appears correctly in Extensions panel
- [ ] T069 Verify command shows correctly in command palette

**Checkpoint**: Extension displays "Open Chat" branding consistently, documentation complete

---

## Phase 7: Polish & Testing

**Purpose**: Final testing, edge cases, and performance validation

- [ ] T070 [P] Run through quickstart.md validation (all setup steps + verification tests)
- [ ] T071 [P] Update AGENTS.md with accurate architecture description if needed
- [ ] T072 [P] Add console logging for panel operations (create, message, stream, dispose)
- [ ] T073 Test edge case: rapid panel creation (create 10 panels quickly, verify all work)
- [ ] T074 Test edge case: streaming during panel close (close panel mid-stream, verify cleanup)
- [ ] T075 Test edge case: corrupted state recovery (webview getState returns invalid data)
- [ ] T076 Test edge case: CCR endpoint unreachable (verify error message displays in webview)
- [ ] T077 [P] Performance profiling to ensure extension activation <2 seconds
- [ ] T078 Memory profiling with 5+ concurrent panels (verify reasonable usage)
- [ ] T079 Verify all success criteria from spec.md are met

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - defines core types
- **Core Extension (Phase 2.5)**: Depends on Foundational - implements ChatPanelManager and CCR streaming
- **Run Extension (Phase 3)**: Depends on Phase 2.5 - validates working extension
- **Webview UI (Phase 4)**: Depends on Phase 2.5 - needs extension backend for message passing
- **Multi-Panel Features (Phase 5)**: Depends on Phase 3 + Phase 4 - enhances working chat UI
- **Branding (Phase 6)**: Depends on Phase 3 - can run anytime after extension works
- **Polish (Phase 7)**: Depends on all desired features being complete

### Critical Path

1. **Phase 1 (Setup)** → **Phase 2 (Foundational)** → **Phase 2.5 (Core Extension)** are sequential blockers
2. **Phase 3 (Run Extension)** validates the core is working
3. **Phase 4 (Webview UI)** can start after Phase 2.5
4. **Phase 5 (Multi-Panel)** needs Phase 3 + Phase 4 complete
5. **Phase 6 (Branding)** and **Phase 7 (Polish)** can run anytime after Phase 3

### Within Each Phase

- **Phase 1**: T002-T008 can run in parallel (directory/file creation)
- **Phase 2**: T011-T013 can run in parallel (type definitions)
- **Phase 2.5**:
  - T014-T019 sequential (ChatPanelManager implementation)
  - T020-T022 can run in parallel after T019 (message passing, different concerns)
  - T023-T031 sequential (CCR streaming implementation)
  - T032-T035 sequential (extension entry point)
- **Phase 3**: Sequential execution (setup verification tasks)
- **Phase 4**: T042-T043 can run in parallel (HTML + CSS), rest sequential
- **Phase 5**: T053-T054 can run in parallel, rest sequential
- **Phase 6**: T063-T065 can run in parallel (package.json checks), rest sequential
- **Phase 7**: T070-T072 can run in parallel (docs + logging), T073-T079 sequential (testing)

### Parallel Opportunities

- **Setup**: 7 parallel tasks (T002-T008: scaffolding)
- **Foundational**: 3 parallel tasks (T011-T013: type definitions)
- **Core Extension**: 2 parallel tasks (T020-T022: message passing)
- **Webview UI**: 2 parallel tasks (T042-T043: HTML + CSS)
- **Multi-Panel**: 2 parallel tasks (T053-T054: titles + counter)
- **Branding**: 3 parallel tasks (T063-T065: package.json)
- **Polish**: 3 parallel tasks (T070-T072: docs + logging)

---

## Implementation Strategy

### MVP First (Core Chat Working)

1. Complete Phase 1: Setup (T001-T010)
2. Complete Phase 2: Foundational (T011-T013)
3. Complete Phase 2.5: Core Extension (T014-T035)
4. Complete Phase 3: Run Extension (T036-T041)
5. **STOP and VALIDATE**: Extension runs, panels open as editor tabs, command works
6. Demo working extension before adding UI

### Incremental Delivery

1. **Setup + Foundational + Core Extension + Run** → MVP ready (Phase 1-3) - Panels open, no UI
2. **Add Webview UI** → Working chat (Phase 4) - Messages send/receive, streaming works
3. **Add Multi-Panel Features** → Enhanced experience (Phase 5) - Titles, persistence, stop
4. **Add Branding** → Polish (Phase 6) - Icon, README, branding
5. **Add Polish** → Production ready (Phase 7) - Edge cases, performance testing

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (Phase 1-2)
2. Single developer completes Core Extension (Phase 2.5) - must be sequential
3. Single developer validates with Run Extension (Phase 3)
4. Once Phase 2.5 complete:
   - Developer A: Webview UI (Phase 4)
   - Developer B: Can start on documentation (Phase 6 partially)
5. After Phase 4 complete, Phase 5-7 can proceed

---

## Task Summary

**Total Tasks**: 79
- Phase 1 (Setup): 10 tasks
- Phase 2 (Foundational): 3 tasks
- **Phase 2.5 (Core Extension)**: 22 tasks *(ChatPanelManager, message passing, CCR streaming)*
- Phase 3 (Run Extension): 6 tasks
- Phase 4 (Webview UI): 11 tasks
- Phase 5 (Multi-Panel Features): 10 tasks
- Phase 6 (Branding): 7 tasks
- Phase 7 (Polish): 10 tasks

**Parallel Opportunities**: 20 tasks can run in parallel (marked with [P])

**MVP Scope**: 41 tasks (Phase 1-3) - Extension runs, panels open, basic architecture validated

**Full Feature Scope**: All 79 tasks for complete multi-panel chat extension with CCR integration

---

## Notes

- [P] tasks = different files, no dependencies
- Each phase should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate phase independently
- **Phase 2.5 is critical** - implements core multi-panel architecture
- Phases 4-5 build UI and features on top of Phase 2.5 foundation
- Testing tasks integrated throughout (not separate test phase)