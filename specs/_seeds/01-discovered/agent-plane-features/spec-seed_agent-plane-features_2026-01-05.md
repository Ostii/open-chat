---
Date Created: 2026-01-05T18:52:00+11:00
Date Updated: 2026-01-05T19:05:00+11:00
status: discovered
owner: open-chat
---

# Spec Seed — Agent Plane Features via Open Chat UI

Implement Agent Plane workflow features (session identifiers, agent picker, cost tracking) natively in Open Chat UI, eliminating hook-based workarounds and file system hacks.

## Problem

Agent Plane (the project this repo feeds into) has critical features that work around Claude Code's limitations using hooks, file system monitoring, and delayed processing:

1. **Session Identifiers** (Agent Plane spec 007)
   - 239-line Python script to rename conversations
   - SessionStart hook fires inconsistently (Claude Code bug #10373)
   - File-based UUID workaround (`~/.claude/current-session-uuid`)
   - PostToolUse hook with 30s delays
   - Conversations rename "at some later date" (unpredictable timing)

2. **Global Custom Agents** (Agent Plane spec 011)
   - No visual agent picker UI
   - Agent discovery requires asking "what agents available?"
   - No indication of current agent/model tier
   - Cost tracking requires external tools
   - Agent switching is implicit (natural language only)

## Key Insight

**Open Chat owns the UI layer.** We can implement these features natively by:
- Intercepting Claude Code's response stream (WebSocket JSON-RPC)
- Extracting session identifiers from first agent response
- Storing UI state directly in webview panel state
- Providing native controls for agent/model selection
- Tracking metadata (costs, tokens, timing) at the UI layer

No hooks. No file system watching. No delayed processing. Just direct control.

**ARCHITECTURAL CONSTRAINT**: Must connect to Claude Code (not directly to CCR). Direct CCR connection bypasses commands, skills, MCP, tools—the very features Agent Plane depends on. CCR routing happens inside Claude Code via `ANTHROPIC_BASE_URL` environment variable. This is not optional.

## User Experience Sketch

User creates chat → selects "Fast Explorer (Haiku)" → panel title shows `⟨chartreuse-axolotl-1736 | haiku⟩` → asks "find all TypeScript files" → status bar shows `💨 Haiku | 450 tokens | $0.0003` → for complex architecture question, UI suggests "💡 Switch to Opus Architect?" → user switches → new panel shows `⟨vermillion-pangolin-1833 | opus⟩` with detailed analysis and `🤖 Opus | 5.2k tokens | $0.14`.

## Rough Ideas

### Session Identifiers (Native Implementation)

**Flow:**
1. User creates new chat panel → Generate UUID immediately
2. Agent responds with identifier (e.g., "⟨Claude Chartreuse Axolotl 1548 | ...⟩")
3. Extension intercepts first WebSocket message, extracts identifier via regex
4. Update panel title: `chartreuse-axolotl-1548 ba15e24f` (truncated UUID)
5. Store in panel state for serialization across reloads

**Advantages over hooks:**
- ✅ Instant UUID generation (no waiting for hooks)
- ✅ Deterministic identifier extraction (parse response stream)
- ✅ Panel titles update immediately
- ✅ Zero file system dependencies
- ✅ Works reliably (no Claude Code bugs to work around)

**Implementation Sketch:**
```typescript
// In ClaudeCodeSession (WebSocket message handler)
ws.on('message', (data) => {
  const msg = JSON.parse(data);

  if (msg.method === 'stream_chunk' && !this.sessionIdentifier) {
    // Extract: ⟨Agent Colour Animal HHMM | workspace | ...⟩
    const match = msg.params.content.match(/⟨([^|]+)/);
    if (match) {
      this.sessionIdentifier = match[1].trim();
      this.updatePanelTitle();  // Update VS Code panel title
    }
  }
});
```

### Agent Picker UI

**Visual selector when creating panel:**
```
┌─────────────────────────────────────┐
│ Select Agent & Model                │
├─────────────────────────────────────┤
│ 🤖 General Purpose (Opus 4.5)       │ <- Most powerful
│ 🏃 Quick Tasks (Sonnet 4.5)         │ <- Default, balanced
│ 💨 Fast Responses (Haiku 4)         │ <- Cheapest/fastest
│ 🎯 Code Review Agent (Opus 4.5)     │ <- Custom agent
│ 📝 Docs Writer (Sonnet 4.5)         │ <- Custom agent
└─────────────────────────────────────┘
```

**Per-panel indicator:**
```
Chat #1: 🏃 Quick Tasks (Sonnet 4.5) | $0.003
Chat #2: 🎯 Code Review (Opus 4.5)   | $0.015
```

**Implementation:**
- Load agents from `~/.claude/agents/` and project `.claude/agents/`
- Parse agent JSON to extract identifier, model tier, description
- Present in Quick Pick menu with icons
- Spawn Claude Code with agent selection via command-line flag (if supported) or initial message

### Cost Tracking

**Real-time cost display:**
```
┌─────────────────────────────────────┐
│ [chat messages...]                  │
└─────────────────────────────────────┘
  💰 $0.003 | 1.2k tokens | Opus 4.5
```

**Implementation:**
- Intercept `stream_end` notifications (may contain usage data)
- Calculate costs based on model pricing + token counts
- Store cumulative cost in panel state
- Display in status bar

**Pricing table:**
```typescript
const PRICING = {
  'opus-4-5': { input: 15, output: 75 },      // per million tokens
  'sonnet-4-5': { input: 3, output: 15 },
  'haiku-4': { input: 0.25, output: 1.25 },
  // CCR models = free (no API costs)
};
```

### Session Summary Generation

**Auto-save conversations:**
- Monitor stream for completion
- Extract key decisions, code changes, outcomes
- Generate markdown summary
- Save to `.flowji-ai/memory/session-summaries/YYYY-MM-DD_identifier-uuid.md`

**Trigger options:**
1. On panel close (auto-generate summary)
2. Manual command: "Save Session Summary"
3. Periodic auto-save (every N messages)

## Open Questions

1. **Agent selection mechanism**: How does Claude Code accept agent selection?
   - Via command-line flag? (e.g., `claude --agent code-reviewer`)
   - Via initial system message?
   - Via environment variable?
   - **Check**: Run `claude --help` and review CLI flags; inspect `~/.claude/agents/` format

2. **Token usage reporting**: Does Claude Code's WebSocket protocol report token usage?
   - **Check**: JSON-RPC response messages for `usage` field; CCR logs for token counts
   - Alternative: Estimate from response length if not provided

3. **Agent list discovery**: How to enumerate available agents?
   - **Check**: Parse `~/.claude/agents/*.md` files (YAML frontmatter format)
   - Alternative: Query Claude Code via WebSocket command if available

4. **Cost attribution**: Should costs be tracked per-panel or globally?
   - **Decision**: Track both—per-panel for conversation context, aggregate globally for daily totals

5. **Identifier extraction reliability**: What if agent doesn't output identifier in first message?
   - **Fallback**: Extract from any message within first 3; generate synthetic from timestamp if none found

## Dependencies

- **spec-002 (Claude Code Integration)**: WebSocket message interception required
- **Agent Plane specs 007, 011**: Feature requirements come from these specs

## Success Metrics

- Session identifier extracted and displayed within 2s of first agent response
- Agent picker loads <1s, shows all available agents
- Cost tracking accurate within 5% of actual API usage
- Zero reliance on hooks or file system watching
- 100% panel title update success rate (vs. current "at some later date")

## Related

- Agent Plane spec 007: Session Identifiers
- Agent Plane spec 011: Global Custom Agents
- spec-002: Claude Code Integration (WebSocket foundation)
- Research: [agent-plane-features-through-ccr-claude-research-2026-01-05.md](./research/agent-plane-features-through-ccr-claude-research-2026-01-05.md)

## Related Seeds

- **provider-selection-ui**: Agent picker shares UX patterns with provider picker; could combine into single "Select Agent & Provider" menu
- **anthropic-oauth-proxy**: OAuth provider is another option in agent picker ("Code Review Agent (Claude OAuth)"); cost tracking shows OAuth = $0

## Next Steps

1. Research Claude Code agent selection mechanism
2. Research JSON-RPC token usage reporting
3. Prototype session identifier extraction from WebSocket stream
4. Design agent picker UI mockups
5. Implement cost calculation logic

## Status

- **Stage**: Discovered (raw idea capture + detailed research)
- **Readiness**: Needs research on Claude Code agent CLI options
- **Owner**: open-chat
- **Related Specs**: Will create formal spec when Agent Plane integration is prioritized

---

**Notes**:
- This seed captures Agent Plane feature analysis from session ba15e24f (Vermillion Pangolin 1833)
- Open Chat's WebSocket architecture makes these features dramatically simpler than hook-based workarounds
- Detailed research document included in `research/` subfolder
- These features benefit both Open Chat users AND Agent Plane workflows
