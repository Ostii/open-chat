---
Date Created: 2026-01-05T16:09:00Z
Date Updated: 2026-01-05T16:09:00Z
---

# VS Code WebviewPanel Boilerplate Comparison

Research for open-chat extension architecture. Focus: WebviewPanel-based extensions (editor tabs), not WebviewView (sidebar).

## Key Distinction: WebviewPanel vs WebviewView

**WebviewPanel**: Displays webview content in the main editor area as tabs (like file editors). Used for focused tasks, custom visualizations, or document-like interfaces.

**WebviewView**: Displays webview content in sidebar or panel areas. Used for persistent auxiliary UI.

**For open-chat**: We need **WebviewPanel** to support multi-instance chat in editor tabs.

Sources:
- [Webview API Documentation](https://code.visualstudio.com/api/extension-guides/webview)
- [VS Code UX Guidelines - Webviews](https://code.visualstudio.com/api/ux-guidelines/webviews)

---

## 1. Codesphere Tutorial

**URL**: [Build Your Own VS Code Extension](https://codesphere.com/articles/build-your-own-vs-code-extension)

### Summary

Tutorial-style guide with template repository. Demonstrates building a sidebar extension with llama.cpp integration.

### Tech Stack

- TypeScript for extension logic
- Svelte for webview UI
- npm build workflow
- llama.cpp for local LLM serving

### What It Covers

- Registering commands and activity bar icons
- Managing context state with `setContext`
- Executing shell commands via Node's `exec()`
- Child process management (PID storage in globalStorage)
- Two-way messaging with `postMessage`
- Streaming API responses
- Multiple webviews in one sidebar

### Architecture Type

**WebviewViewProvider** (sidebar) — NOT WebviewPanel (editor tabs)

### Pros

- Good demonstration of message passing patterns
- Shows process management (useful for background tasks)
- Working template repository available
- Covers streaming responses

### Cons

- Uses WebviewView, not WebviewPanel (wrong architecture for open-chat)
- Svelte-specific (we may prefer React for broader ecosystem)
- Requires integrating code snippets (not a complete copy-paste starter)
- Intermediate complexity (assumes familiarity with TS and component structure)

### Verdict for open-chat

❌ **Not suitable** — Uses sidebar architecture instead of editor tabs.

---

## 2. githubnext/vscode-react-webviews

**URL**: [githubnext/vscode-react-webviews](https://github.com/githubnext/vscode-react-webviews)

### Summary

Official GitHub Next starter template encoding best practices for React-based webviews. Supports custom editors, panels, and sidebars.

### Tech Stack

- React (version unspecified in docs)
- TypeScript for extension and webview
- Vite + esbuild bundler
- Tailwind CSS with JIT compilation
- VS Code theme color integration
- ESLint and Prettier configured

### What It Provides

- Pre-configured TypeScript setup
- Sample React application
- Multi-webview support
- tasks.json configuration
- CSS custom data
- Tailwind with VS Code theme colors

### Architecture Type

**Both WebviewPanel and WebviewView** supported (documentation mentions "custom editors, panels, and sidebars")

### Pros

- Modern build tooling (Vite + esbuild)
- Tailwind CSS with VS Code theming integration
- Best practices baked in
- Performance pitfall avoidance
- Multi-webview support
- Simple setup: `npx degit githubnext/vscode-react-webviews`

### Cons

- Minimal maintenance (only 2 commits, last updated October 2021)
- No hot module replacement (due to iframe isolation)
- Full production bundling required per build (no incremental builds)
- No WebSocket support across extension-webview boundary

### Verdict for open-chat

⚠️ **Usable but dated** — Good patterns and modern stack, but limited recent maintenance may mean missing newer VS Code API features.

---

## 3. estruyf/vscode-react-webview-template

**URL**: [estruyf/vscode-react-webview-template](https://github.com/estruyf/vscode-react-webview-template)

### Summary

Community-maintained starter template for React-based VS Code extensions.

### Tech Stack

- React (version unspecified)
- TypeScript (61.9% of codebase) + JavaScript (35.5%)
- Webpack for bundling
- CSS (2.6% of codebase)

### What It Provides

- Pre-configured build tooling (Webpack)
- `.vscode/` configuration
- `src/` directory structure
- Extension scaffolding

### Architecture Type

**Unspecified** — Documentation doesn't clarify WebviewPanel vs WebviewView support.

### Pros

- Straightforward setup: clone, `npm install`, `npm run watch`
- Low-friction starting point
- More recent than githubnext (created October 2022)
- Active community maintenance

### Cons

- Less documentation than other options
- Webpack instead of Vite (slower builds)
- No explicit mention of WebviewPanel support
- Smaller codebase (7 commits total)
- Fewer architectural patterns demonstrated

### Verdict for open-chat

⚠️ **Possible but limited** — Simple and straightforward, but lacks clear documentation on WebviewPanel patterns and modern build tooling.

---

## 4. microsoft/vscode-extension-samples/webview-sample

**URL**: [microsoft/vscode-extension-samples/webview-sample](https://github.com/microsoft/vscode-extension-samples/tree/main/webview-sample)

### Summary

Official Microsoft sample demonstrating core webview functionality. Educational "Cat Coding" example.

### Tech Stack

- TypeScript
- Vanilla JS/TS (no framework)
- npm build tooling
- Requires VS Code 1.47+

### What It Demonstrates

- Panel creation via `window.createWebviewPanel`
- Serialization with `window.registerWebviewPanelSerializer`
- Dynamic content updates
- Local asset loading
- Script execution
- Bidirectional messaging (extension ↔ webview)
- Lifecycle management and disposal
- State persistence across visibility changes
- Serialization across VS Code sessions
- Content security policies

### Architecture Type

**WebviewPanel** — Specifically demonstrates editor tab panels.

### Pros

- Official Microsoft sample (authoritative)
- Comprehensive WebviewPanel coverage
- Shows all key patterns (lifecycle, messaging, persistence, serialization)
- Well-documented with clear examples
- Actively maintained as part of official samples
- No framework overhead (easy to understand fundamentals)

### Cons

- Educational sample, not a production starter
- No framework scaffolding (vanilla JS/TS only)
- No build tooling for modern React/Vue/Svelte
- Requires manual integration of UI framework
- Basic UI (focused on API demonstration)

### Verdict for open-chat

✅ **Best for learning patterns** — Not a ready-to-use starter, but essential for understanding WebviewPanel API correctly. Should be used as reference while building on another starter.

---

## 5. Microsoft Webview UI Toolkit (Deprecated)

**Note**: The [Webview UI Toolkit for VS Code](https://github.com/microsoft/vscode-webview-ui-toolkit) will be **deprecated on January 1, 2025**.

The [vscode-webview-ui-toolkit-samples](https://github.com/microsoft/vscode-webview-ui-toolkit-samples) repository provided sample extensions with React, Svelte, and Vue, but should not be used for new projects.

---

## Comparison Matrix

| Starter | Architecture | Framework | Build Tool | Maintenance | Complexity | WebviewPanel Support |
|---------|--------------|-----------|------------|-------------|------------|----------------------|
| Codesphere Tutorial | WebviewView | Svelte | npm | Tutorial | Intermediate | ❌ No (sidebar only) |
| githubnext/vscode-react-webviews | Both | React | Vite | Stale (2021) | Low | ✅ Yes |
| estruyf/vscode-react-webview-template | Unspecified | React | Webpack | Active (2022+) | Low | ⚠️ Unclear |
| microsoft/webview-sample | WebviewPanel | Vanilla | npm | Active | Educational | ✅ Yes (reference) |

---

## Recommendation for open-chat

### Hybrid Approach

**Primary starter**: [githubnext/vscode-react-webviews](https://github.com/githubnext/vscode-react-webviews)

**Reference guide**: [microsoft/vscode-extension-samples/webview-sample](https://github.com/microsoft/vscode-extension-samples/tree/main/webview-sample)

### Rationale

1. **githubnext starter provides**:
   - Modern React + Vite + Tailwind stack
   - Pre-configured TypeScript setup
   - Multi-webview support (critical for multi-instance chat)
   - VS Code theme integration
   - Best practices for performance

2. **Microsoft sample provides**:
   - Authoritative WebviewPanel patterns
   - Serialization examples (for restoring chat sessions)
   - State persistence patterns
   - Security policy examples

3. **Why not the others**:
   - Codesphere: Wrong architecture (sidebar, not editor tabs)
   - estruyf: Less documentation, older build tooling, unclear WebviewPanel support
   - Microsoft sample alone: Too basic, requires full framework integration

### Implementation Strategy

1. Bootstrap project using `npx degit githubnext/vscode-react-webviews`
2. Study Microsoft webview-sample for:
   - Proper WebviewPanel creation patterns
   - Serialization for session restoration
   - Message passing architecture
3. Adapt githubnext patterns to WebviewPanel (if currently using WebviewView)
4. Integrate Claude Code Router communication layer
5. Build multi-instance management on top of base webview infrastructure

### Trade-offs Accepted

- **Stale maintenance** (2021): Risk mitigated by using official Microsoft sample as authoritative reference. Core VS Code webview APIs are stable.
- **No hot reload**: Inherent limitation of webview architecture (iframe isolation). Not a deal-breaker.
- **Full production bundling**: Slower dev cycle, but ensures production-ready builds.

### Alternative If Issues Arise

If githubnext starter proves problematic (API changes, breaking issues):

**Fallback**: Build directly from [microsoft/vscode-extension-samples/webview-sample](https://github.com/microsoft/vscode-extension-samples/tree/main/webview-sample) and manually integrate React + Vite.

This requires more setup work but guarantees compatibility with current VS Code APIs.

---

## Additional Resources

- [VS Code Webview API Guide](https://code.visualstudio.com/api/extension-guides/webview)
- [VS Code UX Guidelines - Webviews](https://code.visualstudio.com/api/ux-guidelines/webviews)
- [Webview Best Practices](https://code.visualstudio.com/api/extension-guides/webview#best-practices)

---

## Next Steps (for prompt 3)

1. Update specs in open-chat to reflect WebviewPanel architecture
2. Clarify multi-instance management strategy (one panel per chat session)
3. Define serialization requirements (restore chat history on reload)
4. Specify message passing protocol (webview ↔ extension ↔ Claude Code Router)
5. Plan session state management (active chats, history, context)
