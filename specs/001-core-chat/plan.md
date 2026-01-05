# Implementation Plan: Core Chat Setup

**Branch**: `main` | **Date**: 2026-01-05 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-core-chat/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Build open-chat — a clean WebviewPanel-based VS Code extension for multi-instance chat with Claude Code Router:

1. **Multi-instance support**: Independent chat sessions per VS Code window, each chat opens as a separate editor tab
2. **WebviewPanel architecture**: Concurrent chat panels using `window.createWebviewPanel` (editor tabs, not sidebar)
3. **Vanilla JavaScript**: Minimal bundle size (~5-15KB vs ~150KB with React), simple esbuild configuration
4. **Panel manager pattern**: ~50-line ChatPanelManager class tracking panels in a Map for message routing
5. **CCR streaming**: Native Node.js fetch with SSE parsing (~50 lines)

Technical approach follows microsoft/vscode-extension-samples/webview-sample patterns. Total implementation: ~300-400 LOC, 4-6 hours of AI agent time.

## Technical Context

**Language/Version**: TypeScript (target: ES2020), Node.js 18+
**Primary Dependencies**:
  - VS Code Extension API (`vscode` module)
  - esbuild (bundler)
  - No UI framework (Vanilla JavaScript in webview)

**Storage**: VS Code's `getState()/setState()` API in webview for session persistence (lower memory than `retainContextWhenHidden: true`)
**Testing**: Mocha + VS Code Extension Test Runner (standard VS Code extension pattern)
**Target Platform**: VS Code 1.84+
**Project Type**: Clean WebviewPanel-based extension (built from microsoft/vscode-extension-samples/webview-sample pattern)
**Performance Goals**:
  - Panel creation: Instant (<100ms)
  - Extension activation: <2 seconds
  - Hot reload: <5 seconds during development
  - Bundle size: ~5-15KB application code

**Constraints**:
  - Memory: Minimal (no framework overhead, direct DOM manipulation)
  - WebviewPanel: Each panel is independent (no singleton limitation)
  - Sandboxing: Webviews cannot make HTTP requests to local endpoints (use extension host → fetch → CCR)

**Scale/Scope**:
  - Support unlimited concurrent chat panels (each as editor tab)
  - Support 4+ independent VS Code windows simultaneously
  - Simple chat UI: message list + input + send button (~100-150 lines of DOM manipulation)
  - Total implementation: ~300-400 lines of TypeScript/JavaScript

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
- ✅ **PASS**: Vanilla JavaScript (no framework overhead) for simple chat UI
- ✅ **PASS**: Direct DOM manipulation (~100-150 lines) vs React boilerplate (~200-400 lines)
- ✅ **PASS**: Single esbuild config vs framework build complexity
- ✅ **PASS**: Total ~300-400 LOC vs modifying ~6k LOC Twinny codebase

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
src/
├── extension.ts         # Extension entry point (activation, commands, panel manager)
├── panel-manager.ts     # ChatPanelManager class (~50 lines)
├── ccr-stream.ts        # CCR streaming integration (~50 lines)
└── types.ts             # TypeScript interfaces (ChatPanel, etc.)

media/
└── webview.js           # Webview UI (Vanilla JS, ~100-150 lines)

tests/                   # Mocha + VS Code Extension Test Runner
├── runTest.ts           # Test runner configuration
└── suite/               # Test suites

package.json             # Extension manifest and dependencies
tsconfig.json            # TypeScript configuration
esbuild.config.js        # Build configuration (two entry points: extension.ts, webview.js)
```

**Structure Decision**: Clean build from microsoft/vscode-extension-samples/webview-sample pattern. Key components:
1. `extension.ts` - Activation, command registration, panel creation
2. `panel-manager.ts` - Multi-instance panel tracking with Map
3. `ccr-stream.ts` - SSE streaming from CCR endpoint
4. `webview.js` - Direct DOM manipulation for chat UI

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations. All constitution checks passed.
