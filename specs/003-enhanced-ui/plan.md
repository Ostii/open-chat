# Implementation Plan: Enhanced UI Features

**Branch**: `003-enhanced-ui` | **Date**: 2026-01-05 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/003-enhanced-ui/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Add rich UI components to Open Chat for Claude Code features: permission mode toggles (Ask/Auto/Plan), inline diff viewer with syntax highlighting, @ file mentions with search, slash command palette, model selection dropdown, and thinking indicators. This enhances user control and discoverability by surfacing Claude Code's powerful features through an intuitive VS Code webview interface, building on the WebSocket integration from Spec 002.

## Technical Context

**Language/Version**: TypeScript 5.3.3, Node.js 20.x
**Primary Dependencies**: VS Code Extension API ^1.84.0, ws (WebSocket library), Claude Code WebSocket integration (Spec 002)
**Storage**: VS Code workspace state for UI preferences, no database required
**Testing**: VS Code Extension Testing Framework (@vscode/test-electron)
**Target Platform**: VS Code 1.84.0+ on Windows/macOS/Linux
**Project Type**: single (VS Code extension with webview UI)
**Performance Goals**: <3s permission mode switch, <1s diff render for 200 lines, <5s file search, <10s command discovery
**Constraints**: Requires Spec 002 (Claude Code WebSocket integration) to be complete, webview security policies (CSP), no direct filesystem access from webview
**Scale/Scope**: 6 UI features (41 functional requirements), webview-based UI with bidirectional messaging, <50MB memory for UI components

## Unknowns Requiring Research

1. **Permission Mode Protocol**: NEEDS CLARIFICATION - How does Claude Code WebSocket protocol expose permission mode change events and tool execution approval requests?
2. **Diff Data Format**: NEEDS CLARIFICATION - What message format and data structure does Claude Code use when sending file diff information over WebSocket?
3. **Command Discovery**: NEEDS CLARIFICATION - How to query available commands (built-in + custom) from Claude Code via WebSocket? Is there a specific JSON-RPC method?
4. **Model Selection Protocol**: NEEDS CLARIFICATION - How does model selection work via WebSocket protocol vs the `/model` command approach?
5. **VS Code Webview Modals**: NEEDS CLARIFICATION - Best practices for implementing modal popups/popovers in VS Code webviews (command palette, file picker)
6. **File Drag-and-Drop**: NEEDS CLARIFICATION - How to implement drag-and-drop from VS Code file explorer into webview chat input?
7. **VS Code Diff Integration**: NEEDS CLARIFICATION - API for opening files in VS Code's native diff editor from webview button click

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Core Principles Compliance

- **I. Agent-First Development** ✅ - Spec follows template structure, machine-readable format, clear sections for agents
- **II. Lean Documentation** ✅ - Plan stays under 200 lines, links to spec rather than duplicating, focused on actionable content
- **III. Single Source of Truth** ✅ - Using Spec Kit workflows, no manual spec creation, templates from canonical location
- **IV. Context7-First Research** ✅ - Will use Context7 MCP for Claude Code protocol and VS Code API research
- **V. Use Project Tooling** ✅ - Used `/speckit.specify` for spec creation, using `/speckit.plan` for planning
- **VI. Simplicity Over Complexity** ✅ - Implementing only specified features, no premature abstractions, building on existing webview architecture

### Quality Gates Status

- **Before Creating Files** ✅ - Using template-based generation, all files have clear purpose
- **Before Spec Creation** ✅ - Used `/speckit.specify` command as required
- **Before Session End** ⏳ - Pending (will commit and push at session end)

### Complexity Justification

No violations detected. Feature adds UI components to existing architecture without introducing new abstractions or patterns.

---

## Post-Design Constitution Re-Check

*Evaluated after Phase 1 design completion*

### Design Review

- **I. Agent-First Development** ✅ - All design artifacts are in machine-readable formats (TypeScript interfaces, markdown)
- **II. Lean Documentation** ✅ - Plan stays at 105 lines, research/data-model/quickstart are separate docs
- **III. Single Source of Truth** ✅ - Contracts define types in one place, referenced by implementation
- **IV. Context7-First Research** ✅ - Used Context7 for VS Code API and Claude Code protocol research
- **V. Use Project Tooling** ✅ - Followed Spec Kit workflow throughout (specify → plan → tasks)
- **VI. Simplicity Over Complexity** ✅ PASS - Design uses vanilla JS (no frameworks), extends existing architecture, minimal new abstractions

### Design Complexity Analysis

**New Abstractions Introduced**:
1. `PermissionModeManager` class - Justification: Encapsulates state management for permission modes
2. Message passing contracts - Justification: Type safety and documentation for webview-extension communication
3. Diff parsing utilities - Justification: Required for inline diff rendering

**Verdict**: All abstractions are necessary and justified. No premature optimization detected.

**Architecture Alignment**: Feature integrates cleanly with existing webview-based architecture from Spec 001 and WebSocket integration from Spec 002. No architectural refactoring required.

### Quality Gates Post-Design

- **Research Complete** ✅ - All 7 unknowns resolved in research.md
- **Data Model Defined** ✅ - 5 entities with validation rules and relationships
- **Contracts Established** ✅ - TypeScript interfaces for all message types
- **Quickstart Available** ✅ - Developer guide with step-by-step implementation
- **Agent Context Updated** ✅ - CLAUDE.md includes new technologies

### Final Approval

✅ **APPROVED** - Design meets all constitution requirements. Ready for `/speckit.tasks`.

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
├── extension.ts           # Entry point (existing)
├── panel-manager.ts       # Multi-panel management (existing)
├── claude-session.ts      # WebSocket + process management (from Spec 002)
├── types.ts              # Type definitions (existing, will extend)
└── ui/                   # NEW: UI components for this spec
    ├── permission-modes.ts      # Permission mode UI logic
    ├── diff-viewer.ts           # Inline diff rendering
    ├── command-palette.ts       # Slash command modal
    ├── file-picker.ts           # @ file mentions picker
    ├── model-selector.ts        # Model dropdown
    └── thinking-indicator.ts    # Loading animations

media/
├── webview.js            # Webview client logic (existing, will extend)
├── style.css            # Styles (existing, will extend)
└── ui-components/        # NEW: UI component templates
    ├── modal.css                # Shared modal styles
    ├── permission-toggle.html   # Permission mode toggle template
    ├── command-palette.html     # Command palette template
    └── file-picker.html         # File picker template

tests/
└── ui/                   # NEW: UI component tests
    ├── permission-modes.test.ts
    ├── diff-viewer.test.ts
    └── command-palette.test.ts
```

**Structure Decision**: Extending existing single-project structure with new `src/ui/` directory for UI components and `media/ui-components/` for HTML/CSS templates. This keeps UI logic separate from core WebSocket communication while maintaining the established architecture.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
