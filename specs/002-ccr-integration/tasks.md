---
Date Created: 2026-01-05T18:21:00Z
Date Updated: 2026-01-05T18:21:00Z
---

# Implementation Tasks: Claude Code IDE Integration

**Feature**: 002-ccr-integration
**Generated**: 2026-01-05
**Source**: [spec.md](./spec.md), [plan.md](./plan.md), [data-model.md](./data-model.md)

## Overview

This task breakdown implements WebSocket-based Claude Code IDE Integration organized by user story for independent, incremental delivery. Each phase represents a complete, testable increment.

**Total Tasks**: 102
**User Stories**: 5 (all P1 priority)
**Parallel Opportunities**: 15 parallelizable tasks marked with [P]

---

## Implementation Strategy

### MVP Scope (Recommended First Delivery)
**User Story 5 only**: Process Lifecycle Management
- Provides foundation: spawn process, create WebSocket, handle cleanup
- Independently testable: verify process starts and stops cleanly
- Minimal scope: ~10 tasks, 1-2 days

### Full Feature Delivery Order
1. **Phase 1-2**: Setup + Foundational (blocking prerequisites)
2. **Phase 3**: US5 - Process Lifecycle (required for all other stories)
3. **Phase 4**: US4 - Streaming Responses (enables basic chat)
4. **Phase 5**: US3 - CCR Multi-LLM Routing (adds multi-provider support)
5. **Phase 6**: US2 - Multiple Concurrent Sessions (scales to multi-panel)
6. **Phase 7**: US1 - Full Claude Code Features (enables commands/skills/MCP)
7. **Phase 8**: Polish & Cross-Cutting (error handling, performance, docs)

### Incremental Testing
Each user story phase includes independent test criteria. Test at phase boundaries to catch issues early.

---

## Phase 1: Setup & Dependencies

**Goal**: Install dependencies and prepare project structure

- [ ] T001 Install ws WebSocket library: `npm install ws @types/ws`
- [ ] T002 [P] Install uuid library for token generation: `npm install uuid @types/uuid`
- [ ] T003 Verify TypeScript strict mode enabled in tsconfig.json
- [ ] T004 [P] Create tests/unit/ directory structure
- [ ] T005 [P] Create tests/integration/ directory structure
- [ ] T006 Update package.json with test scripts if needed

**Phase 1 Complete**: Dependencies installed, project structure ready

---

## Phase 2: Foundational Types & Utilities

**Goal**: Define core types and utility functions needed by all user stories

**Blocking Prerequisites**: These tasks MUST complete before any user story implementation can begin.

### Type Definitions

- [ ] T007 Add SessionStatus enum to src/types.ts (INITIALIZING, WAITING_CONNECTION, CONNECTED, DISCONNECTED, ERROR, DISPOSED)
- [ ] T008 Add SessionErrorCode enum to src/types.ts (COMMAND_NOT_FOUND, SPAWN_FAILED, PORT_ALLOCATION_FAILED, etc.)
- [ ] T009 Add ClaudeCodeSession interface to src/types.ts (sessionId, panelId, claudeProcess, wsServer, wsConnection, port, authToken, status, errorMessage)
- [ ] T010 Add LockFile interface to src/types.ts (pid, workspaceFolders, ideName, transport, authToken)
- [ ] T011 Add JsonRpcMessage interfaces to src/types.ts (JsonRpcMessage, JsonRpcRequest, JsonRpcResponse, JsonRpcError, JsonRpcNotification)
- [ ] T012 [P] Add UserMessageRequest interface to src/types.ts (method: 'user_message', params with ContentBlock[])
- [ ] T013 [P] Add StreamChunkNotification interface to src/types.ts (method: 'stream_chunk', params with content string)
- [ ] T014 [P] Add StreamEndNotification interface to src/types.ts (method: 'stream_end', params with messageId)
- [ ] T015 [P] Add StopGenerationRequest interface to src/types.ts (method: 'stop_generation', empty params)
- [ ] T016 Add SessionConfig interface to src/types.ts (ccrBaseUrl, claudeCommand, spawnTimeout, connectionTimeout, workspaceFolders, maxConcurrentSessions)
- [ ] T017 Add SessionError interface to src/types.ts (code: SessionErrorCode, message, timestamp, retryable)
- [ ] T018 Update ChatPanel interface in src/types.ts (add session: ClaudeCodeSession, add createdAt: number, remove agentId)
- [ ] T019 Remove StreamMessage interface from src/types.ts (replaced by JsonRpcNotification types)

### Lock File Utilities

- [ ] T020 Create LockFileManager class skeleton in src/claude-session.ts with writeLockFile, readLockFile, deleteLockFile, cleanupStaleLockFiles methods
- [ ] T021 Implement writeLockFile method in src/claude-session.ts (create ~/.claude/ide/[port].lock with JSON structure)
- [ ] T022 Implement readLockFile method in src/claude-session.ts (parse and validate lock file JSON)
- [ ] T023 Implement deleteLockFile method in src/claude-session.ts (remove lock file, handle errors gracefully)
- [ ] T024 Implement cleanupStaleLockFiles method in src/claude-session.ts (scan ~/.claude/ide/, remove files with dead PIDs)

**Phase 2 Complete**: All types defined, lock file utilities ready

**Parallel Execution Example (Phase 2)**:
```bash
# Can work on these simultaneously after T007-T011 complete:
T012, T013, T014, T015  # All add independent message type interfaces
```

---

## Phase 3: User Story 5 - Process Lifecycle Management (P1)

**Story Goal**: Claude Code processes start automatically when chat panels open and terminate cleanly when panels close

**Why This First**: Provides foundation for all other stories. Must work before streaming, routing, or multi-session features.

**Independent Test Criteria**:
- [ ] Open chat panel → Claude Code process spawns within 3s
- [ ] Check ps aux | grep claude → Process running with correct PID
- [ ] Check ~/.claude/ide/*.lock → Lock file exists with correct structure
- [ ] Close chat panel → Process terminates within 2s
- [ ] Check ps aux | grep claude → No orphaned processes
- [ ] Check ~/.claude/ide/*.lock → Lock file removed

### WebSocket Server Creation

- [ ] T025 [US5] Create ClaudeCodeSession class constructor in src/claude-session.ts (initialize sessionId, panelId, status=INITIALIZING)
- [ ] T026 [US5] Implement createWebSocketServer method in src/claude-session.ts (create http.Server, create WebSocket.Server with noServer:true)
- [ ] T027 [US5] Implement port allocation logic in createWebSocketServer (server.listen(0) for OS-assigned port)
- [ ] T028 [US5] Implement WebSocket upgrade handler in src/claude-session.ts (validate x-claude-code-ide-authorization header)
- [ ] T029 [US5] Generate authToken (UUID v4) in ClaudeCodeSession constructor
- [ ] T030 [US5] Update status to WAITING_CONNECTION after WebSocket server starts

### Process Spawning

- [ ] T031 [US5] Implement spawnClaudeProcess method in src/claude-session.ts (spawn 'ccr code' or 'claude' with child_process.spawn)
- [ ] T032 [US5] Add environment variables to spawn (CLAUDE_CODE_SSE_PORT, ENABLE_IDE_INTEGRATION, ANTHROPIC_BASE_URL)
- [ ] T033 [US5] Detect claude command availability in src/claude-session.ts (check 'ccr code' first, fallback to 'claude')
- [ ] T034 [US5] Handle process 'error' event in src/claude-session.ts (set status=ERROR, emit error with COMMAND_NOT_FOUND or SPAWN_FAILED)
- [ ] T035 [US5] Handle process 'exit' event in src/claude-session.ts (set processExitCode, handle unexpected exits)

### Connection Establishment

- [ ] T036 [US5] Implement waitForConnection method in src/claude-session.ts (wait for WebSocket 'connection' event with timeout)
- [ ] T037 [US5] Validate authToken on WebSocket connection in src/claude-session.ts (compare header to stored token)
- [ ] T038 [US5] Update status to CONNECTED after successful WebSocket handshake
- [ ] T039 [US5] Handle connection timeout in waitForConnection (set status=ERROR with CONNECTION_TIMEOUT after 5s)

### Cleanup & Disposal

- [ ] T040 [US5] Implement dispose method in src/claude-session.ts (terminate process, close WebSocket, delete lock file, set status=DISPOSED)
- [ ] T041 [US5] Implement graceful process termination in dispose (send SIGTERM, wait 5s, then SIGKILL if needed)
- [ ] T042 [US5] Close WebSocket server in dispose (call server.close(), close active connections)
- [ ] T043 [US5] Call deleteLockFile in dispose method
- [ ] T044 [US5] Handle disposal errors gracefully (log but don't throw, always transition to DISPOSED status)

### Integration

- [ ] T045 [US5] Implement start() method in src/claude-session.ts (orchestrates: createWebSocketServer → writeLockFile → spawnClaudeProcess → waitForConnection)
- [ ] T046 [US5] Add error state tracking in ClaudeCodeSession (store SessionError when operations fail)

**User Story 5 Complete**: Process lifecycle fully managed

**Parallel Execution Example (US5)**:
```bash
# After T025 (constructor) completes:
T029  # Generate authToken (independent)

# After T026-T030 (WebSocket) complete:
T031, T032, T033, T034, T035  # Process spawning tasks (independent of connection logic)
```

---

## Phase 4: User Story 4 - Streaming Responses (P1)

**Story Goal**: See Claude Code responses stream in real-time through WebSocket connection

**Dependencies**: Requires US5 (process lifecycle) complete

**Independent Test Criteria**:
- [ ] Send message "Write a long explanation of WebSockets" → Text appears incrementally
- [ ] Observe WebSocket traffic → stream_chunk notifications arriving
- [ ] Measure first token latency → <1s from request
- [ ] Click stop button mid-stream → Generation halts immediately
- [ ] Check UI → Visual indicator shows streaming in progress

### JSON-RPC Message Handling

- [ ] T047 [P] [US4] Implement sendMessage method in src/claude-session.ts (construct UserMessageRequest, send via WebSocket)
- [ ] T048 [P] [US4] Implement JSON-RPC message serialization in src/claude-session.ts (JSON.stringify with validation)
- [ ] T049 [US4] Implement WebSocket message receiver in src/claude-session.ts (listen to 'message' event, parse JSON)
- [ ] T050 [US4] Add JSON-RPC message validation in receiver (check jsonrpc: '2.0', handle malformed messages)

### Stream Processing

- [ ] T051 [US4] Implement handleStreamChunk method in src/claude-session.ts (extract content from stream_chunk notification)
- [ ] T052 [US4] Implement handleStreamEnd method in src/claude-session.ts (process stream_end notification)
- [ ] T053 [US4] Route stream chunks to webview in src/claude-session.ts (call webview.postMessage with chunk content)
- [ ] T054 [US4] Track streaming state in ClaudeCodeSession (isStreaming boolean flag)

### Stop Generation

- [ ] T055 [P] [US4] Implement stop method in src/claude-session.ts (send StopGenerationRequest via WebSocket)
- [ ] T056 [P] [US4] Handle stop_generation response in message receiver

### Webview Integration

- [ ] T057 [US4] Update webview message handler in src/panel-manager.ts (handle 'send-message' and 'stop-generation' commands from webview)
- [ ] T058 [US4] Verify media/webview.js handles streaming display correctly (no changes needed per plan)

**User Story 4 Complete**: Streaming responses working end-to-end

**Parallel Execution Example (US4)**:
```bash
# After T049-T050 (message handling) complete:
T051, T052  # Stream processing (independent)
T055, T056  # Stop generation (independent)
```

---

## Phase 5: User Story 3 - CCR Multi-LLM Routing (P1)

**Story Goal**: Claude Code routes requests through CCR to use multiple LLM providers

**Dependencies**: Requires US5 (process lifecycle) + US4 (streaming) complete

**Independent Test Criteria**:
- [ ] Configure CCR with Gemini provider
- [ ] Send message → Response comes from Gemini (verify via CCR logs)
- [ ] Switch CCR to Qwen provider
- [ ] Send message → Response comes from Qwen
- [ ] Check ~/.claude/ → Chat history saved normally
- [ ] Stop CCR mid-conversation → Clear error message displayed

### CCR Configuration

- [ ] T059 [US3] Create getSessionConfig helper in src/claude-session.ts (returns SessionConfig with CCR settings)
- [ ] T060 [US3] Implement CCR detection in src/claude-session.ts (check if http://127.0.0.1:3456 is reachable)
- [ ] T061 [US3] Add ANTHROPIC_BASE_URL environment variable to spawnClaudeProcess (already in T032, verify correct value)
- [ ] T062 [US3] Handle CCR unavailable scenario in src/claude-session.ts (show warning, allow proceeding without CCR)

### Error Handling

- [ ] T063 [US3] Detect CCR connection errors in message receiver (handle JSON-RPC errors from Claude Code when CCR fails)
- [ ] T064 [US3] Display user-friendly CCR error messages via webview (postMessage with error type)

**User Story 3 Complete**: CCR routing transparent and functional

---

## Phase 6: User Story 2 - Multiple Concurrent Sessions (P1)

**Story Goal**: Each chat panel runs independent Claude Code process with isolated state

**Dependencies**: Requires US5 + US4 + US3 complete (full single-session working)

**Independent Test Criteria**:
- [ ] Open 3 chat panels simultaneously
- [ ] Check ps aux | grep claude → 3 separate processes running
- [ ] Send different messages to each panel → Independent responses
- [ ] Check ~/.claude/ide/*.lock → 3 lock files with different ports
- [ ] Close middle panel → Only that panel's process terminates
- [ ] Open 5 panels → Memory usage <500MB total
- [ ] Long-running command in panel 1 → Panel 2 and 3 still responsive

### Panel Management

- [ ] T065 [US2] Update PanelManager in src/panel-manager.ts to use Map<string, ChatPanel> for tracking
- [ ] T066 [US2] Update createPanel method in src/panel-manager.ts (create ClaudeCodeSession instance, call session.start())
- [ ] T067 [US2] Update panel disposal in src/panel-manager.ts (call session.dispose(), remove from Map)
- [ ] T068 [US2] Implement getActiveSessions method in src/panel-manager.ts (return array of active sessions)

### Session Tracking

- [ ] T069 [US2] Add session Map to PanelManager (panelId → ClaudeCodeSession)
- [ ] T070 [US2] Implement maxConcurrentSessions check in createPanel (enforce SessionConfig.maxConcurrentSessions limit)
- [ ] T071 [US2] Add session count logging in PanelManager (log on session create/dispose)

### Port Allocation

- [ ] T072 [US2] Verify port uniqueness across sessions (OS-assigned ports from server.listen(0) already guarantee this)
- [ ] T073 [US2] Handle port exhaustion scenario (show error if server.listen fails, though unlikely with OS allocation)

### Panel Restoration

- [ ] T074 [US2] Implement panel serialization in src/extension.ts (save panelId and sessionId to workspace state)
- [ ] T075 [US2] Implement panel deserialization in src/extension.ts (restore panels on window reload, spawn new sessions)
- [ ] T076 [US2] Update webview serializer in src/extension.ts (call panel-manager.revivePanel with saved state)

**User Story 2 Complete**: Multiple concurrent sessions working independently

---

## Phase 7: User Story 1 - Full Claude Code Feature Access (P1)

**Story Goal**: Use all Claude Code commands, skills, and MCP servers from Open Chat panels

**Dependencies**: Requires US2 complete (full multi-session support)

**Independent Test Criteria**:
- [ ] Type `/commit` → Claude Code generates commit message from git changes
- [ ] Type `/help` → Claude Code displays help menu
- [ ] Type custom command (e.g., `/mycommand` from ~/.claude/commands/) → Executes correctly
- [ ] Trigger skill condition → Skill applies automatically
- [ ] Claude Code uses MCP tool → Tool executes and returns result
- [ ] Hook triggers (e.g., on message send) → Hook executes as configured

### Command Execution

- [ ] T077 [US1] Verify command pass-through in sendMessage (commands like `/commit` sent as-is in UserMessageRequest)
- [ ] T078 [US1] Test standard Claude Code commands via webview (send `/commit`, `/help` messages)
- [ ] T079 [US1] Test custom commands from ~/.claude/commands/ (verify Claude Code loads and executes them)

### Skills & Hooks

- [ ] T080 [US1] Verify skills work via Claude Code process (skills configured in ~/.claude/ should auto-apply)
- [ ] T081 [US1] Verify hooks work via Claude Code process (hooks in ~/.claude/settings.json should trigger)

### MCP Integration

- [ ] T082 [US1] Verify MCP servers accessible to Claude Code (MCP tools should work through Claude Code CLI)
- [ ] T083 [US1] Test MCP tool execution via chat (send message that triggers MCP tool, verify tool response)

### Error Scenarios

- [ ] T084 [US1] Handle command not found errors from Claude Code (display error from Claude Code response)
- [ ] T085 [US1] Handle skill/hook execution errors from Claude Code (display error messages to user)

**User Story 1 Complete**: Full Claude Code feature parity achieved

---

## Phase 8: Polish & Cross-Cutting Concerns

**Goal**: Production-ready error handling, monitoring, and documentation

**Dependencies**: All user stories complete

### Error Handling

- [ ] T086 Display user-friendly error when Claude CLI not installed in src/panel-manager.ts (detect COMMAND_NOT_FOUND, show VS Code error with install link)
- [ ] T087 Display user-friendly error when CCR not running in src/claude-session.ts (show warning, explain CCR requirement)
- [ ] T088 Implement process crash recovery in src/claude-session.ts (detect crash, show error with restart button)
- [ ] T089 Handle WebSocket disconnection gracefully in src/claude-session.ts (attempt reconnect, fall back to error state)
- [ ] T090 Add retry logic for connection timeout in src/claude-session.ts (retry once with exponential backoff)

### Performance Monitoring

- [ ] T091 [P] Add performance metrics to ClaudeCodeSession (track spawnTime, connectionTime, firstTokenTime)
- [ ] T092 [P] Log performance metrics on session creation/disposal
- [ ] T093 [P] Add memory usage monitoring in PanelManager (check process.memoryUsage() periodically)
- [ ] T094 Implement performance targets validation (warn if spawn >3s, first token >1s, cleanup >2s)

### Cleanup & Migration

- [ ] T095 Delete src/ccr-stream.ts file (replaced by claude-session.ts)
- [ ] T096 Update import statements in src/panel-manager.ts (remove ccr-stream imports, add claude-session imports)
- [ ] T097 Update import statements in src/extension.ts (update for new session class)
- [ ] T098 Run extension deactivation test (verify all sessions disposed, no orphaned processes)

### Documentation

- [ ] T099 [P] Add JSDoc comments to ClaudeCodeSession class and methods
- [ ] T100 [P] Add JSDoc comments to PanelManager class updates
- [ ] T101 Update README.md with Claude Code integration instructions (prerequisites, setup steps)
- [ ] T102 [P] Add troubleshooting section to README.md (common issues and solutions)

**Phase 8 Complete**: Production-ready implementation

**Parallel Execution Example (Phase 8)**:
```bash
# Can work on these simultaneously:
T091, T092, T093  # Performance monitoring (independent)
T099, T100, T101, T102  # Documentation (independent)
```

---

## Dependency Graph

### Story Completion Order

```
Phase 1 (Setup)
     ↓
Phase 2 (Foundational - BLOCKING)
     ↓
Phase 3 (US5: Process Lifecycle) ← MUST COMPLETE FIRST
     ↓
Phase 4 (US4: Streaming) ← Depends on US5
     ↓
Phase 5 (US3: CCR Routing) ← Depends on US5 + US4
     ↓
Phase 6 (US2: Multi-Session) ← Depends on US5 + US4 + US3
     ↓
Phase 7 (US1: Full Features) ← Depends on all above
     ↓
Phase 8 (Polish) ← Depends on all above
```

### Critical Path Tasks

**Must complete in order**:
1. T001-T006 (Setup)
2. T007-T024 (Foundational types & utilities)
3. T025-T046 (US5: Process lifecycle core)
4. T047-T058 (US4: Streaming core)
5. T059-T076 (US3 + US2: Routing & multi-session)
6. T077-T085 (US1: Full features)
7. T086-T102 (Polish)

**Parallelizable within phases**: 15 tasks marked [P] can run concurrently with others in same phase.

---

## Testing Strategy

### Per-Phase Testing

**Phase 3 (US5)**: Test process lifecycle
- Manual: Open panel, verify process in Activity Monitor, close panel, verify cleanup
- Automated: Unit tests for lock file creation/deletion

**Phase 4 (US4)**: Test streaming
- Manual: Send long message, observe incremental display, test stop button
- Automated: Unit tests for JSON-RPC message parsing

**Phase 5 (US3)**: Test CCR routing
- Manual: Configure CCR with Gemini, verify responses come from Gemini
- Integration: Mock CCR endpoint, verify correct routing

**Phase 6 (US2)**: Test multi-session
- Manual: Open 5 panels, verify independent operation, check memory usage
- Integration: Spawn 3 sessions in test, verify isolation

**Phase 7 (US1)**: Test full features
- Manual: Execute `/commit`, `/help`, custom commands
- Integration: Mock Claude Code responses for command execution

**Phase 8 (Polish)**: Test error scenarios
- Manual: Trigger all error states, verify friendly messages
- Integration: Test crash recovery, disconnection handling

### Acceptance Criteria per User Story

See "Independent Test Criteria" sections in each phase above.

---

## Parallel Execution Opportunities

### Phase 2 (Foundational)
After T007-T011 complete, run in parallel:
- T012, T013, T014, T015 (message type interfaces)

### Phase 3 (US5)
After T025 complete:
- T029 (generate authToken)

After T026-T030 complete:
- T031-T035 (process spawning - independent of WebSocket logic)

### Phase 4 (US4)
After T049-T050 complete:
- T051, T052 (stream processing)
- T055, T056 (stop generation)

Can run in parallel:
- T047, T048 (message sending - independent of receiving)

### Phase 8 (Polish)
All documentation tasks can run in parallel:
- T091, T092, T093 (performance monitoring)
- T099, T100, T101, T102 (documentation)

---

## Implementation Notes

### File Change Summary

**New Files**:
- src/claude-session.ts (ClaudeCodeSession class, ~500 lines)

**Modified Files**:
- src/types.ts (add 10+ interfaces, remove StreamMessage)
- src/panel-manager.ts (update for multi-session, ~100 lines changed)
- src/extension.ts (minor updates for serialization, ~30 lines changed)
- media/webview.js (verify streaming display - likely no changes needed)

**Deleted Files**:
- src/ccr-stream.ts (replaced by claude-session.ts)

### Risk Mitigation

**High Risk**: Process lifecycle (US5)
- **Mitigation**: Comprehensive error handling, force-kill timeout, extensive testing

**Medium Risk**: WebSocket authentication
- **Mitigation**: UUID tokens, validation on every connection, lock file security

**Low Risk**: Multi-session isolation
- **Mitigation**: OS-level port allocation, separate processes provide natural isolation

---

## Success Metrics

From [spec.md](./spec.md) success criteria:

| Metric | Target | How to Measure |
|--------|--------|----------------|
| Process spawn time | <3s | Log timestamp from createWebSocketServer → CONNECTED status |
| First token latency | <1s | Log timestamp from sendMessage → first stream_chunk received |
| Cleanup time | <2s | Log timestamp from dispose() start → DISPOSED status |
| Memory per session | <100MB | process.memoryUsage().heapUsed for each Claude Code process |
| Concurrent sessions | 5+ | Open 5 panels, verify all operational |
| Message delivery | 99%+ | Track sent vs received messages, log delivery rate |
| Zero orphaned processes | 100% | Check ps aux | grep claude after extension shutdown |

---

## Next Steps

1. **Review this task breakdown**: Verify completeness against spec.md
2. **Choose MVP scope**: Recommend starting with Phase 3 (US5) only for initial MVP
3. **Generate GitHub issues** (optional): Run `/speckit.taskstoissues` to create issues
4. **Begin implementation**: Start with Phase 1 tasks, work sequentially through phases

**Ready for Implementation**: All 102 tasks defined with clear acceptance criteria
