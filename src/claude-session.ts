import { spawn, ChildProcess } from 'child_process';
import { Server as WebSocketServer } from 'ws';
import WebSocket from 'ws';
import { createServer, Server } from 'http';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';
import * as vscode from 'vscode';
import {
    LockFile,
    SessionStatus,
    SessionErrorCode,
    SessionConfig,
    SessionError
} from './types';

// ============================================================================
// Claude Code Session Class
// ============================================================================

/**
 * Manages a single Claude Code process with WebSocket communication
 */
export class ClaudeCodeSession {
    // Identifiers
    public readonly sessionId: string;
    public readonly panelId: string;

    // Process Management
    public claudeProcess: ChildProcess | null = null;
    public processStartTime: number = 0;
    public processExitCode: number | null = null;

    // WebSocket Server
    public wsServer: WebSocketServer | null = null;
    public wsConnection: WebSocket | null = null;
    public port: number = 0;

    // Authentication
    public readonly authToken: string;

    // State
    public status: SessionStatus = SessionStatus.INITIALIZING;
    public errorMessage?: string;

    // Dependencies
    private readonly webview: vscode.Webview;
    private readonly config: SessionConfig;
    private readonly lockFileManager: LockFileManager;
    private httpServer: Server | null = null;

    constructor(webview: vscode.Webview, config: SessionConfig, panelId: string) {
        this.sessionId = uuidv4();
        this.panelId = panelId;
        this.authToken = uuidv4();
        this.webview = webview;
        this.config = config;
        this.lockFileManager = new LockFileManager();
    }

    // ========================================================================
    // Public API
    // ========================================================================

    /**
     * Start the Claude Code session (orchestrates full lifecycle)
     */
    async start(): Promise<void> {
        try {
            await this.createWebSocketServer();
            await this.lockFileManager.writeLockFile(this.port, this.authToken, this.config.workspaceFolders);
            await this.spawnClaudeProcess();
            await this.waitForConnection();
        } catch (error) {
            this.status = SessionStatus.ERROR;
            this.errorMessage = error instanceof Error ? error.message : String(error);
            throw error;
        }
    }

    /**
     * Dispose of all resources (cleanup)
     */
    async dispose(): Promise<void> {
        try {
            // Close WebSocket connections
            if (this.wsConnection) {
                this.wsConnection.close();
                this.wsConnection = null;
            }

            if (this.wsServer) {
                this.wsServer.close();
                this.wsServer = null;
            }

            if (this.httpServer) {
                this.httpServer.close();
                this.httpServer = null;
            }

            // Terminate Claude Code process
            await this.terminateProcess();

            // Delete lock file
            await this.lockFileManager.deleteLockFile(this.port);

            this.status = SessionStatus.DISPOSED;
        } catch (error) {
            // Log but don't throw - always transition to DISPOSED
            console.error('Error during disposal:', error);
            this.status = SessionStatus.DISPOSED;
        }
    }

    // ========================================================================
    // WebSocket Server Creation (T025-T030)
    // ========================================================================

    /**
     * Create WebSocket server and allocate port
     */
    private async createWebSocketServer(): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                // Create HTTP server
                this.httpServer = createServer();

                // Create WebSocket server
                this.wsServer = new WebSocketServer({ noServer: true });

                // Handle upgrade requests
                this.httpServer.on('upgrade', (request, socket, head) => {
                    this.handleUpgrade(request, socket, head);
                });

                // Listen on random available port
                this.httpServer.listen(0, '127.0.0.1', () => {
                    const address = this.httpServer!.address();
                    if (address && typeof address === 'object') {
                        this.port = address.port;
                        this.status = SessionStatus.WAITING_CONNECTION;
                        resolve();
                    } else {
                        reject(new Error('Failed to get server address'));
                    }
                });

                this.httpServer.on('error', (error) => {
                    reject(new Error(`WebSocket server error: ${error.message}`));
                });
            } catch (error) {
                reject(new Error(`Failed to create WebSocket server: ${error}`));
            }
        });
    }

    /**
     * Handle WebSocket upgrade with authentication
     */
    private handleUpgrade(request: any, socket: any, head: any): void {
        const token = request.headers['x-claude-code-ide-authorization'];

        // Validate auth token
        if (token !== this.authToken) {
            socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
            socket.destroy();
            return;
        }

        // Accept connection
        this.wsServer!.handleUpgrade(request, socket, head, (ws) => {
            this.wsConnection = ws;
            this.status = SessionStatus.CONNECTED;
            this.setupWebSocketHandlers(ws);
            this.wsServer!.emit('connection', ws, request);
        });
    }

    /**
     * Setup WebSocket event handlers
     */
    private setupWebSocketHandlers(ws: WebSocket): void {
        ws.on('message', (data) => {
            this.handleIncomingMessage(data);
        });

        ws.on('close', () => {
            this.status = SessionStatus.DISCONNECTED;
            this.wsConnection = null;
        });

        ws.on('error', (error) => {
            console.error('WebSocket error:', error);
            this.status = SessionStatus.ERROR;
            this.errorMessage = error.message;
        });
    }

    // ========================================================================
    // JSON-RPC Message Handling (T047-T050)
    // ========================================================================

    /**
     * Send user message to Claude Code
     */
    public sendMessage(content: string): void {
        if (!this.wsConnection || this.status !== SessionStatus.CONNECTED) {
            throw new Error('Cannot send message: not connected');
        }

        const message = {
            jsonrpc: '2.0' as const,
            id: Date.now(),
            method: 'user_message',
            params: {
                content: [{ type: 'text' as const, text: content }]
            }
        };

        this.sendJsonRpc(message);
        this.isStreaming = true;
    }

    /**
     * Stop generation
     */
    public stop(): void {
        if (!this.wsConnection || this.status !== SessionStatus.CONNECTED) {
            return;
        }

        const message = {
            jsonrpc: '2.0' as const,
            id: Date.now(),
            method: 'stop_generation',
            params: {}
        };

        this.sendJsonRpc(message);
    }

    /**
     * Send JSON-RPC message with serialization and validation
     */
    private sendJsonRpc(message: any): void {
        try {
            const serialized = JSON.stringify(message);
            this.wsConnection!.send(serialized);
        } catch (error) {
            console.error('Failed to serialize message:', error);
            throw new Error(`JSON-RPC serialization failed: ${error}`);
        }
    }

    /**
     * Handle incoming WebSocket message
     */
    private handleIncomingMessage(data: WebSocket.Data): void {
        try {
            const message = JSON.parse(data.toString());

            // Validate JSON-RPC 2.0 format
            if (message.jsonrpc !== '2.0') {
                console.error('Invalid JSON-RPC message:', message);
                return;
            }

            // Route based on message type
            if (message.method === 'stream_chunk') {
                this.handleStreamChunk(message);
            } else if (message.method === 'stream_end') {
                this.handleStreamEnd(message);
            } else if (message.id !== undefined && message.result !== undefined) {
                // Response to our request
                this.handleResponse(message);
            } else {
                console.log('Unhandled message:', message);
            }
        } catch (error) {
            console.error('Failed to parse incoming message:', error);
        }
    }

    // ========================================================================
    // Stream Processing (T051-T054)
    // ========================================================================

    private isStreaming: boolean = false;

    /**
     * Handle stream chunk notification from Claude Code
     */
    private handleStreamChunk(message: any): void {
        const content = message.params?.content;
        if (typeof content === 'string') {
            // Send chunk to webview
            this.webview.postMessage({
                type: 'streamChunk',
                content
            });
        }
    }

    /**
     * Handle stream end notification from Claude Code
     */
    private handleStreamEnd(message: any): void {
        this.isStreaming = false;

        // Notify webview that stream is complete
        this.webview.postMessage({
            type: 'streamEnd',
            messageId: message.params?.messageId
        });
    }

    /**
     * Handle JSON-RPC response
     */
    private handleResponse(message: any): void {
        // Handle responses to our requests (e.g., stop_generation acknowledgment)
        if (message.error) {
            console.error('JSON-RPC error:', message.error);
            this.webview.postMessage({
                type: 'error',
                error: message.error.message
            });
        }
    }

    // ========================================================================
    // Process Spawning (T031-T035)
    // ========================================================================

    /**
     * Spawn Claude Code process with environment variables
     */
    private async spawnClaudeProcess(): Promise<void> {
        const command = await this.detectClaudeCommand();
        if (!command) {
            throw new Error('Claude Code CLI not found. Please install claude or ccr.');
        }

        const env = {
            ...process.env,
            CLAUDE_CODE_SSE_PORT: String(this.port),
            ENABLE_IDE_INTEGRATION: 'true',
            ANTHROPIC_BASE_URL: this.config.ccrBaseUrl
        };

        this.processStartTime = Date.now();

        try {
            this.claudeProcess = spawn(command, ['code'], {
                env,
                stdio: ['pipe', 'pipe', 'pipe']
            });

            this.claudeProcess.on('error', (error) => {
                this.status = SessionStatus.ERROR;
                this.errorMessage = `Failed to spawn process: ${error.message}`;
            });

            this.claudeProcess.on('exit', (code) => {
                this.processExitCode = code;
                if (code !== 0 && this.status !== SessionStatus.DISPOSED) {
                    this.status = SessionStatus.ERROR;
                    this.errorMessage = `Process exited with code ${code}`;
                }
            });

            // Log output for debugging
            this.claudeProcess.stdout?.on('data', (data) => {
                console.log('Claude stdout:', data.toString());
            });

            this.claudeProcess.stderr?.on('data', (data) => {
                console.error('Claude stderr:', data.toString());
            });

        } catch (error) {
            throw new Error(`Failed to spawn Claude Code process: ${error}`);
        }
    }

    /**
     * Detect available Claude Code command
     */
    private async detectClaudeCommand(): Promise<string | null> {
        // Try ccr code first
        if (await this.commandExists('ccr')) {
            return 'ccr';
        }

        // Fallback to claude
        if (await this.commandExists('claude')) {
            return 'claude';
        }

        return null;
    }

    /**
     * Check if command exists in PATH
     */
    private async commandExists(command: string): Promise<boolean> {
        return new Promise((resolve) => {
            const testProcess = spawn(command, ['--version'], { stdio: 'ignore' });
            testProcess.on('error', () => resolve(false));
            testProcess.on('close', (code) => resolve(code === 0));
        });
    }

    // ========================================================================
    // Connection Establishment (T036-T039)
    // ========================================================================

    /**
     * Wait for Claude Code to connect via WebSocket
     */
    private async waitForConnection(): Promise<void> {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                this.status = SessionStatus.ERROR;
                this.errorMessage = 'Connection timeout';
                reject(new Error('Claude Code did not connect within timeout'));
            }, this.config.connectionTimeout);

            const checkConnection = setInterval(() => {
                if (this.status === SessionStatus.CONNECTED) {
                    clearTimeout(timeout);
                    clearInterval(checkConnection);
                    resolve();
                } else if (this.status === SessionStatus.ERROR) {
                    clearTimeout(timeout);
                    clearInterval(checkConnection);
                    reject(new Error(this.errorMessage || 'Connection failed'));
                }
            }, 100);
        });
    }

    // ========================================================================
    // Cleanup & Disposal (T040-T044)
    // ========================================================================

    /**
     * Terminate Claude Code process gracefully
     */
    private async terminateProcess(): Promise<void> {
        if (!this.claudeProcess || this.claudeProcess.killed) {
            return;
        }

        return new Promise((resolve) => {
            // Send SIGTERM
            this.claudeProcess!.kill('SIGTERM');

            // Wait up to 5 seconds for graceful shutdown
            const forceKillTimeout = setTimeout(() => {
                if (!this.claudeProcess!.killed) {
                    this.claudeProcess!.kill('SIGKILL');
                }
                resolve();
            }, 5000);

            this.claudeProcess!.on('exit', () => {
                clearTimeout(forceKillTimeout);
                resolve();
            });
        });
    }
}

// ============================================================================
// Lock File Management
// ============================================================================

/**
 * Manages lock files for Claude Code IDE integration
 */
export class LockFileManager {
    private readonly lockDir: string;

    constructor() {
        this.lockDir = path.join(os.homedir(), '.claude', 'ide');
    }

    /**
     * Write lock file for Claude Code to discover WebSocket server
     */
    async writeLockFile(port: number, authToken: string, workspaceFolders: string[]): Promise<void> {
        try {
            // Ensure directory exists
            await fs.mkdir(this.lockDir, { recursive: true });

            const lockFile: LockFile = {
                pid: process.pid,
                workspaceFolders,
                ideName: 'Open Chat',
                transport: 'ws',
                authToken
            };

            const lockPath = path.join(this.lockDir, `${port}.lock`);
            await fs.writeFile(lockPath, JSON.stringify(lockFile, null, 2), { encoding: 'utf-8' });
        } catch (error) {
            throw new Error(`Failed to write lock file: ${error}`);
        }
    }

    /**
     * Read and validate lock file
     */
    async readLockFile(port: number): Promise<LockFile | null> {
        try {
            const lockPath = path.join(this.lockDir, `${port}.lock`);
            const content = await fs.readFile(lockPath, 'utf-8');
            const lockFile = JSON.parse(content) as LockFile;

            // Validate structure
            if (!lockFile.pid || !lockFile.authToken || !lockFile.transport) {
                throw new Error('Invalid lock file structure');
            }

            return lockFile;
        } catch (error) {
            return null;
        }
    }

    /**
     * Delete lock file
     */
    async deleteLockFile(port: number): Promise<void> {
        try {
            const lockPath = path.join(this.lockDir, `${port}.lock`);
            await fs.unlink(lockPath);
        } catch (error) {
            // Ignore errors - file may not exist
        }
    }

    /**
     * Clean up stale lock files (dead PIDs)
     */
    async cleanupStaleLockFiles(): Promise<void> {
        try {
            const files = await fs.readdir(this.lockDir);

            for (const file of files) {
                if (!file.endsWith('.lock')) continue;

                const lockPath = path.join(this.lockDir, file);
                try {
                    const content = await fs.readFile(lockPath, 'utf-8');
                    const lockFile = JSON.parse(content) as LockFile;

                    // Check if process is still running
                    if (!this.isProcessAlive(lockFile.pid)) {
                        await fs.unlink(lockPath);
                    }
                } catch (error) {
                    // Delete corrupted lock files
                    await fs.unlink(lockPath);
                }
            }
        } catch (error) {
            // Ignore errors - directory may not exist
        }
    }

    /**
     * Check if process with given PID is alive
     */
    private isProcessAlive(pid: number): boolean {
        try {
            // Sending signal 0 checks if process exists without killing it
            process.kill(pid, 0);
            return true;
        } catch (error) {
            return false;
        }
    }
}
