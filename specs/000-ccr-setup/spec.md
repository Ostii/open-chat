# Feature Specification: CCR + Continue.dev Integration

**Feature Branch**: `000-ccr-setup`
**Created**: 2026-01-05
**Status**: Completed (Retrospective)
**Input**: Configure VS Code chat extension (Continue.dev) to connect to Claude Code Router (CCR) for accessing multiple LLM providers (Gemini, Qwen, GLM) without using Claude Code credits. This enables using alternative AI models through a unified local router that handles authentication, endpoint routing, and provider-specific transformations. The setup includes configuring CCR with provider endpoints and API keys, setting up environment variables, configuring the Qwen OAuth proxy bridge, and connecting Continue.dev to CCR's OpenAI-compatible API. The solution must support multiple concurrent VS Code workspaces with independent chat sessions (per-workspace storage).

## User Scenarios & Testing

### User Story 1 - Configure CCR with Provider Endpoints (Priority: P1)

Developer needs to access multiple LLM providers (Gemini, Qwen, GLM) through a single local router without managing separate API configurations for each tool.

**Why this priority**: Foundational requirement - without CCR configured, no other functionality works. Enables cost savings by routing requests away from Claude Code credits.

**Independent Test**: Can be fully tested by sending test requests to CCR's OpenAI-compatible endpoint and verifying requests are correctly routed to each provider's API (observable via CCR logs showing provider-specific URLs).

**Acceptance Scenarios**:

1. **Given** CCR is installed and API keys are stored in environment variables, **When** CCR config is updated with provider endpoints and transformers, **Then** CCR successfully starts and logs show all providers initialized
2. **Given** CCR is running with configured providers, **When** a test request is sent with model identifier "gemini,gemini-2.5-flash", **Then** request is routed to Gemini API at generativelanguage.googleapis.com
3. **Given** CCR is configured for GLM Coding Plan subscription, **When** a test request is sent with model "glm,glm-4.7", **Then** request is routed to the coding-specific endpoint (not the regular endpoint)
4. **Given** CCR is configured with Qwen proxy, **When** a test request is sent with model "qwen-proxy,qwen3-coder-plus", **Then** request is routed to local proxy bridge on port 8090

---

### User Story 2 - Connect Continue.dev to CCR (Priority: P2)

Developer needs a VS Code chat interface that can access all CCR-configured models without implementing a custom extension.

**Why this priority**: Delivers immediate value by enabling chat access to alternative models. Depends on P1 (CCR must be configured first) but is independently testable once P1 is complete.

**Independent Test**: Can be fully tested by selecting a CCR model from Continue's dropdown and sending a chat message, then verifying response comes from the expected provider (not Claude Code).

**Acceptance Scenarios**:

1. **Given** Continue.dev is installed and CCR is running, **When** Continue config is updated with CCR models, **Then** all CCR models appear in the Continue model selector dropdown
2. **Given** Continue is configured with CCR API key and endpoint, **When** user sends a chat message using GLM model, **Then** response is received from GLM API (verifiable via CCR logs)
3. **Given** Continue is configured with multiple CCR models, **When** user switches between models during a conversation, **Then** subsequent messages use the newly selected model without error
4. **Given** Continue chat is active with a CCR model, **When** API returns an error (e.g., rate limit), **Then** Continue displays the error message from the provider (not a generic error)

---

### User Story 3 - Configure Qwen OAuth Proxy Bridge (Priority: P3)

Developer needs Qwen API access through OAuth-based authentication using a local proxy that manages token refresh.

**Why this priority**: Required only for Qwen provider. Can be tested independently by verifying proxy responds to requests with valid Qwen tokens.

**Independent Test**: Can be fully tested by sending a request to the proxy bridge and verifying it successfully authenticates with Qwen and proxies the request (without involving CCR or Continue).

**Acceptance Scenarios**:

1. **Given** Qwen OAuth credentials exist in ~/.qwen/oauth_creds.json, **When** proxy bridge is started, **Then** proxy successfully validates or refreshes the access token
2. **Given** proxy bridge is running with valid OAuth credentials, **When** a chat completion request is sent to localhost:8090, **Then** proxy forwards request to Qwen API with valid access token
3. **Given** OAuth access token has expired, **When** proxy receives a request, **Then** proxy automatically refreshes the token using the refresh token before forwarding the request
4. **Given** proxy bridge encounters an authentication error, **When** developer runs the auth refresh command, **Then** new OAuth tokens are obtained and proxy resumes normal operation

---

### User Story 4 - Verify Multi-Workspace Session Isolation (Priority: P4)

Developer working in 4+ concurrent VS Code workspaces needs each workspace to maintain independent chat histories without cross-contamination.

**Why this priority**: Critical for multi-project workflows but depends on Continue's storage strategy. Can be deferred if Continue doesn't support this requirement (which would trigger evaluation of alternative extensions like Twinny).

**Independent Test**: Can be fully tested by opening multiple VS Code workspaces, starting chat sessions in each, and verifying chat histories remain isolated per workspace.

**Acceptance Scenarios**:

1. **Given** Continue is configured with per-workspace storage, **When** user opens 4 different VS Code workspaces, **Then** each workspace has an independent chat history
2. **Given** user has active chat sessions in multiple workspaces, **When** user sends a message in workspace A, **Then** the message and response appear only in workspace A's chat history (not in other workspaces)
3. **Given** Continue uses global storage (not per-workspace), **When** requirement for session isolation is confirmed, **Then** alternative extension (e.g., Twinny) is evaluated and configured instead

---

### Edge Cases

- What happens when CCR is not running but Continue attempts to send a request? (Expected: Connection error displayed to user)
- How does the system handle API key expiration for Gemini or GLM? (Expected: Provider returns auth error, user must update key)
- What happens when Qwen OAuth token refresh fails due to network issues? (Expected: Proxy returns authentication error, user must manually re-authenticate)
- How does Continue handle very long chat histories (100+ messages)? (Expected: Continue stores full history; performance degradation is acceptable for edge case usage)
- What happens when user tries to use Gemini Pro without paid API access? (Expected: Provider returns quota exceeded error with clear message about upgrading plan)
- How does CCR handle concurrent requests from multiple VS Code workspaces? (Expected: CCR queues and processes requests without interference)

## Requirements

### Functional Requirements

- **FR-001**: CCR MUST support OpenAI-compatible chat completions endpoint at `/v1/chat/completions`
- **FR-002**: CCR MUST route requests to provider-specific endpoints based on model identifier format (e.g., "provider,model")
- **FR-003**: CCR MUST read provider API keys from environment variables (not hardcoded in config)
- **FR-004**: CCR MUST apply provider-specific request/response transformers (e.g., Gemini API format differs from OpenAI)
- **FR-005**: CCR MUST log requests to provider-specific endpoints for debugging and verification
- **FR-006**: CCR MUST handle GLM Coding Plan subscription endpoint differently from regular GLM endpoint
- **FR-007**: Continue.dev MUST be configured to connect to CCR's local endpoint (not cloud APIs)
- **FR-008**: Continue.dev MUST authenticate to CCR using CCR's API key (not provider keys)
- **FR-009**: Continue.dev MUST display provider-specific error messages when requests fail
- **FR-010**: Qwen proxy bridge MUST automatically refresh OAuth access tokens when expired
- **FR-011**: Qwen proxy bridge MUST support manual re-authentication via command-line tool
- **FR-012**: System MUST verify requests are not consuming Claude Code credits (observable via CCR logs showing provider URLs)

### Key Entities

- **Provider Configuration**: Defines how CCR connects to each LLM API (endpoint URL, authentication method, request transformers, available models)
- **Model Identifier**: Format "provider,model-name" used by Continue to specify which provider and model to use (e.g., "gemini,gemini-2.5-flash")
- **CCR Request**: User's chat message sent from Continue to CCR, including model identifier, message history, and authentication
- **Provider Request**: Transformed request sent from CCR to specific provider API (e.g., Gemini, GLM, Qwen)
- **OAuth Credentials**: Qwen-specific authentication tokens (access token, refresh token, expiry) stored in ~/.qwen/oauth_creds.json
- **Chat Session**: Per-workspace conversation history maintained by Continue (requirement for isolation across workspaces)

## Success Criteria

### Measurable Outcomes

- **SC-001**: Developer can send chat messages to all three providers (Gemini, Qwen, GLM) within 30 seconds of completing setup
- **SC-002**: 100% of chat requests are routed to the correct provider API (verifiable via CCR debug logs)
- **SC-003**: Zero chat requests consume Claude Code credits after CCR is configured (verifiable via Claude Code usage dashboard)
- **SC-004**: Qwen OAuth token refresh succeeds automatically without manual intervention 95% of the time
- **SC-005**: Each of 4+ concurrent VS Code workspaces maintains independent chat histories without cross-contamination (if Continue supports per-workspace storage)
- **SC-006**: Chat response latency is comparable to direct provider API calls (within 10% difference)
- **SC-007**: Provider-specific errors (rate limits, quota exceeded, auth failures) are displayed with actionable messages (not generic "API error")
- **SC-008**: Setup process is documented clearly enough that another developer can complete it in under 2 hours

## Dependencies

- **External Services**: Claude Code Router (CCR) must be installed and accessible on localhost:3456
- **VS Code Extensions**: Continue.dev extension must be compatible with VS Code version in use
- **Environment Variables**: GEMINI_API_KEY and GLM_API_KEY must be set in ~/.env
- **Qwen Proxy**: qwen-code-oai-proxy must be installed and configured at ~/qwen-code-oai-proxy
- **Qwen OAuth**: Valid Qwen account with OAuth credentials in ~/.qwen/oauth_creds.json

## Assumptions

- Developer has already created API keys for Gemini and GLM providers
- Developer has a GLM Coding Plan subscription (not pay-per-use credits)
- Developer has authenticated with Qwen at least once to obtain initial OAuth tokens
- CCR is installed globally via npm and accessible via `ccr` command
- VS Code workspaces are opened from different directories (required for per-workspace storage)
- Continue.dev uses per-workspace storage by default (needs verification)

## Out of Scope

- Building a custom VS Code chat extension from scratch (using Continue.dev instead)
- Implementing custom LLM provider integrations in CCR (using existing provider support)
- Managing API billing or quota limits (developer responsible for monitoring usage)
- Implementing chat history export or backup features (Continue.dev native feature if available)
- Multi-user authentication or team-shared CCR configuration (single-developer setup)
- Automated testing of CCR provider integrations (manual verification via curl/Continue)
