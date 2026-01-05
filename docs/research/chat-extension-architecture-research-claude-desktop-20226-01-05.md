# Building a VS Code Chat Extension with Multi-Agent WebviewPanels

**Use Vanilla JavaScript with esbuild, the Microsoft webview-sample as your pattern, and implement a panel manager class to support concurrent chat instances.** For a 4-6 hour implementation targeting AI agent development, this approach eliminates framework overhead while providing all necessary functionality. The streaming architecture flows from webview → extension host → CCR endpoint, using native Node.js fetch with SSE parsing.

## Framework recommendation: Vanilla JavaScript wins

**Use Vanilla JavaScript over React** for this implementation. Bundle size drops from **~150KB (React + dependencies)** to **~5-15KB** of application code only—critical since VS Code webviews run in isolated iframes where framework overhead is wasteful. Build complexity shrinks to a single esbuild configuration versus React's JSX transformation, separate webview bundling, and additional dependencies (react, react-dom, @types/react, @types/react-dom). Implementation speed favors Vanilla JS because a simple chat UI (message list + input + send button) requires only ~100-150 lines of direct DOM manipulation versus ~200-400 lines with React boilerplate. The VS Code team explicitly warns that "webviews are resource heavy" and their official samples use Vanilla JS with the @vscode/webview-ui-toolkit (framework-agnostic web components). For an AI agent implementing this quickly, direct DOM manipulation is easier to generate, debug, and modify than React's abstracted component lifecycle.

---

## Multi-instance panel manager pattern

The key insight is tracking panels in a **Map keyed by unique panel ID**, passing this ID to each webview for message routing. This ~50-line implementation supports concurrent chat panels as editor tabs:

```typescript
import * as vscode from 'vscode';

interface ChatPanel {
  panel: vscode.WebviewPanel;
  agentId: string;
}

class ChatPanelManager {
  private static panels = new Map<string, ChatPanel>();
  private static counter = 0;

  static createPanel(extensionUri: vscode.Uri, agentId: string): string {
    const panelId = `chat-${++this.counter}`;
    
    const panel = vscode.window.createWebviewPanel(
      'multiAgentChat',
      `Agent: ${agentId}`,
      vscode.ViewColumn.Active,
      { enableScripts: true, localResourceRoots: [extensionUri] }
    );

    // Inject panel ID into webview for message routing
    panel.webview.html = this.getHtml(panelId, agentId);
    
    // Handle messages from this specific panel
    panel.webview.onDidReceiveMessage(msg => {
      this.handleMessage(panelId, msg);
    });

    // Cleanup on disposal
    panel.onDidDispose(() => {
      this.panels.delete(panelId);
    });

    this.panels.set(panelId, { panel, agentId });
    return panelId;
  }

  static postToPanel(panelId: string, message: any): void {
    const chatPanel = this.panels.get(panelId);
    chatPanel?.panel.webview.postMessage({ ...message, panelId });
  }

  static getAll(): Map<string, ChatPanel> {
    return this.panels;
  }

  private static handleMessage(panelId: string, msg: any): void {
    // Route message to appropriate handler based on panelId
    if (msg.command === 'chat') {
      streamChatCompletion(panelId, msg.prompt);
    }
  }

  private static getHtml(panelId: string, agentId: string): string {
    return `<!DOCTYPE html><html><head>
      <script>window.PANEL_ID='${panelId}';window.AGENT_ID='${agentId}';</script>
    </head><body><!-- Chat UI here --></body></html>`;
  }
}

export { ChatPanelManager };
```

**Key practices**: Use `getState()/setState()` in webview JavaScript for state persistence (lower memory than `retainContextWhenHidden: true`). Each panel gets a unique ID injected via `<script>` tag. Clean up in `onDidDispose` handler to remove from tracking Map.

---

## CCR streaming integration with SSE

The architecture is **Webview → postMessage → Extension Host → fetch to CCR → stream chunks back via postMessage**. Webviews cannot reliably make HTTP requests to local endpoints due to sandboxing. This ~50-line implementation handles OpenAI-compatible SSE format:

```typescript
async function streamChatCompletion(panelId: string, prompt: string): Promise<void> {
  const controller = new AbortController();
  
  try {
    const response = await fetch('http://127.0.0.1:3456/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude',
        messages: [{ role: 'user', content: prompt }],
        stream: true
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep incomplete line

      for (const line of lines) {
        const data = line.replace(/^data: /, '').trim();
        if (!data || data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            ChatPanelManager.postToPanel(panelId, {
              type: 'streamChunk',
              content
            });
          }
        } catch {} // Skip malformed chunks
      }
    }

    ChatPanelManager.postToPanel(panelId, { type: 'streamEnd' });
  } catch (error: any) {
    ChatPanelManager.postToPanel(panelId, {
      type: 'streamError',
      error: error.message
    });
  }
}
```

**SSE format**: Each line starts with `data: ` followed by JSON. Extract text from `choices[0].delta.content`. Stream ends with `data: [DONE]`. Native Node.js 18+ `fetch` with `getReader()` handles this without external packages.

---

## Reference implementations for learning

| Repository | Why It's Useful |
|------------|-----------------|
| **[microsoft/vscode-extension-samples/webview-sample](https://github.com/microsoft/vscode-extension-samples/tree/main/webview-sample)** | Canonical WebviewPanel implementation by Microsoft. Single-file TypeScript showing createOrShow pattern, message passing, serialization, and CSP. Start here for fundamentals. |
| **[nvms/wingman](https://github.com/nvms/wingman)** | Uses WebviewPanel (editor tabs) for chat—rare among AI extensions. Svelte-based UI with OpenAI/Anthropic/local LLM support. Clean `/webview` and `/extension` separation. |
| **[nvms/svelte-vscode-extension-boilerplate](https://github.com/nvms/svelte-vscode-extension-boilerplate)** | Stripped-down version of Wingman's architecture. Vite for fast builds, HMR workflow, GitHub Actions for publishing. Best starting template if using Svelte. |

**Note on Codesphere boilerplate**: Adequate for basics but the **Microsoft webview-sample** provides a more authoritative pattern for WebviewPanel lifecycle. For Vanilla JS, start from the official sample. The nvms boilerplate is better if you choose Svelte.

---

## Implementation plan (4-6 hours)

**Step 1: Scaffold extension structure (30 min)**
Run `yo code` to generate TypeScript extension. Add `/media` folder for webview assets. Configure esbuild with two entry points: `extension.ts` and `webview.js`. Set up `package.json` with activation event for command.

**Step 2: Implement ChatPanelManager class (1 hour)**
Copy the multi-instance pattern above. Create `openChat` command that calls `ChatPanelManager.createPanel()`. Test that multiple panels open as separate editor tabs. Add disposal tracking.

**Step 3: Build minimal chat webview UI (1.5 hours)**
Create HTML with message list container, input field, and send button. Implement Vanilla JS: `acquireVsCodeApi()` (call once), `postMessage` for sending, `addEventListener('message')` for receiving. Style with VS Code CSS variables for theme compatibility. Optional: add @vscode/webview-ui-toolkit for native-looking components.

**Step 4: Implement CCR streaming integration (1.5 hours)**
Add the streaming function above to extension host. Connect message handler to trigger streaming on chat command. Forward chunks to webview via postMessage. Handle streamEnd and streamError. Add AbortController for stop functionality.

**Step 5: Polish and test multi-agent workflow (1 hour)**
Open 3+ concurrent panels, verify independent conversations. Test panel disposal cleanup. Add panel ID display in UI for debugging. Implement basic conversation history in webview state (`setState`/`getState`).

---

## Critical simplifications for speed

Avoid these common time sinks that aren't needed for basic functionality:

- **Skip WebviewPanelSerializer** (cross-restart persistence)—not needed for MVP
- **Skip retainContextWhenHidden**—use getState/setState instead
- **Skip React/Svelte**—Vanilla JS is faster for simple chat UI
- **Skip external SSE libraries**—native fetch + getReader works
- **Skip sidebar chat**—WebviewPanel as editor tabs is simpler to implement
- **Skip conversation persistence to disk**—in-memory state sufficient for MVP

The entire implementation is approximately **300-400 lines of TypeScript/JavaScript** across extension.ts, panel-manager.ts, and webview.js. Focus on getting message flow working end-to-end before adding features.