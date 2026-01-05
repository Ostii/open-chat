---
description: "Implementation tasks for Enhanced UI Features"
---

# Tasks: Enhanced UI Features

**Input**: Design documents from `/specs/003-enhanced-ui/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**Tests**: Not requested in specification - test tasks omitted per requirements

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US6)
- Include exact file paths in descriptions

## Path Conventions

All paths relative to repository root (`/Users/ostiimac/Forge/primary-vault/04-REPOSITORIES/04-REPOSITORIES-ai-vault-system/open-chat/`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and structure for UI components

- [ ] T001 Create src/ui/ directory for UI component TypeScript modules
- [ ] T002 Create media/ui-components/ directory for HTML/CSS templates
- [ ] T003 [P] Copy contract types from specs/003-enhanced-ui/contracts/ to src/types.ts
- [ ] T004 [P] Install Prism.js for syntax highlighting via npm (add to package.json)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: Spec 002 (Claude Code WebSocket integration) must be complete. No user story work can begin until Spec 002 + this phase is complete.

- [ ] T005 Verify Claude Code WebSocket integration from Spec 002 is functional
- [ ] T006 Extend src/types.ts with PermissionModeConfig, FileReference, CommandDefinition, ModelPreference, DiffDisplayData interfaces from contracts/data-model.ts
- [ ] T007 [P] Create shared modal CSS framework in media/ui-components/modal.css with overlay, container, search input, results list styles
- [ ] T008 [P] Extend media/webview.js with message passing utilities (postMessageToExtension helper, message listener setup)
- [ ] T009 Update media/style.css with VS Code theme variables for UI components (modal backgrounds, borders, hover states)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Permission Control for File Modifications (Priority: P1) 🎯 MVP

**Goal**: Enable users to toggle between Ask/Auto/Plan permission modes with visual indicators and Always Allow patterns configuration

**Independent Test**: Toggle between permission modes (Ask, Auto, Plan, YOLO) via UI buttons and verify mode persists in VS Code workspace settings. Verify visual indicator shows active mode.

### Implementation for User Story 1

- [ ] T010 [P] [US1] Create src/ui/permission-modes.ts with PermissionModeManager class (loadConfig, setMode, getConfig methods)
- [ ] T011 [P] [US1] Create media/ui-components/permission-toggle.html template with 4 mode buttons (Ask, Auto, Plan, YOLO) and visual indicator
- [ ] T012 [US1] Add permission mode toggle UI to media/webview.js (render buttons, handle click events, send permissionModeChanged messages)
- [ ] T013 [US1] Add permission mode styles to media/style.css (button states, active indicator, YOLO warning colors)
- [ ] T014 [US1] Implement webview message handler in src/panel-manager.ts for permissionModeChanged (call PermissionModeManager.setMode)
- [ ] T015 [US1] Implement extension-to-webview message sender in src/panel-manager.ts for permissionModeState (send current config on load/change)
- [ ] T016 [US1] Add workspace state persistence in src/ui/permission-modes.ts (save to vscode.workspace.getConfiguration)
- [ ] T017 [US1] Add Always Allow patterns configuration UI in media/webview.js (pattern input, add/remove buttons)

**Checkpoint**: Permission modes fully functional - users can toggle modes, modes persist, visual indicator works

---

## Phase 4: User Story 2 - Inline Diff Viewer (Priority: P1)

**Goal**: Display file diffs inline in chat messages with syntax highlighting and option to open in VS Code diff editor

**Independent Test**: Trigger file modification proposal from Claude Code and verify complete diff renders inline with syntax highlighting, truncation for >500 lines works, and "Open in Diff Editor" button opens VS Code's native diff viewer.

### Implementation for User Story 2

- [ ] T018 [P] [US2] Create src/ui/diff-viewer.ts with parseDiff function (parse unified diff format into DiffDisplayData structure)
- [ ] T019 [P] [US2] Add truncateHunks utility in src/ui/diff-viewer.ts (keep first 250 + last 250 lines, preserve hunk boundaries)
- [ ] T020 [P] [US2] Implement renderDiff function in media/webview.js (generate HTML for diff display with line numbers, +/- styling)
- [ ] T021 [US2] Add diff display styles to media/style.css (add/remove/context line colors, line number columns, file path header)
- [ ] T022 [US2] Integrate Prism.js syntax highlighting in media/webview.js (apply to diff code blocks based on file language)
- [ ] T023 [US2] Add "Open in Diff Editor" button handler in media/webview.js (send openDiffEditor message to extension)
- [ ] T024 [US2] Implement openInDiffEditor function in src/ui/diff-viewer.ts (create temp file, call vscode.diff command)
- [ ] T025 [US2] Add webview message handler in src/panel-manager.ts for openDiffEditor (call openInDiffEditor with file path and content)
- [ ] T026 [US2] Add expand truncated diff functionality in media/webview.js (send expandDiff message, render full diff on response)

**Checkpoint**: Inline diffs fully functional - diffs render with syntax highlighting, truncation works, VS Code diff editor opens

---

## Phase 5: User Story 3 - Interactive Command Discovery (Priority: P2)

**Goal**: Show command palette modal when user types "/" with real-time filtering and command insertion

**Independent Test**: Type "/" in chat input and verify modal appears with all commands (built-in + custom), filtering works in real-time, arrow key navigation works, Enter inserts command, Escape closes modal.

### Implementation for User Story 3

- [ ] T027 [P] [US3] Create src/ui/command-palette.ts with loadCommands function (scan ~/.claude/commands/ and .claude/commands/ directories)
- [ ] T028 [P] [US3] Add parseCommandMarkdown utility in src/ui/command-palette.ts (extract description, allowed-tools, usage from YAML frontmatter)
- [ ] T029 [P] [US3] Create media/ui-components/command-palette.html template with search input and results list
- [ ] T030 [US3] Add command palette styles to media/style.css (modal positioning, search input, command list items, hover states)
- [ ] T031 [US3] Implement command palette UI logic in media/webview.js (show on "/" keypress, filter on input, keyboard navigation, insert on selection)
- [ ] T032 [US3] Add webview message handler in media/webview.js for commandsList (populate palette with commands from extension)
- [ ] T033 [US3] Implement extension-side command loading in src/ui/command-palette.ts at startup (send commandsList message to webview)
- [ ] T034 [US3] Wire up requestCommands message handler in src/panel-manager.ts (call loadCommands and send results)

**Checkpoint**: Command palette fully functional - opens on "/", shows all commands, filtering works, inserts selected command

---

## Phase 6: User Story 4 - @ File Mentions (Priority: P2)

**Goal**: Enable quick file referencing via "@" trigger with file picker modal and drag-and-drop support

**Independent Test**: Type "@" in chat input and verify file picker modal appears with workspace files, filtering works, line range syntax works (@file.ts:10-20), drag-and-drop from VS Code explorer adds file reference, file content resolves when message is sent.

### Implementation for User Story 4

- [ ] T035 [P] [US4] Create src/ui/file-picker.ts with getWorkspaceFiles function (scan workspace, return file list with paths and languages)
- [ ] T036 [P] [US4] Add resolveFileReference function in src/ui/file-picker.ts (read file content, parse line range, return FileReference object)
- [ ] T037 [P] [US4] Create media/ui-components/file-picker.html template with search input and file results list
- [ ] T038 [US4] Add file picker styles to media/style.css (modal positioning, file list items, pill badges for references)
- [ ] T039 [US4] Implement file picker UI logic in media/webview.js (show on "@" keypress, filter files, insert reference on selection)
- [ ] T040 [US4] Add drag-and-drop handler in media/webview.js (listen for drop events on chat input, extract file paths, send filesDropped message)
- [ ] T041 [US4] Add webview message handler in media/webview.js for fileReferencesResolved (display file references as pill badges in input)
- [ ] T042 [US4] Implement extension-side file resolution in src/ui/file-picker.ts (handle filesDropped and fileSelected messages, resolve content)
- [ ] T043 [US4] Wire up message handlers in src/panel-manager.ts for file operations (filesDropped, fileSelected, openFilePicker)

**Checkpoint**: File mentions fully functional - "@" opens picker, drag-and-drop works, line ranges parse, file content resolves

---

## Phase 7: User Story 5 - Visual Operation Feedback (Priority: P2)

**Goal**: Display loading animations during assistant processing with configurable intensity levels

**Independent Test**: Send message to assistant and verify loading animation appears during processing, streaming indicator shows during response generation, indicator disappears when complete.

### Implementation for User Story 5

- [ ] T044 [P] [US5] Create src/ui/thinking-indicator.ts with setThinkingState function (manage indicator state: idle/thinking/streaming)
- [ ] T045 [P] [US5] Add thinking indicator HTML to media/webview.js (animated dots, thinking text label)
- [ ] T046 [US5] Add thinking indicator styles to media/style.css (CSS animations for pulsing dots, opacity transitions, intensity variants)
- [ ] T047 [US5] Implement thinking state management in media/webview.js (show indicator when messages sent, hide when responses complete)
- [ ] T048 [US5] Add webview message handler in media/webview.js for thinkingState (update indicator based on extension messages)
- [ ] T049 [US5] Wire up thinking state messages in src/panel-manager.ts (send thinkingState on WebSocket events: thinking, streaming, idle)
- [ ] T050 [US5] Add intensity level configuration in src/ui/thinking-indicator.ts (read from workspace settings: subtle/normal/prominent)

**Checkpoint**: Thinking indicators fully functional - shows during processing, hides when complete, intensity configurable

---

## Phase 8: User Story 6 - Model Selection Control (Priority: P3)

**Goal**: Enable model selection via dropdown with persistence per chat session

**Independent Test**: Open model dropdown, select different model (Opus/Sonnet/Haiku), verify `/model` command is sent to Claude Code, verify selection persists for session, verify visual indicator shows current model.

### Implementation for User Story 6

- [ ] T051 [P] [US6] Create src/ui/model-selector.ts with ModelSelectorManager class (loadModels, setModel, getPreference methods)
- [ ] T052 [P] [US6] Add model dropdown HTML to media/webview.js (dropdown button, model options list)
- [ ] T053 [US6] Add model selector styles to media/style.css (dropdown positioning, model list items, current model indicator)
- [ ] T054 [US6] Implement model selection UI logic in media/webview.js (show dropdown on click, send modelSelected message on selection)
- [ ] T055 [US6] Add webview message handler in media/webview.js for modelState (update dropdown with current model and available models)
- [ ] T056 [US6] Implement model switching in src/ui/model-selector.ts (send `/model <name>` command to Claude Code via WebSocket)
- [ ] T057 [US6] Wire up model selection in src/panel-manager.ts (handle modelSelected message, call setModel, send confirmation)
- [ ] T058 [US6] Add session persistence in src/ui/model-selector.ts (save ModelPreference to workspace state per panel sessionId)

**Checkpoint**: Model selection fully functional - dropdown works, selection sends command, preference persists per session

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories and final validation

- [ ] T059 [P] Add CSP (Content Security Policy) updates to webview HTML for Prism.js and inline styles
- [ ] T060 [P] Add error handling for all message passing (validate message types, handle errors gracefully)
- [ ] T061 [P] Add loading states for async operations (file loading, command scanning, workspace file indexing)
- [ ] T062 Code cleanup: Remove console.log statements, add JSDoc comments to key functions
- [ ] T063 Performance optimization: Debounce search inputs (150ms), lazy-load syntax highlighting
- [ ] T064 [P] Update package.json with new dependencies (Prism.js version pinned)
- [ ] T065 Validate against quickstart.md implementation examples (verify all features match guide)
- [ ] T066 Edge case handling: Binary files, deleted files, empty workspace, no Claude Code installed
- [ ] T067 [P] Add accessibility attributes to modals (ARIA labels, focus management, keyboard nav)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion + **Spec 002 completion** - BLOCKS all user stories
- **User Stories (Phase 3-8)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Phase 9)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1) - Permission Modes**: Can start after Foundational - No dependencies on other stories
- **User Story 2 (P1) - Inline Diffs**: Can start after Foundational - No dependencies on other stories
- **User Story 3 (P2) - Command Palette**: Can start after Foundational - No dependencies on other stories
- **User Story 4 (P2) - File Mentions**: Can start after Foundational - No dependencies on other stories
- **User Story 5 (P2) - Thinking Indicator**: Can start after Foundational - No dependencies on other stories
- **User Story 6 (P3) - Model Selection**: Can start after Foundational - No dependencies on other stories

**All user stories are independently implementable and testable**

### Within Each User Story

- Tasks marked [P] can run in parallel (different files, no dependencies)
- Unmarked tasks within a story should run sequentially (dependencies on prior tasks)
- Each story's checkpoint validates independent functionality

### Parallel Opportunities

**Setup Phase (Phase 1)**:
- T003 (copy types) ⎟⎟ T004 (install Prism.js)

**Foundational Phase (Phase 2)**:
- T007 (modal CSS) ⎟⎟ T008 (webview utilities) after T006 completes

**User Story 1 (Phase 3)**:
- T010 (PermissionModeManager) ⎟⎟ T011 (HTML template)

**User Story 2 (Phase 4)**:
- T018 (parseDiff) ⎟⎟ T019 (truncateHunks) ⎟⎟ T020 (renderDiff)

**User Story 3 (Phase 5)**:
- T027 (loadCommands) ⎟⎟ T028 (parseCommandMarkdown) ⎟⎟ T029 (HTML template)

**User Story 4 (Phase 6)**:
- T035 (getWorkspaceFiles) ⎟⎟ T036 (resolveFileReference) ⎟⎟ T037 (HTML template)

**User Story 5 (Phase 7)**:
- T044 (setThinkingState) ⎟⎟ T045 (HTML) ⎟⎟ T046 (CSS)

**User Story 6 (Phase 8)**:
- T051 (ModelSelectorManager) ⎟⎟ T052 (HTML) ⎟⎟ T053 (CSS)

**Polish Phase (Phase 9)**:
- T059 (CSP) ⎟⎟ T060 (error handling) ⎟⎟ T061 (loading states) ⎟⎟ T064 (package.json) ⎟⎟ T067 (accessibility)

**Cross-Story Parallelization**:
- After Foundational phase completes, all 6 user stories can be developed in parallel by different developers/sessions
- Example: Developer A works on US1, Developer B works on US2, Developer C works on US3

---

## Parallel Example: User Story 1

```bash
# Launch all parallelizable tasks for User Story 1:
Task T010: "Create src/ui/permission-modes.ts with PermissionModeManager class"
Task T011: "Create media/ui-components/permission-toggle.html template"

# Then after both complete, continue sequentially:
Task T012: "Add permission mode toggle UI to media/webview.js"
Task T013: "Add permission mode styles to media/style.css"
# ... etc
```

---

## Implementation Strategy

### MVP First (User Stories 1 & 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - requires Spec 002 complete)
3. Complete Phase 3: User Story 1 (Permission Modes)
4. Complete Phase 4: User Story 2 (Inline Diffs)
5. **STOP and VALIDATE**: Test both P1 stories independently
6. Deploy/demo if ready

**Rationale**: Permission modes and inline diffs are the two P1 critical trust features. These alone provide significant value and address the core concern of code-modifying tools.

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (permission control ✅)
3. Add User Story 2 → Test independently → Deploy/Demo (diff review ✅)
4. Add User Story 3 → Test independently → Deploy/Demo (command discovery ✅)
5. Add User Story 4 → Test independently → Deploy/Demo (file mentions ✅)
6. Add User Story 5 → Test independently → Deploy/Demo (thinking feedback ✅)
7. Add User Story 6 → Test independently → Deploy/Demo (model selection ✅)
8. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Permission Modes)
   - Developer B: User Story 2 (Inline Diffs)
   - Developer C: User Story 3 (Command Palette)
   - Developer D: User Story 4 (File Mentions)
   - Developer E: User Story 5 (Thinking Indicator)
   - Developer F: User Story 6 (Model Selection)
3. Stories complete and integrate independently

---

## Task Statistics

**Total Tasks**: 67
- Phase 1 (Setup): 4 tasks
- Phase 2 (Foundational): 5 tasks (⚠️ blocking)
- Phase 3 (US1 - P1): 8 tasks
- Phase 4 (US2 - P1): 9 tasks
- Phase 5 (US3 - P2): 8 tasks
- Phase 6 (US4 - P2): 9 tasks
- Phase 7 (US5 - P2): 7 tasks
- Phase 8 (US6 - P3): 8 tasks
- Phase 9 (Polish): 9 tasks

**Parallelizable Tasks**: 31 marked with [P] (46% of total)

**Independent User Stories**: 6 (can be developed in parallel after Foundational phase)

**Suggested MVP Scope**: User Story 1 + User Story 2 (17 tasks after Setup+Foundational)

---

## Notes

- [P] tasks = different files, no dependencies - can run in parallel
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- **Critical Prerequisite**: Spec 002 (Claude Code WebSocket integration) must be complete before Phase 2
- All file paths are relative to repository root
- Follow [quickstart.md](quickstart.md) for implementation examples and patterns
- Refer to [contracts/](contracts/) for message type definitions
- Refer to [data-model.md](data-model.md) for entity structures
- Refer to [research.md](research.md) for technical decisions and rationale
