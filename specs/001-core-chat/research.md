# Research: Core Chat Setup

**Date**: 2026-01-04
**Feature**: 001-core-chat
**Purpose**: Resolve NEEDS CLARIFICATION items from Technical Context

## 1. VS Code Minimum Version Requirement

### Decision
VS Code `^1.84.0` (October 2023 release)

### Rationale
- Twinny's `package.json` specifies `"engines": { "vscode": "^1.84.0" }`
- This is Twinny's tested and supported version
- Forking Twinny means inheriting this requirement
- VS Code 1.84 provides stable WebviewViewProvider API

### Alternatives Considered
- **Newer version (1.90+)**: Would break compatibility with users on older VS Code
- **Older version (1.75+)**: Untested with Twinny's codebase, risky

### Source
- `temp-twinny/package.json` line 34-36

---

## 2. Testing Setup

### Decision
Use Twinny's existing Mocha + VS Code Extension Test Runner setup

### Rationale
- Twinny already has functional test infrastructure
- Mocha is standard for VS Code extension testing
- Test structure exists in `src/test/` with `runTest.ts` and `suite/` folder
- Minimal setup needed - just extend existing tests

### Testing Stack
- **Framework**: Mocha (`@types/mocha` in devDependencies)
- **Runner**: VS Code Extension Test Runner (`./out/test/runTest.js`)
- **Build**: TypeScript compilation to `out/` directory
- **Lint**: ESLint runs in pretest hook
- **Commands**:
  - `npm run test` - Run all tests
  - `npm run watch-tests` - Watch mode for test development
  - `npm run pretest` - Build tests, build extension, lint

### Test Structure
```
src/test/
├── runTest.ts           # Test runner configuration
└── suite/               # Test suites
    └── [test files]
```

### Alternatives Considered
- **Jest**: More modern but requires VS Code test adapter, adds complexity
- **Clean test setup**: Would lose Twinny's existing test infrastructure

### Source
- `temp-twinny/package.json` scripts section
- `temp-twinny/src/test/` folder structure

---

## 3. Architecture Research (Already Completed)

### Decision
Sidebar with internal tabs (WebviewViewProvider + HTML/CSS/JS)

### Source
See: `docs/research/vs-code-chat-extension-multi-tab-research-claude-desktop-2026-01-04.md`

**Key findings**:
- Sidebar views are singletons (can't create multiple instances)
- Internal tab UI is MVP-optimal (~200-400 lines)
- Memory efficient (~200MB for 5 sessions vs ~500MB+ for editor panels)
- Matches Continue.dev, Cody, Twinny pattern

---

## Summary

All NEEDS CLARIFICATION items resolved:

| Item | Resolution |
|------|------------|
| VS Code version | ^1.84.0 (from Twinny) |
| Test setup | Mocha + VS Code Extension Test Runner (from Twinny) |
| Architecture | Sidebar + internal tabs (from prior research) |

**Phase 0 Status**: ✅ COMPLETE - Ready for Phase 1 (Design & Contracts)
