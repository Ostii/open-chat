---
Date Created: 2026-01-05T18:45:00+11:00
Date Updated: 2026-01-05T19:05:00+11:00
status: discovered
owner: open-chat
---

# Spec Seed — Provider Selection & Multi-LLM UI

Enable users to select which LLM provider (Claude/Anthropic, Gemini, Qwen, GLM) to use per chat panel, with multiple panels running different providers simultaneously.

## Problem

With Claude Code WebSocket integration (spec-002), each chat panel spawns an independent Claude Code process. We can configure each process to route through CCR for multi-LLM access OR connect directly to Anthropic. However, there's currently no UI for:

1. **Choosing provider when creating a panel** — Users can't select which LLM to use
2. **Displaying active provider** — Users can't tell which provider is responding
3. **Multi-provider workflows** — Users want Panel 1 = Claude (Anthropic), Panel 2 = Gemini, Panel 3 = Qwen simultaneously

## Key Insight

The WebSocket IDE Protocol is **provider-agnostic**. CCR routing is just an environment variable (`ANTHROPIC_BASE_URL`). Each Claude Code process can have different configuration:

```bash
# Panel 1: Direct Anthropic
ENABLE_IDE_INTEGRATION=true
CLAUDE_CODE_SSE_PORT=12001
claude

# Panel 2: Gemini via CCR
ANTHROPIC_BASE_URL=http://127.0.0.1:3456
ENABLE_IDE_INTEGRATION=true
CLAUDE_CODE_SSE_PORT=12002
claude

# Panel 3: Qwen via CCR (different model)
ANTHROPIC_BASE_URL=http://127.0.0.1:3456
ENABLE_IDE_INTEGRATION=true
CLAUDE_CODE_SSE_PORT=12003
claude
```

CCR routes based on model identifier in requests. Each panel = independent provider choice.

## Rough Ideas

### UI/UX Design

#### 1. Provider Selection on Panel Creation

**Quick Pick Menu** when user runs `Cmd+Shift+N`:

```
Open Chat: New Chat
┌─────────────────────────────────────┐
│ ⚡ Claude Sonnet (Anthropic) - Direct │
│ 🔷 Gemini 2.0 Flash                  │
│ 🟦 Qwen 3 Coder Plus                 │
│ 🟩 GLM 4.7                            │
└─────────────────────────────────────┘
```

**Alternative**: Submenu structure
```
Open Chat: New Chat
  ├─ Direct (Anthropic Credits)
  │   └─ Claude Sonnet 4.5
  └─ Via CCR (No Credits)
      ├─ Gemini 2.0 Flash
      ├─ Qwen 3 Coder Plus
      └─ GLM 4.7
```

#### 2. Display Active Provider

**Panel Title:**
```
Chat (Gemini) #1
Chat (Claude) #2
Chat (Qwen) #3
```

**Status Bar in Webview** (bottom of chat):
```
┌─────────────────────────────────────┐
│ [chat messages...]                  │
└─────────────────────────────────────┘
  🔷 Gemini 2.0 Flash | 1.2k tokens
```

**Color-Coded Panel Icons:**
- Claude (Anthropic): Orange/Copper `#D97757`
- Gemini: Blue `#4285F4`
- Qwen: Purple `#7B68EE`
- GLM: Green `#00A67E`

#### 3. Dynamic Provider Switching (Optional)

Dropdown in each panel to change providers mid-session:
- Terminates current Claude Code process
- Spawns new one with different config
- Conversation history preserved in webview state

**Trade-off**: More complexity vs. user flexibility

### Implementation Architecture

#### Provider Configuration Object

```typescript
interface ProviderConfig {
  id: 'anthropic' | 'gemini' | 'qwen' | 'glm';
  displayName: string;
  useCCR: boolean;              // true = route through CCR
  ccrModel?: string;            // e.g., "gemini,gemini-2.0-flash-exp"
  icon: string;                 // Emoji or codicon
  color: string;                // Hex color for UI
  costModel: 'credits' | 'free'; // Does this use Claude Code credits?
}

const PROVIDERS: Record<string, ProviderConfig> = {
  anthropic: {
    id: 'anthropic',
    displayName: 'Claude Sonnet 4.5',
    useCCR: false,
    icon: '⚡',
    color: '#D97757',
    costModel: 'credits'
  },
  gemini: {
    id: 'gemini',
    displayName: 'Gemini 2.0 Flash',
    useCCR: true,
    ccrModel: 'gemini,gemini-2.0-flash-exp',
    icon: '🔷',
    color: '#4285F4',
    costModel: 'free'
  },
  qwen: {
    id: 'qwen',
    displayName: 'Qwen 3 Coder Plus',
    useCCR: true,
    ccrModel: 'qwen-proxy,qwen3-coder-plus',
    icon: '🟦',
    color: '#7B68EE',
    costModel: 'free'
  },
  glm: {
    id: 'glm',
    displayName: 'GLM 4.7',
    useCCR: true,
    ccrModel: 'glm,glm-4-flash',
    icon: '🟩',
    color: '#00A67E',
    costModel: 'free'
  }
};
```

#### Session Configuration Extension

Extend `SessionConfig` (from spec-002 data-model.md):

```typescript
interface SessionConfig {
  // Existing fields
  ccrBaseUrl: string;
  claudeCommand: string;
  spawnTimeout: number;
  connectionTimeout: number;
  workspaceFolders: string[];
  maxConcurrentSessions: number;

  // NEW: Provider selection
  providerId: string;           // Which provider this session uses
  providerConfig: ProviderConfig;
}
```

#### Panel Creation Flow

```typescript
// In extension.ts or panel-manager.ts
async createPanel() {
  // Step 1: Show provider picker
  const providerItems = Object.values(PROVIDERS).map(p => ({
    label: `${p.icon} ${p.displayName}`,
    description: p.useCCR ? 'via CCR' : 'Direct',
    detail: p.costModel === 'credits' ? 'Uses Claude Code credits' : 'No credits',
    value: p.id
  }));

  const selected = await vscode.window.showQuickPick(providerItems, {
    placeHolder: 'Select LLM provider for this chat'
  });

  if (!selected) return; // User cancelled

  // Step 2: Create session with provider config
  const config: SessionConfig = {
    providerId: selected.value,
    providerConfig: PROVIDERS[selected.value],
    ccrBaseUrl: 'http://127.0.0.1:3456',
    // ... other config
  };

  const session = new ClaudeCodeSession(webview, config);
  await session.start();

  // Step 3: Set panel title and icon
  panel.title = `Chat (${config.providerConfig.displayName}) #${panelNumber}`;
  panel.iconPath = getIconForProvider(config.providerId);
}
```

#### Process Spawn with Provider

```typescript
// In ClaudeCodeSession.start()
async start() {
  const env: Record<string, string> = {
    ENABLE_IDE_INTEGRATION: 'true',
    CLAUDE_CODE_SSE_PORT: this.port.toString(),
  };

  // Add CCR routing if needed
  if (this.config.providerConfig.useCCR) {
    env.ANTHROPIC_BASE_URL = this.config.ccrBaseUrl;
  }

  // Spawn Claude Code
  this.claudeProcess = spawn('claude', [], { env });

  // CCR will route based on model identifier in chat requests
  // Model identifier sent in JSON-RPC user_message params
}
```

### Open Questions

1. **Model identifier transmission**: How does Claude Code know which CCR model to use?
   - **Check**: CCR config format; environment variable `CCR_MODEL`; initial WebSocket handshake
   - Test: Spawn Claude Code with different model identifiers, verify routing

2. **Provider availability detection**: Should we detect if CCR is running before showing CCR-based providers?
   - **Decision**: Start simple (show all providers), add health check later if users report confusion

3. **Default provider**: What should be the default when no selection is made?
   - **Decision**: Always show picker (explicit choice); consider adding "remember my choice" checkbox

4. **Provider switching**: Should panels support changing provider mid-conversation?
   - **Decision**: Defer—ship without mid-session switching, add if users request (requires process restart + context handling)

5. **Cost warnings**: Should we warn users before selecting Anthropic (uses credits)?
   - **Decision**: Color-code in picker (green = free, orange = costs credits); no explicit warning (reduces friction)

## Dependencies

- **spec-002 (Claude Code Integration)**: This builds on the WebSocket architecture
- **CCR configuration**: Requires CCR running with multiple providers configured (see spec-000)

## Success Metrics

- User can select provider when creating panel (measured: selection made in <3 seconds)
- User can run 3+ panels with different providers simultaneously (measured: all respond correctly)
- User can see which provider is active (measured: provider name visible in panel)
- Zero confusion about which provider is responding (measured: no user reports of misattribution)

## Related

- Issue: "Display actual model along the bottom" (issues-quick-list.md)
- spec-002: Claude Code Integration (WebSocket architecture)
- spec-000: CCR Setup (prerequisite for multi-LLM access)

## Related Seeds

- **agent-plane-features**: Provider picker complements agent picker; combined UI concept: "Select Agent & Provider" in single menu
- **anthropic-oauth-proxy**: Adds "Claude (OAuth)" as provider option; OAuth appears alongside Gemini/Qwen as zero-cost alternative

## Next Steps

1. Research CCR model identifier mechanism (how does Claude Code tell CCR which model to use?)
2. Prototype provider picker UI in VS Code
3. Extend `SessionConfig` in spec-002 data-model.md
4. Design icon/color scheme for each provider
5. Decide on default provider behavior

## Status

- **Stage**: Discovered (raw idea capture)
- **Readiness**: Needs research on CCR model identifier mechanism
- **Owner**: open-chat
- **Related Spec**: Will extend spec-002 when ready

---

**Notes**:
- This seed captures architectural discussion from session chartreuse-axolotl-1736 (2026-01-05)
- Provider-agnostic WebSocket architecture makes this feature natural to add
- Each panel = independent Claude Code process = independent provider choice
- UI/UX design TBD based on user testing
