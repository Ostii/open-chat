# Implementation Plan: Claude Code Router Integration

**Branch**: `main` | **Date**: 2026-01-05 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-ccr-integration/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Integrate full Claude Code CLI via WebSocket IDE Integration Protocol to provide VS Code UI wrapper around Claude Code with all features (commands, skills, MCP servers, tools) while using Claude Code Router (CCR) for transparent multi-LLM routing. Replace current HTTP-based implementation with WebSocket process management that spawns Claude Code CLI processes per chat panel.

## Technical Context

**Language/Version**: TypeScript 5.3.3, Node.js 20.x
**Primary Dependencies**: VS Code Extension API (^1.84.0), ws (WebSocket library - to be added), Node.js child_process
**Storage**: Lock files at ~/.claude/ide/[port].lock (JSON), chat history in standard ~/.claude/ location (managed by Claude Code)
**Testing**: Mocha 10.x (currently configured, no tests written yet - NEEDS CLARIFICATION on test strategy)
**Target Platform**: VS Code Extension Host (Node.js runtime, cross-platform: macOS, Linux, Windows)
**Project Type**: Single project (VS Code extension)
**Performance Goals**: Process spawn <3s, streaming first token <1s, process cleanup <2s, <500MB total memory for 5+ concurrent sessions
**Constraints**: Must support 5+ concurrent Claude Code sessions, zero orphaned processes on extension shutdown, 99% WebSocket message delivery success rate
**Scale/Scope**: 5+ concurrent Claude Code sessions per VS Code instance, each with independent conversation context

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle IV: Context7-First Research
**Status**: ✅ Pass - Research Complete

**Phase 0 Complete**: All research questions resolved via Context7 and official documentation:
1. ✅ WebSocket protocol patterns - researched ws library via Context7 `/websockets/ws`
2. ✅ VS Code Extension API - researched via Context7 `/microsoft/vscode-docs`
3. ✅ Claude Code IDE Integration Protocol - researched via claudecode.nvim PROTOCOL.md
4. ✅ Node.js child_process - researched via Context7 `/websites/nodejs_api`

**Findings**: Documented in [research.md](./research.md) with implementation patterns, alternatives considered, and technical decisions.

### Principle V: Use Project Tooling
**Status**: ✅ Pass

Using `/speckit.plan` command for planning (this workflow). Will use `/speckit.tasks` for task generation.

### Principle VI: Simplicity Over Complexity
**Status**: ✅ Pass - Justified

**Design Decision**: Spawn separate Claude Code process per chat panel

**Alternatives Considered**:
1. Single shared Claude Code process with multiplexed conversations
   - **Rejected**: Requires complex message routing, shared state management, higher coupling, increased error surface
2. Direct HTTP calls to CCR (current implementation)
   - **Rejected**: Loses all Claude Code features (commands, skills, MCP servers)

**Rationale**: Separate processes provide natural isolation matching terminal usage patterns. Simpler state management (each process owns its state), cleaner error boundaries (one crash doesn't affect others), and matches user mental model (each panel = independent session).

**Complexity Justified**: Multi-process architecture is simpler than alternatives and required for feature completeness.

## Project Structure

### Documentation (this feature)

```text
specs/002-ccr-integration/
├── spec.md              # Feature specification (already exists)
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── types.ts                 # Type definitions (existing - will extend)
├── claude-session.ts        # NEW: WebSocket + Claude Code process management (replaces ccr-stream.ts)
├── extension.ts             # Extension entry point (existing - minor updates)
└── panel-manager.ts         # Panel lifecycle management (existing - updates for new session class)

media/
├── webview.js              # Chat UI interaction (existing - no changes required)
└── style.css               # Chat styling (existing - no changes required)

tests/
├── unit/                   # NEW: Unit tests for claude-session.ts
└── integration/            # NEW: Integration tests for multi-session scenarios
```

**Structure Decision**: Single project (VS Code extension). Keeping existing panel management and UI layer unchanged. Only replacing communication layer (ccr-stream.ts → claude-session.ts) to implement WebSocket IDE Integration Protocol.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations. All complexity is justified in Constitution Check section.

---

## Phase Completion Summary

### Phase 0: Research & Outline ✅

**Status**: Complete
**Date**: 2026-01-05

**Deliverables**:
- [research.md](./research.md): Complete technical research with implementation patterns
  - WebSocket server implementation (ws library)
  - VS Code Extension API patterns
  - Node.js child_process lifecycle management
  - Claude Code IDE Integration Protocol specification
  - Testing strategy
  - Port allocation strategy

**Unknowns Resolved**: All NEEDS CLARIFICATION items from Technical Context resolved via Context7 and official documentation.

---

### Phase 1: Design & Contracts ✅

**Status**: Complete
**Date**: 2026-01-05

**Deliverables**:
- [data-model.md](./data-model.md): Complete data model with entities, relationships, state transitions
  - ClaudeCodeSession, LockFile, JsonRpcMessage, SessionConfig
  - Updated ChatPanel, removed StreamMessage
  - Error states and performance constraints
- [contracts/](./contracts/): JSON-RPC 2.0 message schemas
  - jsonrpc-base.json, user-message.json, stream-chunk.json, stream-end.json, stop-generation.json
  - README with protocol flow and error codes
- [quickstart.md](./quickstart.md): Developer setup guide
  - Prerequisites, development workflow, testing strategy, debugging tips
- Agent context updated: [CLAUDE.md](../../CLAUDE.md) with new technology stack

**Constitution Re-evaluation**: ✅ All principles pass post-design.

---

## Next Steps

**Phase 2: Task Generation** (not part of `/speckit.plan`)

Run `/speckit.tasks` to generate actionable task breakdown from this plan:

```bash
/speckit.tasks
```

This will create [tasks.md](./tasks.md) with implementation order, dependencies, and acceptance criteria.

**After Task Generation**:
1. Review tasks.md for completeness
2. Run `/speckit.taskstoissues` to create GitHub issues (optional)
3. Begin implementation via `/speckit.implement` or manual task execution

---

## Planning Artifacts

All planning artifacts complete and ready for implementation:

| Artifact | Status | Purpose |
|----------|--------|---------|
| [spec.md](./spec.md) | ✅ | Feature specification |
| [plan.md](./plan.md) | ✅ | Implementation plan (this file) |
| [research.md](./research.md) | ✅ | Technical research findings |
| [data-model.md](./data-model.md) | ✅ | Entity definitions |
| [contracts/](./contracts/) | ✅ | API contracts (JSON-RPC schemas) |
| [quickstart.md](./quickstart.md) | ✅ | Development guide |
| tasks.md | ⏳ | Task breakdown (run `/speckit.tasks`) |

---

**Planning Complete**: Ready for `/speckit.tasks`
