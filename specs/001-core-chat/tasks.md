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

**Purpose**: Clone Twinny and establish basic project structure

- [ ] T001 Clone Twinny repository into temp-twinny/ directory
- [ ] T002 [P] Copy src/ directory from temp-twinny/ to project root
- [ ] T003 [P] Copy assets/ directory from temp-twinny/ to project root
- [ ] T004 [P] Copy package.json from temp-twinny/ to project root
- [ ] T005 [P] Copy tsconfig.json from temp-twinny/ to project root
- [ ] T006 [P] Copy .eslintrc.cjs from temp-twinny/ to project root
- [ ] T007 [P] Copy .vscode/launch.json from temp-twinny/ to .vscode/ (create directory if needed)
- [ ] T008 Install npm dependencies with npm install
- [ ] T009 Verify build succeeds with npm run watch

**Checkpoint**: Twinny codebase is copied and builds successfully

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core type definitions that all user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T010 [P] Add ChatSession interface to src/common/types.ts (id, title, messages, createdAt, updatedAt, context, metadata)
- [x] T011 [P] Add Message interface to src/common/types.ts (id, role, content, timestamp)
- [x] T012 [P] Add SessionManager interface to src/common/types.ts (sessions, activeSessionId, methods)

**Checkpoint**: Type definitions complete - ready for extension backend implementation

---

## Phase 2.5: Extension Backend Session Management

**Purpose**: Implement extension-side session handling and message protocol that webview depends on

**⚠️ CRITICAL**: This phase must complete before User Story 3 (internal tabs) can be implemented, as the webview needs the message protocol handlers

### Analyze Twinny's Existing Architecture

- [ ] T013 Identify current storage pattern in src/extension/session-manager.ts and src/extension/conversation-history.ts
- [ ] T014 Document Twinny's existing message event names from src/common/constants.ts (CONVERSATION_EVENT_NAME)
- [ ] T015 Identify modification points in conversation-history.ts for multi-session support

### Implement Message Protocol (Webview ↔ Extension)

Per contracts/webview-extension-protocol.md

- [ ] T016 [P] Add message type constants to src/common/constants.ts (SESSION_CREATE, SESSION_SWITCH, SESSION_CLOSE, SESSION_SAVE, SESSION_GET_ALL)
- [ ] T017 [P] Add server message type constants to src/common/constants.ts (SESSION_CREATED, SESSION_LIST, SESSION_CLOSED, SESSION_RESTORE, ERROR)
- [ ] T018 Implement SESSION_CREATE handler in src/extension/conversation-history.ts (create session, generate UUID, return SESSION_CREATED)
- [ ] T019 Implement SESSION_SWITCH handler in src/extension/conversation-history.ts (update activeSessionId, confirm switch)
- [ ] T020 Implement SESSION_CLOSE handler in src/extension/conversation-history.ts (remove session, send SESSION_CLOSED)
- [ ] T021 Implement SESSION_SAVE handler in src/extension/conversation-history.ts (persist to globalState)
- [ ] T022 Implement SESSION_GET_ALL handler in src/extension/conversation-history.ts (return SESSION_LIST with all sessions)
- [ ] T023 Wire up message listeners in extension activation (src/extension/index.ts or provider)

### Implement Extension-Side Persistence

Per contracts/webview-extension-protocol.md state persistence requirements

- [ ] T024 Implement globalState.update for chatSessions in src/extension/conversation-history.ts
- [ ] T025 Implement globalState.update for activeSessionId in src/extension/conversation-history.ts
- [ ] T026 Implement session restore from globalState on extension activation
- [ ] T027 Implement periodic backup timer (every 30 seconds if changes detected)
- [ ] T028 Implement pre-deactivation save hook in extension deactivate function

### Implement Error Handling

Per contracts/webview-extension-protocol.md error handling section

- [ ] T029 [P] Implement SESSION_NOT_FOUND error message sender (when webview requests invalid session ID)
- [ ] T030 [P] Implement STORAGE_FAILED error message sender (when globalState persistence fails)
- [ ] T031 Add corrupted state recovery in restore logic (log error, initialize empty sessions, notify webview)
- [ ] T032 Add webview crash recovery (extension backup in globalState survives crash, restore on webview recreation)

### Session Title Auto-Generation

Per data-model.md ChatSession.title field

- [ ] T033 Implement auto-title generation from first user message in src/extension/conversation-history.ts
- [ ] T034 Add support for user-editable session titles (SESSION_UPDATE_TITLE message type and handler)

**Checkpoint**: Extension backend ready - webview can now communicate via message protocol, sessions persist to globalState

---

## Phase 3: User Story 1 - Run Extension in Development Mode (Priority: P1) 🎯 MVP

**Goal**: Developer can clone Twinny, run npm install, launch Extension Development Host, and see chat sidebar

**Independent Test**: Run `npm install && npm run watch`, press F5, verify Extension Development Host launches with visible chat sidebar (quickstart.md steps 1-5)

### Implementation for User Story 1

- [ ] T035 [US1] Configure package.json engines to require VS Code ^1.84.0
- [ ] T036 [US1] Verify package.json scripts include watch, build, test, pretest, lint
- [ ] T037 [US1] Test Extension Development Host launch (F5) and verify chat sidebar appears in Activity Bar
- [ ] T038 [US1] Verify hot reload works by making code change in src/extension/chat.ts and checking rebuild time <5 seconds
- [ ] T039 [US1] Document any deviations from Twinny's original setup in quickstart.md

**Checkpoint**: Extension runs in development mode, hot reload works, chat sidebar visible (FR-001, FR-002, FR-003, SC-001, SC-009)

---

## Phase 4: User Story 2 - Independent Chat Sessions per Window (Priority: P1)

**Goal**: Each VS Code window maintains separate conversation history using file-based workspace storage

**Independent Test**: Open 2+ VS Code windows, send different messages in each, close/reopen windows, verify histories remain separate (spec.md lines 36-38)

### Implementation for User Story 2

- [ ] T040 [US2] Add WorkspaceStorage interface to src/common/types.ts (workspaceId, sessionsPath, sessions)
- [ ] T041 [US2] Implement workspace ID generation in src/extension/conversation-history.ts using workspace URI hash
- [ ] T042 [US2] Configure storage strategy to use file-based persistence in src/extension/session-manager.ts
- [ ] T043 [US2] Implement session save to workspace-specific storage path (e.g., .chat-flow/sessions/<workspace-hash>.json)
- [ ] T044 [US2] Implement session restore from workspace storage on extension activation
- [ ] T045 [US2] Add storage directory creation if not exists (FR-014 graceful initialization)
- [ ] T046 [US2] Add error handling for corrupted storage files (log error, initialize empty sessions)
- [ ] T047 [US2] Test with 4 VS Code windows simultaneously and verify complete isolation (SC-002)
- [ ] T048 [US2] Test conversation persistence across restart (close window, reopen, verify history restored - SC-003)

**Checkpoint**: Multi-instance support works, each window has independent storage, persistence across restarts verified (FR-004, FR-005, FR-006, SC-002, SC-003)

---

## Phase 5: User Story 3 - Multiple Concurrent Chats within Single Window (Priority: P1)

**Goal**: User can create 5+ concurrent chat sessions with internal tab UI, switch between them, and maintain independent histories

**Independent Test**: Click "New Chat" 5 times, send different messages in each tab, switch between tabs, close/reopen sidebar, verify all sessions and active tab state restored (spec.md lines 52-56)

### Implementation for User Story 3

- [ ] T049 [P] [US3] Create SessionManager class in src/webview/session-manager.ts with sessions array and activeSessionId state
- [ ] T050 [P] [US3] Add tab bar component to src/webview/conversation-history.tsx (HTML/CSS tab UI)
- [ ] T051 [US3] Implement createSession method in SessionManager (send SESSION_CREATE to extension, handle SESSION_CREATED response)
- [ ] T052 [US3] Implement switchSession method in SessionManager (send SESSION_SWITCH to extension, update activeSessionId, render)
- [ ] T053 [US3] Implement closeSession method in SessionManager (show confirmation dialog, send SESSION_CLOSE to extension)
- [ ] T054 [US3] Implement persist method in SessionManager using vscode.setState and SESSION_SAVE message to extension
- [ ] T055 [US3] Implement restore method in SessionManager (send SESSION_GET_ALL on init, handle SESSION_RESTORE/SESSION_LIST)
- [ ] T056 [US3] Add "New Chat" button to tab bar UI in src/webview/conversation-history.tsx
- [ ] T057 [US3] Add tab click handlers for session switching in src/webview/conversation-history.tsx
- [ ] T058 [US3] Add tab close buttons (X icon) in src/webview/conversation-history.tsx
- [ ] T059 [US3] Implement session close confirmation dialog in src/webview/conversation-history.tsx
- [ ] T060 [US3] Implement session limit warning dialog (at 10 sessions) and hard limit (at 20 sessions) in src/webview/session-manager.ts
- [ ] T061 [US3] Update useConversationHistory hook in src/webview/hooks/useConversationHistory.ts to support multi-session state
- [ ] T062 [US3] Add CSS styles for tab bar in src/webview/styles/conversation-history.module.css (tabs, active tab highlighting)
- [ ] T063 [US3] Add CSS styles for dialogs in src/webview/styles/conversation-history.module.css (confirmation, warnings)
- [ ] T064 [US3] Update chat message area to display only activeSession messages in src/webview/conversation-history.tsx
- [ ] T065 [US3] Add error handling for SESSION_NOT_FOUND and STORAGE_FAILED messages from extension
- [ ] T066 [US3] Display session titles in tab UI using ChatSession.title field
- [ ] T067 [US3] Test tab switching performance (must complete in <200ms - SC-005)
- [ ] T068 [US3] Test sidebar hide/reopen with session restoration (all tabs + active tab state - FR-010, SC-006)
- [ ] T069 [US3] Test creating 5+ concurrent sessions and verify independent histories (FR-007, FR-009, SC-004)
- [ ] T070 [US3] Test session limit warning and hard limit behavior
- [ ] T071 [US3] Measure memory usage with 5 concurrent sessions (must be <250MB - SC-007)

**Checkpoint**: Internal tabs work, session switching is fast, state persists, memory usage within limits (FR-007 through FR-012, SC-004 through SC-007)

---

## Phase 6: User Story 4 - Rebrand to Chat Flow (Priority: P2)

**Goal**: Extension displays "Chat Flow" branding in all user-visible locations instead of "Twinny"

**Independent Test**: Check Extensions panel, sidebar header, and command palette for "Chat Flow" branding (spec.md lines 75-77)

### Implementation for User Story 4

- [ ] T072 [P] [US4] Update displayName to "Chat Flow" in package.json
- [ ] T073 [P] [US4] Update publisher and name fields in package.json for Chat Flow identity
- [ ] T074 [P] [US4] Update sidebar title in package.json contributes.viewsContainers.activitybar
- [ ] T075 [P] [US4] Update command names to use "chatflow" prefix in package.json contributes.commands
- [ ] T076 [P] [US4] Update extension description in package.json
- [ ] T077 [US4] Search and replace "Twinny" with "Chat Flow" in UI strings in src/webview/ components
- [ ] T078 [US4] Verify branding appears correctly in Extensions panel (FR-013)
- [ ] T079 [US4] Verify branding appears correctly in sidebar header (FR-013)
- [ ] T080 [US4] Verify commands show "Chat Flow" prefix in command palette (FR-013, SC-008)

**Checkpoint**: Extension displays "Chat Flow" branding consistently (FR-013, SC-008)

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T081 [P] Run through quickstart.md validation (all 5 steps + verification tests)
- [ ] T082 [P] Update AGENTS.md with accurate setup instructions if needed
- [ ] T083 [P] Add console logging for session operations (create, switch, close, persist, restore)
- [ ] T084 Test edge case: rapid tab switching during active streaming response
- [ ] T085 Test edge case: webview crash and recovery (verify extension backup restores sessions)
- [ ] T086 Test edge case: corrupted state recovery (getState returns invalid data)
- [ ] T087 [P] Performance profiling to ensure extension activation <2 seconds (SC-002 from plan.md context)
- [ ] T088 Code review for memory leaks in session management
- [ ] T089 Verify all success criteria from spec.md are met (SC-001 through SC-009)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - defines core types
- **Extension Backend (Phase 2.5)**: Depends on Foundational - BLOCKS User Story 3 (internal tabs)
- **User Stories (Phase 3-6)**: Dependencies vary by story
  - US1 (Phase 3): Depends on Foundational - provides working extension (MUST complete first)
  - US2 (Phase 4): Depends on US1 + Phase 2.5 - needs running extension and message protocol
  - US3 (Phase 5): Depends on US1 + Phase 2.5 - webview needs extension message handlers
  - US4 (Phase 6): Depends on US1 - can run anytime after extension works
- **Polish (Phase 7)**: Depends on desired user stories being complete

### Critical Path

1. **Phase 1 (Setup)** → **Phase 2 (Foundational)** → **Phase 2.5 (Extension Backend)** are sequential blockers
2. **Phase 3 (US1)** MUST complete before any other user story
3. After US1, **Phase 4 (US2)** and **Phase 5 (US3)** can run in parallel (both need Phase 2.5)
4. **Phase 6 (US4)** can run anytime after US1

### User Story Dependencies

- **User Story 1 (P1)**: Depends on Phase 2 (types) - No dependencies on other stories or Phase 2.5
- **User Story 2 (P1)**: Depends on US1 + Phase 2.5 (needs running extension + workspace storage)
- **User Story 3 (P1)**: Depends on US1 + Phase 2.5 (webview needs message protocol handlers from extension)
- **User Story 4 (P2)**: Depends on US1 - independent of Phase 2.5, US2, US3

### Within Each Phase

- **Phase 1**: T002-T007 can run in parallel (file copying)
- **Phase 2**: T010-T012 can run in parallel (type definitions)
- **Phase 2.5**:
  - T013-T015 sequential (analysis tasks)
  - T016-T017 can run in parallel (constants, different files)
  - T018-T023 sequential (message handlers depend on T016-T017)
  - T024-T028 sequential (persistence layer)
  - T029-T030 can run in parallel (error handlers, different scenarios)
  - T031-T032 sequential (recovery logic)
  - T033-T034 sequential (title generation)
- **Phase 3 (US1)**: Sequential execution (setup verification tasks)
- **Phase 4 (US2)**: Sequential (storage implementation before testing)
- **Phase 5 (US3)**:
  - T049-T050 can run in parallel (SessionManager class + tab bar UI, different files)
  - T051-T060 sequential (SessionManager methods and UI interactions)
  - T061-T063 can run in parallel (hook + CSS, different files)
  - T064-T066 sequential (message display and error handling)
  - T067-T071 sequential (testing tasks)
- **Phase 6 (US4)**: T072-T076 can run in parallel (package.json updates), T077-T080 sequential
- **Phase 7**: T081-T083 can run in parallel (docs + logging), T084-T089 sequential (testing)

### Parallel Opportunities

- **Setup**: 6 parallel tasks (T002-T007: file copying)
- **Foundational**: 3 parallel tasks (T010-T012: type definitions)
- **Extension Backend**:
  - 2 parallel tasks (T016-T017: message constants)
  - 2 parallel tasks (T029-T030: error handlers)
- **US3 Implementation**:
  - 2 parallel tasks (T049-T050: SessionManager + tab bar)
  - 3 parallel tasks (T061-T063: hook + CSS)
- **US4 Branding**: 5 parallel tasks (T072-T076: package.json)
- **Polish**: 3 parallel tasks (T081-T083: docs + logging)
- **Cross-story**: After Phase 1-2.5 and US1 complete, US2 and US3 can run in parallel (different concerns)

---

## Parallel Example: User Story 3 (Internal Tabs)

```bash
# Launch these tasks together (different files):
Task T049: "Create SessionManager class in src/webview/session-manager.ts"
Task T050: "Add tab bar component to src/webview/conversation-history.tsx"

# Later, launch these together (different files):
Task T061: "Update useConversationHistory hook in src/webview/hooks/useConversationHistory.ts"
Task T062: "Add CSS styles for tab bar in src/webview/styles/conversation-history.module.css"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T009)
2. Complete Phase 2: Foundational (T010-T012)
3. **SKIP Phase 2.5** for MVP (extension backend not needed for basic extension launch)
4. Complete Phase 3: User Story 1 (T035-T039)
5. **STOP and VALIDATE**: Extension runs, hot reload works, chat sidebar visible
6. Demo working extension before adding multi-instance or tabs

### Incremental Delivery

1. **Setup + Foundational + US1** → MVP ready (Phase 1-2, Phase 3) - Working extension
2. **Add Extension Backend** → Foundation for tabs (Phase 2.5)
3. **Add User Story 2** → Test independently → **Deploy/Demo** - Multi-instance support
4. **Add User Story 3** → Test independently → **Deploy/Demo** - Internal tabs (depends on Phase 2.5)
5. **Add User Story 4** → Test independently → **Deploy/Demo** - Rebranded
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (Phase 1-2)
2. Single developer completes User Story 1 (must be sequential)
3. Single developer implements Extension Backend (Phase 2.5)
4. Once US1 + Phase 2.5 are done:
   - Developer A: User Story 2 (multi-instance storage)
   - Developer B: User Story 3 (internal tabs)
   - Developer C: User Story 4 (rebranding)
5. Stories complete and integrate independently

---

## Task Summary

**Total Tasks**: 89
- Phase 1 (Setup): 9 tasks
- Phase 2 (Foundational): 3 tasks
- **Phase 2.5 (Extension Backend)**: 22 tasks *(NEW - addresses message protocol and persistence gaps)*
- Phase 3 (US1 - Run Extension): 5 tasks
- Phase 4 (US2 - Multi-Instance): 9 tasks
- Phase 5 (US3 - Internal Tabs): 23 tasks *(expanded with confirmation dialogs, error handling, titles)*
- Phase 6 (US4 - Rebrand): 9 tasks
- Phase 7 (Polish): 9 tasks

**Parallel Opportunities**: 21 tasks can run in parallel (marked with [P])

**MVP Scope**: 17 tasks (Phase 1-2 + US1, skip Phase 2.5 for MVP)

**Full Feature Scope**: All 89 tasks for complete multi-instance, multi-tab chat extension

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- **Phase 2.5 is critical** for US2 and US3 (extension backend message protocol)
- MVP can skip Phase 2.5 to validate basic extension faster (just Phase 1-2-3)
- US2 and US3 both depend on Phase 2.5 but can run in parallel after US1 + Phase 2.5
- No formal test tasks included (not requested in spec, though validation tasks exist)