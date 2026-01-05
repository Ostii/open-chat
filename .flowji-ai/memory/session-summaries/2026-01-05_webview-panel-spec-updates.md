---
Date Created: 2026-01-05T16:09:00+11:00
Date Updated: 2026-01-05T17:30:00+11:00
Session ID: chartreuse-axolotl-1609
Agent: Claude Chartreuse Axolotl 1609
Session Start: 2026-01-05T16:09 AEDT
Project: open-chat
Chat Title: WebviewPanel Architecture Spec Updates
Description: Researched VS Code WebviewPanel boilerplates and updated all specs to reflect clean WebviewPanel build instead of Twinny fork
---

# WebviewPanel Architecture Spec Updates

Completed comprehensive spec updates to reflect the architectural pivot from forking Twinny (sidebar-based) to building a clean WebviewPanel-based extension.

## What We Accomplished

- Researched and compared VS Code WebviewPanel boilerplates and starter templates
- Created comparison document analyzing 4 different approaches (Codesphere, githubnext, estruyf, Microsoft samples)
- Recommended Vanilla JS approach based on existing research favoring simplicity over React
- Updated specs/001-core-chat/plan.md to reflect WebviewPanel architecture
- Updated specs/001-core-chat/tasks.md with new phase structure (79 tasks total, down from 89)
- Updated specs/001-core-chat/quickstart.md to use microsoft/vscode-extension-samples/webview-sample
- Updated specs/002-ccr-integration/spec.md branding (Chat Flow → Open Chat)

## Key Decisions

| Decision | Rationale |
|----------|-----------|
| Use Vanilla JS over React | Bundle size (~5-15KB vs ~150KB), simpler build, faster for AI agent implementation |
| Bootstrap from microsoft/vscode-extension-samples/webview-sample | Official canonical pattern, authoritative WebviewPanel implementation |
| Keep architectural blocker section in quickstart.md | Historical context showing why we pivoted from Twinny fork |
| Total ~300-400 LOC implementation | Simpler than modifying ~6k LOC Twinny codebase |

## Files Changed

- Created: `docs/research/webview-boilerplate-comparison-claude-research-2026-01-05.md`
- Modified: `specs/001-core-chat/plan.md` (complete rewrite for WebviewPanel)
- Modified: `specs/001-core-chat/tasks.md` (79 tasks, new phase structure)
- Modified: `specs/001-core-chat/quickstart.md` (4 steps with webview-sample)
- Modified: `specs/002-ccr-integration/spec.md` (branding update only)

## Architecture Comparison

| Aspect | Twinny Fork (Old) | WebviewPanel (New) |
|--------|-------------------|-------------------|
| Base code | ~6k LOC | ~300-400 LOC |
| UI Framework | React | Vanilla JS |
| Architecture | Sidebar (WebviewView) | Editor tabs (WebviewPanel) |
| Bundle size | ~150KB | ~5-15KB |
| Setup | Clone Twinny + copy many files | Copy single webview-sample |

## What the Agent Learned

### Must

- Always reconcile multiple research documents before making recommendations
- Check existing research first before duplicating work
- Preserve historical context (architectural blocker section) when updating specs
- Use kebab-case for research document filenames with agent name and date
- Include session identifier in every response unchanged after first response

### Must Not

- Never remove architectural blocker sections marked as historical context
- Never start coding before completing research phase
- Never assume React is the best choice - consider bundle size and complexity
- Never update specs without reading all related research documents first

## Research Findings

**Boilerplate comparison revealed**:
- githubnext/vscode-react-webviews: Modern stack but stale (2021)
- estruyf/vscode-react-webview-template: Simpler but uses Webpack
- microsoft/vscode-extension-samples/webview-sample: Best starting point (vanilla, authoritative)
- Codesphere tutorial: Uses WebviewView (sidebar), not WebviewPanel

**Vanilla JS advantages** (from existing research):
- 10x smaller bundle size
- Simpler build configuration (single esbuild config)
- Faster implementation for simple chat UI (100-150 lines vs 200-400)
- Official Microsoft samples use this approach
- VS Code team warns "webviews are resource heavy"

## Implementation Strategy

**Phase structure**:
1. Phase 1: Setup (10 tasks) - Bootstrap from webview-sample
2. Phase 2: Foundational (3 tasks) - Type definitions
3. Phase 2.5: Core Extension (22 tasks) - ChatPanelManager, CCR streaming
4. Phase 3: Run Extension (6 tasks) - Validation
5. Phase 4: Webview UI (11 tasks) - Chat interface
6. Phase 5: Multi-Panel Features (10 tasks) - Polish
7. Phase 6: Branding (7 tasks) - Documentation
8. Phase 7: Polish & Testing (10 tasks) - Edge cases

**MVP scope**: 41 tasks (Phase 1-3) validates core architecture before UI work.
