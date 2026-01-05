# Quickstart: Core Chat Setup

**Feature**: 001-core-chat
**Target**: Developers setting up Chat Flow for the first time
**Goal**: Get from clone to running extension in <10 minutes (SC-001)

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

## Quick Start (5 Steps)

### 1. Clone Twinny Source

```bash
cd chat-flow
git clone https://github.com/twinnydotdev/twinny.git temp-twinny
```

**Why**: Twinny is archived (Nov 2025) but provides the ~6k LOC foundation we're building on.

---

### 2. Copy Twinny Files

```bash
# Copy source files
cp -r temp-twinny/src ./
cp -r temp-twinny/assets ./
cp temp-twinny/package.json ./
cp temp-twinny/tsconfig.json ./
cp temp-twinny/.eslintrc.cjs ./

# Copy config files
cp temp-twinny/.vscode/launch.json .vscode/ || mkdir -p .vscode && cp temp-twinny/.vscode/launch.json .vscode/
```

**Result**: You now have Twinny's codebase as starting point.

---

### 3. Install Dependencies

```bash
npm install
```

**Expected time**: 1-2 minutes

**Troubleshooting**:
- If you see peer dependency warnings, these are normal for VS Code extensions
- If install fails, delete `node_modules/` and `package-lock.json`, then retry

---

### 4. Build Extension

```bash
npm run watch
```

**What this does**:
- Compiles TypeScript → JavaScript
- Watches for file changes
- Rebuilds automatically (hot reload in <5 seconds per SC-009)

**Expected output**:
```
> twinny@3.23.31 watch
> node scripts/build.mjs --watch

[build] Extension built successfully
[watch] Watching for changes...
```

Leave this terminal running!

---

### 5. Launch Extension Development Host

1. Open VS Code in the `chat-flow` directory
2. Press **F5** (or Run → Start Debugging)
3. A new "Extension Development Host" window opens
4. Look for the Chat Flow icon in the Activity Bar (left sidebar)

**Expected result** (from spec FR-003):
- Extension Development Host window opens
- Chat sidebar visible in Activity Bar
- Extension activates in <2 seconds (SC-002)

---

## Verify Setup

### Test 1: Extension Runs

- [ ] Extension Development Host window opened
- [ ] Chat Flow icon appears in Activity Bar
- [ ] Clicking icon shows chat sidebar
- [ ] No errors in Debug Console

### Test 2: Hot Reload Works

1. Open `src/extension/chat.ts`
2. Add a `console.log('Hello from Chat Flow')`
3. Save file
4. Watch terminal for rebuild (~2-5 seconds)
5. Reload Extension Development Host (`Cmd+R` or `Ctrl+R`)
6. Check Debug Console for your log message

✅ **Pass**: Hot reload works per SC-009 (<5 seconds)

### Test 3: Basic Chat (if Twinny already functional)

1. Open chat sidebar
2. Type a message
3. Verify UI responds (even if no LLM backend yet)

---

## Next Steps

Once setup is complete:

1. **Read architecture docs**: `docs/research/vs-code-chat-extension-multi-tab-research-*.md`
2. **Review implementation plan**: `specs/001-core-chat/plan.md`
3. **Check data model**: `specs/001-core-chat/data-model.md`
4. **Run tests**: `npm run test` (once test setup is complete)

---

## Common Issues

### Issue: npm install peer dependency warnings

**Symptom**: Warnings about TypeScript version conflicts with react-i18next

**Solution**:
```bash
npm install --legacy-peer-deps
```

**Why**: Twinny uses TypeScript 4.9.5 but react-i18next 15.7.4 expects TypeScript ^5. The `--legacy-peer-deps` flag allows installation despite this mismatch.

---

### Issue: Build fails with "apache-arrow" not found

**Status**: ✅ Already fixed in [scripts/build.mjs](../../../scripts/build.mjs:10) line 10

**If reverting to original Twinny**: Add `"apache-arrow"` to the `external` array in `extensionConfig`:
```javascript
external: ["vscode", "esbuild", "./xhr-sync-worker.js", "sodium-native", "udx-native", "b4a", "apache-arrow"],
```

---

### Issue: F5 doesn't launch Extension Development Host

**Solution**:
1. Ensure `.vscode/launch.json` exists
2. Check VS Code is opened in `chat-flow` directory (not parent)
3. Verify `npm run watch` is running

---

### Issue: "Cannot find module 'vscode'"

**Solution**:
```bash
npm install --save-dev @types/vscode@^1.84.0
```

---

### Issue: Build errors about missing dependencies

**Solution**:
1. Check `package.json` has all Twinny's dependencies
2. Delete `node_modules/` and reinstall: `npm install`
3. Verify Node.js version is 18+

---

### Issue: Extension activates slowly (>5 seconds)

**Diagnosis**:
1. Check Debug Console for errors
2. Look for large file imports
3. Profile with VS Code's extension profiler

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

**What it does** (from research.md):
1. Builds tests (`npm run build-tests`)
2. Builds extension (`npm run build`)
3. Runs linter (`npm run lint`)
4. Executes Mocha test suite

### Debugging

- **Extension backend**: Set breakpoints in `src/extension/**/*.ts`, debug in main VS Code window
- **Webview frontend**: Open Developer Tools in Extension Development Host (`Help > Toggle Developer Tools`)

---

## Time Budget (Target: <10 minutes)

| Step | Time | Cumulative |
|------|------|------------|
| Clone Twinny | 30s | 0:30 |
| Copy files | 30s | 1:00 |
| Install dependencies | 2min | 3:00 |
| Build extension | 1min | 4:00 |
| Launch Dev Host | 30s | 4:30 |
| Verify setup | 2min | 6:30 |

**Buffer**: 3:30 for troubleshooting → **Total: <10 minutes** ✅

---

## Success Criteria

You've successfully completed quickstart when:

✅ Extension Development Host launches with chat sidebar visible (FR-001, FR-002, FR-003)
✅ Hot reload works in <5 seconds (SC-009)
✅ No errors in Debug Console
✅ You can make a code change and see it reflected

**Ready for**: Implementing multi-instance and internal tabs features!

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
