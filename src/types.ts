import * as vscode from 'vscode';
import { ChildProcess } from 'child_process';
import { Server as WebSocketServer } from 'ws';
import WebSocket from 'ws';

// ============================================================================
// Session Status & Error Codes
// ============================================================================

/**
 * Lifecycle states for Claude Code sessions
 */
export enum SessionStatus {
    INITIALIZING = 'initializing',
    WAITING_CONNECTION = 'waiting',
    CONNECTED = 'connected',
    DISCONNECTED = 'disconnected',
    ERROR = 'error',
    DISPOSED = 'disposed'
}

/**
 * Error codes for session failures
 */
export enum SessionErrorCode {
    COMMAND_NOT_FOUND = 'COMMAND_NOT_FOUND',
    SPAWN_FAILED = 'SPAWN_FAILED',
    PORT_ALLOCATION_FAILED = 'PORT_ALLOCATION_FAILED',
    LOCK_FILE_WRITE_FAILED = 'LOCK_FILE_WRITE_FAILED',
    CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
    AUTH_FAILED = 'AUTH_FAILED',
    UNEXPECTED_DISCONNECT = 'UNEXPECTED_DISCONNECT',
    PROCESS_CRASHED = 'PROCESS_CRASHED'
}

// ============================================================================
// Core Session Types
// ============================================================================

/**
 * Manages complete lifecycle of one Claude Code process
 */
export interface ClaudeCodeSession {
    // Identifiers
    sessionId: string;
    panelId: string;

    // Process Management
    claudeProcess: ChildProcess | null;
    processStartTime: number;
    processExitCode: number | null;

    // WebSocket Server
    wsServer: WebSocketServer | null;
    wsConnection: WebSocket | null;
    port: number;

    // Authentication
    authToken: string;

    // State
    status: SessionStatus;
    errorMessage?: string;

    // Methods (Phase 4+)
    sendMessage(content: string): void;
    stop(): void;
    start(): Promise<void>;
    dispose(): Promise<void>;
}

/**
 * Lock file structure for Claude Code discovery
 */
export interface LockFile {
    pid: number;
    workspaceFolders: string[];
    ideName: string;
    transport: 'ws';
    authToken: string;
}

// ============================================================================
// JSON-RPC 2.0 Protocol
// ============================================================================

/**
 * Base JSON-RPC 2.0 message structure
 */
export interface JsonRpcMessage {
    jsonrpc: '2.0';
    id?: string | number;
}

/**
 * Request from IDE to Claude Code
 */
export interface JsonRpcRequest extends JsonRpcMessage {
    method: string;
    params?: unknown;
    id: string | number;
}

/**
 * Response from Claude Code to IDE
 */
export interface JsonRpcResponse extends JsonRpcMessage {
    result?: unknown;
    error?: JsonRpcError;
    id: string | number;
}

/**
 * JSON-RPC error structure
 */
export interface JsonRpcError {
    code: number;
    message: string;
    data?: unknown;
}

/**
 * Notification (no response expected)
 */
export interface JsonRpcNotification extends JsonRpcMessage {
    method: string;
    params?: unknown;
}

// ============================================================================
// Specific Message Types
// ============================================================================

/**
 * Content block structure (MCP format)
 */
export interface ContentBlock {
    type: 'text' | 'image' | 'tool_use' | 'tool_result';
    text?: string;
}

/**
 * User sends message to Claude
 */
export interface UserMessageRequest extends JsonRpcRequest {
    method: 'user_message';
    params: {
        content: ContentBlock[];
    };
}

/**
 * Claude streams response chunk
 */
export interface StreamChunkNotification extends JsonRpcNotification {
    method: 'stream_chunk';
    params: {
        content: string;
    };
}

/**
 * Stream completion notification
 */
export interface StreamEndNotification extends JsonRpcNotification {
    method: 'stream_end';
    params: {
        messageId: string;
    };
}

/**
 * User stops generation
 */
export interface StopGenerationRequest extends JsonRpcRequest {
    method: 'stop_generation';
    params: Record<string, never>;
}

// ============================================================================
// Configuration
// ============================================================================

/**
 * Session configuration parameters
 */
export interface SessionConfig {
    ccrBaseUrl: string;
    claudeCommand: string;
    spawnTimeout: number;
    connectionTimeout: number;
    workspaceFolders: string[];
    maxConcurrentSessions: number;
}

/**
 * Session error details
 */
export interface SessionError {
    code: SessionErrorCode;
    message: string;
    timestamp: number;
    retryable: boolean;
}

// ============================================================================
// Panel Management
// ============================================================================

/**
 * Represents a single chat panel with associated Claude Code session
 */
export interface ChatPanel {
    panel: vscode.WebviewPanel;
    panelId: string;
    session?: ClaudeCodeSession;  // Optional until Phase 6 migration
    createdAt?: number;
    agentId?: string;  // Temporary - removed in Phase 6
}

/**
 * Represents a chat message (kept for history display)
 */
export interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}
