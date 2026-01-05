# Implementation Plan: CCR + Continue.dev Integration

**Branch**: `main` | **Date**: 2026-01-05 | **Spec**: [spec.md](./spec.md)
**Status**: Completed (Retrospective)
**Input**: Feature specification from [specs/000-ccr-setup/spec.md](./spec.md)

**Note**: This is a retrospective plan documenting work completed on 2026-01-05. See session summary at `.flowji-ai/memory/session-summaries/2026-01-05_continue-ccr-setup.md` for implementation details.

## Summary

Configure Continue.dev VS Code extension to access multiple LLM providers (Gemini, Qwen, GLM) through Claude Code Router (CCR) without consuming Claude Code credits. CCR acts as a local OpenAI-compatible API gateway that routes requests to provider-specific endpoints with authentication and request transformation. This enables cost-effective access to alternative AI models while maintaining a unified chat interface in VS Code.

## Technical Context

**Language/Version**: N/A (Configuration-only, no code)
**Primary Dependencies**:
  - Claude Code Router (CCR) v0.x installed globally via npm
  - Continue.dev VS Code extension
  - qwen-code-oai-proxy (Node.js proxy for Qwen OAuth)
**Storage**:
  - Per-workspace chat history (Continue.dev storage strategy: file-based)
  - API keys in `~/.env` (environment variables)
  - OAuth credentials in `~/.qwen/oauth_creds.json`
**Testing**: Manual verification via curl + Continue UI
**Target Platform**: macOS (VS Code extension host)
**Project Type**: VS Code extension configuration
**Performance Goals**: Chat response latency within 10% of direct API calls
**Constraints**:
  - Must support 4+ concurrent VS Code workspaces with independent chat sessions
  - No Claude Code credits consumed
**Scale/Scope**: Single developer, 3 providers (Gemini, Qwen, GLM), 4+ concurrent workspaces

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### ✅ **Principle I: Agent-First Development**

- **Compliance**: Configuration files are machine-readable (JSON/YAML)
- **Compliance**: CCR provider configs enable automated routing without manual intervention
- **Status**: PASS

### ✅ **Principle II: Lean Documentation**

- **Compliance**: This plan documents configuration, not verbose procedures
- **Status**: PASS

### ✅ **Principle III: Single Source of Truth**

- **Compliance**: CCR config at `~/.claude-code-router/config.json`
- **Compliance**: Continue config at `~/.continue/config.yaml`
- **Compliance**: API keys centralized in `~/.env`
- **Status**: PASS

### ✅ **Principle IV: Context7-First Research**

- **Compliance**: Used Context7 to research CCR configuration and GLM API endpoints
- **Compliance**: Researched latest Gemini, Qwen, GLM model versions
- **Status**: PASS

### ✅ **Principle V: Use Project Tooling**

- **Compliance**: Using `/speckit.specify` and `/speckit.plan` for this retrospective documentation
- **Status**: PASS

### ✅ **Principle VI: Simplicity Over Complexity**

- **Compliance**: Used existing Continue.dev extension instead of building custom extension
- **Compliance**: Minimal configuration changes to achieve multi-provider access
- **Status**: PASS

**Gate Result**: PASS - No constitution violations

## Project Structure

### Documentation (this feature)

```text
specs/000-ccr-setup/
├── spec.md              # Feature specification
├── plan.md              # This file (implementation plan)
├── research.md          # Phase 0: Provider research and model versions
├── data-model.md        # Phase 1: Configuration schema
├── quickstart.md        # Phase 1: Setup instructions
├── contracts/           # Phase 1: CCR API contract
└── checklists/
    └── requirements.md  # Spec validation checklist
```

### Source Code (repository root)

N/A - This feature involves only configuration files, no source code:

**CCR Configuration**: `~/.claude-code-router/config.json`
- Provider endpoints (Gemini, GLM, Qwen proxy)
- Model identifiers
- Transformers for provider-specific request formats

**Continue Configuration**: `~/.continue/config.yaml`
- CCR model definitions
- OpenAI-compatible provider setup
- CCR API key authentication

**Environment Variables**: `~/.env`
- GEMINI_API_KEY
- GLM_API_KEY

**Qwen Proxy**: `~/qwen-code-oai-proxy/.env`
- OAuth authentication settings
- Proxy port configuration

### Structure Decision

Configuration-only feature with no custom code. All implementation is achieved through:
1. CCR provider configuration (JSON)
2. Continue extension configuration (YAML)
3. Environment variable setup

## Complexity Tracking

No constitution violations to justify.

---

## Phase 0: Outline & Research

### Research Tasks Completed (Retrospective)

1. ✅ **Gemini API Model Versions**
   - Researched latest Gemini models (2.5 Flash, 2.5 Pro, 3.0 Flash)
   - Discovered Gemini 3.0 Flash released Dec 2025 (not yet added to CCR)
   - Identified free tier limits (Pro requires paid billing)

2. ✅ **Qwen Model Versions**
   - Researched Qwen 3 series (Qwen3 Coder Plus, Qwen3-Max)
   - Confirmed user's local proxy uses Qwen3 Coder Plus
   - Verified OAuth authentication flow via qwen-code-oai-proxy

3. ✅ **GLM Model Versions and Endpoints**
   - Researched GLM 4.7 release (Dec 22, 2025)
   - **Critical finding**: GLM Coding Plan subscription uses different endpoint
     - Regular: `https://open.bigmodel.cn/api/paas/v4/chat/completions`
     - Coding Plan: `https://open.bigmodel.cn/api/coding/paas/v4/chat/completions`
   - User has GLM Coding Plan ($3/month subscription)

4. ✅ **CCR Configuration Best Practices**
   - Researched CCR provider configuration via Context7
   - Model identifier format: `provider,model-name`
   - Provider-specific transformers for API compatibility

5. ✅ **Continue.dev Multi-Workspace Storage**
   - **Limitation discovered**: Continue.dev shares chat history across workspaces by default
   - Twinny extension offers per-workspace storage (`configStorageStrategy: "file"`)
   - Flagged for future evaluation if workspace isolation is critical

### Findings Documented

See `.flowji-ai/memory/session-summaries/2026-01-05_continue-ccr-setup.md` for detailed findings.

**Key Decisions**:
- Use GLM Coding Plan endpoint (not regular endpoint)
- Keep Gemini Pro in config despite quota limits (ready for future billing)
- Defer workspace isolation concern (test Continue first, evaluate Twinny if needed)

---

## Phase 1: Design & Contracts

### Data Model (Configuration Schema)

**File**: [data-model.md](./data-model.md)

See data-model.md for complete schema. Key entities:

1. **CCR Provider Configuration**
   - `name`: Provider identifier (e.g., "gemini", "glm", "qwen-proxy")
   - `api_base_url`: Provider API endpoint
   - `api_key`: Environment variable reference (e.g., "${GEMINI_API_KEY}")
   - `models`: Array of model identifiers available from provider
   - `transformer`: Request/response transformation rules

2. **Continue Model Configuration**
   - `name`: Display name in Continue UI
   - `provider`: "openai" (protocol format, not actual provider)
   - `apiBase`: CCR local endpoint (`http://127.0.0.1:3456/v1`)
   - `model`: CCR model identifier (`provider,model-name`)
   - `apiKey`: CCR API key (not provider key)
   - `roles`: ["chat", "edit", "apply"]
   - `capabilities`: ["tool_use"]

3. **Environment Variables**
   - `GEMINI_API_KEY`: Gemini API authentication
   - `GLM_API_KEY`: GLM API authentication

4. **Qwen OAuth Credentials**
   - `access_token`: Current Qwen access token
   - `refresh_token`: Token for refreshing expired access tokens
   - `expires_at`: Token expiry timestamp

### API Contracts

**File**: [contracts/ccr-openai-compatible.md](./contracts/ccr-openai-compatible.md)

CCR provides OpenAI-compatible chat completions endpoint:

**Endpoint**: `POST http://127.0.0.1:3456/v1/chat/completions`

**Request**:
```json
{
  "model": "provider,model-name",
  "messages": [{"role": "user", "content": "Hello"}],
  "stream": false
}
```

**Headers**:
```
Authorization: Bearer <ccr-api-key>
Content-Type: application/json
```

**Response** (success):
```json
{
  "choices": [{
    "message": {"role": "assistant", "content": "Response from provider"}
  }]
}
```

**Response** (error):
```json
{
  "error": {
    "message": "Error from provider(provider,model: 429): {...}",
    "type": "api_error",
    "code": "provider_response_error"
  }
}
```

### Quickstart Guide

**File**: [quickstart.md](./quickstart.md)

See quickstart.md for step-by-step setup instructions covering:
1. CCR installation and configuration
2. API key setup in ~/.env
3. Qwen OAuth authentication
4. Continue.dev configuration
5. Verification via curl and Continue UI

### Agent Context Update

**Status**: Not applicable (no code implementation, configuration-only feature)

---

## Phase 2: Task Generation

**Command**: `/speckit.tasks` (run separately after plan approval)

**Output**: [tasks.md](./tasks.md)

Tasks will be generated from this plan covering:
- CCR provider configuration steps
- Continue extension setup
- Verification and testing procedures
- Documentation updates

---

## Notes

- **Retrospective Plan**: Implementation completed before formal planning
- **Session Reference**: See `.flowji-ai/memory/session-summaries/2026-01-05_continue-ccr-setup.md`
- **Future Work**: Evaluate Twinny if workspace isolation becomes critical requirement
- **Documentation**: All configuration steps documented in quickstart.md
