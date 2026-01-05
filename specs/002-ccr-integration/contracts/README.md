---
Date Created: 2026-01-05T18:21:00Z
Date Updated: 2026-01-05T18:21:00Z
---

# JSON-RPC 2.0 Message Contracts

**Feature**: 002-ccr-integration
**Protocol**: JSON-RPC 2.0 over WebSocket

## Overview

This directory contains JSON Schema definitions for all JSON-RPC 2.0 messages exchanged between the Open Chat extension and Claude Code CLI over WebSocket.

## Message Flow

```
┌─────────────────┐                              ┌──────────────────┐
│  Open Chat      │                              │   Claude Code    │
│  Extension      │                              │      CLI         │
└────────┬────────┘                              └────────┬─────────┘
         │                                                │
         │  1. user-message (request)                    │
         │───────────────────────────────────────────────>│
         │                                                │
         │  2. stream-chunk (notification) x N           │
         │<───────────────────────────────────────────────│
         │                                                │
         │  3. stream-end (notification)                 │
         │<───────────────────────────────────────────────│
         │                                                │
         │  [OR]                                          │
         │                                                │
         │  stop-generation (request)                    │
         │───────────────────────────────────────────────>│
         │                                                │
         │  stop-generation (response)                   │
         │<───────────────────────────────────────────────│
         │                                                │
```

## Contract Files

| File | Type | Direction | Description |
|------|------|-----------|-------------|
| [jsonrpc-base.json](./jsonrpc-base.json) | Base | Both | Base JSON-RPC 2.0 structure |
| [user-message.json](./user-message.json) | Request | Extension → Claude | User sends chat message |
| [stream-chunk.json](./stream-chunk.json) | Notification | Claude → Extension | Partial response streaming |
| [stream-end.json](./stream-end.json) | Notification | Claude → Extension | Response complete |
| [stop-generation.json](./stop-generation.json) | Request | Extension → Claude | User stops generation |

## Validation

All messages MUST conform to JSON-RPC 2.0 specification:
- `jsonrpc` field MUST be exactly "2.0"
- Requests MUST include `id` field
- Responses MUST include matching `id` from request
- Notifications MUST NOT include `id` field
- Responses MUST include either `result` or `error` (not both)

## Implementation

TypeScript types in [src/types.ts](../../../src/types.ts) are generated from these schemas.

Runtime validation performed by:
- **Outgoing messages**: Pre-validated via TypeScript types
- **Incoming messages**: Validated against schemas on WebSocket receive

## Error Codes

Standard JSON-RPC 2.0 error codes:

| Code | Message | Meaning |
|------|---------|---------|
| -32700 | Parse error | Invalid JSON received |
| -32600 | Invalid Request | JSON-RPC structure invalid |
| -32601 | Method not found | Unknown method |
| -32602 | Invalid params | Invalid method parameters |
| -32603 | Internal error | Server error |

Claude Code-specific error codes (range -32000 to -32099):

| Code | Message | Meaning |
|------|---------|---------|
| -32000 | Server error | Claude Code internal error |
| -32001 | Rate limit | Too many requests |
| -32002 | Context overflow | Message too long |

## Testing

Contract validation tests in [tests/unit/message-protocol.test.ts](../../../tests/unit/message-protocol.test.ts):
- Valid message acceptance
- Invalid message rejection
- Error response format
- Notification vs request distinction
