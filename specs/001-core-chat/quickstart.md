# Quickstart: Core Chat Setup

**Feature**: 001-core-chat
**Target**: Developers setting up Open Chat for the first time
**Goal**: Get from scaffolding to running extension in <10 minutes (SC-001)

## Prerequisites

- **VS Code**: Version 1.84 or higher
- **Node.js**: Version 18 or higher
- **npm**: Version 9 or higher

Verify versions:
```bash
code --version  # Should be >= 1.84
node --version  # Should be >= v18
npm --version   # Should be >= 9
```

---

## Quick Start (4 Steps)

### 1. Copy WebviewPanel Sample

```bash
cd open-chat
git clone --depth 1 https://github.com/microsoft/vscode-extension-samples.git temp-samples
cp -r temp-samples/webview-sample/* ./
rm -rf temp-samples
```

**Why**: Microsoft's official webview-sample provides the canonical WebviewPanel pattern.

---

### 2. Install Dependencies

```bash
npm install
```

**Expected time**: 1-2 minutes

**Dependencies installed**:
- `vscode` - VS Code Extension API
- `esbuild` - Fast bundler
- `typescript` - Type checking
- `mocha`, `@vscode/test-electron` - Testing framework

---

### 3. Build Extension

```bash
npm run compile
```

**What this does**:
- Compiles TypeScript → JavaScript
- Bundles extension code with esbuild
- Outputs to `out/` directory

**For development with hot reload**:
```bash
npm run watch
```

**Expected output**:
```
> compile
> tsc -p ./

Extension compiled successfully
```

---

### 4. Launch Extension Development Host

1. Open VS Code in the `open-chat` directory
2. Press **F5** (or Run → Start Debugging)
3. A new "Extension Development Host" window opens
4. Open command palette (`Cmd+Shift+P` / `Ctrl+Shift+P`)
5. Run "Open Chat: New Chat" command

**Expected result**:
- Extension Development Host window opens
- Command palette shows "Open Chat: New Chat"
- Running command opens chat panel as editor tab
- Extension activates in <2 seconds (SC-002)

---

## Verify Setup

### Test 1: Extension Runs

- [ ] Extension Development Host window opened
- [ ] "Open Chat: New Chat" command appears in command palette
- [ ] Running command opens panel as editor tab
- [ ] No errors in Debug Console

### Test 2: Hot Reload Works

1. Open `src/extension.ts`
2. Add a `console.log('Hello from Open Chat')`
3. Save file
4. Watch terminal for rebuild (~2-5 seconds)
5. Reload Extension Development Host (`Cmd+R` or `Ctrl+R`)
6. Check Debug Console for your log message

✅ **Pass**: Hot reload works per SC-009 (<5 seconds)

### Test 3: Multiple Panels

1. Run "Open Chat: New Chat" command 3 times
2. Verify 3 separate editor tabs open
3. Each panel should be independent

✅ **Pass**: Multi-panel architecture works

---

## Next Steps

Once setup is complete:

1. **Read architecture docs**: `docs/research/chat-extension-architecture-research-*.md`
2. **Review implementation plan**: `specs/001-core-chat/plan.md`
3. **Check data model**: `specs/001-core-chat/data-model.md`
4. **Review tasks**: `specs/001-core-chat/tasks.md`
5. **Begin implementation**: Follow Phase 1-2.5 tasks to build core extension

---

## Common Issues

### Issue: Extension doesn't activate

**Symptom**: Command doesn't appear in palette or extension doesn't load

**Solution**:
1. Check package.json has proper activation events
2. Verify VS Code version is 1.84+
3. Check Debug Console for errors
4. Ensure `npm run compile` completed without errors

---

### Issue: F5 doesn't launch Extension Development Host

**Solution**:
1. Ensure `.vscode/launch.json` exists
2. Check VS Code is opened in `open-chat` directory (not parent)
3. Verify `npm run compile` or `npm run watch` completed successfully

---

### Issue: "Cannot find module 'vscode'"

**Solution**:
```bash
npm install --save-dev @types/vscode@^1.84.0
```

---

### Issue: Build errors about missing dependencies

**Solution**:
1. Delete `node_modules/` and reinstall: `npm install`
2. Verify Node.js version is 18+
3. Check `package.json` has required dependencies

---

### Issue: TypeScript compilation errors

**Solution**:
1. Ensure TypeScript is installed: `npm install --save-dev typescript`
2. Verify tsconfig.json exists and is valid
3. Run `npx tsc --noEmit` to check for type errors

---

## Development Workflow

### Normal Development Loop

1. Make code changes in `src/`
2. Save files (watch mode rebuilds automatically)
3. Reload Extension Development Host (`Cmd+R`/`Ctrl+R`)
4. Test changes
5. Repeat

### Running Tests

```bash
npm run test
```

**What it does**:
1. Compiles TypeScript
2. Runs Mocha test suite
3. Executes tests in VS Code Extension Test Runner

### Debugging

- **Extension backend**: Set breakpoints in `src/*.ts`, debug in main VS Code window
- **Webview UI**: Open Developer Tools in Extension Development Host (`Help > Toggle Developer Tools`)
- **Console logs**: View in Debug Console (main window) or DevTools (webview)

---

## Time Budget (Target: <10 minutes)

| Step | Time | Cumulative |
|------|------|------------|
| Copy WebviewPanel sample | 30s | 0:30 |
| Install dependencies | 2min | 2:30 |
| Build extension | 1min | 3:30 |
| Launch Dev Host | 30s | 4:00 |
| Verify setup | 2min | 6:00 |

**Buffer**: 4:00 for troubleshooting → **Total: <10 minutes** ✅

---

## Success Criteria

You've successfully completed quickstart when:

✅ Extension Development Host launches successfully
✅ "Open Chat: New Chat" command appears in palette
✅ Command opens panel as editor tab
✅ Multiple panels can be created independently
✅ Hot reload works in <5 seconds (SC-009)
✅ No errors in Debug Console

**Ready for**: Implementing ChatPanelManager and CCR integration!

---

## ⚠️ ARCHITECTURAL BLOCKER DISCOVERED (2026-01-05)

**Status**: Phase 3 (User Story 1) validation completed - **PIVOT REQUIRED**

### What We Validated

✅ **Extension builds successfully** - out/index.js and out/sidebar.js compile without errors
✅ **Extension launches** - Extension Development Host opens when pressing F5
✅ **Extension activates** - TWINNY tab appears in panel (after disabling installed Twinny extension)
✅ **Hot reload works** - package.json changes trigger rebuilds (though may require full reload)

### Critical Architecture Mismatch

**What we need**:
- Multiple concurrent chat sessions visible simultaneously (2x2 grid, side-by-side)
- Chat interface opens as **editor tabs** (across the top with code files)
- Use case: Multiple AI agents working in parallel, need to monitor all chats at once

**What Twinny provides**:
- **Sidebar-based chat** (WebviewViewProvider API)
- Single chat panel in right-side menu
- Panel mode creates ONE panel (singleton pattern - see temp-twinny/src/extension/providers/panel.ts:8)

**Conversion effort**:
- Rewrite ~2-3k LOC of UI architecture
- Remove WebviewViewProvider, rebuild for WebviewPanel
- Refactor entire webview management system
- **Estimated**: 8-12 hours of AI agent time

### Recommended Path Forward

**Pivot to clean WebviewPanel build**:
- Build exactly what we need from scratch
- ~1,000 LOC total (vs modifying 6,000 LOC)
- 4-6 hours of AI agent time
- WebviewPanel-based (editor tabs by design)
- Native multi-instance support (no singleton to work around)
- Direct CCR integration (no provider abstraction needed)

### What We Learned

This Twinny exploration was valuable for:
- Understanding sidebar vs panel architecture differences
- Validating VS Code extension development workflow
- Confirming CCR integration is feasible
- Learning what NOT to build (sidebar-based chat)

### Next Steps

1. **Archive this repo** as `chat-flow-twinny-exploration`
2. **Create new repo**: `open-chat` with clean WebviewPanel architecture
3. **Bring forward**:
   - Spec documentation (rewritten for WebviewPanel)
   - CCR integration spec (003-ccr-setup)
   - Research findings (as docs/research/twinny-architecture-analysis.md)
   - .specify/ and .claude/ configurations

**Decision rationale**: Phase 3 succeeded in its goal - we validated the approach works BEFORE investing in Phase 2.5's 22 complex backend tasks. The fork is viable for a sidebar extension, but architecturally incompatible with our multi-panel requirements.

---

**Date**: 2026-01-05T15:15 AEDT
**Validated by**: Claude Vermillion Pangolin 1254 (Phase 3 implementation)
**Reviewed by**: Claude Amaranth Axolotl 1356 (handoff prompt validation)
