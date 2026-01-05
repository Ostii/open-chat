---
Date Created: 2026-01-05T18:33:00+11:00
Date Updated: 2026-01-05T19:10:00+11:00
Session ID: vermillion-pangolin-1833
Agent: Claude Vermillion Pangolin 1833
Session Start: 2026-01-05T18:33 AEDT
Project: open-chat
Chat Title: Agent Plane Features Through Open Chat UI
Description: Analyzed how Open Chat's architecture simplifies Agent Plane features (session identifiers, agent picker, cost tracking) by eliminating hook-based workarounds
---

# Agent Plane Features Analysis

Comprehensive analysis of how Agent Plane's critical features (session identifiers, global custom agents) can be implemented natively in Open Chat UI, replacing fragile hook-based workarounds with direct UI control.

## What We Accomplished

- Created detailed research document analyzing implementation of Agent Plane specs 007 (session identifiers) and 011 (global custom agents) in Open Chat
- Clarified critical architectural constraint: must connect to Claude Code (not directly to CCR) to preserve commands, skills, MCP, and tools
- Enhanced three spec seeds with architecture constraints, cross-references, user examples, and actionable research hints
- Identified complexity reduction: session identifiers from 239-line Python + hooks → ~50 lines TypeScript
- Documented how Open Chat owns the UI layer enabling stream interception, state storage, and native controls

## Key Decisions

| Decision | Rationale |
|----------|-----------|
| Must use Claude Code, not direct CCR | Direct CCR bypasses commands, skills, MCP, tools—the features Agent Plane depends on |
| Session UUID in panel state | No file workarounds needed; VS Code serialization handles persistence |
| Agent picker reads ~/.claude/agents/ | Parse definitions directly; add visual UI without changing Agent Plane configs |
| Cost tracking in UI layer | Intercept response stream for token counts; display real-time in status bar |

## Files Changed

- Created: `docs/research/agent-plane-features-through-ccr-claude-research-2026-01-05.md` (comprehensive research document)
- Modified: `specs/_seeds/01-discovered/agent-plane-features/spec-seed_agent-plane-features_2026-01-05.md` (added architecture constraint, user example, related seeds, enhanced questions)
- Modified: `specs/_seeds/01-discovered/provider-selection-ui/spec-seed_provider-selection-ui_2026-01-05.md` (added related seeds, enhanced questions)
- Modified: `specs/_seeds/01-discovered/anthropic-oauth-proxy/spec-seed_anthropic-oauth-proxy_2026-01-05.md` (added related seeds, enhanced questions)

## What the Agent Learned

### Must

- Spec seeds are for idea capture, not implementation plans—keep them lightweight with rough sketches and open questions
- Architecture decisions belong in "Key Insight" section of spec seeds, not buried in details
- Cross-reference related spec seeds to show how features combine
- Add concrete user experience sketches to illustrate ideas in action
- Enhance open questions with "Check:" hints to make them researchable
- Update Date Updated timestamp when modifying spec seeds

### Must Not

- Add implementation plans, phase breakdowns, or test strategies to spec seeds (those belong in full specs)
- Add detailed priority matrices or risk matrices to spec seeds
- Create implementation tracking files in spec seed directories

## Architecture Insights

**Open Chat's advantage**: Owns the full stack (UI + lifecycle control)

Agent Plane fights against Claude Code's extension model using:
- Hooks (unreliable timing)
- File-based communication (race conditions)
- Python scripts (239 lines just to rename conversations)
- Delayed processing ("renames at some later date")

Open Chat replaces this with:
- Direct stream parsing (immediate, synchronous)
- Panel state storage (VS Code handles persistence)
- Native UI controls (dropdowns, status bars, notifications)
- Real-time updates (no timing dependencies)

**The layering**:
```
Open Chat UI (visual layer) → native controls, state management
     ↓
Claude Code (feature layer) → commands, skills, MCP, agents
     ↓
CCR (routing layer) → multi-LLM provider routing
```

## Critical Unknown

**CCR metadata exposure**: What usage/cost data does CCR provide?
- Token counts in responses?
- Cumulative cost tracking?
- Mid-session model switching support?
- Streaming metadata?

Blocks accurate cost tracking implementation—needs investigation before proceeding.

## Open Questions for Next Session

1. What metadata does CCR expose in responses? (Check JSON-RPC format, CCR logs)
2. How does Claude Code handle agent selection? (Check `claude --help`, inspect `~/.claude/agents/` format)
3. Can Claude Code switch models mid-session? (Test with different model identifiers)
4. What's the conversation storage format? (Check if Open Chat should also write to `~/.claude/projects/`)
