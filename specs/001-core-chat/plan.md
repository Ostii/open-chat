# Implementation Plan: Core Chat Setup

**Branch**: `main` | **Date**: 2026-01-04 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-core-chat/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Fork Twinny (MIT-licensed VS Code chat extension, ~6k LOC) to create Chat Flow — a multi-instance, multi-tab chat interface with:

1. **Multi-instance support**: Independent chat sessions per VS Code window using file-based workspace storage
2. **Internal tabs**: 5+ concurrent chat sessions within single sidebar using WebviewViewProvider with HTML/CSS/JS tab UI
3. **Architecture**: Sidebar-based (NOT editor panels) to preserve containment and leverage existing Twinny structure
4. **Memory efficiency**: ~200MB for 5 sessions vs ~500MB+ with editor panels

Technical approach follows Continue.dev/Cody pattern for session management layer (~200-400 lines) on top of Twinny's existing WebviewViewProvider infrastructure.

## Technical Context

**Language/Version**: TypeScript (target: ES2020), Node.js 18+
**Primary Dependencies**:
  - VS Code Extension API (`vscode` module)
  - Twinny codebase (~6k LOC, forked)
  - React (webview UI)
  - Tiptap (rich text editor in Twinny)

**Storage**: File-based workspace-specific storage (VS Code's `globalState` + workspace directories)
**Testing**: Mocha + VS Code Extension Test Runner (Twinny's existing setup)
**Target Platform**: VS Code 1.84+ (Twinny requirement)
**Project Type**: Single VS Code extension (forked from Twinny)
**Performance Goals**:
  - Tab switching: <200ms response time
  - Extension activation: <2 seconds
  - Hot reload: <5 seconds during development

**Constraints**:
  - Memory: <250MB for 5 concurrent sessions
  - Sidebar width: Limited horizontal space for tab UI
  - WebviewViewProvider: Singleton per viewType (can't create multiple instances)

**Scale/Scope**:
  - Support 5+ concurrent chat sessions per window
  - Support 4+ independent VS Code windows simultaneously
  - Maintain conversation history across restarts
  - ~200-400 lines of session management code added to Twinny base

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle II: Lean Documentation
- ✅ **PASS**: AGENTS.md stays under 200 lines (current: 131 lines)
- ✅ **PASS**: No directory trees in AGENTS.md
- ✅ **PASS**: Detail lives in research docs (vs-code-chat-extension-multi-tab-research)

### Principle IV: Context7-First Research
- ✅ **PASS**: Architecture unknowns marked as NEEDS CLARIFICATION in Technical Context
- ✅ **PASS**: Research was completed before architectural decision (sidebar vs editor panels)
- ✅ **PASS**: Research findings documented with sources (docs/research/)

### Principle V: Use Project Tooling
- ✅ **PASS**: Using `/speckit.plan` command (not manually creating plan.md)
- ✅ **PASS**: Spec created via Spec Kit workflow
- ✅ **PASS**: Research stored in proper location (docs/research/)

### Principle VI: Simplicity Over Complexity
- ✅ **PASS**: Forking existing codebase (Twinny) instead of clean-room build
- ✅ **PASS**: Using sidebar architecture (simpler than editor panels for MVP)
- ✅ **PASS**: Internal tabs (~200-400 lines) vs full rewrite
- ⚠️ **REVIEW**: Adding multi-instance + internal tabs in single feature (complex scope)

### Pre-Phase 0 Status: ✅ PASS WITH REVIEW
- All unknowns marked for Phase 0 research
- Complexity justified (fork rationale documented in research)
- Research-first approach followed

### Post-Phase 1 Status: ✅ PASS
- All gates passed
- Design artifacts complete (data-model.md, contracts/, quickstart.md)
- AGENTS.md within limits (131/200 lines)
- Ready for Phase 2 (tasks generation via `/speckit.tasks`)

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/                      # Twinny source (forked, will be copied from temp-twinny/)
├── extension/           # Extension backend
│   ├── providers/       # Webview providers (sidebar, panel)
│   ├── conversation-history.ts  # MODIFY: Add session management
│   ├── session-manager.ts       # Simple key-value store (already exists)
│   └── chat.ts          # Chat service
├── webview/             # Webview frontend (React)
│   ├── conversation-history.tsx # MODIFY: Add tab UI
│   ├── chat.tsx         # Main chat component
│   ├── hooks/
│   │   └── useConversationHistory.ts  # MODIFY: Multi-session state
│   └── styles/
│       └── conversation-history.module.css  # ADD: Tab styles
└── common/              # Shared types and constants
    ├── types.ts         # ADD: ChatSession, SessionManager types
    └── constants.ts

tests/                   # Twinny's existing test structure (Mocha + Extension Test Runner)
├── runTest.ts           # Test runner configuration
└── suite/               # Test suites

temp-twinny/             # Cloned Twinny source (temporary, for reference)
└── [Full Twinny repository clone]
```

**Structure Decision**: Fork Twinny's existing structure (VS Code extension pattern). Key modifications:
1. Add session management layer to `conversation-history.ts`
2. Add tab UI to `conversation-history.tsx`
3. Add ChatSession/SessionManager types to `common/types.ts`
4. Minimal changes to leverage existing architecture

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Multi-instance + internal tabs in one feature | Both are core requirements for Chat Flow to differentiate from Twinny | Splitting into 2 features would require implementing twice (once without tabs, then refactoring). Combined approach leverages shared session state architecture. |
