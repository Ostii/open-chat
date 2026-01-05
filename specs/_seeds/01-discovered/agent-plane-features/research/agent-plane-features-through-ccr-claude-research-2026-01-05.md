---
Date Created: 2026-01-05T18:40:00Z
Date Updated: 2026-01-05T18:40:00Z
---

# Research: Implementing Agent Plane Features Through CCR + Claude Code Architecture

**Research Date**: 2026-01-05
**Agent**: Claude Vermillion Pangolin 1833
**Session ID**: ba15e24f
**Context**: Analyzing how Open Chat's WebSocket + CCR architecture simplifies Agent Plane features

## Executive Summary

Open Chat's architecture (WebSocket to Claude Code CLI → CCR routing → LLMs) fundamentally changes how Agent Plane features can be implemented. Instead of fighting against Claude Code's extension model with hooks and file workarounds, Open Chat **owns the UI layer** and can implement features natively by:

1. **Intercepting Claude Code's response stream** to extract session identifiers
2. **Storing UI state directly** in webview panel state
3. **Providing native controls** for agent/model selection
4. **Tracking metadata** (costs, tokens, timing) at the UI layer

This research analyzes implementation approaches for two key Agent Plane features:
- **Session Identifiers** (spec 007)
- **Global Custom Agents** (spec 011)

## Architecture Context

### Open Chat's Current Architecture

```
┌─────────────┐
│   VS Code   │
│  Extension  │
└──────┬──────┘
       │ (spawns process per panel)
       ↓
┌─────────────────────┐
│   Claude Code CLI   │
│   (ccr code)        │
└──────┬──────────────┘
       │ (WebSocket JSON-RPC)
       ↓
┌─────────────────────┐     ┌───────────────┐
│        CCR          │────→│  Gemini/Qwen  │
│  (API Router)       │     │  GLM/Claude   │
└─────────────────────┘     └───────────────┘
```

**Key Properties:**
- Each chat panel spawns independent Claude Code process
- WebSocket provides bidirectional JSON-RPC message stream
- CCR handles model routing transparently
- Extension controls process lifecycle and UI state
- Full Claude Code features available (commands, skills, MCP, tools)

### Agent Plane's Current Limitations (Without Open Chat)

**Session Identifiers (spec 007) Pain Points:**
- 239-line Python script to rename conversations
- SessionStart hook fires inconsistently
- Claude Code bug #10373: hook output not injected into context
- File-based UUID workaround (`~/.claude/current-session-uuid`)
- PostToolUse hook with 30s delays
- Conversations rename "at some later date" (unpredictable)

**Global Custom Agents (spec 011) Pain Points:**
- No visual agent picker UI
- Agent discovery requires asking "what agents available?"
- No indication of current agent/model tier
- Cost tracking requires external tools
- Agent switching is implicit (natural language only)

## Feature Analysis: Session Identifiers

### Current Agent Plane Implementation (Workaround-Heavy)

**Objective 1: Auto-rename conversations with session identifier + UUID**

Problems:
1. Must wait for SessionStart hook (unreliable)
2. Must wait for agent's first response to generate identifier
3. Must wait for first tool use to trigger PostToolUse hook
4. Python script extracts identifier from JSONL, combines with UUID
5. Modifies `.jsonl` file by inserting summary message
6. Timing is unpredictable ("renames at some later date")

**Objective 2: Enhanced agent identifier with Session UUID**

Problems:
1. Agent must read `~/.claude/current-session-uuid` file
2. File only contains most recent session UUID
3. Other agents (not Claude Code) may not have UUID
4. Must update Global AGENTS.md to include UUID in output

### Open Chat Native Implementation (UI-Controlled)

**Architecture:**

```
┌──────────────────────────────────────────────┐
│  Chat Panel Webview                          │
│  ┌────────────────────────────────────────┐  │
│  │ ⟨Claude Vermillion Pangolin 1833 |    │  │ ← Header shows identifier
│  │  Session ID: ba15e24f⟩                 │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  [Messages...]                               │
│                                              │
│  State: {                                    │
│    sessionUuid: "ba15e24f-...",             │
│    sessionIdentifier: "⟨...⟩",              │
│    sessionStart: "2026-01-05T18:33 AEDT"    │
│  }                                           │
└──────────────────────────────────────────────┘
```

**Implementation Steps:**

1. **Panel Creation** - Generate session UUID when panel created:
   ```typescript
   class ChatPanel {
     private sessionUuid: string;
     private sessionIdentifier: string | null = null;

     constructor() {
       this.sessionUuid = crypto.randomUUID();
       // Store in webview state
       this.updateWebviewState();
     }
   }
   ```

2. **Identifier Extraction** - Parse Claude Code's response stream:
   ```typescript
   onClaudeMessage(message: WebSocketMessage) {
     if (message.type === 'assistant' && !this.sessionIdentifier) {
       // Extract identifier from first response
       const match = message.content.match(/⟨Claude .+ \| .+ \| Session Start: .+⟩/);
       if (match) {
         this.sessionIdentifier = match[0];
         this.updateUIHeader();
         this.updateWebviewState();
       }
     }
   }
   ```

3. **UI Display** - Show identifier in header bar:
   ```typescript
   updateUIHeader() {
     this.panel.title = `${this.sessionIdentifier} | Session ID: ${this.sessionUuid.slice(0, 8)}`;
   }
   ```

4. **Persistence** - Store in panel state for serialization:
   ```typescript
   getState(): PanelState {
     return {
       sessionUuid: this.sessionUuid,
       sessionIdentifier: this.sessionIdentifier,
       messages: this.messages,
       // ... other state
     };
   }
   ```

**Benefits vs Current Approach:**

| Aspect | Agent Plane (Current) | Open Chat (Native) |
|--------|----------------------|-------------------|
| **Code Complexity** | 239-line Python script | ~20 lines TypeScript |
| **Timing** | Unpredictable ("later date") | Immediate on first response |
| **Reliability** | Depends on hooks firing | Direct stream parsing |
| **UUID Storage** | File-based workaround | Panel state |
| **Display** | Hidden in conversation name | Native UI header |
| **Persistence** | JSONL file modification | VS Code serialization |

**Open Questions:**

1. **Claude Code JSONL storage**: Should Open Chat also write to `~/.claude/projects/` for compatibility?
   - Pros: Conversations accessible via `claude` CLI
   - Cons: Duplicate storage, sync complexity

2. **Multi-window sessions**: How to handle same conversation across multiple VS Code windows?
   - Option A: Each window gets unique UUID (simplest)
   - Option B: Share UUID, sync state (complex)

3. **Session Registry integration**: Should panels write to Chat Catcher's session registry?
   - Requires: Chat Catcher CLI available
   - Benefit: Historical session tracking
   - Implementation: Call `chat-catcher sessions register` on panel creation

### Recommendation: Session Identifiers

**Implement as UI-native feature:**
- Store UUID in panel state (no files)
- Extract identifier from response stream (no hooks)
- Display in header bar (always visible)
- Serialize with panel state (VS Code handles persistence)

**Optional integrations:**
- Write to Chat Catcher registry if available (fault-tolerant)
- Export conversation to `~/.claude/projects/` format on demand

**Complexity reduction:** From 239-line Python + hooks → ~50 lines TypeScript

---

## Feature Analysis: Global Custom Agents

### Current Agent Plane Implementation (Limited)

**System Design:**
- Agent definitions in `~/.claude/agents/` (markdown with YAML frontmatter)
- Model tier specified: haiku (fast/cheap), sonnet (balanced), opus (powerful)
- Claude Code parses agent definitions
- Agent invocation via natural language ("Use the explorer agent")
- Auto-delegation based on agent descriptions

**Limitations:**
1. **No visual UI** - Can't see available agents without asking
2. **No status indicator** - Don't know which agent/model is active
3. **No cost tracking** - Must track externally
4. **Implicit switching** - Natural language only
5. **No agent history** - Can't see which agent handled each message

### Open Chat Native Implementation (Full UI)

**Architecture Option 1: Agent Selection in UI, Claude Code Executes**

```
┌──────────────────────────────────────────────┐
│  Chat Panel                                  │
│  ┌────────────────────────────────────────┐  │
│  │ Current Agent: [Haiku Explorer ▼]     │  │ ← Dropdown selector
│  │ Model: claude-3-haiku-20240307         │  │
│  │ Cost this session: $0.02               │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  User: "Find all TypeScript files"           │
│  → Haiku Explorer: [response]                │ ← Message attribution
│                                              │
│  User: "Design the architecture"             │
│  💡 Suggested: Switch to Opus Architect?    │ ← Smart suggestion
│     [Switch] [Stay on Haiku]                │
└──────────────────────────────────────────────┘
```

**Implementation:**

1. **Agent Registry** - Load available agents at startup:
   ```typescript
   interface AgentDefinition {
     name: string;
     model: 'haiku' | 'sonnet' | 'opus';
     description: string;
     systemPrompt: string;
   }

   class AgentRegistry {
     private agents: Map<string, AgentDefinition>;

     async loadAgents() {
       // Parse ~/.claude/agents/*.md
       const globalAgents = await this.parseAgentDir('~/.claude/agents');
       const projectAgents = await this.parseAgentDir('.claude/agents');

       // Project agents override global
       this.agents = new Map([...globalAgents, ...projectAgents]);
     }
   }
   ```

2. **Agent Selection UI** - Dropdown with agent info:
   ```typescript
   class ChatPanel {
     private currentAgent: AgentDefinition;

     showAgentPicker() {
       const quickPick = vscode.window.createQuickPick();
       quickPick.items = Array.from(this.agentRegistry.agents.values()).map(agent => ({
         label: agent.name,
         description: `${agent.model} - ${agent.description}`,
         detail: `Cost: ${this.getModelCostInfo(agent.model)}`
       }));

       quickPick.onDidAccept(() => {
         this.switchAgent(quickPick.selectedItems[0].label);
       });

       quickPick.show();
     }
   }
   ```

3. **Message Attribution** - Tag messages with agent:
   ```typescript
   interface ChatMessage {
     content: string;
     role: 'user' | 'assistant';
     agent?: string;  // e.g., "Haiku Explorer"
     model?: string;  // e.g., "claude-3-haiku-20240307"
     tokens?: { input: number; output: number };
     cost?: number;
   }
   ```

4. **Smart Agent Suggestions** - Analyze message complexity:
   ```typescript
   analyzeSuggestion(userMessage: string): AgentSuggestion | null {
     const keywords = {
       architecture: ['design', 'architecture', 'system', 'structure'],
       explore: ['find', 'search', 'list', 'show'],
       review: ['review', 'analyze', 'check', 'evaluate']
     };

     if (this.currentAgent.model === 'haiku') {
       if (keywords.architecture.some(kw => userMessage.includes(kw))) {
         return {
           suggestedAgent: 'Opus Architect',
           reason: 'Complex reasoning task detected'
         };
       }
     }

     return null;
   }
   ```

**Architecture Option 2: Agent Routing via CCR**

Alternative approach: Configure CCR to route based on agent selection.

```
UI selects "Haiku Explorer"
     ↓
Extension spawns Claude Code with:
  ANTHROPIC_BASE_URL=http://127.0.0.1:3456/agents/haiku-explorer
     ↓
CCR routes to appropriate model based on path
```

**Pros:**
- Model routing centralized in CCR
- Extension just selects agent, CCR handles details

**Cons:**
- Requires CCR agent routing feature (may not exist)
- Less flexible than native Claude Code agents

**Recommendation:** Use Option 1 (native UI + Claude Code agents)

### Cost Tracking Implementation

**Track at Message Level:**

```typescript
class ChatPanel {
  private sessionCost = 0;
  private sessionTokens = { input: 0, output: 0 };

  onClaudeMessage(message: WebSocketMessage) {
    // Extract token usage from Claude Code response
    if (message.usage) {
      const cost = this.calculateCost(
        message.usage.input_tokens,
        message.usage.output_tokens,
        this.currentAgent.model
      );

      this.sessionCost += cost;
      this.sessionTokens.input += message.usage.input_tokens;
      this.sessionTokens.output += message.usage.output_tokens;

      this.updateCostDisplay();
    }
  }

  calculateCost(inputTokens: number, outputTokens: number, model: string): number {
    const pricing = {
      'haiku': { input: 0.25, output: 1.25 },    // per MTok
      'sonnet': { input: 3, output: 15 },
      'opus': { input: 15, output: 75 }
    };

    const rates = pricing[model] || pricing.sonnet;
    return (inputTokens * rates.input + outputTokens * rates.output) / 1_000_000;
  }
}
```

**Display in UI:**

```typescript
updateCostDisplay() {
  const costHtml = `
    <div class="cost-tracker">
      <span class="tokens">${this.formatTokens(this.sessionTokens)}</span>
      <span class="cost">$${this.sessionCost.toFixed(4)}</span>
    </div>
  `;

  // Update webview via postMessage
  this.panel.webview.postMessage({
    type: 'update-cost',
    html: costHtml
  });
}
```

### Benefits vs Current Approach

| Aspect | Agent Plane (Current) | Open Chat (Native) |
|--------|----------------------|-------------------|
| **Discovery** | Ask "what agents?" | Visual dropdown picker |
| **Selection** | Natural language | Click dropdown + suggestions |
| **Status** | Hidden | Always visible in header |
| **Cost Tracking** | External tools | Real-time in UI |
| **History** | Not tracked | Per-message attribution |
| **Switching** | Implicit (request) | Explicit button/command |

### Open Questions

1. **Agent vs Model Selection**: Should UI expose both concepts?
   - Agent = "Haiku Explorer" (role/capability)
   - Model = "claude-3-haiku-20240307" (implementation)
   - Option A: Only show agents (hide models)
   - Option B: Show both (agent picker + model override)

2. **Mid-conversation switching**: How to handle agent changes?
   - Option A: Terminate old process, spawn new (loses context)
   - Option B: Send model change message to same process (if Claude Code supports)
   - Option C: Keep old process alive but spawn new for new messages (expensive)

3. **CCR Integration**: Does CCR need to know about agents?
   - Current understanding: CCR just routes API calls
   - Question: Can CCR provide agent-aware routing/pricing?
   - Need: CCR feature discovery (what metadata does it expose?)

4. **Token Usage Tracking**: How to get accurate token counts?
   - Option A: Parse from Claude Code's response (if exposed)
   - Option B: Ask CCR for usage stats (if API exists)
   - Option C: Estimate based on model and text length (inaccurate)

### Recommendation: Global Custom Agents

**Phase 1: Native UI Agent Management**
- Agent registry parsing from `~/.claude/agents/`
- Visual dropdown picker
- Per-message agent attribution
- Real-time cost tracking (if usage data available)

**Phase 2: Smart Agent Suggestions**
- Message complexity analysis
- Auto-suggest agent switches
- Learning from user patterns

**Phase 3: Advanced Features**
- Agent performance analytics
- Cost budgets and alerts
- Agent switching without context loss

**Complexity reduction:** From "no UI" → full visual agent management

---

## CCR Integration Points

### What We Know About CCR

From [specs/002-ccr-integration/spec.md](../../specs/002-ccr-integration/spec.md):

1. **API Routing**: CCR routes requests to different LLM providers
2. **Environment Variable**: `ANTHROPIC_BASE_URL=http://127.0.0.1:3456`
3. **Transparent**: Claude Code doesn't know it's using CCR
4. **Multi-LLM**: Supports Gemini, Qwen, GLM, Claude

### Unknown: CCR Feature Exposure

**Questions for CCR investigation:**

1. **Token Usage**: Does CCR expose token counts in responses?
   - If yes: UI can track costs accurately
   - If no: Must estimate or request feature

2. **Model Selection**: Can CCR override model per request?
   - If yes: UI can switch models without spawning new process
   - If no: Must spawn new Claude Code process per agent

3. **Agent Routing**: Does CCR have agent-aware routing?
   - If yes: Could map agent names to model configurations
   - If no: UI handles agent → model mapping

4. **Cost API**: Does CCR track cumulative costs?
   - If yes: UI can query for session totals
   - If no: UI tracks locally

5. **Streaming Metadata**: Does CCR include metadata in SSE stream?
   - If yes: Real-time cost/token updates during streaming
   - If no: Only totals at end of response

### Investigation Required

**Next Steps:**
1. Review CCR documentation/source code for API capabilities
2. Test CCR response format (what metadata is included?)
3. Check if CCR supports model override headers
4. Verify cost/token tracking availability

**Files to investigate:**
- CCR documentation (if exists)
- CCR API endpoints (beyond `/v1/chat/completions`)
- CCR response format examples
- CCR configuration options

---

## Architectural Advantages Summary

### Open Chat vs Agent Plane Workarounds

**Session Identifiers:**
- ❌ Agent Plane: 239-line Python + hooks + files + unpredictable timing
- ✅ Open Chat: ~50 lines TypeScript, immediate, UI-native

**Global Custom Agents:**
- ❌ Agent Plane: No UI, implicit switching, external cost tracking
- ✅ Open Chat: Visual picker, real-time tracking, smart suggestions

**Root Cause of Difference:**

Agent Plane **extends** Claude Code → fights against extension model
Open Chat **embeds** Claude Code → owns the full stack

### What Open Chat Unlocks

1. **Direct State Access**: No file-based communication, state lives in UI
2. **Stream Interception**: Parse responses as they stream, extract metadata
3. **Lifecycle Control**: Spawn/terminate processes on demand, no hooks
4. **Native UI**: Status bars, dropdowns, notifications - full VS Code integration
5. **Synchronous Operations**: No timing issues, no "happens later" unpredictability

### Strategic Recommendation

**Do NOT port Agent Plane workarounds to Open Chat.**

Instead:
1. Implement features natively in Open Chat UI
2. Agent Plane becomes **configuration layer** (agent definitions, prompts)
3. Open Chat **consumes** Agent Plane configs but **implements** features natively
4. Long-term: Agent Plane deprecates hook-based implementations

**Division of Responsibility:**

```
Agent Plane (Config)          Open Chat (Implementation)
────────────────────          ──────────────────────────
~/.claude/agents/*.md    →    Parse & display in UI
AGENTS.md instructions   →    Implement in extension code
Session UUID concept     →    Store in panel state
Agent definitions        →    Visual picker + routing
```

---

## Open Questions & Next Steps

### Critical Unknowns

1. **CCR Metadata**: What usage/cost data does CCR expose? (Blocks cost tracking)
2. **Model Switching**: Can Claude Code change models mid-session? (Affects agent switching)
3. **Claude Code Session Storage**: Where does Claude Code store conversations? (Affects persistence)
4. **Token Tracking**: Does Claude Code expose token usage in JSON-RPC? (Blocks accurate cost tracking)

### Recommended Next Steps

1. **CCR Investigation** (Priority: High)
   - Document CCR API capabilities
   - Test response format with different models
   - Identify metadata availability

2. **Prototype Session Identifiers** (Priority: High)
   - Implement UUID generation in panel creation
   - Test identifier extraction from Claude Code stream
   - Build UI header display

3. **Prototype Agent Registry** (Priority: Medium)
   - Parse `~/.claude/agents/` directory
   - Build agent definition data model
   - Create basic agent picker UI

4. **Cost Tracking Investigation** (Priority: Medium)
   - Determine token usage source (CCR vs Claude Code)
   - Prototype cost calculation
   - Test accuracy against real usage

### Research Artifacts to Create

1. **CCR API Documentation** (`docs/research/ccr-api-capabilities-[date].md`)
   - Endpoint inventory
   - Response format examples
   - Metadata availability matrix

2. **Claude Code JSON-RPC Protocol** (`docs/research/claude-jsonrpc-protocol-[date].md`)
   - Message types
   - Usage data format
   - Session management

3. **Agent Definition Schema** (`docs/research/agent-definition-schema-[date].md`)
   - YAML frontmatter format
   - Required fields
   - Validation rules

---

## Conclusion

Open Chat's architecture **fundamentally changes** how Agent Plane features should be implemented:

**Session Identifiers:**
- From: Complex hooks + file workarounds + unpredictable timing
- To: Simple UI state + stream parsing + immediate display

**Global Custom Agents:**
- From: No UI, implicit invocation, external tracking
- To: Full visual management, real-time tracking, smart suggestions

**The Core Insight:**

Agent Plane fights against Claude Code's extension model because it doesn't control the UI. Open Chat **owns the UI layer** and can implement these features natively with dramatically less complexity.

**Strategic Path Forward:**

1. Implement features natively in Open Chat
2. Agent Plane provides configuration (agent definitions, prompts)
3. Open Chat consumes configs but owns implementation
4. Deprecate Agent Plane's hook-based workarounds over time

**Complexity Reduction:**
- Session Identifiers: 239 lines Python → 50 lines TypeScript
- Global Custom Agents: No UI → Full visual management

The value is not just "fewer lines of code" - it's **predictable, reliable, native integration** vs **fragile workarounds that depend on undocumented timing**.