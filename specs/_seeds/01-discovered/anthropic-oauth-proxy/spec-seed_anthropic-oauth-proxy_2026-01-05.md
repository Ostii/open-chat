---
Date Created: 2026-01-05T18:55:00+11:00
Date Updated: 2026-01-05T19:05:00+11:00
status: discovered
owner: open-chat
---

# Spec Seed — Anthropic OAuth Proxy Integration

Enable Claude Max subscribers to use Open Chat with session-based OAuth tokens instead of consuming personal API credits.

## Problem

Users with Claude Max subscriptions want to use Open Chat but don't want to:
- Pay for Anthropic API access separately (they're already paying for Claude Max)
- Use API credits when they have unlimited Claude Max access
- Manage API keys when their browser session already has OAuth tokens

Currently, Open Chat requires either:
1. Direct Anthropic API (uses credits)
2. CCR routing to free models (Gemini, Qwen, GLM)

Missing: **Access Claude via OAuth session tokens** (like Cursor IDE does)

## Key Insight

**The Qwen OAuth proxy pattern (from spec-000) is directly applicable to Anthropic.**

We already have:
- qwen-code-oai-proxy for Qwen OAuth → OpenAI format
- CCR routing to proxy endpoints
- Architecture that supports multiple OAuth-based providers

Just need:
- anthropic-oauth-proxy (similar to cursor-oauth-proxy)
- Add as another CCR provider
- Zero changes to Open Chat extension

## Rough Ideas

### Architecture

```
┌──────────────┐
│  Open Chat   │
│  Extension   │
└──────┬───────┘
       │ WebSocket
       ↓
┌──────────────┐
│ Claude Code  │
└──────┬───────┘
       │ ANTHROPIC_BASE_URL=http://127.0.0.1:3456
       ↓
┌──────────────┐
│     CCR      │ Routes to:
└──────┬───────┘
       │ anthropic,claude-sonnet-4-5
       ↓
┌─────────────────────┐       ┌──────────────────────┐
│ Anthropic OAuth     │──────▶│  api.anthropic.com   │
│ Proxy (localhost)   │       │  (with OAuth Bearer) │
└─────────────────────┘       └──────────────────────┘
         │
         ▼
   Replaces API key with
   OAuth Bearer token from
   Claude Max session
```

### Existing Solution: cursor-oauth-proxy

**Repository**: https://github.com/Smethan/cursor-oauth-proxy
**Status**: Production-ready Python implementation (~800 LOC)
**Pattern**: mitmproxy intercepts Cursor API calls, replaces API key with OAuth token

**Core Functionality:**
- Session extraction from browser cookies
- Automatic OAuth token refresh
- API key → Bearer token transformation
- Request/response proxying

### Integration with Open Chat

**Step 1: Deploy OAuth Proxy**
```bash
# Similar to qwen-code-oai-proxy
git clone https://github.com/Smethan/cursor-oauth-proxy
cd cursor-oauth-proxy
# Configure OAuth credentials
python proxy.py --port 8091
```

**Step 2: Add to CCR Config**
```json
{
  "providers": {
    "anthropic-oauth": {
      "api_base_url": "http://127.0.0.1:8091/v1",
      "api_key": "${ANTHROPIC_OAUTH_PROXY_KEY}",
      "models": ["claude-sonnet-4-5", "claude-opus-4-5"],
      "transformer": "openai-compatible"
    }
  }
}
```

**Step 3: Add to Provider Selection**
```typescript
const PROVIDERS = {
  'claude-oauth': {
    id: 'claude-oauth',
    displayName: 'Claude Sonnet (OAuth)',
    useCCR: true,
    ccrModel: 'anthropic-oauth,claude-sonnet-4-5',
    icon: '🔓',
    color: '#D97757',
    costModel: 'free'  // Uses Claude Max subscription
  }
};
```

**Result**: Users see "Claude Sonnet (OAuth)" in provider picker, uses their Claude Max subscription instead of API credits.

### OAuth Session Management

**Session Extraction Options:**
1. **Browser extension** (like Cursor does) - Extract from Claude.ai cookies
2. **Manual cookie export** - User copies cookies, proxy loads them
3. **Login flow** - Proxy opens browser, user logs in, proxy captures tokens

**Token Refresh:**
- OAuth tokens expire (typically 30 days)
- Proxy monitors expiry, auto-refreshes
- Falls back to user notification if refresh fails

### Alternative: Fork cursor-oauth-proxy

Instead of using cursor-oauth-proxy directly, fork and adapt:
- Rename to `anthropic-oauth-proxy`
- Remove Cursor-specific code
- Add Claude Code compatibility
- Simplify configuration for our use case

Benefits:
- No Cursor dependencies
- Tailored to Open Chat workflow
- Can add features (e.g., multi-account support)

## Open Questions

1. **OAuth token source**: How do users provide their Claude Max session?
   - **Check**: cursor-oauth-proxy session extraction methods; Claude.ai cookie format
   - Decision: Start with manual cookie export, add browser extension if users request

2. **Token persistence**: Where to store OAuth credentials?
   - **Decision**: File-based at `~/.anthropic/oauth_creds.json` (matches Qwen pattern); document security best practices

3. **Multiple accounts**: Should proxy support multiple Claude Max accounts?
   - **Decision**: Defer—single account for MVP, add if users report work/personal account use case

4. **Refresh notifications**: How to alert user when OAuth expires?
   - **Decision**: Both—VS Code notification for immediate action + proxy logs for debugging

5. **Proxy availability check**: Should Open Chat detect if OAuth proxy is running?
   - **Decision**: Defer—show "Claude (OAuth)" option always, handle connection error gracefully with clear message

## Dependencies

- **spec-000 (CCR Setup)**: Demonstrates OAuth proxy pattern with Qwen
- **spec-002 (Claude Code Integration)**: Provides CCR routing foundation
- **cursor-oauth-proxy**: Existing implementation to adapt or learn from

## Success Metrics

- Claude Max users can use Open Chat without API credits
- OAuth proxy runs stably for 30+ days between token refreshes
- Token refresh succeeds automatically 95%+ of the time
- Setup time <10 minutes (including proxy deployment)
- Zero API credit consumption when using OAuth

## Related

- spec-000: CCR Setup (Qwen OAuth proxy pattern)
- spec-002: Claude Code Integration (CCR routing)
- Research: [anthropic-oauth-proxy-research-2026-01-05.md](./research/anthropic-oauth-proxy-research-2026-01-05.md)
- External: [Smethan/cursor-oauth-proxy](https://github.com/Smethan/cursor-oauth-proxy)

## Related Seeds

- **provider-selection-ui**: OAuth proxy adds "Claude (OAuth)" to provider picker; appears alongside Gemini/Qwen as zero-cost option
- **agent-plane-features**: OAuth enables "Claude Opus (OAuth)" in agent picker; cost tracking shows $0 for OAuth sessions vs. API costs

## Next Steps

1. Test cursor-oauth-proxy with Claude Code
2. Evaluate fork vs. use-as-is
3. Document OAuth session extraction process
4. Create setup guide for proxy deployment
5. Add to CCR configuration template

## Status

- **Stage**: Discovered (research complete, implementation path clear)
- **Readiness**: Ready for prototyping (existing solution available)
- **Owner**: open-chat
- **Priority**: Medium (nice-to-have for Claude Max users)

---

**Notes**:
- This seed captures OAuth proxy research from 2026-01-05
- Pattern already proven with Qwen OAuth integration (spec-000)
- Enables Claude Max subscribers to use Open Chat without additional API costs
- Low implementation risk (existing solution available to adapt)
