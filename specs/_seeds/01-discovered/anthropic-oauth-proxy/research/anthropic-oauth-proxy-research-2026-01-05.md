# Anthropic OAuth Proxy for Claude Code Integration

**Date**: 2026-01-05
**Purpose**: Research existing OAuth proxy solutions for integrating Anthropic Claude (via session-based OAuth) with CCR and the open-chat extension
**Related Specs**: [002-ccr-integration](../../specs/002-ccr-integration/spec.md), [003-ccr-setup](../../specs/003-ccr-setup/spec.md)

## Executive Summary

**Existing solution found**: [Smethan/cursor-oauth-proxy](https://github.com/Smethan/cursor-oauth-proxy) - Production-ready Python implementation that intercepts Cursor IDE's API calls and replaces API key authentication with OAuth Bearer tokens from Claude Max subscriptions.

**Key Finding**: The OAuth proxy pattern already proven with [Qwen OAuth proxy](../../specs/003-ccr-setup/spec.md#L44) is directly applicable to Anthropic Claude. The architecture is identical - manage OAuth tokens, intercept requests, add authentication headers, proxy to provider API.

**Integration Path**: Add Anthropic OAuth proxy as another provider in CCR configuration, identical to existing Gemini/Qwen/GLM setup. Zero changes required to open-chat extension architecture.

---

## Problem Statement

User wants to access Anthropic Claude through the open-chat extension using OAuth session credentials (from Claude Code/Claude Max subscription) instead of consuming personal API credits. This requires:

1. Session-based OAuth authentication (not API keys)
2. Automatic token refresh
3. Request interception and transformation
4. Integration with existing CCR routing architecture

---

## Research Findings

### Existing Implementation: cursor-oauth-proxy

**Repository**: https://github.com/Smethan/cursor-oauth-proxy
**Language**: Python (~800 LOC single-file implementation)
**Dependencies**: mitmproxy, httpx, rich, pyyaml
**License**: MIT

#### Architecture Overview

```
┌─────────────┐       ┌─────────────────┐       ┌─────────────────────┐
│   Cursor    │──────▶│   mitmproxy     │──────▶│  api.anthropic.com  │
│    IDE      │       │  (Intercepts &  │       │  (with OAuth)       │
│             │       │   Transforms)   │       │                     │
└─────────────┘       └─────────────────┘       └─────────────────────┘
                              │
                              ▼
                      Replaces x-api-key
                      with OAuth Bearer token
```

#### Core Components

1. **PKCE Generator**: Creates code_verifier and code_challenge (S256 method)
2. **Token Storage**: Manages token persistence in `~/.cursor-oauth/tokens.json` with 0600 permissions
3. **OAuth Manager**: Handles authentication flow and automatic token refresh
4. **mitmproxy Addon**: Intercepts HTTPS requests to `api.anthropic.com` and transforms headers
5. **CLI Interface**: Provides `auth`, `start`, and `test` commands

#### OAuth Flow

```
1. User runs: python cursor-oauth-proxy.py auth

2. Script generates PKCE challenge
   ├─ code_verifier: random 32-byte string
   └─ code_challenge: SHA256(code_verifier) base64url encoded

3. Browser opens to: https://claude.ai/oauth/authorize
   Parameters:
   - client_id: 9d1c250a-e61b-44d9-88ed-5944d1962f5e
   - code_challenge: <generated>
   - code_challenge_method: S256
   - scope: org:create_api_key user:profile user:inference
   - redirect_uri: https://console.anthropic.com/oauth/code/callback

4. User authenticates with Claude Max account

5. Anthropic redirects to callback with authorization code

6. User copies callback URL and pastes into terminal

7. Script exchanges code for tokens:
   POST https://console.anthropic.com/v1/oauth/token
   {
     "code": "...",
     "grant_type": "authorization_code",
     "client_id": "...",
     "code_verifier": "...",
     "redirect_uri": "..."
   }

8. Tokens saved to ~/.cursor-oauth/tokens.json
```

#### Token Refresh Mechanism

```python
# Automatic refresh 5 minutes before expiration
TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000

# Before each request:
if expires_at - current_time < TOKEN_REFRESH_BUFFER_MS:
    POST https://console.anthropic.com/v1/oauth/token
    {
        "grant_type": "refresh_token",
        "refresh_token": "...",
        "client_id": "..."
    }
```

#### Request Transformation

**Before (API key authentication):**
```http
POST /v1/messages HTTP/1.1
Host: api.anthropic.com
x-api-key: sk-ant-api03-abc123...
anthropic-version: 2023-06-01
```

**After (OAuth authentication):**
```http
POST /v1/messages HTTP/1.1
Host: api.anthropic.com
authorization: Bearer eyJhbGciOiJSUzI1NiI...
anthropic-version: 2023-06-01
anthropic-beta: oauth-2025-04-20,claude-code-20250219,interleaved-thinking-2025-05-14
```

**Changes applied by proxy:**
1. Remove `x-api-key` header if present
2. Add `Authorization: Bearer <token>` header
3. Merge `anthropic-beta` headers (ensure `oauth-2025-04-20` is included)
4. Preserve all other headers (User-Agent, etc.)

#### Required Beta Headers

```python
REQUIRED_BETAS = [
    "oauth-2025-04-20",  # REQUIRED for OAuth
    "claude-code-20250219",
    "interleaved-thinking-2025-05-14",
    "fine-grained-tool-streaming-2025-05-14",
]
```

---

## Comparison to Qwen OAuth Proxy

The Anthropic OAuth proxy follows the **exact same pattern** as the existing [Qwen OAuth proxy](../../specs/003-ccr-setup/spec.md#L54):

| Aspect | Qwen OAuth Proxy | Anthropic OAuth Proxy |
|--------|------------------|----------------------|
| **Authentication** | OAuth with refresh tokens | OAuth with refresh tokens |
| **Storage** | `~/.qwen/oauth_creds.json` | `~/.cursor-oauth/tokens.json` |
| **Proxy Type** | Simple HTTP proxy (localhost:8090) | mitmproxy with HTTPS interception (localhost:8080) |
| **Token Refresh** | Automatic when expired | Automatic 5 min before expiration |
| **CLI Commands** | Auth refresh command | `auth`, `start`, `test` commands |
| **Integration** | CCR provider config | CCR provider config |
| **Complexity** | ~200-300 LOC | ~800 LOC (includes mitmproxy addon) |

**Key Difference**: Anthropic requires mitmproxy for HTTPS interception to transform requests, while Qwen uses a simple pass-through proxy. This is because Anthropic's OAuth flow requires intercepting existing application traffic (Cursor, VSCode extensions, etc.) rather than being a direct API endpoint.

---

## Integration with Open Chat

### Current CCR Architecture

From [spec 003-ccr-setup](../../specs/003-ccr-setup/spec.md):

```json
{
  "models": [
    {
      "name": "gemini-2.5-flash",
      "provider": "gemini",
      "endpoint": "https://generativelanguage.googleapis.com/v1beta/...",
      "apiKey": "${GEMINI_API_KEY}"
    },
    {
      "name": "qwen3-coder-plus",
      "provider": "qwen-proxy",
      "endpoint": "http://localhost:8090/v1/chat/completions",
      "auth": "proxy-managed"
    }
  ]
}
```

### Proposed Integration: Option A (Recommended)

**Use the existing cursor-oauth-proxy as-is**

Add to CCR configuration:

```json
{
  "name": "claude-oauth",
  "provider": "anthropic-oauth",
  "endpoint": "http://localhost:8080/v1/messages",
  "auth": "proxy-managed"
}
```

**Setup steps:**

1. Install cursor-oauth-proxy:
   ```bash
   cd ~/anthropic-oauth-proxy
   git clone https://github.com/Smethan/cursor-oauth-proxy.git .
   pip install -r requirements.txt
   ```

2. Authenticate:
   ```bash
   python cursor-oauth-proxy.py auth
   ```

3. Start proxy:
   ```bash
   python cursor-oauth-proxy.py start
   ```

4. Add to CCR config (already supports OpenAI-compatible format)

5. Model appears in open-chat model selector automatically

**Advantages:**
- Zero code required
- Proven working implementation
- MIT licensed (compatible with project)
- Maintained by community

**Disadvantages:**
- Python dependency (project is TypeScript/Node.js)
- Requires separate process running
- mitmproxy adds complexity (certificate installation)

### Integration: Option B (Future Enhancement)

**Port cursor-oauth-proxy to Node.js/TypeScript**

Create `~/anthropic-oauth-proxy-node/` with:
- OAuth flow management (similar to existing implementation)
- Token storage and refresh
- HTTP proxy using Node.js `http-proxy` library
- No mitmproxy required (direct integration with CCR)

**Advantages:**
- Single language ecosystem (TypeScript)
- Easier deployment with CCR
- No certificate installation required

**Disadvantages:**
- ~2-3 days development time
- Requires maintaining custom OAuth implementation
- Need to handle token refresh edge cases

### Integration: Option C (Not Recommended)

**Build OAuth directly into open-chat extension**

Embed OAuth flow in VS Code extension, bypass CCR for Anthropic requests.

**Why not recommended:**
- Violates separation of concerns (extension should only handle UI)
- Duplicates CCR routing logic
- Harder to maintain (OAuth in extension vs CCR)
- Breaks existing architecture pattern from [spec 001](../../specs/001-core-chat/spec.md)

---

## Architecture Impact

### Zero Changes Required to Open Chat Extension

The [spec 001 architecture](../../specs/001-core-chat/spec.md) already supports this:

```typescript
// From spec 002-ccr-integration
- Model selection dropdown ✅ (already implemented)
- CCR routing ✅ (already implemented)  
- Streaming responses ✅ (already implemented)
- OpenAI-compatible API format ✅ (CCR handles transformation)
```

**The OAuth provider will just appear in the model selector automatically when added to CCR config.**

### CCR Configuration Changes

Minimal changes to CCR config file:

```diff
{
  "models": [
    {
      "name": "gemini-2.5-flash",
      "provider": "gemini",
      ...
    },
    {
      "name": "qwen3-coder-plus",
      "provider": "qwen-proxy",
      ...
    },
+   {
+     "name": "claude-3-5-sonnet-oauth",
+     "provider": "anthropic-oauth",
+     "endpoint": "http://localhost:8080/v1/messages",
+     "auth": "proxy-managed"
+   }
  ]
}
```

---

## Security Considerations

### From cursor-oauth-proxy Documentation

1. **Token Storage**: Tokens stored with 0600 permissions (owner read/write only)
2. **Logging**: Only metadata logged (URLs, status codes, headers) - never request/response bodies
3. **Certificate Trust**: mitmproxy requires CA certificate installation (same as corporate proxies)
4. **Token Rotation**: Automatic refresh before expiration reduces exposure window

### Additional Considerations for Open Chat

1. **Multi-Workspace Isolation**: Each VS Code workspace maintains independent chat history ([spec 003 requirement](../../specs/003-ccr-setup/spec.md#L64)), but OAuth tokens are shared globally (~/.cursor-oauth/tokens.json). This is acceptable - tokens authenticate the user, not the workspace.

2. **Terms of Service**: Using OAuth session tokens from Claude Max subscription may be outside Anthropic's intended use case. The cursor-oauth-proxy disclaimer states: "This tool is not affiliated with Anthropic or Cursor. Use at your own risk."

3. **Rate Limiting**: Claude Max subscriptions have usage limits. Unlike API keys with clear quotas, session-based limits may be less predictable.

---

## Alternative Solutions Found

### Other Anthropic OAuth Proxies (GitHub Search Results)

1. **[NLC-Ai/anthropic-claude-max-proxy](https://github.com/NLC-Ai/anthropic-claude-max-proxy)** (20 stars)
   - Similar approach to cursor-oauth-proxy
   - Less documentation
   - Appears to be binary distribution (suspicious download link)

2. **[orual/anthropic-proxy](https://github.com/orual/anthropic-proxy)** (3 stars)
   - Rust implementation
   - Minimal documentation
   - Less mature than cursor-oauth-proxy

3. **[xavernsk/anthropic-claude-max-proxy](https://github.com/xavernsk/anthropic-claude-max-proxy)** (1 star)
   - Fork of NLC-Ai version
   - No additional features

**Recommendation**: cursor-oauth-proxy is the most mature, well-documented, and actively maintained solution.

---

## Implementation Recommendation

### Phase 1: Proof of Concept (1-2 hours)

1. Install cursor-oauth-proxy following their [setup guide](https://github.com/Smethan/cursor-oauth-proxy#setup-guide)
2. Authenticate with Claude Max account
3. Start the proxy
4. Add to CCR config manually
5. Test from Continue.dev or curl
6. Verify model appears in model selector
7. Send test message and confirm response

### Phase 2: Documentation (1 hour)

Create new spec: `specs/004-anthropic-oauth/spec.md` documenting:
- User story: "Access Claude via OAuth from open-chat"
- Setup requirements (cursor-oauth-proxy installation)
- CCR configuration changes
- Troubleshooting steps

### Phase 3: Production Deployment (Future)

Consider porting to Node.js if:
- Python dependency becomes blocker
- Need tighter CCR integration
- mitmproxy certificate setup causes user friction

---

## Questions for Decision

1. **Is Claude Max subscription available?** (Required for OAuth authentication)
2. **Acceptable to run Python proxy?** (vs porting to Node.js)
3. **mitmproxy certificate installation acceptable?** (one-time setup, similar to corporate proxies)
4. **Terms of Service concerns?** (Using session tokens outside official clients)

---

## Next Steps

**Immediate (if proceeding):**

1. Create spec seed: `specs/_seeds/anthropic-oauth-integration.md`
2. Document in AGENTS.md that Anthropic OAuth is available via proxy pattern
3. Update [spec 002](../../specs/002-ccr-integration/spec.md) to note Anthropic OAuth as optional provider

**Future Enhancement:**

1. Create spec: `specs/004-anthropic-oauth/spec.md` with full integration plan
2. Add to CCR setup checklist in [spec 003](../../specs/003-ccr-setup/spec.md)
3. Consider Node.js port if Python dependency is problematic

---

## References

- **cursor-oauth-proxy**: https://github.com/Smethan/cursor-oauth-proxy
- **Qwen OAuth Proxy Pattern**: [specs/003-ccr-setup](../../specs/003-ccr-setup/spec.md#L44)
- **CCR Integration Spec**: [specs/002-ccr-integration](../../specs/002-ccr-integration/spec.md)
- **Core Chat Architecture**: [specs/001-core-chat](../../specs/001-core-chat/spec.md)
- **Anthropic OAuth Flow**: Based on [OpenCode](https://github.com/sst/opencode) pattern
- **mitmproxy Documentation**: https://mitmproxy.org/

---

## Conclusion

**The architecture question is answered: YES, the open-chat tool can support Claude Code via OAuth using the same proxy pattern as Qwen.**

The cursor-oauth-proxy provides a production-ready implementation that requires zero changes to the open-chat extension. Integration is a matter of:

1. Installing and running the proxy (Python)
2. Adding one provider config to CCR
3. The model appears in the open-chat selector automatically

The decision point is whether to use the existing Python implementation (fast, proven) or invest 2-3 days to port to Node.js (ecosystem consistency, easier deployment).
